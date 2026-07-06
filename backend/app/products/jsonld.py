"""
Génération du DPP au format JSON-LD (avec @context).

Objectif : produire un Digital Product Passport *interopérable* — pas un JSON maison.
- `@context` : schema.org (résolvable) + un objet inline mappant les termes DPP
  spécifiques vers un vocabulaire propre (`dpp:`) et le vocabulaire GS1 (`gs1:`).
- `@type`   : schema:Product + dpp:DigitalProductPassport.
- `@id`     : URI de style GS1 Digital Link (résolvable), pas un UUID opaque.

Ce module ne dépend PAS des modèles Django : il opère sur des dicts (le payload
figé d'un Snapshot) et sur des objets « operator » sérialisés. Cela garantit que le
DPP est reconstruit de façon déterministe à partir des données gelées, tout en
laissant le mapping sémantique centralisé et modifiable en un seul endroit
(le jour où CEN-CENELEC publie un modèle de données normatif, on l'aligne ici).
"""

from django.conf import settings


# --- @context ----------------------------------------------------------------

DPP_VOCAB = 'https://dppforge.com/vocab/dpp#'

DPP_CONTEXT = [
    'https://schema.org/',
    {
        'dpp': DPP_VOCAB,
        'gs1': 'https://gs1.org/voc/',
        'gtin': 'gs1:gtin',
        'productCategory': 'dpp:productCategory',
        'commodityCode': 'dpp:commodityCode',
        'economicOperator': 'dpp:economicOperator',
        'operatorRole': 'dpp:operatorRole',
        'substancesOfConcern': 'dpp:substancesOfConcern',
        'recycledContent': 'dpp:recycledContent',
        'carbonFootprint': 'dpp:carbonFootprint',
        'durability': 'dpp:durability',
        'repairability': 'dpp:repairability',
        'repairInstructions': 'dpp:repairInstructions',
        'disassemblyInstructions': 'dpp:disassemblyInstructions',
        'endOfLife': 'dpp:endOfLife',
        'recyclingInstructions': 'dpp:recyclingInstructions',
        'conformity': 'dpp:conformityDocumentation',
        'certification': 'dpp:certification',
        'hasComponent': 'dpp:hasComponent',
        'sectorData': 'dpp:sectorData',
        'countryOfOrigin': 'dpp:countryOfOrigin',
    },
]


def _dpp_base():
    return getattr(settings, 'DPP_ID_BASE_URL', 'https://id.dppforge.com').rstrip('/')


def _build_id(gtin, serial, fallback_id):
    """URI de style GS1 Digital Link."""
    base = _dpp_base()
    if gtin and serial:
        return f"{base}/01/{gtin}/21/{serial}"
    if gtin:
        return f"{base}/01/{gtin}"
    if fallback_id:
        return f"{base}/id/{fallback_id}"
    return None


def _prune(obj):
    """Retire récursivement les valeurs vides pour un JSON-LD propre."""
    if isinstance(obj, dict):
        cleaned = {}
        for k, v in obj.items():
            pv = _prune(v)
            if pv not in (None, '', [], {}):
                cleaned[k] = pv
        return cleaned
    if isinstance(obj, list):
        return [_prune(v) for v in obj if _prune(v) not in (None, '', [], {})]
    return obj


def serialize_operator(company, role_override=None):
    """
    Sérialise l'opérateur économique responsable depuis un objet Company.

    `role_override` : rôle spécifique au produit (surcharge le rôle par défaut
    du compte). Vide/None => rôle par défaut du compte.
    """
    if company is None:
        return {}
    return {
        'legal_name': getattr(company, 'legal_name', '') or getattr(company, 'company_name', ''),
        'role': role_override or getattr(company, 'operator_role', '') or 'MANUFACTURER',
        'registration': getattr(company, 'company_registration', ''),
        'eori_number': getattr(company, 'eori_number', ''),
        'vat_number': getattr(company, 'vat_number', ''),
        'email': getattr(company, 'contact_email', '') or getattr(company, 'email', ''),
        'phone': getattr(company, 'operator_phone', ''),
        'website': getattr(company, 'operator_website', ''),
        'address_line1': getattr(company, 'operator_address_line1', ''),
        'address_line2': getattr(company, 'operator_address_line2', ''),
        'postal_code': getattr(company, 'operator_postal_code', ''),
        'city': getattr(company, 'operator_city', ''),
        'country': getattr(company, 'operator_country', ''),
    }


