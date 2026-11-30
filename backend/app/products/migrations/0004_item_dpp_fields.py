from django.db import migrations, models

from products.dpp_schemas import DPP_CATEGORY_CHOICES


class Migration(migrations.Migration):

    dependencies = [
        ('products', '0003_snapshot_name'),
    ]

    operations = [
        migrations.AddField(
            model_name='item',
            name='dpp_category',
            field=models.CharField(choices=DPP_CATEGORY_CHOICES, default='GENERIC', max_length=32, verbose_name='Catégorie DPP (secteur)'),
        ),
        migrations.AddField(
            model_name='item',
            name='commodity_code',
            field=models.CharField(blank=True, max_length=20, verbose_name='Code marchandise (HS/TARIC)'),
        ),
        migrations.AddField(
            model_name='item',
            name='substances_of_concern',
            field=models.JSONField(blank=True, default=list, help_text='Liste d\'objets {name, cas_number, concentration, location, hazard_class}', verbose_name='Substances préoccupantes'),
        ),
        migrations.AddField(
            model_name='item',
            name='recycled_content',
            field=models.JSONField(blank=True, default=dict, verbose_name='Contenu recyclé (%)'),
        ),
        migrations.AddField(
            model_name='item',
            name='carbon_footprint',
            field=models.JSONField(blank=True, default=dict, verbose_name='Empreinte carbone / environnementale'),
        ),
        migrations.AddField(
            model_name='item',
            name='durability',
            field=models.JSONField(blank=True, default=dict, verbose_name='Durabilité'),
        ),
        migrations.AddField(
            model_name='item',
            name='repairability',
            field=models.JSONField(blank=True, default=dict, verbose_name='Réparabilité'),
        ),
        migrations.AddField(
            model_name='item',
            name='repair_instructions',
            field=models.TextField(blank=True, verbose_name='Instructions de réparation'),
        ),
        migrations.AddField(
            model_name='item',
            name='maintenance_instructions',
            field=models.TextField(blank=True, verbose_name="Instructions d'entretien"),
        ),
        migrations.AddField(
            model_name='item',
            name='disassembly_instructions',
            field=models.TextField(blank=True, verbose_name='Instructions de démontage'),
        ),
        migrations.AddField(
            model_name='item',
            name='end_of_life_instructions',
            field=models.TextField(blank=True, verbose_name='Fin de vie'),
        ),
        migrations.AddField(
            model_name='item',
            name='recycling_instructions',
            field=models.TextField(blank=True, verbose_name='Recyclage / tri'),
        ),
        migrations.AddField(
            model_name='item',
            name='conformity_documentation',
            field=models.JSONField(blank=True, default=list, verbose_name='Documentation de conformité'),
        ),
        migrations.AddField(
            model_name='item',
            name='specific_fields',
            field=models.JSONField(blank=True, default=dict, verbose_name='Champs spécifiques (secteur)'),
        ),
        migrations.AddField(
            model_name='item',
            name='data_carrier_type',
            field=models.CharField(choices=[('QR', 'QR code'), ('DATAMATRIX', 'Data Matrix'), ('NFC', 'NFC'), ('RFID', 'RFID')], default='QR', max_length=16, verbose_name='Support de données'),
        ),
    ]
