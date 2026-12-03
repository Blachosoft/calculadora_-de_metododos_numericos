import React from 'react';
import { IterationStep } from '../../../shared/types';
import { HelpCircle, ChevronRightCircle } from 'lucide-react';
import { useLanguage } from '../../../shared/i18n/LanguageContext';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { formatNumber } from '../../../shared/utils/mathUtils';
import { InlineMath, BlockMath } from 'react-katex';
import 'katex/dist/katex.min.css';
import './StepByStepView.css';

interface StepByStepViewProps {
    step: IterationStep | null;
    activeMethod?: string | null;
    systemVars?: string[];
}

export const StepByStepView: React.FC<StepByStepViewProps> = ({ step, activeMethod, systemVars }) => {
    const { t } = useLanguage();
    const { theme } = useTheme();
    const isFixedPointLike = activeMethod === 'SUCCESSIVE_APPROXIMATION' || activeMethod === 'SEQUENTIAL_ITERATION';
    const isDifferentiation = ['FORWARD_DIFFERENCE', 'BACKWARD_DIFFERENCE', 'THREE_POINT', 'FIVE_POINT', 'DIFFERENTIATION_ANALYSIS'].includes(activeMethod!);
    const isIntegration = ['TRAPEZOIDAL', 'SIMPSON_1_3', 'SIMPSON_3_8', 'ROMBERG', 'GAUSSIAN_QUADRATURE'].includes(activeMethod!);
    const isPremiumMethod = isDifferentiation || isIntegration;
    const colors = theme === 'dark'
        ? ['#60a5fa', '#34d399', '#818cf8', '#38bdf8', '#fbbf24', '#a78bfa', '#2dd4bf', '#fb7185', '#93c5fd', '#22d3ee']
        : ['#2563eb', '#059669', '#4f46e5', '#0284c7', '#d97706', '#7c3aed', '#0d9488', '#e11d48', '#6366f1', '#0891b2'];

    const renderVectorDetails = (vec?: number[]) => {
        if (!vec) return null;
        return (
            <div className="vector-details-list">
                {vec.map((v, i) => (
                    <div key={i} className="vector-item">
                        <span className="var" style={{ color: colors[i % colors.length] }}>x<sub>{i + 1}</sub>:</span>
                        <span className="val">{formatNumber(v)}</span>
                    </div>
                ))}
            </div>
        );
    };

    if (!step) {
        return (
            <div className="no-step">
                <HelpCircle size={40} className="icon-placeholder" />
                <p>{t('step_no_step')}</p>
            </div>
        );
    }

    return (
        <div className="step-container">
            <div className="step-scroll-area">
                {isPremiumMethod && step.isolationSteps && (
                    <div className="differentiation-steps-flow">
                        <div className="diff-steps-header">
                            <ChevronRightCircle className="header-icon" />
                            <h3>
                                {isDifferentiation 
                                    ? "Análisis Detallado de Diferenciación Numérica" 
                                    : isIntegration
                                    ? "Análisis Detallado de Integración Numérica"
                                    : `Resolución Paso a Paso (Iteración ${step.iteration})`
                                }
                            </h3>
                        </div>
                        <div className="diff-steps-list">
                            {step.isolationSteps.map((isoStep, idx) => (
                                <div key={idx} className="diff-step-card premium-card">
                                    <div className="diff-step-number">{idx + 1}</div>
                                    <div className="diff-step-content">
                                        <h4 className="diff-step-title">{isoStep.stepName}</h4>
                                        <div className="diff-step-math">
                                            <BlockMath math={isoStep.stepMath} />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {step.transformation && (
                    <div className="transformation-section">
                        <h3 className="section-title">
                            {step.xiVector ? "1. Análisis del Sistema Lineal" : "1. Transformar f(x) = 0 a la forma x = g(x)"}
                        </h3>
                        {step.xiVector ? (
                            <p>Ecuaciones del sistema:</p>
                        ) : (
                            <p>Partimos de la ecuación original:</p>
                        )}
                        
                        <div className="transformation-math">
                            <InlineMath math={step.xiVector ? step.transformation : (step.originalExpression || '')} />
                        </div>

                        {step.pivotingResult && step.pivotingResult.swappedRows.length > 0 && (
                            <div className="pivoting-container">
                                <div className="pivoting-box">
                                    <span className="pivoting-label">Ajuste de Convergencia:</span>
                                    <p>Se han reordenado las filas para obtener una <strong>diagonal dominante</strong> superior:</p>
                                    <div className="swaps-flow">
                                        {step.pivotingResult.swappedRows.map((swap, idx) => (
                                            <div key={idx} className="swap-step">
                                                <span className="old-f">F{swap[0] + 1}</span>
                                                <span className="arrow">→</span>
                                                <span className="new-f">F{swap[1] + 1}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {step.isolationSteps && step.isolationSteps.length > 0 && (
                            <div className="isolation-steps-container">
                                {step.isolationSteps.map((isoStep, idx) => (
                                    <div key={idx} className="isolation-step">
                                        <div className="iso-step-name">Paso {idx + 1}: {isoStep.stepName}</div>
                                        <div className="transformation-math">
                                            <InlineMath math={isoStep.stepMath} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {!step.xiVector && (
                            <>
                                <p>Función iterativa resultante <InlineMath math="g(x)" />:</p>
                                <div className="transformation-math highlight-math">
                                    <InlineMath math={step.transformation} />
                                </div>
                            </>
                        )}

                    </div>
                )}
                
                {!isPremiumMethod && (
                    <>
                        <h3>
                            {t('step_title').replace('{i}', step.iteration.toString())}
                        </h3>
                        
                        {activeMethod === 'BAIRSTOW' ? (
                            <div className="step-content-card">
                                <div className="origin-explanation">
                                    <ChevronRightCircle size={16} className="origin-icon" />
                                    <span>
                                        Iteración {step.iteration}: Extracción de factor cuadrático para polinomio de grado {step.factorDegree} (factor: <InlineMath math="x^2 - rx - s" />)
                                    </span>
                                </div>

                                {step.syntheticDivisionLatex && (
                                    <div className="math-row">
                                        <span className="label">División Sintética Cuadrática:</span>
                                        <div className="value-column" style={{ overflowX: 'auto' }}>
                                            <div style={{ background: 'var(--bg-surface)', padding: '10px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                                                <InlineMath math={step.syntheticDivisionLatex} />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="math-row">
                                    <span className="label">Valores de prueba actuales:</span>
                                    <div className="value-column" style={{ display: 'flex', gap: '20px' }}>
                                        <span className="value">r = {formatNumber(step.r)}</span>
                                        <span className="value">s = {formatNumber(step.s)}</span>
                                    </div>
                                </div>

                                <div className="math-row">
                                    <span className="label">Residuos y Coeficientes Derivados:</span>
                                    <div className="value-column">
                                        <div><InlineMath math={`b_1 = ${formatNumber(step.b1)}, \\quad b_0 = ${formatNumber(step.b0)}`} /></div>
                                        <div style={{ marginTop: '4px' }}><InlineMath math={`c_2 = ${formatNumber(step.c2)}, \\quad c_1 = ${formatNumber(step.c1)}, \\quad c_3 = ${formatNumber(step.c3)}`} /></div>
                                    </div>
                                </div>

                                <div className="math-row highlight-formula">
                                    <span className="label">Sistema Lineal de Corrección:</span>
                                    <div className="formula-card">
                                        <div className="symbolic">
                                            <InlineMath math={step.symbolicFormula || ''} />
                                        </div>
                                        <div className="numeric" style={{ marginTop: '8px' }}>
                                            <InlineMath math={step.formula || ''} />
                                        </div>
                                    </div>
                                </div>

                                <div className="next-value-highlight">
                                    <span className="label">Nuevos valores para la siguiente iteración:</span>
                                    <div className="value-column" style={{ display: 'flex', gap: '20px' }}>
                                        <span className="value">r = {formatNumber(step.nextR)}</span>
                                        <span className="value">s = {formatNumber(step.nextS)}</span>
                                    </div>
                                </div>

                                <div className="error-section">
                                    <div className="error-calc">
                                        <span className="label">Cálculo del Error Relativo:</span>
                                        <div className="value-column">
                                            <InlineMath math={step.errorFormula || ''} />
                                        </div>
                                    </div>
                                    <div className="error-final highlight-error">
                                        <span className="label">Error Máximo:</span>
                                        <span className="value">{formatNumber(step.error)}</span>
                                    </div>
                                </div>

                                {step.extractedRoots && step.extractedRoots.length > 0 && (
                                    <div style={{ marginTop: '15px', padding: '14px', background: 'var(--accent-success-bg)', border: '1px solid var(--accent-success-border-strong)', borderRadius: '10px' }}>
                                        <h4 style={{ margin: '0 0 6px 0', color: 'var(--accent-success-text)', fontSize: '0.95rem' }}>✨ Factor Cuadrático Convergido:</h4>
                                        <div style={{ marginBottom: '6px' }}>
                                            <InlineMath math={`x^2 - (${formatNumber(step.r)})x - (${formatNumber(step.s)}) = 0`} />
                                        </div>
                                        <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                                            Raíces calculadas: <span style={{ color: 'var(--accent-blue)' }}>{step.extractedRoots.join(' ,  ')}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : step.jMatrix ? (
                            <div className="step-content-card">
                                {(() => {
                                    const names = (systemVars && systemVars.length > 0)
                                        ? systemVars
                                        : (step.xiVector || []).map((_, i) => `x_${i + 1}`);
                                    const argsTex = (step.xiVector || names.map(() => step.xi)).map(v => formatNumber(v)).join(', ');
                                    return (
                                        <>
                                <div className="origin-explanation">
                                    <ChevronRightCircle size={16} className="origin-icon" />
                                    <span>
                                        {step.iteration === 1
                                            ? `Punto inicial: ${names.map((n, i) => `${n}^{(0)} = ${formatNumber(step.xiVector?.[i] ?? step.xi)}`).join(', ')}`
                                            : `Valores de la iteración ${step.iteration - 1}: ${names.map((n, i) => `${n}^{(k)} = ${formatNumber(step.xiVector?.[i] ?? step.xi)}`).join(', ')}`
                                        }
                                    </span>
                                </div>

                                <div className="math-row">
                                    <span className="label">Evaluación de las Funciones:</span>
                                    <div className="value-column">
                                        {(step.fVals && step.fVals.length > 0 ? step.fVals : [step.f1Val, step.f2Val].filter(v => v !== undefined) as number[]).map((fv, i) => (
                                            <div key={i} style={{ marginTop: i === 0 ? 0 : '4px' }}>
                                                <InlineMath math={`f_{${i + 1}}(${argsTex}) = ${formatNumber(fv)}`} />
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="math-row">
                                    <span className="label">Matriz Jacobiana J:</span>
                                    <div className="value-column">
                                        <div style={{ background: 'var(--bg-surface)', padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', display: 'inline-block' }}>
                                            <InlineMath math={`J = ${step.jLatex}`} />
                                        </div>
                                        <div style={{ marginTop: '6px', fontSize: '0.9rem', color: 'var(--text-tertiary)' }}>
                                            <InlineMath math={`\\det(J) = ${formatNumber(step.detJ)}`} />
                                        </div>
                                    </div>
                                </div>

                                <div className="math-row highlight-formula">
                                    <span className="label">Cálculo de Incrementos (Δ):</span>
                                    <div className="formula-card">
                                        <div className="symbolic">
                                            <InlineMath math={step.symbolicFormula || ''} />
                                        </div>
                                        <div className="numeric" style={{ marginTop: '8px', overflowX: 'auto' }}>
                                            <InlineMath math={step.deltaLatex || ''} />
                                        </div>
                                    </div>
                                </div>

                                <div className="next-value-highlight">
                                    <span className="label">Nuevos Valores Calculados:</span>
                                    <div className="value-column" style={{ overflowX: 'auto' }}>
                                        <InlineMath math={step.formula || ''} />
                                    </div>
                                </div>

                                <div className="error-section">
                                    <div className="error-calc">
                                        <span className="label">Cálculo del Error:</span>
                                        <div className="value-column">
                                            <InlineMath math={step.errorFormula || ''} />
                                        </div>
                                    </div>
                                    <div className="error-final highlight-error">
                                        <span className="label">Error Máximo (max |Δᵢ|):</span>
                                        <span className="value">{formatNumber(step.error)}</span>
                                    </div>
                                </div>
                                        </>
                                    );
                                })()}
                            </div>
                        ) : (
                        <div className="step-content-card">
                            {/* Explicación del origen del valor actual */}
                            <div className="origin-explanation">
                                <ChevronRightCircle size={16} className="origin-icon" />
                                <span>
                                    {step.xiVector
                                        ? (step.iteration === 1
                                            ? `Iniciamos con el vector inicial (${(systemVars && systemVars.length ? systemVars : step.xiVector.map((_, i) => `x${i + 1}`)).join(', ')})`
                                            : `Tomamos el vector de la iteración ${step.iteration - 1} como punto actual.`)
                                        : (step.iteration === 1
                                            ? "Iniciamos con el punto de partida configurado (x₀)"
                                            : `Tomamos el resultado xₙ₊₁ de la iteración ${step.iteration - 1} como nuestro xₙ actual.`)}
                                </span>
                            </div>

                            <div className="math-row">
                                <span className="label">Valores actuales:</span>
                                <div className="value-column">
                                    {step.xiVector ? renderVectorDetails(step.xiVector) : <span className="value">{formatNumber(step.xi)}</span>}
                                </div>
                            </div>

                            {step.fx !== undefined && !step.xiVector && (
                                <div className="math-row">
                                    <span className="label">Evaluación {isFixedPointLike ? 'g(xₙ)' : 'f(xₙ)'}:</span>
                                    <div className="value-column">
                                        <span className="value-main">{formatNumber(step.fx)}</span>
                                        {step.fxFormula && (
                                            <div className="substitution-box">
                                                <InlineMath math={step.fxFormula} />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {step.fPrimeX !== undefined && !step.xiVector && (
                                <div className="math-row">
                                    <span className="label">Derivada f'(xₙ):</span>
                                    <div className="value-column">
                                        <span className="value-main">{formatNumber(step.fPrimeX)}</span>
                                        {step.fPrimeXFormula && (
                                            <div className="substitution-box">
                                                <InlineMath math={step.fPrimeXFormula} />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="math-row highlight-formula">
                                <span className="label">Fórmula Aplicada:</span>
                                <div className="formula-card">
                                    {step.symbolicFormula && (
                                        <div className="symbolic">
                                            <InlineMath math={step.symbolicFormula} />
                                        </div>
                                    )}
                                    <div className="numeric">
                                        {step.formula ? <InlineMath math={step.formula} /> : step.details}
                                    </div>
                                </div>
                            </div>

                            {step.gPrimeValue !== undefined && (
                                <div className={`convergence-card ${step.isDivergent ? 'is-divergent' : 'is-convergent'}`}>
                                    <div className="convergence-header">
                                        <InlineMath math="|g'(x_n)|" />
                                <span className="val">{formatNumber(step.gPrimeValue)}</span>
                            </div>
                            <div className="convergence-status">
                                {step.isDivergent 
                                    ? "Diverge (|g'| \u2265 1)" 
                                    : "Converge (|g'| < 1)"
                                }
                            </div>
                        </div>
                    )}

                    <div className="next-value-highlight">
                        <span className="label">Nuevos valores calculados:</span>
                        <div className="value-column">
                            {step.xiPlus1Vector ? renderVectorDetails(step.xiPlus1Vector) : <span className="value">{formatNumber(step.xiPlus1)}</span>}
                        </div>
                    </div>

                    <div className="error-section">
                        <div className="error-calc">
                            <span className="label">Cálculo del Error:</span>
                            <div className="value-column">
                                {step.xiPlus1Vector && step.xiVector ? (
                                    <div className="error-norm-formula">
                                        <h4 className="sub-section-header">Fórmula de Error Absoluto</h4>
                                        <div className="formula-box" style={{ margin: '15px 0' }}>
                                            <InlineMath math="E_{a_i} = |x_i^{(k+1)} - x_i^{(k)}|" />
                                        </div>

                                        <div className="iteration-vectors-comparison">
                                            <span className="comparison-label">Vectores de Iteración:</span>
                                            <div className="iter-vec">
                                                <InlineMath math={`X^{(k)} = (${step.xiVector.map(v => formatNumber(v)).join(', ')})`} />
                                            </div>
                                            <div className="iter-vec">
                                                <InlineMath math={`X^{(k+1)} = (${step.xiPlus1Vector.map(v => formatNumber(v)).join(', ')})`} />
                                            </div>
                                        </div>

                                        <h4 className="sub-section-header">Cálculo por Componente</h4>
                                        <div className="component-errors-breakdown">
                                            {step.xiVector.map((valN, i) => {
                                                const valN1 = step.xiPlus1Vector![i];
                                                const diff = Math.abs(valN1 - valN);
                                                return (
                                                    <div key={i} className="component-step">
                                                        <div className="comp-name">Componente <InlineMath math={`x_{${i+1}}`} /></div>
                                                        <div className="comp-calc">
                                                            <InlineMath math={`E_{a_{${i+1}}} = |${formatNumber(valN1)} - (${formatNumber(valN)})| = ${formatNumber(diff)}`} />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <h4 className="sub-section-header">Error Máximo Seleccionado</h4>
                                        <div className="formula-box">
                                            <div className="numeric">
                                                <InlineMath math={`E_{a_{max}} = \\max(${step.xiVector.map((valN, i) => {
                                                    const valN1 = step.xiPlus1Vector![i];
                                                    const diff = Math.abs(valN1 - valN);
                                                    return formatNumber(diff);
                                                }).join(', ')})`} />
                                            </div>
                                            <div className="final-result-row" style={{ marginTop: '12px', borderTop: '1px solid var(--border-strong)', paddingTop: '10px' }}>
                                                <InlineMath math={`E_{a_{max}} = ${formatNumber(step.error)}`} />
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="formula">
                                        {step.errorFormula ? <InlineMath math={step.errorFormula} /> : formatNumber(step.error)}
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="error-final highlight-error">
                            <span className="label">{step.xiPlus1Vector ? "Error Absoluto del Sistema:" : "Error Absoluto:"}</span>
                            <span className="value">{formatNumber(step.error)}</span>
                        </div>
                        </div>
                    </div>
                    )}
                    </>
                )}
                
            </div>
        </div>
    );
};
