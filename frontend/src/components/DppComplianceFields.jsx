import React, { useState } from 'react';
import { Form, Row, Col, Button, Table, Badge } from 'react-bootstrap';
import { DPP_CATEGORY_OPTIONS } from '../constants/regulatoryOptions';
import HelpTip from './HelpTip';
import CollapsibleCard from './CollapsibleCard';

/**
 * Champs réglementaires DPP (ESPR), regroupés en sections repliables :
 * catégorie sectorielle, champs spécifiques (dynamiques), cycle de vie/durabilité,
 * substances préoccupantes, documentation de conformité.
 *
 * Toutes les valeurs sont écrites dans `formData` (envoyé tel quel à l'API).
 */
const DATA_CARRIERS = [
    { value: 'QR', label: 'QR code' },
    { value: 'DATAMATRIX', label: 'Data Matrix' },
    { value: 'NFC', label: 'NFC' },
    { value: 'RFID', label: 'RFID' },
];

const DppComplianceFields = ({ formData, setFormData, dppSchemas, disabled = false, showOperatorRole = false }) => {
    const categories = dppSchemas?.categories || DPP_CATEGORY_OPTIONS;
    const category = formData.dpp_category || 'GENERIC';
    const sectorFields = (dppSchemas?.sector_fields && dppSchemas.sector_fields[category]) || [];

    const [subDraft, setSubDraft] = useState({ name: '', cas_number: '', concentration: '', location: '' });
    const [docDraft, setDocDraft] = useState({ type: '', identifier: '', url: '' });

    const setField = (key, value) => setFormData((prev) => ({ ...prev, [key]: value }));
    const setJson = (key, subkey, value) =>
        setFormData((prev) => ({ ...prev, [key]: { ...(prev[key] || {}), [subkey]: value } }));
    const setSpecific = (fieldKey, value) =>
        setFormData((prev) => ({ ...prev, specific_fields: { ...(prev.specific_fields || {}), [fieldKey]: value } }));

    const addSubstance = () => {
        if (!subDraft.name) return;
        setField('substances_of_concern', [...(formData.substances_of_concern || []), subDraft]);
        setSubDraft({ name: '', cas_number: '', concentration: '', location: '' });
    };
    const removeSubstance = (idx) =>
        setField('substances_of_concern', (formData.substances_of_concern || []).filter((_, i) => i !== idx));

    const addDoc = () => {
        if (!docDraft.type && !docDraft.identifier && !docDraft.url) return;
        setField('conformity_documentation', [...(formData.conformity_documentation || []), docDraft]);
        setDocDraft({ type: '', identifier: '', url: '' });
    };
    const removeDoc = (idx) =>
        setField('conformity_documentation', (formData.conformity_documentation || []).filter((_, i) => i !== idx));

    const renderSectorField = (f) => {
        const val = (formData.specific_fields || {})[f.key] ?? '';
        const label = (
            <Form.Label className="fw-medium small d-flex align-items-center gap-1 mb-1">
                <span>
                    {f.label} {f.required && <span className="text-danger">*</span>}
                    {f.unit && <span className="text-muted ms-1">({f.unit})</span>}
                </span>
                {f.help && <HelpTip title={f.label} content={f.help} />}
            </Form.Label>
        );
        if (f.type === 'textarea') {
            return (
                <Form.Group className="mb-2" key={f.key}>
                    {label}
                    <Form.Control as="textarea" rows={2} size="sm" value={val} disabled={disabled}
                        onChange={(e) => setSpecific(f.key, e.target.value)} />
                </Form.Group>
            );
        }
        if (f.type === 'select') {
            return (
                <Form.Group className="mb-2" key={f.key}>
                    {label}
                    <Form.Select size="sm" value={val} disabled={disabled} onChange={(e) => setSpecific(f.key, e.target.value)}>
                        <option value="">—</option>
                        {(f.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
                    </Form.Select>
                </Form.Group>
            );
        }
        if (f.type === 'boolean') {
            return (
                <Form.Group className="mb-2" key={f.key}>
                    <Form.Check type="switch" label={f.label} checked={!!val} disabled={disabled}
                        onChange={(e) => setSpecific(f.key, e.target.checked)} />
                </Form.Group>
            );
        }
        const inputType = (f.type === 'number' || f.type === 'percentage') ? 'number' : (f.type === 'url' ? 'url' : (f.type === 'date' ? 'date' : 'text'));
        return (
            <Form.Group className="mb-2" key={f.key}>
                {label}
                <Form.Control type={inputType} size="sm" value={val} disabled={disabled}
                    onChange={(e) => setSpecific(f.key, e.target.value)} />
            </Form.Group>
        );
    };

    const cf = formData.carbon_footprint || {};
    const dur = formData.durability || {};
    const rep = formData.repairability || {};
    const rec = formData.recycled_content || {};

    return (
        <>
            <CollapsibleCard
                title="Conformité DPP — Catégorie & support"
                badge={<Badge bg="info">ESPR</Badge>}
                defaultOpen
            >
                <Row className="g-3">
                    <Col md={6}>
                        <Form.Group className="mb-0">
                            <Form.Label className="fw-medium small mb-1">Catégorie DPP (secteur) *</Form.Label>
                            <Form.Select size="sm" value={category} disabled={disabled}
                                onChange={(e) => setField('dpp_category', e.target.value)}>
                                {categories.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
                            </Form.Select>
                            <Form.Text className="text-muted small">Détermine les champs spécifiques exigés par le règlement.</Form.Text>
                        </Form.Group>
                    </Col>
                    <Col md={3}>
                        <Form.Group className="mb-0">
                            <Form.Label className="fw-medium small mb-1">Support de données</Form.Label>
                            <Form.Select size="sm" value={formData.data_carrier_type || 'QR'} disabled={disabled}
                                onChange={(e) => setField('data_carrier_type', e.target.value)}>
                                {DATA_CARRIERS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                            </Form.Select>
                        </Form.Group>
                    </Col>
                    <Col md={3}>
                        <Form.Group className="mb-0">
                            <Form.Label className="fw-medium small mb-1">Code marchandise</Form.Label>
                            <Form.Control size="sm" type="text" value={formData.commodity_code || ''} disabled={disabled}
                                placeholder="HS/TARIC" onChange={(e) => setField('commodity_code', e.target.value)} />
                        </Form.Group>
                    </Col>
                    {showOperatorRole && (
                        <Col md={6}>
                            <Form.Group className="mb-0">
                                <Form.Label className="fw-medium small mb-1 d-flex align-items-center gap-1">
                                    <span>Rôle de l'opérateur pour ce produit</span>
                                    <HelpTip
                                        title="Rôle de l'opérateur"
                                        content={"Rôle de votre entreprise vis-à-vis de CE produit (fabricant, importateur, mandataire, distributeur).\n\nLaissez « rôle par défaut du compte » si c'est le même que celui défini dans Réglages → Profil. L'identité (adresse, EORI…) reste celle du compte."}
                                    />
                                </Form.Label>
                                <Form.Select size="sm" value={formData.operator_role || ''} disabled={disabled}
                                    onChange={(e) => setField('operator_role', e.target.value)}>
                                    <option value="">(rôle par défaut du compte)</option>
                                    <option value="MANUFACTURER">Fabricant</option>
                                    <option value="IMPORTER">Importateur</option>
                                    <option value="AUTHORISED_REP">Mandataire</option>
                                    <option value="DISTRIBUTOR">Distributeur</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>
                    )}
                </Row>
            </CollapsibleCard>

            {sectorFields.length > 0 && (
                <CollapsibleCard
                    title={`Champs spécifiques — ${categories.find((c) => c.code === category)?.label || category}`}
                    defaultOpen
                >
                    <Row className="g-2">
                        {sectorFields.map((f) => (
                            <Col md={f.type === 'textarea' ? 12 : 6} key={f.key}>{renderSectorField(f)}</Col>
                        ))}
                    </Row>
                </CollapsibleCard>
            )}

            <CollapsibleCard title="Cycle de vie, durabilité & réparabilité" defaultOpen={false}>
                <Row className="g-3">
                    <Col md={3}>
                        <Form.Label className="fw-medium small mb-1">Empreinte carbone</Form.Label>
                        <div className="d-flex gap-1">
                            <Form.Control size="sm" type="number" placeholder="Valeur" value={cf.value ?? ''} disabled={disabled}
                                onChange={(e) => setJson('carbon_footprint', 'value', e.target.value)} />
                            <Form.Control size="sm" type="text" placeholder="Unité" style={{ maxWidth: 90 }} value={cf.unit ?? ''} disabled={disabled}
                                onChange={(e) => setJson('carbon_footprint', 'unit', e.target.value)} />
                        </div>
                    </Col>
                    <Col md={3}>
                        <Form.Label className="fw-medium small mb-1">Durée de vie</Form.Label>
                        <div className="d-flex gap-1">
                            <Form.Control size="sm" type="number" placeholder="Valeur" value={dur.expected_lifetime ?? ''} disabled={disabled}
                                onChange={(e) => setJson('durability', 'expected_lifetime', e.target.value)} />
                            <Form.Control size="sm" type="text" placeholder="Unité" style={{ maxWidth: 90 }} value={dur.unit ?? ''} disabled={disabled}
                                onChange={(e) => setJson('durability', 'unit', e.target.value)} />
                        </div>
                    </Col>
                    <Col md={3}>
                        <Form.Label className="fw-medium small mb-1">Garantie</Form.Label>
                        <Form.Control size="sm" type="text" value={dur.warranty ?? ''} disabled={disabled}
                            placeholder="Ex: 2 ans" onChange={(e) => setJson('durability', 'warranty', e.target.value)} />
                    </Col>
                    <Col md={3}>
                        <Form.Label className="fw-medium small mb-1">Contenu recyclé global (%)</Form.Label>
                        <Form.Control size="sm" type="number" min={0} max={100} value={rec.overall ?? ''} disabled={disabled}
                            onChange={(e) => setJson('recycled_content', 'overall', e.target.value)} />
                    </Col>
                    <Col md={4}>
                        <Form.Label className="fw-medium small mb-1">Indice réparabilité</Form.Label>
                        <Form.Control size="sm" type="text" value={rep.score ?? ''} disabled={disabled}
                            placeholder="Ex: 8,2/10" onChange={(e) => setJson('repairability', 'score', e.target.value)} />
                    </Col>
                    <Col md={8}>
                        <Form.Label className="fw-medium small mb-1">Pièces détachées (disponibilité)</Form.Label>
                        <Form.Control size="sm" type="text" value={rep.spare_parts_availability ?? ''} disabled={disabled}
                            placeholder="Ex: disponibles 10 ans" onChange={(e) => setJson('repairability', 'spare_parts_availability', e.target.value)} />
                    </Col>
                </Row>

                <hr className="my-3" />
                <div className="text-muted text-uppercase small fw-bold mb-2">Instructions</div>
                <Row className="g-3">
                    <Col md={6}>
                        <Form.Label className="fw-medium small mb-1">Entretien</Form.Label>
                        <Form.Control as="textarea" rows={2} size="sm" value={formData.maintenance_instructions || ''} disabled={disabled}
                            onChange={(e) => setField('maintenance_instructions', e.target.value)} />
                    </Col>
                    <Col md={6}>
                        <Form.Label className="fw-medium small mb-1">Réparation</Form.Label>
                        <Form.Control as="textarea" rows={2} size="sm" value={formData.repair_instructions || ''} disabled={disabled}
                            onChange={(e) => setField('repair_instructions', e.target.value)} />
                    </Col>
                    <Col md={6}>
                        <Form.Label className="fw-medium small mb-1">Démontage</Form.Label>
                        <Form.Control as="textarea" rows={2} size="sm" value={formData.disassembly_instructions || ''} disabled={disabled}
                            onChange={(e) => setField('disassembly_instructions', e.target.value)} />
                    </Col>
                    <Col md={6}>
                        <Form.Label className="fw-medium small mb-1">Fin de vie</Form.Label>
                        <Form.Control as="textarea" rows={2} size="sm" value={formData.end_of_life_instructions || ''} disabled={disabled}
                            onChange={(e) => setField('end_of_life_instructions', e.target.value)} />
                    </Col>
                    <Col md={12}>
                        <Form.Label className="fw-medium small mb-1">Recyclage / tri</Form.Label>
                        <Form.Control as="textarea" rows={2} size="sm" value={formData.recycling_instructions || ''} disabled={disabled}
                            onChange={(e) => setField('recycling_instructions', e.target.value)} />
                    </Col>
                </Row>
            </CollapsibleCard>

            <CollapsibleCard
                title="Substances préoccupantes (SVHC / CLP / POP)"
                badge={(formData.substances_of_concern || []).length > 0 ? <Badge bg="secondary">{formData.substances_of_concern.length}</Badge> : null}
                defaultOpen={false}
            >
                {(formData.substances_of_concern || []).length > 0 && (
                    <Table size="sm" responsive className="mb-3">
                        <thead>
                            <tr><th>Nom</th><th>CAS</th><th>Concentration</th><th>Localisation</th><th></th></tr>
                        </thead>
                        <tbody>
                            {(formData.substances_of_concern || []).map((s, idx) => (
                                <tr key={idx}>
                                    <td>{s.name}</td><td>{s.cas_number}</td><td>{s.concentration}</td><td>{s.location}</td>
                                    <td className="text-end">
                                        {!disabled && (
                                            <Button variant="link" size="sm" className="text-danger p-0" onClick={() => removeSubstance(idx)}>
                                                <i className="fas fa-xmark"></i>
                                            </Button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                )}
                {!disabled && (
                    <Row className="g-2 align-items-end">
                        <Col md={3}><Form.Control size="sm" placeholder="Nom *" value={subDraft.name} onChange={(e) => setSubDraft({ ...subDraft, name: e.target.value })} /></Col>
                        <Col md={2}><Form.Control size="sm" placeholder="N° CAS" value={subDraft.cas_number} onChange={(e) => setSubDraft({ ...subDraft, cas_number: e.target.value })} /></Col>
                        <Col md={3}><Form.Control size="sm" placeholder="Concentration" value={subDraft.concentration} onChange={(e) => setSubDraft({ ...subDraft, concentration: e.target.value })} /></Col>
                        <Col md={3}><Form.Control size="sm" placeholder="Localisation" value={subDraft.location} onChange={(e) => setSubDraft({ ...subDraft, location: e.target.value })} /></Col>
                        <Col md={1}><Button variant="outline-primary" size="sm" onClick={addSubstance} type="button"><i className="fas fa-plus"></i></Button></Col>
                    </Row>
                )}
            </CollapsibleCard>

            <CollapsibleCard
                title="Documentation de conformité"
                badge={(formData.conformity_documentation || []).length > 0 ? <Badge bg="secondary">{formData.conformity_documentation.length}</Badge> : null}
                defaultOpen={false}
            >
                {(formData.conformity_documentation || []).length > 0 && (
                    <Table size="sm" responsive className="mb-3">
                        <thead><tr><th>Type</th><th>Identifiant</th><th>URL</th><th></th></tr></thead>
                        <tbody>
                            {(formData.conformity_documentation || []).map((d, idx) => (
                                <tr key={idx}>
                                    <td>{d.type}</td><td>{d.identifier}</td>
                                    <td className="text-truncate" style={{ maxWidth: 220 }}>{d.url}</td>
                                    <td className="text-end">
                                        {!disabled && (
                                            <Button variant="link" size="sm" className="text-danger p-0" onClick={() => removeDoc(idx)}>
                                                <i className="fas fa-xmark"></i>
                                            </Button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                )}
                {!disabled && (
                    <Row className="g-2 align-items-end">
                        <Col md={3}><Form.Control size="sm" placeholder="Type (ex: Déclaration UE)" value={docDraft.type} onChange={(e) => setDocDraft({ ...docDraft, type: e.target.value })} /></Col>
                        <Col md={3}><Form.Control size="sm" placeholder="Identifiant / n°" value={docDraft.identifier} onChange={(e) => setDocDraft({ ...docDraft, identifier: e.target.value })} /></Col>
                        <Col md={5}><Form.Control size="sm" placeholder="URL" value={docDraft.url} onChange={(e) => setDocDraft({ ...docDraft, url: e.target.value })} /></Col>
                        <Col md={1}><Button variant="outline-primary" size="sm" onClick={addDoc} type="button"><i className="fas fa-plus"></i></Button></Col>
                    </Row>
                )}
            </CollapsibleCard>
        </>
    );
};

export default DppComplianceFields;
