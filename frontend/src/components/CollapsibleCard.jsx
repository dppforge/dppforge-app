import React, { useState } from 'react';
import { Card, Collapse } from 'react-bootstrap';
import { FaChevronDown, FaChevronRight } from 'react-icons/fa';

/**
 * Carte à en-tête cliquable (repliable) avec chevron.
 * Utilisée pour désencombrer les formulaires DPP.
 */
const CollapsibleCard = ({ title, badge = null, defaultOpen = true, children, className = 'mb-3' }) => {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <Card className={className}>
            <Card.Header
                className="py-2 fw-bold d-flex justify-content-between align-items-center"
                role="button"
                aria-expanded={open}
                style={{ cursor: 'pointer' }}
                onClick={() => setOpen((o) => !o)}
            >
                <span className="d-flex align-items-center gap-2">{title}{badge}</span>
                {open ? <FaChevronDown className="text-muted" /> : <FaChevronRight className="text-muted" />}
            </Card.Header>
            <Collapse in={open}>
                <div>
                    <Card.Body className="py-3">{children}</Card.Body>
                </div>
            </Collapse>
        </Card>
    );
};

export default CollapsibleCard;
