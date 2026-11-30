import React, { useState, useEffect } from 'react';
import { Button, Badge, Spinner, Modal, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { productsService } from '../services/products';
import ListTable from '../components/ListTable';
import CsvModal from '../components/CsvModal';
import PageToolbar from '../components/PageToolbar';

const ProductList = () => {
    const navigate = useNavigate();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showArchived, setShowArchived] = useState(false);
    const [showCsvModal, setShowCsvModal] = useState(false);

    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteError, setDeleteError] = useState('');

    const [createSnapTarget, setCreateSnapTarget] = useState(null);
    const [showCreateSnapModal, setShowCreateSnapModal] = useState(false);
    const [createSnapLoading, setCreateSnapLoading] = useState(false);

    useEffect(() => {
        loadProducts();
    }, []);

    const loadProducts = async () => {
        // Only show full page spinner on initial load
        if (products.length === 0) setLoading(true);
        try {
            const data = await productsService.getProducts();
            setProducts(Array.isArray(data) ? data : data.results || []);
        } catch (err) {
            console.error('Erreur lors du chargement des produits', err);
        } finally {
            setLoading(false);
        }
    };

    const openDeleteModal = (product) => {
        setDeleteTarget(product);
        setDeleteError('');
        setShowDeleteModal(true);
    };

    const openCreateSnapshotModal = (product) => {
        setCreateSnapTarget(product);
        setShowCreateSnapModal(true);
    };

    const confirmCreateSnapshot = async () => {
        if (!createSnapTarget) return;
        setCreateSnapLoading(true);
        try {
            await productsService.createSnapshot({ main_product: createSnapTarget.id });
            setShowCreateSnapModal(false);
            setCreateSnapTarget(null);
            loadProducts();
        } catch {
            // keep it simple here; versioning page will show details
            alert('Impossible de créer un Snapshot pour ce produit.');
        } finally {
            setCreateSnapLoading(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            await productsService.deleteProduct(deleteTarget.id);
            setShowDeleteModal(false);
            setDeleteTarget(null);
            loadProducts();
        } catch (err) {
            setDeleteError(err.response?.data?.[0] || err.response?.data?.detail || 'Erreur lors de la suppression');
        }
    };

    const handleArchive = async (id, unarchive = false) => {
        const actionName = unarchive ? 'désarchiver' : 'archiver';
        if (window.confirm(`Voulez-vous vraiment ${actionName} ce produit ?`)) {
            try {
                if (unarchive) {
                    await productsService.unarchiveProduct(id);
                } else {
                    await productsService.archiveProduct(id);
                }
                loadProducts();
            } catch (err) {
                alert(`Erreur lors de l'archivage`);
            }
        }
    };

    const columns = [
        {
            header: 'Modèle',
            key: 'name',
            className: 'px-4',
            render: (val, item) => (
                <button
                    type="button"
                    className="btn btn-link p-0 text-start text-decoration-none"
                    onClick={() => navigate(`/products/edit/${item.id}`)}
                >
                    <div className="fw-bold">{val}</div>
                    <div className="small text-muted">{item.brand || 'Marque non spécifiée'}</div>
                </button>
            )
        },
        {
            header: 'GTIN',
            key: 'gtin',
            render: (val) => <code>{val || <span className="text-muted opacity-50 italic">-</span>}</code>
        },
        { header: 'Catégorie', key: 'category' },
        {
            header: 'Composants',
            key: 'component_count',
            render: (val) => <Badge bg="light" className="text-dark border">{val || 0}</Badge>
        },
        {
            header: 'Versions',
            key: 'snapshot_count',
            render: (val) => <Badge bg="light" className="text-primary border">{val || 0}</Badge>
        },
        {
            header: 'Dernière modif.',
            key: 'updated_at',
            render: (val) => (
                val
                    ? (
                        <div className="small text-nowrap">
                            {new Date(val).toLocaleDateString('fr-FR')}<br />
                            <span className="text-muted">{new Date(val).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                    )
                    : <span className="text-muted">-</span>
            )
        },
        {
            header: 'Actions',

            key: 'id',
            className: 'text-end px-4',
            render: (id, item) => (
                <div className="d-flex justify-content-end gap-1">
                    <Button
                        size="sm"
                        variant="link"
                        className="text-primary text-decoration-none"
                        onClick={() => openCreateSnapshotModal(item)}
                        aria-label="Créer un snapshot"
                        title="Créer un Snapshot"
                    >
                        <i className="fas fa-camera"></i>
                    </Button>
                    <Button
                        size="sm"
                        variant="link"
                        className="text-danger text-decoration-none"
                        onClick={() => openDeleteModal(item)}
                        aria-label="Supprimer le produit"
                        title="Supprimer"
                    >
                        <i className="fas fa-trash-can"></i>
                    </Button>

                    <Button
                        size="sm"
                        variant="link"
                        className="text-secondary text-decoration-none"
                        onClick={() => handleArchive(id, item.is_archived)}
                        title={item.is_archived ? "Désarchiver" : "Archiver"}
                        aria-label={item.is_archived ? "Désarchiver" : "Archiver"}
                    >
                        <i className={`fas ${item.is_archived ? 'fa-box-open' : 'fa-box-archive'}`}></i>
                    </Button>
                </div>
            )
        }
    ];

    const filteredProducts = products.filter(p => {
        const matchesArchive = showArchived ? p.is_archived : !p.is_archived;
        if (!matchesArchive) return false;

        const search = searchTerm.toLowerCase();
        return p.name.toLowerCase().includes(search) ||
            (p.gtin && p.gtin.toLowerCase().includes(search)) ||
            (p.brand && p.brand.toLowerCase().includes(search));
    });

    return (
        <div className="animate-fade-in">
            <div className="page-header">
                <div>
                    <h1 className="mb-0">Catalogue Produits</h1>
                    <p className="text-muted mb-0">Gérez vos modèles et accédez au Digital Product Passport.</p>
                </div>
            </div>

            <PageToolbar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder="Rechercher un modèle, GTIN, marque..."
                showArchived={showArchived}
                onArchivedChange={setShowArchived}
                onCsvClick={() => setShowCsvModal(true)}
                onNewClick={() => navigate('/products/new')}
                newLabel="Nouveau Produit"
            />

            {loading ? (
                <div className="text-center p-5 bg-white rounded-4 shadow-sm">
                    <Spinner animation="border" variant="primary" className="mb-2" />
                    <p className="text-muted mb-0">Chargement de votre catalogue...</p>
                </div>
            ) : (
                <ListTable
                    items={filteredProducts}
                    columns={columns}
                    emptyMessage={showArchived ? "Aucun produit archivé" : "Aucun produit actif"}
                    compact
                    hideSearch={true}
                />

            )}

            {/* CSV Import/Export modal - MOVED OUTSIDE LOADING BLOCK to prevent unmount */}
            <CsvModal
                show={showCsvModal}
                onHide={() => setShowCsvModal(false)}
                entityName="Produits"
                entityPath="products"
                importable={true}
                onImportSuccess={loadProducts}
            />

            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                <Modal.Header closeButton className="border-0 pb-0">
                    <Modal.Title className="fw-bold text-danger">
                        Confirmer la suppression
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body className="pt-3">
                    {deleteError && <Alert variant="danger">{deleteError}</Alert>}
                    <p className="mb-2">
                        Vous êtes sur le point de supprimer le produit <strong>« {deleteTarget?.name} »</strong>.
                    </p>
                    <p className="mb-0 text-muted">
                        Cette action supprimera aussi <strong>tous les snapshots</strong> associés à ce produit.
                        Les Digital Twins déjà générés resteront conservés (JSON externe), mais ils ne seront plus rattachés à un produit.
                    </p>
                </Modal.Body>
                <Modal.Footer className="border-0">
                    <Button variant="light" onClick={() => setShowDeleteModal(false)}>
                        Annuler
                    </Button>
                    <Button variant="danger" onClick={confirmDelete}>
                        Supprimer
                    </Button>
                </Modal.Footer>
            </Modal>

            <Modal show={showCreateSnapModal} onHide={() => setShowCreateSnapModal(false)} centered>
                <Modal.Header closeButton className="border-0 pb-0">
                    <Modal.Title className="fw-bold">
                        Créer un Snapshot
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body className="pt-3">
                    <p className="mb-2">
                        Créer un Snapshot (version immuable) pour <strong>« {createSnapTarget?.name} »</strong> ?
                    </p>
                    <p className="mb-0 text-muted">
                        Le Snapshot capture l’état du produit et de ses composants à l’instant T.
                    </p>
                </Modal.Body>
                <Modal.Footer className="border-0">
                    <Button variant="light" onClick={() => setShowCreateSnapModal(false)}>
                        Annuler
                    </Button>
                    <Button variant="primary" onClick={confirmCreateSnapshot} disabled={createSnapLoading}>
                        {createSnapLoading ? 'Création...' : 'Créer'}
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default ProductList;
