import React, { useState, useEffect } from 'react';
import { Card, Form, Button, Row, Col, Alert, Tabs, Tab, Badge, ListGroup, Spinner } from 'react-bootstrap';
import { FaGoogle, FaMicrosoft, FaGithub, FaCheckCircle, FaTimesCircle } from 'react-icons/fa';
import { authService } from '../services/auth';
import { productsService } from '../services/products';

const Settings = () => {
    const user = authService.getStoredUser();

    // Password change state
    const [passwordData, setPasswordData] = useState({
        old_password: '',
        new_password: '',
        confirm_password: '',
    });
    const [passwordStatus, setPasswordStatus] = useState({ type: '', message: '' });
    const [passwordLoading, setPasswordLoading] = useState(false);

    // Email change state
    const [newEmail, setNewEmail] = useState('');
    const [emailStatus, setEmailStatus] = useState({ type: '', message: '' });
    const [emailLoading, setEmailLoading] = useState(false);
    const [emailAddresses, setEmailAddresses] = useState([]);

    // Social accounts state
    const [socialAccounts, setSocialAccounts] = useState([]);
    const [socialLoading, setSocialLoading] = useState(false);
    const [socialStatus, setSocialStatus] = useState({ type: '', message: '' });

    // Delete account state
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deletePassword, setDeletePassword] = useState('');
    const [deleteLoading, setDeleteLoading] = useState(false);

    // Appearance state
    const [isDarkMode, setIsDarkMode] = useState(localStorage.getItem('theme') === 'dark');

    // Data export state
    const [exportLoading, setExportLoading] = useState(false);
    const [exportStatus, setExportStatus] = useState({ type: '', message: '' });

    // API keys state
    const [apiKeys, setApiKeys] = useState([]);
    const [apiKeyLoading, setApiKeyLoading] = useState(false);
    const [newKeyName, setNewKeyName] = useState('');
    const [newKeyExpires, setNewKeyExpires] = useState(''); // jours, vide = jamais
    const [apiKeyStatus, setApiKeyStatus] = useState({ type: '', message: '' });
    const [createdKey, setCreatedKey] = useState(null); // clé brute affichée une seule fois

    // Economic operator (DPP) state
    const [operator, setOperator] = useState({
        company_registration: '', legal_name: '', operator_role: 'MANUFACTURER',
        eori_number: '', vat_number: '', contact_email: '', operator_phone: '', operator_website: '',
        operator_address_line1: '', operator_address_line2: '', operator_postal_code: '',
        operator_city: '', operator_country: '',
    });
    const [operatorStatus, setOperatorStatus] = useState({ type: '', message: '' });
    const [operatorLoading, setOperatorLoading] = useState(false);

    const toggleTheme = () => {
        const newTheme = !isDarkMode ? 'dark' : 'light';
        setIsDarkMode(!isDarkMode);
        localStorage.setItem('theme', newTheme);
        window.dispatchEvent(new Event('themeChange'));
    };

    // Load email addresses and social accounts
    useEffect(() => {
        loadEmailAddresses();
        loadSocialAccounts();
        loadOperatorProfile();
        loadApiKeys();
    }, []);

    const loadApiKeys = async () => {
        try {
            const data = await authService.getApiKeys();
            setApiKeys(data || []);
        } catch (err) {
            console.error('Failed to load API keys:', err);
        }
    };

    const handleCreateApiKey = async (e) => {
        e.preventDefault();
        if (!newKeyName.trim()) return;
        setApiKeyLoading(true);
        setApiKeyStatus({ type: '', message: '' });
        setCreatedKey(null);
        try {
            const days = newKeyExpires ? parseInt(newKeyExpires, 10) : null;
            const result = await authService.createApiKey(newKeyName.trim(), days);
            setCreatedKey(result);
            setApiKeyStatus({ type: 'success', message: 'Clé créée. Copiez-la maintenant, elle ne sera plus jamais affichée.' });
            setNewKeyName('');
            setNewKeyExpires('');
            loadApiKeys();
        } catch (err) {
            setApiKeyStatus({ type: 'danger', message: err.response?.data?.detail || 'Erreur lors de la création de la clé.' });
        } finally {
            setApiKeyLoading(false);
        }
    };

    const handleRevokeApiKey = async (keyId, name) => {
        if (!window.confirm(`Révoquer définitivement la clé « ${name} » ? Les applications qui l'utilisent perdront l'accès immédiatement.`)) {
            return;
        }
        try {
            await authService.revokeApiKey(keyId);
            setApiKeyStatus({ type: 'success', message: `Clé « ${name} » révoquée.` });
            loadApiKeys();
        } catch (err) {
            setApiKeyStatus({ type: 'danger', message: 'Erreur lors de la révocation.' });
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard?.writeText(text);
        setApiKeyStatus({ type: 'success', message: 'Clé copiée dans le presse-papiers.' });
    };

    const loadOperatorProfile = async () => {
        try {
            const u = await authService.getCurrentUser();
            setOperator((prev) => ({
                company_registration: u.company_registration || '',
                legal_name: u.legal_name || '',
                operator_role: u.operator_role || 'MANUFACTURER',
                eori_number: u.eori_number || '',
                vat_number: u.vat_number || '',
                contact_email: u.contact_email || '',
                operator_phone: u.operator_phone || '',
                operator_website: u.operator_website || '',
                operator_address_line1: u.operator_address_line1 || '',
                operator_address_line2: u.operator_address_line2 || '',
                operator_postal_code: u.operator_postal_code || '',
                operator_city: u.operator_city || '',
                operator_country: u.operator_country || '',
            }));
        } catch (err) {
            console.error('Failed to load operator profile:', err);
        }
    };

    const handleSaveOperator = async (e) => {
        e.preventDefault();
        setOperatorLoading(true);
        setOperatorStatus({ type: '', message: '' });
        try {
            await authService.updateProfile(operator);
            setOperatorStatus({ type: 'success', message: 'Profil opérateur enregistré. Il sera intégré aux prochains DPP générés.' });
        } catch (err) {
            setOperatorStatus({ type: 'danger', message: err.response?.data?.detail || 'Erreur lors de l\'enregistrement du profil opérateur.' });
        } finally {
            setOperatorLoading(false);
        }
    };

    const setOp = (key, value) => setOperator((prev) => ({ ...prev, [key]: value }));

    const loadEmailAddresses = async () => {
        try {
            const data = await authService.getEmailStatus();
            setEmailAddresses(data.emails || []);
        } catch (err) {
            console.error('Failed to load email addresses:', err);
        }
    };

    const loadSocialAccounts = async () => {
        try {
            const data = await authService.getSocialAccounts();
            setSocialAccounts(data || []);
        } catch (err) {
            console.error('Failed to load social accounts:', err);
        }
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        if (passwordData.new_password !== passwordData.confirm_password) {
            setPasswordStatus({ type: 'danger', message: 'Les nouveaux mots de passe ne correspondent pas' });
            return;
        }

        setPasswordLoading(true);
        setPasswordStatus({ type: '', message: '' });

        try {
            await authService.changePassword(
                passwordData.old_password,
                passwordData.new_password,
                passwordData.confirm_password
            );
            setPasswordStatus({ type: 'success', message: 'Mot de passe changé avec succès' });
            setPasswordData({ old_password: '', new_password: '', confirm_password: '' });
        } catch (err) {
            let errorMsg = 'Erreur lors du changement de mot de passe';
            const data = err.response?.data;

            if (data) {
                if (typeof data === 'string') {
                    errorMsg = data;
                } else if (data.error) {
                    errorMsg = data.error;
                } else if (data.non_field_errors) {
                    errorMsg = data.non_field_errors.join(' ');
                } else if (data.old_password) {
                    errorMsg = `Ancien mot de passe : ${data.old_password.join(' ')}`;
                } else if (data.new_password1) {
                    errorMsg = `Nouveau mot de passe : ${data.new_password1.join(' ')}`;
                } else {
                    // Combine other field errors
                    const errors = Object.entries(data)
                        .map(([key, val]) => `${key}: ${Array.isArray(val) ? val.join(' ') : val}`)
                        .join(' | ');
                    if (errors) errorMsg = errors;
                }
            }

            setPasswordStatus({ type: 'danger', message: errorMsg });
        } finally {
            setPasswordLoading(false);
        }
    };

    const handleEmailChange = async (e) => {
        e.preventDefault();
        setEmailLoading(true);
        setEmailStatus({ type: '', message: '' });

        try {
            const result = await authService.changeEmail(newEmail);
            setEmailStatus({ type: 'success', message: result.message });
            setNewEmail('');
            loadEmailAddresses();
        } catch (err) {
            setEmailStatus({ type: 'danger', message: err.response?.data?.error || 'Erreur lors du changement d\'email' });
        } finally {
            setEmailLoading(false);
        }
    };

    const handleResendVerification = async (email) => {
        try {
            const result = await authService.resendVerification(email);
            setEmailStatus({ type: 'success', message: result.message });
        } catch (err) {
            setEmailStatus({ type: 'danger', message: 'Erreur lors de l\'envoi de vérification' });
        }
    };

    const handleMakePrimary = async (email) => {
        try {
            const result = await authService.makePrimaryEmail(email);
            setEmailStatus({ type: 'success', message: result.message });
            loadEmailAddresses();
            // Refresh user data
            await authService.getCurrentUser();
        } catch (err) {
            setEmailStatus({ type: 'danger', message: err.response?.data?.error || 'Erreur' });
        }
    };

    const handleDisconnectSocial = async (accountId, provider) => {
        if (!window.confirm(`Voulez-vous vraiment déconnecter votre compte ${provider} ?`)) {
            return;
        }

        setSocialLoading(true);
        setSocialStatus({ type: '', message: '' });

        try {
            const result = await authService.disconnectSocialAccount(accountId);
            setSocialStatus({ type: 'success', message: result.message });
            loadSocialAccounts();
        } catch (err) {
            setSocialStatus({ type: 'danger', message: err.response?.data?.error || 'Erreur lors de la déconnexion' });
        } finally {
            setSocialLoading(false);
        }
    };

    const handleConnectSocial = (provider) => {
        authService.openSocialPopup(provider, () => {
            loadSocialAccounts();
            setSocialStatus({ type: 'success', message: `Compte ${provider} connecté avec succès` });
        });
    };

    const handleDeleteAccount = async (e) => {
        e.preventDefault();
        setDeleteLoading(true);
        try {
            await authService.deleteAccount(deletePassword);
            // Redirect will happen after logout in authService
            window.location.href = '/app/login?deleted=true';
        } catch (err) {
            alert(err.response?.data?.error || 'Erreur lors de la suppression du compte');
        } finally {
            setDeleteLoading(false);
        }
    };

    const getProviderIcon = (provider) => {
        switch (provider) {
            case 'google': return <FaGoogle className="text-danger" />;
            case 'microsoft': return <FaMicrosoft className="text-primary" />;
            case 'github': return <FaGithub />;
            default: return null;
        }
    };

    const isProviderConnected = (provider) => {
        return socialAccounts.some(acc => acc.provider === provider);
    };

    const handleExportZip = async () => {
        setExportLoading(true);
        setExportStatus({ type: '', message: '' });
        try {
            await productsService.exportAllDataZip();
            setExportStatus({ type: 'success', message: 'Export téléchargé avec succès !' });
        } catch (err) {
            setExportStatus({ type: 'danger', message: 'Erreur lors de l\'export des données.' });
        } finally {
            setExportLoading(false);
        }
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="mb-0">Paramètres du Compte</h1>
            </div>

            <Tabs defaultActiveKey="profile" id="settings-tabs" className="mb-3">
                {/* Profile Tab */}
                <Tab eventKey="profile" title="Profil">
                    <Card className="mb-3">
                        <Card.Header>Informations de l'Entreprise</Card.Header>
                        <Card.Body>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Nom de l'entreprise</Form.Label>
                                        <Form.Control type="text" value={user?.company_name || ''} readOnly disabled />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Email principal</Form.Label>
                                        <Form.Control type="email" value={user?.email || ''} readOnly disabled />
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Alert variant="info" className="mb-0 small">
                                Le nom d'entreprise et l'email principal sont vérifiés. Utilisez les onglets dédiés pour changer d'email.
                            </Alert>
                        </Card.Body>
                    </Card>

                    <Card border="primary">
                        <Card.Header className="d-flex align-items-center">
                            Opérateur économique responsable
                            <Badge bg="primary" className="ms-2">Obligatoire DPP / ESPR</Badge>
                        </Card.Header>
                        <Card.Body>
                            {operatorStatus.message && <Alert variant={operatorStatus.type}>{operatorStatus.message}</Alert>}
                            <Alert variant="light" className="small border">
                                Ces informations identifient l'opérateur économique responsable du produit (fabricant, importateur ou mandataire UE).
                                Elles sont <strong>gelées dans chaque Snapshot</strong> et intégrées au DPP généré (JSON-LD).
                            </Alert>
                            <Form onSubmit={handleSaveOperator}>
                                <h6 className="text-muted text-uppercase small fw-bold mb-2">Identité légale</h6>
                                <Row className="g-3 mb-4">
                                    <Col md={6}>
                                        <Form.Group className="mb-0">
                                            <Form.Label className="small mb-1">Raison sociale (opérateur)</Form.Label>
                                            <Form.Control size="sm" type="text" value={operator.legal_name}
                                                onChange={(e) => setOp('legal_name', e.target.value)}
                                                placeholder="Nom légal complet" />
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group className="mb-0">
                                            <Form.Label className="small mb-1">Rôle par défaut</Form.Label>
                                            <Form.Select size="sm" value={operator.operator_role} onChange={(e) => setOp('operator_role', e.target.value)}>
                                                <option value="MANUFACTURER">Fabricant</option>
                                                <option value="IMPORTER">Importateur</option>
                                                <option value="AUTHORISED_REP">Mandataire</option>
                                                <option value="DISTRIBUTOR">Distributeur</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group className="mb-0">
                                            <Form.Label className="small mb-1">SIREN/SIRET</Form.Label>
                                            <Form.Control size="sm" type="text" value={operator.company_registration}
                                                onChange={(e) => setOp('company_registration', e.target.value)} />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <h6 className="text-muted text-uppercase small fw-bold mb-2">Adresse (UE)</h6>
                                <Row className="g-3 mb-4">
                                    <Col md={8}>
                                        <Form.Group className="mb-0">
                                            <Form.Label className="small mb-1">Adresse (ligne 1)</Form.Label>
                                            <Form.Control size="sm" type="text" value={operator.operator_address_line1}
                                                onChange={(e) => setOp('operator_address_line1', e.target.value)} />
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group className="mb-0">
                                            <Form.Label className="small mb-1">Adresse (ligne 2)</Form.Label>
                                            <Form.Control size="sm" type="text" value={operator.operator_address_line2}
                                                onChange={(e) => setOp('operator_address_line2', e.target.value)} />
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group className="mb-0">
                                            <Form.Label className="small mb-1">Code postal</Form.Label>
                                            <Form.Control size="sm" type="text" value={operator.operator_postal_code}
                                                onChange={(e) => setOp('operator_postal_code', e.target.value)} />
                                        </Form.Group>
                                    </Col>
                                    <Col md={5}>
                                        <Form.Group className="mb-0">
                                            <Form.Label className="small mb-1">Ville</Form.Label>
                                            <Form.Control size="sm" type="text" value={operator.operator_city}
                                                onChange={(e) => setOp('operator_city', e.target.value)} />
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group className="mb-0">
                                            <Form.Label className="small mb-1">Pays</Form.Label>
                                            <Form.Control size="sm" type="text" value={operator.operator_country}
                                                onChange={(e) => setOp('operator_country', e.target.value)}
                                                placeholder="Ex: France" />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <h6 className="text-muted text-uppercase small fw-bold mb-2">Contact</h6>
                                <Row className="g-3 mb-4">
                                    <Col md={4}>
                                        <Form.Group className="mb-0">
                                            <Form.Label className="small mb-1">Email de contact</Form.Label>
                                            <Form.Control size="sm" type="email" value={operator.contact_email}
                                                onChange={(e) => setOp('contact_email', e.target.value)} />
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group className="mb-0">
                                            <Form.Label className="small mb-1">Téléphone</Form.Label>
                                            <Form.Control size="sm" type="text" value={operator.operator_phone}
                                                onChange={(e) => setOp('operator_phone', e.target.value)} />
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group className="mb-0">
                                            <Form.Label className="small mb-1">Site web</Form.Label>
                                            <Form.Control size="sm" type="url" value={operator.operator_website}
                                                onChange={(e) => setOp('operator_website', e.target.value)} />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <h6 className="text-muted text-uppercase small fw-bold mb-2">Identifiants réglementaires (douanes / fiscal)</h6>
                                <Row className="g-3 mb-4">
                                    <Col md={6}>
                                        <Form.Group className="mb-0">
                                            <Form.Label className="small mb-1">Numéro EORI (douanes)</Form.Label>
                                            <Form.Control size="sm" type="text" value={operator.eori_number}
                                                onChange={(e) => setOp('eori_number', e.target.value)} />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-0">
                                            <Form.Label className="small mb-1">Numéro de TVA intracom.</Form.Label>
                                            <Form.Control size="sm" type="text" value={operator.vat_number}
                                                onChange={(e) => setOp('vat_number', e.target.value)} />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <div className="border-top pt-3 text-end">
                                    <Button variant="primary" type="submit" disabled={operatorLoading}>
                                        {operatorLoading ? 'Enregistrement…' : 'Enregistrer le profil opérateur'}
                                    </Button>
                                </div>
                            </Form>
                        </Card.Body>
                    </Card>
                </Tab>

                {/* Email Management Tab */}
                <Tab eventKey="email" title="Gestion des Emails">
                    <Row>
                        <Col md={6}>
                            <Card className="mb-3">
                                <Card.Header>Emails Associés</Card.Header>
                                <Card.Body>
                                    {emailAddresses.length > 0 ? (
                                        <ListGroup variant="flush">
                                            {emailAddresses.map((ea, idx) => (
                                                <ListGroup.Item key={idx} className="d-flex justify-content-between align-items-center">
                                                    <div>
                                                        <div>
                                                            {ea.email}
                                                            {ea.primary && <Badge bg="primary" className="ms-2">Principal</Badge>}
                                                        </div>
                                                        <small className="text-muted">
                                                            {ea.verified ? (
                                                                <span className="text-success">
                                                                    <FaCheckCircle /> Vérifié
                                                                </span>
                                                            ) : (
                                                                <span className="text-warning">
                                                                    <FaTimesCircle /> Non vérifié
                                                                </span>
                                                            )}
                                                        </small>
                                                    </div>
                                                    <div>
                                                        {!ea.verified && (
                                                            <Button
                                                                size="sm"
                                                                variant="outline-primary"
                                                                onClick={() => handleResendVerification(ea.email)}
                                                            >
                                                                Renvoyer
                                                            </Button>
                                                        )}
                                                        {ea.verified && !ea.primary && (
                                                            <Button
                                                                size="sm"
                                                                variant="outline-success"
                                                                onClick={() => handleMakePrimary(ea.email)}
                                                            >
                                                                Définir principal
                                                            </Button>
                                                        )}
                                                    </div>
                                                </ListGroup.Item>
                                            ))}
                                        </ListGroup>
                                    ) : (
                                        <p className="text-muted">Aucun email trouvé</p>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col md={6}>
                            <Card>
                                <Card.Header>Ajouter un Nouvel Email</Card.Header>
                                <Card.Body>
                                    {emailStatus.message && <Alert variant={emailStatus.type}>{emailStatus.message}</Alert>}
                                    <Form onSubmit={handleEmailChange}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Nouvel email</Form.Label>
                                            <Form.Control
                                                type="email"
                                                required
                                                value={newEmail}
                                                onChange={(e) => setNewEmail(e.target.value)}
                                                placeholder="nouveau@exemple.com"
                                            />
                                            <Form.Text className="text-muted">
                                                Un email de vérification sera envoyé à cette adresse
                                            </Form.Text>
                                        </Form.Group>
                                        <Button variant="primary" type="submit" disabled={emailLoading}>
                                            {emailLoading ? 'Envoi...' : 'Ajouter l\'email'}
                                        </Button>
                                    </Form>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </Tab>

                {/* Password Tab */}
                <Tab eventKey="password" title="Mot de Passe">
                    <Card>
                        <Card.Header>Changer le Mot de Passe</Card.Header>
                        <Card.Body>
                            {passwordStatus.message && <Alert variant={passwordStatus.type}>{passwordStatus.message}</Alert>}
                            <Form onSubmit={handlePasswordChange}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Ancien mot de passe</Form.Label>
                                    <Form.Control
                                        type="password"
                                        required
                                        value={passwordData.old_password}
                                        onChange={(e) => setPasswordData({ ...passwordData, old_password: e.target.value })}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Nouveau mot de passe</Form.Label>
                                    <Form.Control
                                        type="password"
                                        required
                                        value={passwordData.new_password}
                                        onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Confirmer le nouveau mot de passe</Form.Label>
                                    <Form.Control
                                        type="password"
                                        required
                                        value={passwordData.confirm_password}
                                        onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })}
                                    />
                                </Form.Group>
                                <Button variant="primary" type="submit" disabled={passwordLoading}>
                                    {passwordLoading ? 'Changement...' : 'Changer le mot de passe'}
                                </Button>
                            </Form>
                        </Card.Body>
                    </Card>
                </Tab>

                {/* Social Accounts Tab */}
                <Tab eventKey="social" title="Comptes Associés">
                    <Card>
                        <Card.Header>Comptes Sociaux Connectés</Card.Header>
                        <Card.Body>
                            {socialStatus.message && <Alert variant={socialStatus.type}>{socialStatus.message}</Alert>}

                            <h5 className="mb-3">Comptes Connectés</h5>
                            {socialAccounts.length > 0 ? (
                                <ListGroup className="mb-4">
                                    {socialAccounts.map((account) => (
                                        <ListGroup.Item key={account.id} className="d-flex justify-content-between align-items-center">
                                            <div className="d-flex align-items-center gap-2">
                                                {getProviderIcon(account.provider)}
                                                <div>
                                                    <strong>{account.provider_name}</strong>
                                                    <br />
                                                    <small className="text-muted">
                                                        Connecté le {new Date(account.date_joined).toLocaleDateString()}
                                                    </small>
                                                </div>
                                            </div>
                                            <Button
                                                size="sm"
                                                variant="outline-danger"
                                                onClick={() => handleDisconnectSocial(account.id, account.provider_name)}
                                                disabled={socialLoading}
                                            >
                                                Déconnecter
                                            </Button>
                                        </ListGroup.Item>
                                    ))}
                                </ListGroup>
                            ) : (
                                <Alert variant="info" className="mb-4">
                                    Aucun compte social connecté
                                </Alert>
                            )}

                            <h5 className="mb-3">Connecter un Nouveau Compte</h5>
                            <div className="d-grid gap-2">
                                {!isProviderConnected('google') && (
                                    <Button
                                        variant="outline-danger"
                                        onClick={() => handleConnectSocial('google')}
                                        className="d-flex align-items-center justify-content-center gap-2"
                                    >
                                        <FaGoogle /> Connecter Google
                                    </Button>
                                )}
                                {!isProviderConnected('microsoft') && (
                                    <Button
                                        variant="outline-primary"
                                        onClick={() => handleConnectSocial('microsoft')}
                                        className="d-flex align-items-center justify-content-center gap-2"
                                    >
                                        <FaMicrosoft /> Connecter Microsoft
                                    </Button>
                                )}
                                {!isProviderConnected('github') && (
                                    <Button
                                        variant="outline-dark"
                                        onClick={() => handleConnectSocial('github')}
                                        className="d-flex align-items-center justify-content-center gap-2"
                                    >
                                        <FaGithub /> Connecter GitHub
                                    </Button>
                                )}
                            </div>
                        </Card.Body>
                    </Card>
                </Tab>

                {/* Social Accounts Tab */}
                <Tab eventKey="apparence" title="Apparence">
                    <Card>
                        <Card.Header>Personnalisation</Card.Header>
                        <Card.Body>
                            <h5 className="mb-3">Thème de l'interface</h5>
                            <p className="text-muted small">
                                Choisissez entre le mode clair et le mode sombre pour votre confort visuel.
                            </p>
                            <Form.Check
                                type="switch"
                                id="dark-mode-switch"
                                label={isDarkMode ? "Mode sombre activé" : "Mode sombre désactivé"}
                                checked={isDarkMode}
                                onChange={toggleTheme}
                                className="fs-5"
                            />
                            <div className="mt-4 p-3 bg-secondary-subtle rounded">
                                <p className="mb-0 small text-muted">
                                    <strong>Astuce :</strong> Le mode sombre réduit la fatigue oculaire dans les environnements peu éclairés.
                                </p>
                            </div>
                        </Card.Body>
                    </Card>
                </Tab>

                {/* Data Export Tab */}
                <Tab eventKey="data" title="Mes Données">
                    <Card>
                        <Card.Header>Exporter mes données</Card.Header>
                        <Card.Body>
                            {exportStatus.message && <Alert variant={exportStatus.type}>{exportStatus.message}</Alert>}

                            <h5 className="mb-3">Télécharger l'ensemble de mes données</h5>
                            <p className="text-muted small">
                                Exportez toutes vos données au format <strong>.zip</strong>. L'archive contient :
                            </p>
                            <ul className="text-muted small mb-4">
                                <li><strong>compte.json</strong> — Informations de votre entreprise</li>
                                <li><strong>composants.csv</strong> — Tous vos composants et matériaux</li>
                                <li><strong>produits.csv</strong> — L'intégralité de votre catalogue</li>
                                <li><strong>digital_twins.csv</strong> — Registre de vos Digital Twins</li>
                                <li><strong>liens_fournisseurs.csv</strong> — Historique des liens fournisseurs</li>
                            </ul>

                            <Button
                                variant="primary"
                                onClick={handleExportZip}
                                disabled={exportLoading}
                                className="d-flex align-items-center gap-2"
                            >
                                {exportLoading ? (
                                    <><Spinner size="sm" animation="border" /> Préparation de l'archive…</>
                                ) : (
                                    <><i className="fas fa-file-zipper"></i> Exporter toutes mes données (.zip)</>
                                )}
                            </Button>

                            <div className="mt-4 p-3 bg-secondary-subtle rounded">
                                <p className="mb-0 small text-muted">
                                    <strong>Droit à la portabilité :</strong> Conformément au RGPD, vous pouvez
                                    récupérer vos données dans un format structuré et lisible par machine.
                                    Les fichiers CSV sont compatibles avec Excel, Google Sheets, et tout tableur.
                                </p>
                            </div>
                        </Card.Body>
                    </Card>
                </Tab>

                {/* API Keys Tab */}
                <Tab eventKey="apikeys" title="Clés API">
                    <Card className="mb-3">
                        <Card.Header>Clés d'API — connecter une application externe</Card.Header>
                        <Card.Body>
                            <Alert variant="light" className="small border">
                                Utilisez une clé dans l'en-tête <code>Authorization: ApiKey &lt;clé&gt;</code>.
                                La clé brute n'est affichée <strong>qu'une seule fois</strong> à la création :
                                copiez-la immédiatement. Elle donne les mêmes droits que votre compte.
                            </Alert>

                            {apiKeyStatus.message && <Alert variant={apiKeyStatus.type}>{apiKeyStatus.message}</Alert>}

                            {createdKey && (
                                <Alert variant="warning">
                                    <strong>Nouvelle clé « {createdKey.name} » :</strong>
                                    <div className="d-flex align-items-center gap-2 mt-2">
                                        <code className="flex-grow-1 text-break user-select-all" style={{ wordBreak: 'break-all' }}>
                                            {createdKey.key}
                                        </code>
                                        <Button size="sm" variant="outline-dark" onClick={() => copyToClipboard(createdKey.key)}>
                                            Copier
                                        </Button>
                                    </div>
                                    <div className="small mt-1 text-muted">
                                        Préfixe : {createdKey.prefix}… — {createdKey.expires_at ? `expire le ${new Date(createdKey.expires_at).toLocaleString()}` : "n'expire jamais"}
                                    </div>
                                </Alert>
                            )}

                            <Form onSubmit={handleCreateApiKey} className="mb-4">
                                <Row className="g-2 align-items-end">
                                    <Col md={5}>
                                        <Form.Group className="mb-0">
                                            <Form.Label className="small mb-1">Nom de la clé</Form.Label>
                                            <Form.Control
                                                size="sm"
                                                type="text"
                                                required
                                                value={newKeyName}
                                                onChange={(e) => setNewKeyName(e.target.value)}
                                                placeholder="Ex : ERP production"
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group className="mb-0">
                                            <Form.Label className="small mb-1">Expiration (jours, vide = jamais)</Form.Label>
                                            <Form.Control
                                                size="sm"
                                                type="number"
                                                min="1"
                                                value={newKeyExpires}
                                                onChange={(e) => setNewKeyExpires(e.target.value)}
                                                placeholder="Jamais"
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Button size="sm" variant="primary" type="submit" disabled={apiKeyLoading || !newKeyName.trim()}>
                                            {apiKeyLoading ? 'Création…' : 'Générer une clé'}
                                        </Button>
                                    </Col>
                                </Row>
                            </Form>

                            <h6 className="text-muted text-uppercase small fw-bold mb-2">Clés existantes</h6>
                            {apiKeys.length > 0 ? (
                                <ListGroup variant="flush">
                                    {apiKeys.map((k) => (
                                        <ListGroup.Item key={k.id} className="d-flex justify-content-between align-items-center">
                                            <div>
                                                <div>
                                                    <strong>{k.name}</strong>{' '}
                                                    <code className="small">{k.prefix}…</code>{' '}
                                                    {k.is_active
                                                        ? <Badge bg="success">Active</Badge>
                                                        : <Badge bg="secondary">Révoquée</Badge>}
                                                </div>
                                                <small className="text-muted">
                                                    Créée le {new Date(k.created_at).toLocaleString()}
                                                    {' — '}{k.expires_at ? `expire le ${new Date(k.expires_at).toLocaleString()}` : 'n\'expire jamais'}
                                                    {k.last_used_at && ` — dernière utilisation le ${new Date(k.last_used_at).toLocaleString()}`}
                                                </small>
                                            </div>
                                            {k.is_active && (
                                                <Button
                                                    size="sm"
                                                    variant="outline-danger"
                                                    onClick={() => handleRevokeApiKey(k.id, k.name)}
                                                >
                                                    Révoquer
                                                </Button>
                                            )}
                                        </ListGroup.Item>
                                    ))}
                                </ListGroup>
                            ) : (
                                <p className="text-muted mb-0">Aucune clé d'API pour le moment.</p>
                            )}
                        </Card.Body>
                    </Card>
                </Tab>

                {/* Danger Zone Tab */}
                <Tab eventKey="danger" title="Suppression du compte">
                    <Card border="danger">
                        <Card.Header className="bg-danger text-white">Supprimer mon compte</Card.Header>
                        <Card.Body>
                            <Alert variant="warning">
                                <h5>Attention : Action Irréversible</h5>
                                <p>
                                    La suppression de votre compte anonymisera vos données personnelles.
                                    Vous ne pourrez plus vous connecter ni accéder à votre tableau de bord.
                                </p>
                                <hr />
                                <p className="mb-0">
                                    <strong>Note :</strong> Conformément aux régulations EU DPP, les Passeports Numériques de Produits
                                    et Digital Twins que vous avez générés <strong>resteront accessibles</strong> publiquement pour garantir
                                    la traçabilité des produits déjà sur le marché.
                                </p>
                            </Alert>

                            {!showDeleteConfirm ? (
                                <Button
                                    variant="outline-danger"
                                    onClick={() => setShowDeleteConfirm(true)}
                                >
                                    Supprimer mon compte...
                                </Button>
                            ) : (
                                <Form onSubmit={handleDeleteAccount}>
                                    <p className="text-danger">
                                        Voulez-vous vraiment continuer ? Cette action est définitive.
                                    </p>

                                    {user?.has_password && (
                                        <Form.Group className="mb-3">
                                            <Form.Label>Veuillez entrer votre mot de passe pour confirmer :</Form.Label>
                                            <Form.Control
                                                type="password"
                                                required
                                                value={deletePassword}
                                                onChange={(e) => setDeletePassword(e.target.value)}
                                                placeholder="Mot de passe actuel"
                                            />
                                        </Form.Group>
                                    )}

                                    <div className="d-flex gap-2">
                                        <Button
                                            variant="danger"
                                            type="submit"
                                            disabled={deleteLoading}
                                        >
                                            {deleteLoading ? 'Suppression...' : 'Confirmer la suppression définitive'}
                                        </Button>
                                        <Button
                                            variant="secondary"
                                            onClick={() => {
                                                setShowDeleteConfirm(false);
                                                setDeletePassword('');
                                            }}
                                            disabled={deleteLoading}
                                        >
                                            Annuler
                                        </Button>
                                    </div>
                                </Form>
                            )}
                        </Card.Body>
                    </Card>
                </Tab>
            </Tabs>
        </div>
    );
};

export default Settings;

