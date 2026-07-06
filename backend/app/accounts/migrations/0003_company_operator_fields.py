from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0002_alter_company_groups_alter_company_user_permissions'),
    ]

    operations = [
        migrations.AddField(
            model_name='company',
            name='legal_name',
            field=models.CharField(blank=True, help_text="Nom légal de l'opérateur économique responsable du DPP.", max_length=255, verbose_name='Raison sociale (opérateur)'),
        ),
        migrations.AddField(
            model_name='company',
            name='operator_role',
            field=models.CharField(choices=[('MANUFACTURER', 'Fabricant'), ('IMPORTER', 'Importateur'), ('AUTHORISED_REP', 'Mandataire (représentant autorisé)'), ('DISTRIBUTOR', 'Distributeur')], default='MANUFACTURER', max_length=20, verbose_name="Rôle de l'opérateur"),
        ),
        migrations.AddField(
            model_name='company',
            name='eori_number',
            field=models.CharField(blank=True, max_length=32, verbose_name='Numéro EORI'),
        ),
        migrations.AddField(
            model_name='company',
            name='vat_number',
            field=models.CharField(blank=True, max_length=32, verbose_name='Numéro de TVA intracom.'),
        ),
        migrations.AddField(
            model_name='company',
            name='contact_email',
            field=models.EmailField(blank=True, max_length=254, verbose_name='Email de contact (opérateur)'),
        ),
        migrations.AddField(
            model_name='company',
            name='operator_phone',
            field=models.CharField(blank=True, max_length=32, verbose_name='Téléphone (opérateur)'),
        ),
        migrations.AddField(
            model_name='company',
            name='operator_website',
            field=models.URLField(blank=True, verbose_name='Site web (opérateur)'),
        ),
        migrations.AddField(
            model_name='company',
            name='operator_address_line1',
            field=models.CharField(blank=True, max_length=255, verbose_name='Adresse (ligne 1)'),
        ),
        migrations.AddField(
            model_name='company',
            name='operator_address_line2',
            field=models.CharField(blank=True, max_length=255, verbose_name='Adresse (ligne 2)'),
        ),
        migrations.AddField(
            model_name='company',
            name='operator_postal_code',
            field=models.CharField(blank=True, max_length=20, verbose_name='Code postal'),
        ),
        migrations.AddField(
            model_name='company',
            name='operator_city',
            field=models.CharField(blank=True, max_length=100, verbose_name='Ville'),
        ),
        migrations.AddField(
            model_name='company',
            name='operator_country',
            field=models.CharField(blank=True, max_length=100, verbose_name='Pays'),
        ),
    ]
