from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
from django.utils import timezone
import uuid
import secrets
import hashlib


class CompanyManager(BaseUserManager):
    """
    Custom manager for Company model that uses email instead of username.
    """
    def create_user(self, email, company_name, password=None, **extra_fields):
        if not email:
            raise ValueError('L\'email est obligatoire')
        if not company_name:
            raise ValueError('Le nom de l\'entreprise est obligatoire')
        
        email = self.normalize_email(email)
        extra_fields.setdefault('username', email)  # Set username to email
        user = self.model(email=email, company_name=company_name, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user
    
    def create_superuser(self, email, company_name, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('status', 'ACTIVE')
        
        if extra_fields.get('is_staff') is not True:
            raise ValueError('Le superuser doit avoir is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Le superuser doit avoir is_superuser=True.')
        
        return self.create_user(email, company_name, password, **extra_fields)


class Company(AbstractUser):
    """
    Custom user model representing a company.
    Companies can create products and components.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Override username to make it optional (we use email for login)
    username = models.CharField(max_length=150, blank=True, null=True)
    email = models.EmailField(unique=True, verbose_name='Email')
    
    # Company-specific fields
    company_name = models.CharField(max_length=255, verbose_name='Nom de l\'entreprise')
    company_registration = models.CharField(
        max_length=100,
        blank=True,
        verbose_name='Numéro SIREN/SIRET'
    )

    # ------------------------------------------------------------------
    # Opérateur économique responsable (exigence DPP / ESPR)
    # ------------------------------------------------------------------
    OPERATOR_ROLE_CHOICES = [
        ('MANUFACTURER', 'Fabricant'),
        ('IMPORTER', 'Importateur'),
        ('AUTORISED_REP', 'Mandataire (représentant autorisé)'),
        ('DISTRIBUTOR', 'Distributeur'),
    ]
    legal_name = models.CharField(
        max_length=255, blank=True,
        verbose_name='Raison sociale (opérateur)',
        help_text="Nom légal de l'opérateur économique responsable du DPP."
    )
    operator_role = models.CharField(
        max_length=20, choices=OPERATOR_ROLE_CHOICES, default='MANUFACTURER',
        verbose_name="Rôle de l'opérateur"
    )
    eori_number = models.CharField(max_length=32, blank=True, verbose_name='Numéro EORI')
    vat_number = models.CharField(max_length=32, blank=True, verbose_name='Numéro de TVA intracom.')
    contact_email = models.EmailField(blank=True, verbose_name='Email de contact (opérateur)')
    operator_phone = models.CharField(max_length=32, blank=True, verbose_name='Téléphone (opérateur)')
    operator_website = models.URLField(blank=True, verbose_name='Site web (opérateur)')
    operator_address_line1 = models.CharField(max_length=255, blank=True, verbose_name='Adresse (ligne 1)')
    operator_address_line2 = models.CharField(max_length=255, blank=True, verbose_name='Adresse (ligne 2)')
    operator_postal_code = models.CharField(max_length=20, blank=True, verbose_name='Code postal')
    operator_city = models.CharField(max_length=100, blank=True, verbose_name='Ville')
    operator_country = models.CharField(max_length=100, blank=True, verbose_name='Pays')

    # Status field
    STATUS_CHOICES = [
        ('ACTIVE', 'Active'),
        ('PENDING', 'En Attente'),
        ('SUSPENDED', 'Suspendu'),
        ('DELETED', 'Supprimé'),
    ]
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='PENDING',
        verbose_name='Statut'
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def anonymize(self):
        """
        Anonymize user data to 'delete' the account while keeping related objects.
        Required for EU DPP compliance (traceability of products).
        """
        import uuid
        unique_id = uuid.uuid4().hex[:8]
        self.email = f"deleted_{unique_id}@{self.id}.invalid"
        self.username = self.email
        self.company_name = "Compte Supprimé"
        self.company_registration = "N/A"
        self.first_name = ""
        self.last_name = ""
        self.is_active = False
        self.status = 'DELETED'
        self.set_unusable_password()
        
        # Disconnect social accounts
        from allauth.socialaccount.models import SocialAccount
        SocialAccount.objects.filter(user=self).delete()
        
        # Remove emails from allauth
        from allauth.account.models import EmailAddress
        EmailAddress.objects.filter(user=self).delete()
        
        # Revoke API keys
        self.api_keys.update(revoked_at=timezone.now())
        
        self.save()
    
    # Custom manager
    objects = CompanyManager()
    
    # Use email as the username field
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['company_name']
    
    class Meta:
        verbose_name = 'Entreprise'
        verbose_name_plural = 'Entreprises'
    
    def __str__(self):
        return f"{self.company_name} ({self.email})"


def _hash_key(raw_key: str) -> str:
    """Hash a raw API key for storage (SHA-256). The raw key is only shown once at creation."""
    return hashlib.sha256(raw_key.encode('utf-8')).hexdigest()


class ApiKey(models.Model):
    """
    Long-lived API key attached to a Company (user) account.

    Usage: `Authorization: ApiKey <raw_key>`

    - The raw key is generated once and only its SHA-256 hash is stored.
    - `expires_at` may be null (= never expires).
    - `revoked_at` set = key disabled (revocation).
    - `prefix` allows identifying the key in lists without exposing it.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name='api_keys',
    )
    name = models.CharField(max_length=100, help_text="Human-readable label (ex: 'ERP prod')")
    prefix = models.CharField(max_length=12, editable=False, help_text="First chars of the raw key, for display")
    key_hash = models.CharField(max_length=64, unique=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(null=True, blank=True, help_text="Null = jamais")
    revoked_at = models.DateTimeField(null=True, blank=True)
    last_used_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = 'Clé API'
        verbose_name_plural = 'Clés API'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.prefix}…) pour {self.user}"

    @classmethod
    def generate(cls, user: Company, name: str, expires_at=None) -> tuple['ApiKey', str]:
        """Create a new API key. Returns (instance, raw_key). raw_key is shown ONCE."""
        raw_key = f"dppk_{secrets.token_urlsafe(32)}"
        obj = cls.objects.create(
            user=user,
            name=name,
            prefix=raw_key[:12],
            key_hash=_hash_key(raw_key),
            expires_at=expires_at,
        )
        return obj, raw_key

    @classmethod
    def authenticate(cls, raw_key: str):
        """Return (user, api_key) if the raw key is valid, else (None, None)."""
        if not raw_key:
            return None, None
        obj = cls.objects.select_related('user').filter(key_hash=_hash_key(raw_key)).first()
        if obj is None:
            return None, None
        if obj.revoked_at is not None:
            return None, None
        if obj.expires_at is not None and obj.expires_at <= timezone.now():
            return None, None
        if not obj.user.is_active or obj.user.status == 'DELETED':
            return None, None
        obj.last_used_at = timezone.now()
        obj.save(update_fields=['last_used_at'])
        return obj.user, obj

    @property
    def is_active(self) -> bool:
        if self.revoked_at is not None:
            return False
        if self.expires_at is not None and self.expires_at <= timezone.now():
            return False
        return True