def _operator_jsonld(operator):
    if not operator:
        return None
    address = {
        '@type': 'PostalAddress',
        'streetAddress': ' '.join(
            x for x in [operator.get('address_line1'), operator.get('address_line2')] if x
        ),
        'postalCode': operator.get('postal_code'),
        'addressLocality': operator.get('city'),
        'addressCountry': operator.get('country'),
    }
    identifiers = []
    if operator.get('eori_number'):
        identifiers.append({'@type': 'PropertyValue', 'propertyID': 'EORI', 'value': operator['eori_number']})
    if operator.get('vat_number'):
        identifiers.append({'@type': 'PropertyValue', 'propertyID': 'VAT', 'value': operator['vat_number']})
    if operator.get('registration'):
        identifiers.append({'@type': 'PropertyValue', 'propertyID': 'SIREN/SIRET', 'value': operator['registration']})
    return {
        '@type': 'Organization',
        'name': operator.get('legal_name'),
        'operatorRole': operator.get('role'),
        'email': operator.get('email'),
        'telephone': operator.get('phone'),
        'url': operator.get('website'),
        'identifier': identifiers,
        'address': address,
    }


def _materials_jsonld(material_composition):
    if not material_composition:
        return None
    return [
        {'@type': 'dpp:MaterialShare', 'name': mat, 'value': pct, 'unitCode': 'P1'}
        for mat, pct in material_composition.items()
    ]


def build_dpp_jsonld(payload, twin=None, operator=None):
    """
    Construit le document JSON-LD du DPP.

    payload : dict figé (issu de _serialize_item_tree), enrichi éventuellement
              d'une clé 'operator'.
    twin    : instance DigitalTwin optionnelle (pour l'identité de l'exemplaire).
    operator: dict opérateur optionnel (sinon payload['operator']).
    """
    payload = payload or {}
    operator = operator or payload.get('operator')

    gtin = payload.get('gtin')
    serial = getattr(twin, 'serial_number', None) if twin is not None else None

    doc = {
        '@context': DPP_CONTEXT,
        '@type': ['Product', 'dpp:DigitalProductPassport'],
        '@id': _build_id(gtin, serial, payload.get('id')),

        'name': payload.get('name'),
        'description': payload.get('description'),
        'brand': payload.get('brand'),
        'model': payload.get('model_number'),
        'gtin': gtin,
        'productCategory': payload.get('dpp_category') or 'GENERIC',
        'commodityCode': payload.get('commodity_code'),
        'countryOfOrigin': payload.get('origin_country'),

        'manufacturer': (
            {'@type': 'Organization', 'name': payload.get('manufacturer')}
            if payload.get('manufacturer') else None
        ),
        'economicOperator': _operator_jsonld(operator),

        'material': _materials_jsonld(payload.get('material_composition')),
        'certification': payload.get('certifications') or None,

        'substancesOfConcern': payload.get('substances_of_concern') or None,
        'recycledContent': payload.get('recycled_content') or None,
        'carbonFootprint': payload.get('carbon_footprint') or None,
        'durability': payload.get('durability') or None,
        'repairability': payload.get('repairability') or None,
        'repairInstructions': payload.get('repair_instructions'),
        'maintenanceInstructions': payload.get('maintenance_instructions'),
        'disassemblyInstructions': payload.get('disassembly_instructions'),
        'endOfLife': payload.get('end_of_life_instructions'),
        'recyclingInstructions': payload.get('recycling_instructions'),
        'conformity': payload.get('conformity_documentation') or None,

        'sectorData': payload.get('specific_fields') or None,

        'hasComponent': [
            build_component_jsonld(child) for child in (payload.get('components') or [])
        ] or None,
    }

    # Identité de l'exemplaire (Digital Twin)
    if twin is not None:
        doc['serialNumber'] = serial
        if getattr(twin, 'manufacturing_date', None):
            doc['productionDate'] = str(twin.manufacturing_date)
        if getattr(twin, 'production_batch', ''):
            doc['dpp:productionBatch'] = twin.production_batch

    return _prune(doc)


