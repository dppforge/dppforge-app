import React, { useEffect, useState } from 'react';
import { Container } from 'react-bootstrap';
import api from '../services/api';

const Footer = () => {
    const [version, setVersion] = useState(null);

    useEffect(() => {
        api.get('/api/health/')
            .then((response) => setVersion(response.data.version))
            .catch(() => setVersion(null));
    }, []);

    return (
        <footer className="footer mt-auto py-3">
            <Container>
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-2">
                    <div className="text-secondary small">
                        © {new Date().getFullYear()} <span className="fw-bold">DPP•Forge</span>. Tous droits réservés.
                    </div>
                    <div className="small d-flex align-items-center gap-3">
                        {version && (
                            <span className="text-secondary">v{version}</span>
                        )}
                        <a href="/legal/" target="_blank" rel="noopener noreferrer" className="text-secondary text-decoration-none hover-info">
                            Mentions Légales <i className="fas fa-external-link-alt ms-1 small"></i>
                        </a>
                    </div>
                </div>
            </Container>
        </footer>
    );
};

export default Footer;
