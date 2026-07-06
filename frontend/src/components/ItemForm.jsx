import React, { useState } from 'react';
import { Card, Form, Row, Col, Button } from 'react-bootstrap';
import TagSuggestionInput from './TagSuggestionInput';
import HelpTip from './HelpTip';
import DppComplianceFields from './DppComplianceFields';
import { EU_CERTIFICATION_SUGGESTIONS } from '../constants/regulatoryOptions';

/**
 * Formulaire UNIFIÉ pour un Item (produit OU composant).
 *
 * Le backend utilise un modèle unifié `Item` ; ce composant est donc la SEULE
 * source de vérité pour l'édition des champs d'un item, réutilisée dans :
 *  - la page produit (ProductForm),
 *  - la modale composant depuis la liste (ComponentList),
 *  - la modale composant depuis un produit (ProductForm).
 *
 * Différences produit/composant pilotées par `variant` :
 *  - libellés (« Nom commercial » vs « Désignation »),
 *  - le composant expose Fournisseur + Pays d'origine.
 * La gestion des sous-composants (recherche/ajout d'autres items) reste dans
 * ProductForm car elle est spécifique et fortement stateful.
 *
 * Composant CONTRÔLÉ et sans boutons : le parent gère formData/soumission.
 */
const ItemForm = ({ formData, setFormData, dppSchemas, variant = 'product', disabled = false, afterComposition = null }) => {
    const isProduct = variant === 'product';
    const [newMaterial, setNewMaterial] = useState('');
    const [newPercent, setNewPercent] = useState('');

    const setField = (key, value) => setFormData((prev) => ({ ...prev, [key]: value }));

    const addMaterial = () => {
        if (newMaterial && newPercent) {
            setFormData((prev) => ({
                ...prev,
                material_composition: { ...(prev.material_composition || {}), [newMaterial]: parseInt(newPercent, 10) },
            }));
            setNewMaterial('');
            setNewPercent('');
        }
    };
    const removeMaterial = (material) => {
        setFormData((prev) => {
            const updated = { ...(prev.material_composition || {}) };
            delete updated[material];
            return { ...prev, material_composition: updated };
        });
    };

    const addCertification = (certification) => {
        if (!certification || (formData.certifications || []).includes(certification)) return;
        setFormData((prev) => ({ ...prev, certifications: [...(prev.certifications || []), certification] }));
    };
    const removeCertification = (cert) => {
        setFormData((prev) => ({ ...prev, certifications: (prev.certifications || []).filter((c) => c !== cert) }));
    };

    const preventEnterSubmit = (e) => {
        if (e.key !== 'Enter') return;
        const tag = e.target?.tagName?.toLowerCase();
        if (tag !== 'textarea') e.preventDefault();
    };

    return (
        <div onKeyDownCapture={preventEnterSubmit}>
            <Card className="mb-3">
                <Card.Header className="py-2 fw-bold">
                    {isProduct ? 'Identification du modèle' : 'Identification de l\'élément'}
                </Card.Header>
                <Card.Body>
                    <Form.Group className="mb-2">
                        <Form.Label className="fw-medium">
                            {isProduct ? 'Nom commercial du produit *' : 'Désignation *'}
                        </Form.Label>
                        <Form.Control
                            type="text"
                            value={formData.name || ''}
                            onChange={(e) => setField('name', e.target.value)}
                            required
                            disabled={disabled}
                            placeholder={isProduct ? 'Ex: Vélo Électrique E-Flow' : 'Ex: Module de commande électronique v4'}
                        />
                    </Form.Group>

                    <Form.Group className="mb-4">
                        <Form.Label className="fw-medium">Description</Form.Label>
                        <Form.Control
                            as="textarea" rows={isProduct ? 3 : 2}
                            value={formData.description || ''}
                            onChange={(e) => setField('description', e.target.value)}
                            disabled={disabled}
                        />
                    </Form.Group>

                    <Row>
                        <Col md={6}>
                            <Form.Group className="mb-2">
                                <Form.Label className="fw-medium">GTIN / EAN{isProduct ? ' *' : ''}</Form.Label>
                                <Form.Control
                                    type="text" maxLength={14}
                                    value={formData.gtin || ''}
                                    onChange={(e) => setField('gtin', e.target.value)}
                                    disabled={disabled}
                                    placeholder="Code à 14 chiffres"
                                />
                                {isProduct && <Form.Text className="text-muted small">Unique et obligatoire pour la conformité finale.</Form.Text>}
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group className="mb-2">
                                <Form.Label className="fw-medium">N° Modèle</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.model_number || ''}
                                    onChange={(e) => setField('model_number', e.target.value)}
                                    disabled={disabled}
                                    placeholder="Ex: EF-2024-V1"
                                />
                            </Form.Group>
                        </Col>
                    </Row>

                    <Row>
                        <Col md={6}>
                            <Form.Group className="mb-2">
                                <Form.Label className="fw-medium d-flex align-items-center gap-1">
                                    <span>Fabricant{isProduct ? ' *' : ''}</span>
                                    <HelpTip
                                        title="Fabricant"
                                        content={"Nom du fabricant de cet élément.\n\nL'opérateur économique responsable (fabricant/importateur/mandataire, avec adresse UE) se renseigne une seule fois dans Réglages → Profil et s'applique à tous vos DPP."}
                                    />
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.manufacturer || ''}
                                    onChange={(e) => setField('manufacturer', e.target.value)}
                                    disabled={disabled}
                                    placeholder="Nom du fabricant"
                                />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group className="mb-2">
                                <Form.Label className="fw-medium">Marque</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.brand || ''}
                                    onChange={(e) => setField('brand', e.target.value)}
                                    disabled={disabled}
                                />
                            </Form.Group>
                        </Col>
                    </Row>

                    {!isProduct && (
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-2">
                                    <Form.Label className="fw-medium">Fournisseur</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.supplier || ''}
                                        onChange={(e) => setField('supplier', e.target.value)}
                                        disabled={disabled}
                                        placeholder="Nom du fournisseur (optionnel)"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-2">
                                    <Form.Label className="fw-medium">Pays d'origine</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.origin_country || ''}
                                        onChange={(e) => setField('origin_country', e.target.value)}
                                        disabled={disabled}
                                        placeholder="Ex: France"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    )}

                    <Form.Group className="mb-0">
                        <Form.Label className="fw-medium">Certifications</Form.Label>
                        <TagSuggestionInput
                            tags={formData.certifications || []}
                            suggestions={EU_CERTIFICATION_SUGGESTIONS}
                            onAdd={addCertification}
                            onRemove={removeCertification}
                            placeholder="Rechercher et ajouter une certification..."
                            disabled={disabled}
                        />
                    </Form.Group>
                </Card.Body>
            </Card>

            <Card className="mb-3">
                <Card.Header className="py-2 fw-bold">Composition matérielle</Card.Header>
                <Card.Body>
                    <Form.Group className="mb-0">
                        <Form.Label className="fw-medium">Matières (%)</Form.Label>
                        {Object.keys(formData.material_composition || {}).length > 0 && (
                            <div className="mb-2">
                                {Object.entries(formData.material_composition || {}).map(([mat, pct]) => (
                                    <span key={mat} className="selected-chip">
                                        {mat}: {pct}%
                                        {!disabled && (
                                            <span className="remove-btn" onClick={() => removeMaterial(mat)}>×</span>
                                        )}
                                    </span>
                                ))}
                            </div>
                        )}
                        {!disabled && (
                            <div className="d-flex gap-2">
                                <Form.Control
                                    type="text" placeholder="Matériau (ex: aluminium)"
                                    value={newMaterial} onChange={(e) => setNewMaterial(e.target.value)} size="sm"
                                />
                                <Form.Control
                                    type="number" placeholder="%" value={newPercent}
                                    onChange={(e) => setNewPercent(e.target.value)} size="sm"
                                    style={{ width: '80px' }} min={0} max={100}
                                />
                                <Button variant="outline-primary" size="sm" onClick={addMaterial} type="button">
                                    <i className="fas fa-plus"></i>
                                </Button>
                            </div>
                        )}
                    </Form.Group>
                </Card.Body>
            </Card>

            {afterComposition}

            <DppComplianceFields
                formData={formData}
                setFormData={setFormData}
                dppSchemas={dppSchemas}
                disabled={disabled}
                showOperatorRole={isProduct}
            />
        </div>
    );
};

export default ItemForm;