def build_component_jsonld(child):
    """
    Composant imbriqué (sans @context ni identité d'exemplaire).

    Un composant partage le même modèle unifié que le produit : il porte donc les
    MÊMES champs réglementaires. On les expose tous ici, et on lui attribue un `@id`
    de style GS1 Digital Link — si le composant est lui-même un produit mis sur le
    marché (avec son propre GTIN/DPP), cet `@id` LIE le DPP parent au DPP du composant.
    """
    doc = {
        '@type': ['Product', 'dpp:Component'],
        '@id': _build_id(child.get('gtin'), None, child.get('id')),
        'name': child.get('name'),
        'description': child.get('description'),
        'gtin': child.get('gtin'),
        'productCategory': child.get('dpp_category') or None,
        'countryOfOrigin': child.get('origin_country'),
        'manufacturer': (
            {'@type': 'Organization', 'name': child.get('manufacturer')}
            if child.get('manufacturer') else None
        ),
        'material': _materials_jsonld(child.get('material_composition')),
        'certification': child.get('certifications') or None,
        'substancesOfConcern': child.get('substances_of_concern') or None,
        'recycledContent': child.get('recycled_content') or None,
        'carbonFootprint': child.get('carbon_footprint') or None,
        'durability': child.get('durability') or None,
        'repairability': child.get('repairability') or None,
        'endOfLife': child.get('end_of_life_instructions') or None,
        'recyclingInstructions': child.get('recycling_instructions') or None,
        'conformity': child.get('conformity_documentation') or None,
        'sectorData': child.get('specific_fields') or None,
        'hasComponent': [
            build_component_jsonld(c) for c in (child.get('components') or [])
        ] or None,
    }
    return _prune(doc)


def build_product_data(payload, twin=None):
    """
    Construit la structure `product_data` attendue par le frontend
    (page publique du passeport), JSON-LD inclus.
    """
    payload = payload or {}
    return {
        'name': payload.get('name'),
        'description': payload.get('description'),
        'brand': payload.get('brand'),
        'category': payload.get('category'),
        'dpp_category': payload.get('dpp_category') or 'GENERIC',
        'model': payload.get('model_number'),
        'manufacturer': payload.get('manufacturer'),
        'gtin': payload.get('gtin'),
        'commodity_code': payload.get('commodity_code'),
        'origin_country': payload.get('origin_country'),
        'material_composition': payload.get('material_composition') or {},
        'certifications': payload.get('certifications') or [],
        'substances_of_concern': payload.get('substances_of_concern') or [],
        'recycled_content': payload.get('recycled_content') or {},
        'carbon_footprint': payload.get('carbon_footprint') or {},
        'durability': payload.get('durability') or {},
        'repairability': payload.get('repairability') or {},
        'repair_instructions': payload.get('repair_instructions') or '',
        'maintenance_instructions': payload.get('maintenance_instructions') or '',
        'disassembly_instructions': payload.get('disassembly_instructions') or '',
        'end_of_life_instructions': payload.get('end_of_life_instructions') or '',
        'recycling_instructions': payload.get('recycling_instructions') or '',
        'conformity_documentation': payload.get('conformity_documentation') or [],
        'specific_fields': payload.get('specific_fields') or {},
        'operator': payload.get('operator') or {},
        'components': payload.get('components') or [],
        'json_ld': build_dpp_jsonld(payload, twin=twin),
    }
