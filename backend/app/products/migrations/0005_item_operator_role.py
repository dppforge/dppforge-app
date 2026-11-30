from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('products', '0004_item_dpp_fields'),
    ]

    operations = [
        migrations.AddField(
            model_name='item',
            name='operator_role',
            field=models.CharField(
                blank=True,
                choices=[
                    ('MANUFACTURER', 'Fabricant'),
                    ('IMPORTER', 'Importateur'),
                    ('AUTHORISED_REP', 'Mandataire (représentant autorisé)'),
                    ('DISTRIBUTOR', 'Distributeur'),
                ],
                help_text='Laisser vide pour utiliser le rôle par défaut du compte.',
                max_length=20,
                verbose_name="Rôle de l'opérateur (ce produit)",
            ),
        ),
    ]
