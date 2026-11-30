from django.db import migrations, models
import uuid


class Migration(migrations.Migration):

    dependencies = [
        ('products', '0003_snapshot_name'),
    ]

    operations = [
        migrations.AddField(
            model_name='digitaltwin',
            name='external_uuid',
            field=models.UUIDField(db_index=True, default=uuid.uuid4, unique=True, verbose_name='UUID externe (stockage)'),
        ),
        migrations.AddField(
            model_name='digitaltwin',
            name='external_path',
            field=models.CharField(blank=True, db_index=True, default='', max_length=512, verbose_name='Chemin stockage externe (clé)'),
        ),
        migrations.AddField(
            model_name='digitaltwin',
            name='is_imported',
            field=models.BooleanField(default=False, verbose_name='Importé (DPP externe)'),
        ),
        migrations.AlterField(
            model_name='digitaltwin',
            name='snapshot',
            field=models.ForeignKey(blank=True, null=True, on_delete=models.deletion.SET_NULL, related_name='twins', to='products.snapshot', verbose_name='Snapshot'),
        ),
    ]

