from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
import uuid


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
        ('AUTHORISED_REP', 'Mandataire (représentant autorisé)'),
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
