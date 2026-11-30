import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Card, Alert, Badge, Table, Container, Row, Col } from 'react-bootstrap';
import { productsService } from '../services/products';

const PublicProductView = () => {
    const { id } = useParams();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        loadProductData();
    }, [id]);

    const loadProductData = async () => {
        try {
            const result = await productsService.getPublicTwin(id);
            setData(result);
        } catch (err) {
            setError(err.response?.data?.error || 'Ce passeport produit n\'est plus disponible ou l\'identifiant est incorrect.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '80vh' }}>
                <div className="text-center">
                    <div className="spinner-border text-primary mb-3" role="status"></div>
                    <p className="text-muted">Authentification du Passeport Numérique...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <Container className="mt-5">
                <Alert variant="warning" className="border-0 shadow-sm p-4">
                    <i className="fa-solid fa-triangle-exclamation me-2"></i>
                    {error}
                </Alert>
            </Container>
        );
    }

    if (!data) return null;

    // API v2 returns dpp_json (external storage) instead of product_data.
    const { dpp_json, serial_number, created_at } = data;
    const product_data = dpp_json?.snapshot_payload || dpp_json?.payload || dpp_json?.product_data || {};
    const raw_json = dpp_json || {};
    const creationDate = new Date(created_at);
    const manufacturingDate = dpp_json?.manufacturing_date ? new Date(dpp_json.manufacturing_date) : null;

    return (
        <Container className="py-5 animate-fade-in pb-5">
            <div className="text-center mb-5">
                <Badge bg="dark" className="px-3 py-2 mb-3 tracking-widest text-uppercase">
                    <i className="fas fa-shield-halved me-2"></i> Digital Product Passport
                </Badge>
                <h1 className="display-5 fw-bold">{product_data?.name || 'Produit'}</h1>
                <p className="lead text-muted">{product_data?.brand || '-'} &bull; {product_data?.category || '-'}</p>
            </div>

            <Row className="g-4">
                <Col lg={7}>
                    <Card className="border-0 shadow-sm mb-4 h-100 p-3">
                        <Card.Header className="border-0 bg-transparent py-3 d-flex justify-content-between align-items-center">
                            <h5 className="mb-0 fw-bold">Spécifications du Modèle</h5>
                            <i className="fas fa-info-circle text-muted"></i>
                        </Card.Header>
                        <Card.Body>
                            <Table borderless responsive className="mb-0">
                                <tbody>
                                    <tr className="border-bottom border-light">
                                        <th className="py-3 text-muted small text-uppercase" style={{ width: '40%' }}>GTIN (EAN/UPC)</th>
                                        <td className="py-3 fw-bold">{product_data?.gtin || '-'}</td>
                                    </tr>
                                    <tr className="border-bottom border-light">
                                        <th className="py-3 text-muted small text-uppercase">N° Modèle</th>
                                        <td className="py-3">{product_data?.model_number || product_data?.model || '-'}</td>
                                    </tr>
                                    <tr className="border-bottom border-light">
                                        <th className="py-3 text-muted small text-uppercase">Fabricant responsable</th>
                                        <td className="py-3">{product_data?.manufacturer || '-'}</td>
                                    </tr>
                                    <tr>
                                        <th className="py-3 text-muted small text-uppercase align-top">Description</th>
                                        <td className="py-3 text-muted">{product_data?.description || '-'}</td>
                                    </tr>
                                    <tr className="border-top border-light">
                                        <th className="py-3 text-muted small text-uppercase align-top">Composition produit</th>
                                        <td className="py-3">
                                            {product_data?.material_composition && Object.entries(product_data.material_composition).length > 0 ? (
                                                <div className="small">
                                                    {Object.entries(product_data.material_composition).map(([mat, pct]) => (
                                                        <div key={mat} className="d-flex justify-content-between" style={{ maxWidth: '220px' }}>
                                                            <span>{mat}</span>
                                                            <span className="fw-bold ms-2">{pct}%</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span className="text-muted">Non spécifiée</span>
                                            )}
                                        </td>
                                    </tr>
                                    <tr>
                                        <th className="py-3 text-muted small text-uppercase align-top">Certifications produit</th>
                                        <td className="py-3">
                                            {product_data?.certifications && product_data.certifications.length > 0 ? (
                                                <div className="d-flex flex-wrap gap-1">
                                                    {product_data.certifications.map(cert => (
                                                        <Badge key={cert} bg="info" style={{ fontSize: '0.7rem' }}>
                                                            {cert}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span className="text-muted">Non spécifiées</span>
                                            )}
                                        </td>
                                    </tr>
                                </tbody>
                            </Table>
                        </Card.Body>
                    </Card>
                </Col>

                <Col lg={5}>
                    <Card className="border-0 shadow-sm bg-primary text-light h-100 p-3">
                        <Card.Header className="bg-transparent border-0 py-3">
                            <h5 className="mb-0 fw-bold">Identité Digital Twin</h5>
                        </Card.Header>
                        <Card.Body>
                            <div className="mb-4">
                                <label className="small text-uppercase opacity-75 d-block mb-1">Numéro de Série Unique</label>
                                <div className="h3 fw-mono">{serial_number}</div>
                            </div>

                            <hr className="opacity-25" />

                            <div className="row mt-4">
                                <div className="col-6 border-end border-light border-opacity-25">
                                    <label className="small text-uppercase opacity-75 d-block mb-1">Date de production</label>
                                    <div className="fw-bold">{(manufacturingDate || creationDate).toLocaleDateString('fr-FR')}</div>
                                </div>
                                <div className="col-6 ps-4">
                                    <label className="small text-uppercase opacity-75 d-block mb-1">Heure locale</label>
                                    <div className="fw-bold">{creationDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</div>
                                </div>
                            </div>

                            <div className="mt-5 p-3 bg-white bg-opacity-10 rounded">
                                <small className="d-block mb-2">
                                    <i className="fas fa-fingerprint me-2"></i>
                                    Authenticité garantie sur la plateforme DPP
                                </small>
                                <div className="fw-bold" style={{ fontSize: '0.7rem' }}>UID: {data.id}</div>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            <Card className="mt-5 border-0 shadow-sm p-3">
                <Card.Header className="bg-transparent border-0 py-3">
                    <h5 className="mb-0 fw-bold">Composition & Matériaux</h5>
                </Card.Header>
                <Card.Body>
                    {product_data?.components && product_data.components.length > 0 ? (
                        <Table responsive hover className="mt-2">
                            <thead className="">
                                <tr>
                                    <th className="py-3">Désignation</th>
                                    <th className="py-3">Composition</th>
                                    <th className="py-3 text-center">Origine</th>
                                    <th className="py-3 text-end">Certifications</th>
                                </tr>
                            </thead>
                            <tbody>
                                {product_data.components.map((comp) => (
                                    <tr key={comp.id}>
                                        <td className="py-3">
                                            <div className="fw-bold">{comp.name}</div>
                                            <div className="small text-muted">
                                                {comp?.brand ? <span className="me-2"><strong>Marque:</strong> {comp.brand}</span> : null}
                                                {comp?.manufacturer ? <span className="me-2"><strong>Fabricant:</strong> {comp.manufacturer}</span> : null}
                                                {comp?.supplier ? <span><strong>Fournisseur:</strong> {comp.supplier}</span> : null}
                                                {(!comp?.brand && !comp?.manufacturer && !comp?.supplier) ? <span>-</span> : null}
                                            </div>
                                        </td>
                                        <td className="py-3">
                                            <div className="small">
                                                {comp.material_composition && Object.entries(comp.material_composition).length > 0 ? (
                                                    Object.entries(comp.material_composition).map(([mat, pct]) => (
                                                        <div key={mat} className="d-flex justify-content-between" style={{ maxWidth: '150px' }}>
                                                            <span>{mat}</span>
                                                            <span className="fw-bold ms-2">{pct}%</span>
                                                        </div>
                                                    ))
                                                ) : <span className="text-muted italic">Non spécifiée</span>}
                                            </div>
                                        </td>
                                        <td className="py-3 text-center align-middle">
                                            <Badge bg="light">{comp?.origin_country || 'NC'}</Badge>
                                        </td>
                                        <td className="py-3 text-end align-middle">
                                            {comp?.certifications && comp.certifications.length > 0 ? (
                                                <div className="d-flex flex-wrap justify-content-end gap-1">
                                                    {comp.certifications.map(cert => (
                                                        <Badge key={cert} bg="info" style={{ fontSize: '0.7rem' }}>
                                                            {cert}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            ) : (
                                                <Badge bg="success" style={{ fontSize: '0.7rem' }}>
                                                    CONFORME
                                                </Badge>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    ) : (
                        <p className="text-center py-4 text-muted italic">Aucun détail de composant rendu public pour ce modèle.</p>
                    )}
                </Card.Body>
            </Card>

            {/* Opérateur économique responsable */}
            {product_data.operator && (product_data.operator.legal_name || product_data.operator.city || product_data.operator.country) && (
                <Card className="mt-5 border-0 shadow-sm p-3">
                    <Card.Header className="bg-transparent border-0 py-3">
                        <h5 className="mb-0 fw-bold">Opérateur économique responsable</h5>
                    </Card.Header>
                    <Card.Body>
                        <Row>
                            <Col md={6}>
                                <div className="fw-bold">{product_data.operator.legal_name}</div>
                                {product_data.operator.role && <div className="small text-muted">{product_data.operator.role}</div>}
                                <div className="small mt-2">
                                    {product_data.operator.address_line1}{product_data.operator.address_line1 && <br />}
                                    {[product_data.operator.postal_code, product_data.operator.city].filter(Boolean).join(' ')}
                                    {product_data.operator.country && <> &bull; {product_data.operator.country}</>}
                                </div>
                            </Col>
                            <Col md={6} className="small">
                                {product_data.operator.email && <div>Email : {product_data.operator.email}</div>}
                                {product_data.operator.phone && <div>Tél. : {product_data.operator.phone}</div>}
                                {product_data.operator.eori_number && <div>EORI : {product_data.operator.eori_number}</div>}
                                {product_data.operator.vat_number && <div>TVA : {product_data.operator.vat_number}</div>}
                                {product_data.operator.registration && <div>SIREN/SIRET : {product_data.operator.registration}</div>}
                            </Col>
                        </Row>
                    </Card.Body>
                </Card>
            )}

            {/* Cycle de vie, durabilité & réparabilité */}
            {(product_data.repairability?.score || product_data.durability?.expected_lifetime || product_data.carbon_footprint?.value
                || (product_data.recycled_content && Object.keys(product_data.recycled_content).length > 0)
                || product_data.maintenance_instructions || product_data.repair_instructions
                || product_data.end_of_life_instructions || product_data.recycling_instructions || product_data.disassembly_instructions) && (
                <Card className="mt-5 border-0 shadow-sm p-3">
                    <Card.Header className="bg-transparent border-0 py-3">
                        <h5 className="mb-0 fw-bold">Durabilité, réparabilité & fin de vie</h5>
                    </Card.Header>
                    <Card.Body>
                        <Row className="mb-2">
                            {product_data.repairability?.score && (
                                <Col md={3}><div className="small text-uppercase text-muted">Réparabilité</div><div className="fw-bold">{product_data.repairability.score}</div></Col>
                            )}
                            {product_data.durability?.expected_lifetime && (
                                <Col md={3}><div className="small text-uppercase text-muted">Durée de vie</div><div className="fw-bold">{product_data.durability.expected_lifetime} {product_data.durability.unit}</div></Col>
                            )}
                            {product_data.carbon_footprint?.value && (
                                <Col md={3}><div className="small text-uppercase text-muted">Empreinte carbone</div><div className="fw-bold">{product_data.carbon_footprint.value} {product_data.carbon_footprint.unit}</div></Col>
                            )}
                            {product_data.recycled_content?.overall != null && (
                                <Col md={3}><div className="small text-uppercase text-muted">Contenu recyclé</div><div className="fw-bold">{product_data.recycled_content.overall}%</div></Col>
                            )}
                        </Row>
                        {product_data.maintenance_instructions && <p className="mb-2"><strong>Entretien :</strong> {product_data.maintenance_instructions}</p>}
                        {product_data.repair_instructions && <p className="mb-2"><strong>Réparation :</strong> {product_data.repair_instructions}</p>}
                        {product_data.disassembly_instructions && <p className="mb-2"><strong>Démontage :</strong> {product_data.disassembly_instructions}</p>}
                        {product_data.end_of_life_instructions && <p className="mb-2"><strong>Fin de vie :</strong> {product_data.end_of_life_instructions}</p>}
                        {product_data.recycling_instructions && <p className="mb-0"><strong>Recyclage :</strong> {product_data.recycling_instructions}</p>}
                    </Card.Body>
                </Card>
            )}

            {/* Substances préoccupantes */}
            {product_data.substances_of_concern && product_data.substances_of_concern.length > 0 && (
                <Card className="mt-5 border-0 shadow-sm p-3">
                    <Card.Header className="bg-transparent border-0 py-3">
                        <h5 className="mb-0 fw-bold">Substances préoccupantes</h5>
                    </Card.Header>
                    <Card.Body>
                        <Table responsive className="mb-0">
                            <thead><tr><th>Nom</th><th>N° CAS</th><th>Concentration</th><th>Localisation</th></tr></thead>
                            <tbody>
                                {product_data.substances_of_concern.map((s, idx) => (
                                    <tr key={idx}><td>{s.name}</td><td>{s.cas_number || '-'}</td><td>{s.concentration || '-'}</td><td>{s.location || '-'}</td></tr>
                                ))}
                            </tbody>
                        </Table>
                    </Card.Body>
                </Card>
            )}

            {/* Données spécifiques au secteur */}
            {product_data.specific_fields && Object.keys(product_data.specific_fields).length > 0 && (
                <Card className="mt-5 border-0 shadow-sm p-3">
                    <Card.Header className="bg-transparent border-0 py-3 d-flex align-items-center">
                        <h5 className="mb-0 fw-bold">Données sectorielles</h5>
                        {product_data.dpp_category && <Badge bg="secondary" className="ms-3">{product_data.dpp_category}</Badge>}
                    </Card.Header>
                    <Card.Body>
                        <Table responsive className="mb-0">
                            <tbody>
                                {Object.entries(product_data.specific_fields).map(([k, v]) => (
                                    <tr key={k}><th className="text-muted small text-uppercase" style={{ width: '40%' }}>{k}</th><td>{String(v)}</td></tr>
                                ))}
                            </tbody>
                        </Table>
                    </Card.Body>
                </Card>
            )}

            {/* Documentation de conformité */}
            {product_data.conformity_documentation && product_data.conformity_documentation.length > 0 && (
                <Card className="mt-5 border-0 shadow-sm p-3">
                    <Card.Header className="bg-transparent border-0 py-3">
                        <h5 className="mb-0 fw-bold">Documentation de conformité</h5>
                    </Card.Header>
                    <Card.Body>
                        <ul className="mb-0">
                            {product_data.conformity_documentation.map((d, idx) => (
                                <li key={idx}>
                                    <strong>{d.type || 'Document'}</strong>
                                    {d.identifier && <> — {d.identifier}</>}
                                    {d.url && <> — <a href={d.url} target="_blank" rel="noopener noreferrer">consulter</a></>}
                                </li>
                            ))}
                        </ul>
                    </Card.Body>
                </Card>
            )}

            <Card className="mt-5 border-0 shadow-sm">
                <Card.Header className="bg-transparent border-0 py-3 d-flex align-items-center">
                    <h5 className="mb-0 fw-bold">Données Structurées JSON-LD</h5>
                    <Badge bg="success" className="ms-3">Format Européen</Badge>
                </Card.Header>
                <Card.Body>
                    <p className="small text-muted mb-3">Ces données sont lisibles par les systèmes automatisés pour assurer l'interopérabilité au sein du marché unique européen.</p>
                    <pre className="p-4 bg-dark text-success rounded shadow-inner" style={{ fontSize: '0.8rem', maxHeight: '300px', overflowY: 'auto' }}>
                        {JSON.stringify(raw_json, null, 2)}
                    </pre>
                </Card.Body>
            </Card>
        </Container>
    );
};

export default PublicProductView;
