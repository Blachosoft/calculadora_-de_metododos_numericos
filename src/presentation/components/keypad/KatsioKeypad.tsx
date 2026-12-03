import React from 'react';
import './KatsioKeypad.css';

interface KatsioKeypadProps {
    onKeyPress: (key: string) => void;
}

export const KatsioKeypad: React.FC<KatsioKeypadProps> = ({ onKeyPress }) => {
    const customKeys = [
        { label: 'sin', type: 'math', action: 'sin(' },
        { label: 'cos', type: 'math', action: 'cos(' },
        { label: 'tan', type: 'math', action: 'tan(' },
        { label: 'e^x', type: 'math', action: 'exp(' },
        { label: 'ln', type: 'math', action: 'log(' },

        { label: 'log10', type: 'math', action: 'log10(' },
        { label: '^', type: 'math', action: '^' },
        { label: '√', type: 'math', action: 'sqrt(' },
        { label: 'ⁿ√', type: 'math', action: 'nthRoot(' },
        { label: 'π', type: 'math', action: 'pi' },
        { label: 'e', type: 'math', action: 'e' },

        { label: 'x', type: 'variable', action: 'x' },
        { label: '(', type: 'math', action: '(' },
        { label: ')', type: 'math', action: ')' },
        { label: 'DEL', type: 'function', action: 'DEL' },
        { label: 'AC', type: 'function-ac', action: 'AC' },

        { label: '7', type: 'number', action: '7' },
        { label: '8', type: 'number', action: '8' },
        { label: '9', type: 'number', action: '9' },
        { label: '×', type: 'operator', action: '*' },
        { label: '÷', type: 'operator', action: '/' },

        { label: '4', type: 'number', action: '4' },
        { label: '5', type: 'number', action: '5' },
        { label: '6', type: 'number', action: '6' },
        { label: '+', type: 'operator', action: '+' },
        { label: '-', type: 'operator', action: '-' },

        { label: '1', type: 'number', action: '1' },
        { label: '2', type: 'number', action: '2' },
        { label: '3', type: 'number', action: '3' },
        { label: '0', type: 'number', action: '0' },
        { label: '.', type: 'number', action: '.' },
        { label: 'exp', type: 'math', action: '*10^' },
        { label: 'Ans', type: 'math', action: 'Ans' },
        { label: '=', type: 'equals', action: '=' },
    ];

    return (
        <div className="keypad-container">
            {customKeys.map((key, index) => (
                <button
                    key={`${key.label}-${index}`}
                    className={`keypad-btn btn-${key.type}`}
                    onClick={() => {
                        if (key.action !== '') onKeyPress(key.action);
                    }}
                    style={{ visibility: key.type === 'hidden' ? 'hidden' : 'visible' }}
                >
                    {key.label}
                </button>
            ))}
        </div>
    );
};
