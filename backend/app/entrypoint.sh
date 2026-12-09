#!/bin/bash

# Apply database migrations
echo "Applying database migrations..."
python manage.py makemigrations && python manage.py migrate

# Create or update superuser and guest user
if [ "$DJANGO_SUPERUSER_USERNAME" ] && [ "$DJANGO_SUPERUSER_PASSWORD" ]; then
    echo "Setting up admin and guest users..."
    python manage.py shell -c "
from django.contrib.auth import get_user_model;
import os;
User = get_user_model();

# Admin (lookup par email d'abord : un compte existant peut avoir un username
# different, et get_or_create(username=...) tenterait alors de creer un doublon
# -> UniqueViolation sur l'email, et le script crasherait avant la verification)
admin_user = User.objects.filter(email='$DJANGO_SUPERUSER_EMAIL').first()
if admin_user is None:
    admin_user = User.objects.filter(username='$DJANGO_SUPERUSER_USERNAME').first()
if admin_user is None:
    admin_user = User(
        username='$DJANGO_SUPERUSER_USERNAME',
        email='$DJANGO_SUPERUSER_EMAIL',
        company_name='Administrateur',
        is_active=True, status='ACTIVE',
    )
    created = True
else:
    created = False
admin_user.email = '$DJANGO_SUPERUSER_EMAIL'
admin_user.username = admin_user.username or '$DJANGO_SUPERUSER_USERNAME'
admin_user.set_password('$DJANGO_SUPERUSER_PASSWORD');
admin_user.is_superuser = True;
admin_user.is_staff = True;
admin_user.is_active = True;
admin_user.status = 'ACTIVE';
admin_user.save();
print('Admin user updated' if not created else 'Admin user created');

# Email verifie pour l'admin (sinon le login est refuse : ACCOUNT_EMAIL_VERIFICATION=mandatory)
from allauth.account.models import EmailAddress;
ea, _ = EmailAddress.objects.get_or_create(user=admin_user, email=admin_user.email, defaults={'verified': True, 'primary': True});
if not ea.verified:
    ea.verified = True; ea.primary = True; ea.save();
print('Admin email verified');

# Guest
guest_pass = os.environ.get('GUEST_PASSWORD');
if guest_pass:
    guest_user, _ = User.objects.get_or_create(username=os.environ.get('GUEST_USERNAME', 'GUEST'), defaults={'email': os.environ.get('GUEST_EMAIL', 'guest@neuralbricks.io'), 'company_name': 'Invité', 'is_active': True});
    guest_user.set_password(guest_pass);
    guest_user.is_active = True;
    guest_user.save();
    print('Guest user updated/created');
"
fi

# Collect static files
echo "Collecting static files..."
python manage.py collectstatic --noinput

# Start server
echo "Starting server..."
exec gunicorn dpp_project.wsgi:application --bind 0.0.0.0:8000 --access-logfile - --error-logfile -

