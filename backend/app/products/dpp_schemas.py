"""
Registre des schémas sectoriels DPP.

Ce module est la SOURCE UNIQUE de vérité pour :
- la liste des catégories DPP (`dpp_category` sur un Item),
- les champs spécifiques attendus par secteur (stockés dans `Item.specific_fields`),
- la validation légère et le calcul de complétude.

Il est volontairement déclaratif (data-driven) pour rester modulable : dès qu'un
acte délégué sectoriel est publié (batteries, textile, …), il suffit d'éditer/compléter
la déclaration ci-dessous, sans toucher au reste du code. Le frontend consomme ce
registre via l'endpoint `/api/dpp/schemas/` pour générer dynamiquement ses formulaires.

Types de champs supportés : 'text', 'textarea', 'number', 'percentage', 'url',
'date', 'boolean', 'select'.
"""

# --- Catégories DPP -----------------------------------------------------------

DPP_CATEGORY_CHOICES = [
    ('GENERIC', 'Générique (socle transversal)'),
    ('BATTERY', 'Batterie (UE 2023/1542)'),
    ('TEXTILE', 'Textile / Habillement (ESPR)'),
    ('ELECTRONICS', 'Électronique & EEE (ESPR)'),
    ('FURNITURE', 'Meuble (ESPR)'),
    ('IRON_STEEL', 'Fer & acier (ESPR)'),
    ('ALUMINIUM', 'Aluminium (ESPR)'),
    ('TYRES', 'Pneus (ESPR)'),
    ('MATTRESSES', 'Matelas (ESPR)'),
]

DPP_CATEGORY_CODES = [c[0] for c in DPP_CATEGORY_CHOICES]


def _f(key, label, type='text', required=False, unit=None, options=None, help=None):
    """Fabrique un descripteur de champ (dict propre, sans clés vides)."""
    field = {'key': key, 'label': label, 'type': type, 'required': required}
    if unit:
        field['unit'] = unit
    if options:
        field['options'] = options
    if help:
        field['help'] = help
    return field


# --- Schémas de champs SPÉCIFIQUES par secteur --------------------------------
# (les champs transversaux — substances, réparabilité, fin de vie, empreinte… —
#  sont des colonnes de l'Item et ne sont PAS répétés ici.)

