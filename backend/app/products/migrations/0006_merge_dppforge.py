# Merge migration: fusionne les deux branches 0004 (dpp_fields vs digitaltwin storage)
# et la branche 0005_item_operator_role.

from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("products", "0004_digitaltwin_external_storage_and_nullable_snapshot"),
        ("products", "0005_item_operator_role"),
    ]

    operations = []
