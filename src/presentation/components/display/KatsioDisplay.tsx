import { InlineMath } from 'react-katex';
import * as math from 'mathjs';
import './KatsioDisplay.css';

interface KatsioDisplayProps {
    expression: string;
    setExpression: (expr: string) => void;
    result: string;
    children?: React.ReactNode;
    className?: string;
}

export const KatsioDisplay: React.FC<KatsioDisplayProps> = ({ expression, setExpression, result, children, className }) => {
    let latexPreview = '';
    try {
        if (expression.trim()) {
            // Replace common symbols to help mathjs
            let processed = expression.replace(/×/g, '*').replace(/÷/g, '/');
            
            // Fix notation: (5)nthRoot(56) or 5nthRoot(56) to nthRoot(56, 5)
            // Handle both cases: with and without parentheses for the root degree
            processed = processed.replace(/(\d+|\([^)]+\))\s*nthRoot\(([^,)]+)\)/g, 'nthRoot($2, $1)');
            
            latexPreview = math.parse(processed).toTex();
        }
    } catch (e) {
        // Silently handle incomplete expressions while typing
    }

    return (
        <div className={`katsio-display-container ${className || ''}`}>
            <div className="display-screen">
                {children ? (
                    children
                ) : (
                    <>
                        <div className="display-preview">
                            {latexPreview ? <InlineMath math={latexPreview} /> : <span style={{ opacity: 0.3 }}>KATSIO fx-991EX</span>}
                        </div>
                        <input
                            type="text"
                            className="display-expression-input"
                            value={expression}
                            onChange={(e) => setExpression(e.target.value)}
                            placeholder="0"
                        />
                        <div className="display-result">{result}</div>
                    </>
                )}
            </div>
        </div>
    );
};
