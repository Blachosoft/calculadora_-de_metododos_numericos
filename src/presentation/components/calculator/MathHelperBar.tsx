import React from 'react';
import './MathHelperBar.css';

interface MathHelperBarProps {
    onInsert: (text: string) => void;
    onDelete: () => void;
    onClear: () => void;
    extraVars?: string[];
}

export const MathHelperBar: React.FC<MathHelperBarProps> = ({ onInsert, onDelete, onClear, extraVars }) => {
    const varButtons = (extraVars && extraVars.length > 0 ? extraVars : ['x', 'y', 'z']).map(v => ({
        label: v, value: v, title: `Variable ${v}`
    }));
    const buttons = [
        { label: 'e', value: 'e', title: 'Constante de Euler (e ≈ 2.71828)' },
        { label: 'eˣ', value: 'e^', title: 'Euler elevado (e^x)' },
        { label: 'ln', value: 'ln(', title: 'Logaritmo natural ln(x)' },
        { label: 'log₁₀', value: 'log10(', title: 'Logaritmo base 10' },
        { label: 'x²', value: '^2', title: 'Exponente al cuadrado' },
        { label: 'xⁿ', value: '^', title: 'Exponente (potencia)' },
        { label: '√x', value: 'sqrt(', title: 'Raíz cuadrada' },
        ...varButtons,
        { label: '+', value: '+', title: 'Suma' },
        { label: '-', value: '-', title: 'Resta' },
        { label: '×', value: '*', title: 'Multiplicación' },
        { label: '÷', value: '/', title: 'División' },
        { label: '(', value: '(', title: 'Paréntesis abrir' },
        { label: ')', value: ')', title: 'Paréntesis cerrar' },
    ];

    return (
        <div className="math-helper-bar">
            <span className="helper-bar-title">Insertar símbolos rápidos:</span>
            <div className="math-helper-grid">
                {buttons.map((btn, idx) => (
                    <button
                        key={idx}
                        type="button"
                        className="math-helper-btn"
                        onClick={() => onInsert(btn.value)}
                        title={btn.title}
                    >
                        {btn.label}
                    </button>
                ))}
                <button
                    type="button"
                    className="math-helper-btn action-btn del-btn"
                    onClick={onDelete}
                    title="Borrar último caracter"
                >
                    ⌫
                </button>
                <button
                    type="button"
                    className="math-helper-btn action-btn clear-btn"
                    onClick={onClear}
                    title="Limpiar campo"
                >
                    AC
                </button>
            </div>
        </div>
    );
};