SECTOR_SPECIFIC_FIELDS = {
    'GENERIC': [],

    'BATTERY': [
        _f('battery_type', 'Type de batterie', 'select', required=True,
           options=['Portable', 'LMT', 'Véhicule électrique (VE)', 'Industrielle', 'SLI'],
           help="Détermine le périmètre d'obligation du passeport batterie."),
        _f('battery_chemistry', 'Chimie', 'text', help="Ex: Li-ion NMC, LFP, plomb-acide…"),
        _f('capacity_kwh', 'Capacité', 'number', unit='kWh'),
        _f('nominal_voltage', 'Tension nominale', 'number', unit='V'),
        _f('carbon_footprint_per_kwh', 'Empreinte carbone', 'number', unit='kg CO₂e/kWh',
           help="Empreinte carbone sur le cycle de vie (obligation sectorielle batteries)."),
        _f('recycled_cobalt_pct', 'Cobalt recyclé', 'percentage', unit='%'),
        _f('recycled_lithium_pct', 'Lithium recyclé', 'percentage', unit='%'),
        _f('recycled_nickel_pct', 'Nickel recyclé', 'percentage', unit='%'),
        _f('recycled_lead_pct', 'Plomb recyclé', 'percentage', unit='%'),
        _f('expected_cycles', 'Durée de vie attendue', 'number', unit='cycles'),
        _f('state_of_health', 'État de santé (SoH)', 'number', unit='%'),
        _f('due_diligence_report_url', 'Rapport devoir de diligence', 'url'),
    ],

    'TEXTILE': [
        _f('fiber_composition', 'Composition des fibres', 'textarea', required=True,
           help="Ex: 80% coton bio, 20% polyester recyclé."),
        _f('spinning_country', 'Pays de filature', 'text'),
        _f('weaving_country', 'Pays de tissage/tricotage', 'text'),
        _f('confection_country', 'Pays de confection', 'text'),
        _f('care_instructions', "Instructions d'entretien (lavage/séchage)", 'textarea', required=True),
        _f('microplastics_release', 'Relargage de microplastiques', 'boolean'),
        _f('chemical_treatments', 'Traitements chimiques', 'textarea'),
        _f('reuse_recyclability', 'Réutilisation / recyclabilité', 'textarea'),
    ],

    'ELECTRONICS': [
        _f('device_type', "Catégorie d'équipement (DEEE)", 'select', required=True,
           options=[
               'Équipements d\'échange thermique',
               'Écrans, moniteurs (surface > 100 cm²)',
               'Lampes',
               'Gros équipements (dimension > 50 cm)',
               'Petits équipements (dimension < 50 cm)',
               'Petits équipements informatiques et de télécommunications',
               'Panneaux photovoltaïques',
           ],
           help="Catégorie de collecte DEEE (directive 2012/19/UE). Choisissez la catégorie "
                "correspondant à l'équipement (ex. smartphone → petits équipements informatiques)."),
        _f('energy_class', 'Classe énergétique', 'select',
           options=['A', 'B', 'C', 'D', 'E', 'F', 'G']),
        _f('power_consumption', 'Consommation', 'number', unit='kWh/an'),
        _f('spare_parts_availability_years', 'Disponibilité pièces détachées', 'number', unit='ans'),
        _f('software_support_years', 'Support logiciel/MàJ', 'number', unit='ans'),
        _f('weee_category', 'Catégorie DEEE', 'text'),
    ],

    'FURNITURE': [
        _f('main_materials', 'Matériaux principaux', 'textarea', required=True),
        _f('wood_certification', 'Certification bois (FSC/PEFC)', 'text'),
        _f('assembly_instructions_url', 'Notice de montage', 'url'),
        _f('formaldehyde_class', 'Classe formaldéhyde', 'text'),
    ],

    'IRON_STEEL': [
        _f('steel_grade', 'Nuance d\'acier', 'text', required=True),
        _f('recycled_content_pct', 'Contenu recyclé', 'percentage', unit='%'),
        _f('carbon_intensity', 'Intensité carbone', 'number', unit='kg CO₂e/t'),
    ],

    'ALUMINIUM': [
        _f('alloy', 'Alliage', 'text', required=True),
        _f('recycled_content_pct', 'Contenu recyclé', 'percentage', unit='%'),
        _f('carbon_intensity', 'Intensité carbone', 'number', unit='kg CO₂e/t'),
    ],

    'TYRES': [
        _f('tyre_dimensions', 'Dimensions', 'text', required=True),
        _f('rolling_resistance_class', 'Résistance au roulement', 'select',
           options=['A', 'B', 'C', 'D', 'E']),
        _f('wet_grip_class', 'Adhérence sur sol mouillé', 'select',
           options=['A', 'B', 'C', 'D', 'E']),
        _f('noise_db', 'Bruit', 'number', unit='dB'),
    ],

    'MATTRESSES': [
        _f('dimensions', 'Dimensions', 'text', required=True),
        _f('foam_composition', 'Composition (mousses/ressorts)', 'textarea'),
        _f('flame_retardants', 'Retardateurs de flamme', 'textarea'),
    ],
}


# --- Champs transversaux requis pour un DPP "complet" -------------------------
# Noms de colonnes de l'Item considérées comme minimales pour la complétude.
REQUIRED_COMMON_ITEM_FIELDS = ['name', 'gtin', 'manufacturer', 'dpp_category']


def get_sector_schema(category):
    """Retourne la liste des descripteurs de champs spécifiques d'une catégorie."""
    return SECTOR_SPECIFIC_FIELDS.get(category or 'GENERIC', [])


def required_specific_keys(category):
    """Clés des champs spécifiques obligatoires pour une catégorie."""
    return [f['key'] for f in get_sector_schema(category) if f.get('required')]


def full_registry():
    """Registre complet (catégories + champs) pour exposition à l'API/au frontend."""
    return {
        'categories': [{'code': c, 'label': l} for c, l in DPP_CATEGORY_CHOICES],
        'required_common': REQUIRED_COMMON_ITEM_FIELDS,
        'sector_fields': SECTOR_SPECIFIC_FIELDS,
    }


def compute_missing_required(item):
    """
    Renvoie la liste des libellés de champs obligatoires manquants pour un Item
    (aide à la complétude côté UI). `item` est une instance du modèle Item.
    """
    missing = []

    # 1) Champs communs
    for field in REQUIRED_COMMON_ITEM_FIELDS:
        value = getattr(item, field, None)
        if not value:
            missing.append(field)

    # 2) Opérateur économique responsable (au niveau du compte entreprise)
    company = getattr(item, 'company', None)
    if company is not None:
        if not (getattr(company, 'legal_name', '') or getattr(company, 'company_name', '')):
            missing.append('operator.legal_name')
        if not getattr(company, 'operator_country', ''):
            missing.append('operator.address')

    # 3) Champs spécifiques sectoriels obligatoires
    specific = getattr(item, 'specific_fields', None) or {}
    schema = get_sector_schema(getattr(item, 'dpp_category', 'GENERIC'))
    for f in schema:
        if f.get('required') and not specific.get(f['key']):
            missing.append(f"specific_fields.{f['key']}")

    return missing
