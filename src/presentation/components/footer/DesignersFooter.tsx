import React from 'react';
import './DesignersFooter.css';

export const DesignersFooter: React.FC = () => {
    const designers = [
        {
            name: 'SANTIAGO RUEDA QUINTERO',
            role: 'DESARROLLADOR',
            image: '/img/fotoo.jpeg'
        },
        {
            name: 'ERICK SEBASTIAN PEREZ CARVAJALINO',
            role: 'DESARROLLADOR',
            image: '/img/Erick.jpeg'
        },
        {
            name: 'ELIECER GUEVARA FUENTES',
            role: 'DESARROLLADOR',
            image: '/img/Eliecer.jpeg'
        }
    ];

    return (
        <footer className="designers-footer">
            <div className="footer-content">
                <p>© 2026 KATSIO CIENTIFICO - Diseñado por:</p>
                <div className="designers-grid">
                    {designers.map((d, i) => (
                        <div key={i} className="designer-card">
                            <div className="card-inner">
                                <img src={d.image} alt={d.name} />
                                <div className="designer-info">
                                    <span className="designer-name">{d.name}</span>
                                    <span className="designer-role">{d.role}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </footer>
    );
};
