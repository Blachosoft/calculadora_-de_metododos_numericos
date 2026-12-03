import React, { useState } from 'react';
import { IterationTable } from './IterationTable';
import { StepByStepView } from './StepByStepView';
import { MathHelperBar } from './MathHelperBar';
import { MethodGraph } from './MethodGraph';
import { useCalculator } from '../../hooks/useCalculator';
import { NumericalMethod } from '../../../shared/types';
import { useLanguage } from '../../../shared/i18n/LanguageContext';
import { InlineMath } from 'react-katex';
import * as math from 'mathjs';
import { normalizeExpression } from '../../../shared/utils/mathUtils';
import { Calculator, Play, RotateCcw, Sparkles, Sun, Moon } from 'lucide-react';
import { METHOD_PRESETS, DifficultyLevel } from '../../../shared/constants/methodPresets';
import { useTheme } from '../../../shared/theme/ThemeContext';
import './CalculatorLayout.css';

const DEFAULT_VARS = ['x', 'y', 'z', 'w', 'u', 'v', 'p', 'q', 'r', 's'];
const MAX_SYSTEM_SIZE = 10;

export const CalculatorLayout: React.FC = () => {
    const { t } = useLanguage();
    const { theme, toggleTheme } = useTheme();
    const [focusedExprIdx, setFocusedExprIdx] = useState<number>(0);

    const {
        expression, setExpression,
        nonlinearMode, setNonlinearMode,
        systemSize, setSystemSize,
        expressions, setExpressions,
        variables,
        result, iterations, allRoots, selectedStep, setSelectedStep,
        activeMethod, setActiveMethod,
        applyPreset,
        initialPoints, setInitialPoints,
        r0, setR0, s0, setS0,
        x0, setX0, h, setH, a, setA, b, setB, n, setN,
        tolerance, setTolerance,
        maxIterations, setMaxIterations,
        autoIsolate, setAutoIsolate,
        matrixSize, setMatrixSize,
        matrixA, setMatrixA,
        vectorB, setVectorB,
        initialVector, setInitialVector,
        setFocusedCell,
        handleKeyPress
    } = useCalculator();

    const isLinearSystem = activeMethod === 'JACOBI' || activeMethod === 'GAUSS_SEIDEL';
    const isBairstow = activeMethod === 'BAIRSTOW';
    const isFixedPoint = activeMethod === 'SEQUENTIAL_ITERATION' || activeMethod === 'SUCCESSIVE_APPROXIMATION';
    const isNewton = activeMethod === 'NEWTON';
    const isDifferentiation = ['FORWARD_DIFFERENCE', 'BACKWARD_DIFFERENCE', 'THREE_POINT', 'FIVE_POINT', 'DIFFERENTIATION_ANALYSIS'].includes(activeMethod || '');
    const isIntegration = ['TRAPEZOIDAL', 'SIMPSON_1_3', 'SIMPSON_3_8', 'ROMBERG', 'GAUSSIAN_QUADRATURE'].includes(activeMethod || '');
    const isCalculusMethod = isDifferentiation || isIntegration;
    const isNxN = nonlinearMode === 'SYSTEM_NxN';
    const isMultiVarMethod = isNewton || isFixedPoint;

    const toLatex = (value: string) => {
        try {
            if (!value.trim()) return '';
            let processed = normalizeExpression(value);
            processed = processed.replace(/(\d)\s*([a-zA-Z])/g, '$1*$2');
            return math.parse(processed).toTex();
        } catch {
            return '';
        }
    };

    const latexPreview = toLatex(expression);
    const latexPreviews = expressions.map(toLatex);

    const sanitizeInput = (val: string) => val.replace(/[^0-9\+\-\*\/\.\^\(\)\,\s]/g, '');

    const handleBeforeInput = (e: React.FormEvent<HTMLInputElement>) => {
        const inputType = (e as any).inputType;
        if (inputType === 'insertText') {
            const data = (e as any).data;
            if (data && !/^[0-9\+\-\*\/\.\^\(\)\,\s]+$/.test(data)) e.preventDefault();
        }
    };

    const handleHelperInsert = (text: string) => {
        if (isNxN && isMultiVarMethod) {
            const newExprs = [...expressions];
            newExprs[focusedExprIdx] = (newExprs[focusedExprIdx] || '') + text;
            setExpressions(newExprs);
        } else {
            setExpression(expression + text);
        }
    };
    const handleHelperDelete = () => {
        if (isNxN && isMultiVarMethod) {
            const newExprs = [...expressions];
            newExprs[focusedExprIdx] = (newExprs[focusedExprIdx] || '').slice(0, -1);
            setExpressions(newExprs);
        } else {
            setExpression(expression.slice(0, -1));
        }
    };
    const handleHelperClear = () => {
        if (isNxN && isMultiVarMethod) {
            const newExprs = [...expressions];
            newExprs[focusedExprIdx] = '';
            setExpressions(newExprs);
        } else {
            setExpression('');
        }
    };

    const isNewtonSystem = (isNxN && isMultiVarMethod) || iterations.some(s => s.fVals && s.fVals.length >= 2);

    const getCalculusFormulaPreview = () => {
        switch (activeMethod) {
            case 'FORWARD_DIFFERENCE':
                return "f'(x_0) \\approx \\frac{f(x_0+h) - f(x_0)}{h}";
            case 'BACKWARD_DIFFERENCE':
                return "f'(x_0) \\approx \\frac{f(x_0) - f(x_0-h)}{h}";
            case 'THREE_POINT':
                return "f'(x_0) \\approx \\frac{f(x_0+h) - f(x_0-h)}{2h}";
            case 'FIVE_POINT':
                return "f'(x_0) \\approx \\frac{f(x_0-2h) - 8f(x_0-h) + 8f(x_0+h) - f(x_0+2h)}{12h}";
            case 'DIFFERENTIATION_ANALYSIS':
                return "\\text{Compara Progresiva, Regresiva, 3 Puntos y 5 Puntos}";
            case 'TRAPEZOIDAL':
                return "\\int_a^b f(x)dx \\approx \\frac{h}{2}\\left[f(x_0) + 2\\sum_{i=1}^{n-1}f(x_i) + f(x_n)\\right]";
            case 'SIMPSON_1_3':
                return "\\int_a^b f(x)dx \\approx \\frac{h}{3}\\left[f(x_0) + 4\\sum f_{\\text{impar}} + 2\\sum f_{\\text{par}} + f(x_n)\\right]";
            case 'SIMPSON_3_8':
                return "\\int_a^b f(x)dx \\approx \\frac{3h}{8}\\left[f(x_0) + 3\\sum_{i\\neq 3k}f(x_i) + 2\\sum_{i=3k}f(x_i) + f(x_n)\\right]";
            case 'ROMBERG':
                return "R_{i,j} = R_{i,j-1} + \\frac{R_{i,j-1} - R_{i-1,j-1}}{4^j - 1}";
            case 'GAUSSIAN_QUADRATURE':
                return "\\int_a^b f(x)dx \\approx \\frac{b-a}{2}\\sum_{i=1}^n w_i f\\!\\left(\\frac{b-a}{2}t_i + \\frac{b+a}{2}\\right)";
            default:
                return '';
        }
    };

    return (
        <div className="calculator-container">
            {/* Column 1: Configuration Panel */}
            <div className="katsio-column">
                <div className="katsio-body simplified-panel">
                    <div className="panel-header-title">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div className="brand-icon-badge">
                                <Calculator size={20} color="#ffffff" />
                            </div>
                            <div>
                                <h2 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                                    Métodos Numéricos
                                </h2>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                                    Calculadora Científica Interactiva
                                </span>
                            </div>
                        </div>
                        <button
                            type="button"
                            className="theme-toggle-btn"
                            onClick={toggleTheme}
                            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                            title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                        >
                            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                            <span>{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
                        </button>
                    </div>

                    <div className="method-config">
                        <div className="settings-header">
                            <h4>{t('numerical_settings')}</h4>
                            {/* Selector compacto y discreto de ejercicios */}
                            {activeMethod && METHOD_PRESETS[activeMethod] && (
                                <div className="compact-preset-selector-wrap">
                                    <Sparkles size={13} className="compact-preset-icon" />
                                    <select
                                        className="compact-preset-select"
                                        defaultValue=""
                                        onChange={(e) => {
                                            const diff = e.target.value as DifficultyLevel;
                                            if (diff && activeMethod && METHOD_PRESETS[activeMethod]?.[diff]) {
                                                applyPreset(METHOD_PRESETS[activeMethod][diff]);
                                                e.target.value = '';
                                            }
                                        }}
                                        title="Cargar ejercicio de ejemplo para este método"
                                    >
                                        <option value="" disabled>Ejemplos ▾</option>
                                        <option value="easy">🟢 Fácil: {METHOD_PRESETS[activeMethod].easy.label}</option>
                                        <option value="medium">🟡 Medio: {METHOD_PRESETS[activeMethod].medium.label}</option>
                                        <option value="hard">🔴 Difícil: {METHOD_PRESETS[activeMethod].hard.label}</option>
                                    </select>
                                </div>
                            )}
                        </div>

                        <label>{t('method_label')}</label>
                        <div className="method-selector-wrap">
                            <select
                                className="method-selector"
                                value={activeMethod || 'JACOBI'}
                                onChange={(e) => setActiveMethod((e.target.value as NumericalMethod) || 'JACOBI')}
                            >
                                <optgroup label="Sistemas de Ecuaciones Lineales">
                                    <option value="JACOBI">{t('method_JACOBI')}</option>
                                    <option value="GAUSS_SEIDEL">{t('method_GAUSS_SEIDEL')}</option>
                                </optgroup>
                                <optgroup label="Ecuaciones y Sistemas No Lineales">
                                    <option value="SEQUENTIAL_ITERATION">{t('method_SEQUENTIAL_ITERATION')}</option>
                                    <option value="NEWTON">{t('method_NEWTON')}</option>
                                    <option value="BAIRSTOW">{t('method_BAIRSTOW')}</option>
                                </optgroup>
                                <optgroup label="Diferenciación Numérica">
                                    <option value="FORWARD_DIFFERENCE">Fórmula de Diferencia Progresiva</option>
                                    <option value="BACKWARD_DIFFERENCE">Fórmula de Diferencia Regresiva</option>
                                    <option value="THREE_POINT">Fórmula de 3 Puntos</option>
                                    <option value="FIVE_POINT">Fórmula de 5 Puntos</option>
                                    <option value="DIFFERENTIATION_ANALYSIS">Diferenciación Numérica (Análisis Completo)</option>
                                </optgroup>
                                <optgroup label="Integración Numérica">
                                    <option value="TRAPEZOIDAL">Método del Trapecio</option>
                                    <option value="SIMPSON_1_3">Método de Simpson 1/3</option>
                                    <option value="SIMPSON_3_8">Método de Simpson 3/8</option>
                                    <option value="ROMBERG">Integración de Romberg</option>
                                    <option value="GAUSSIAN_QUADRATURE">Método de Cuadratura Gaussiana</option>
                                </optgroup>
                            </select>
                        </div>

                        {/* ─── LINEAR SYSTEMS (Jacobi / Gauss-Seidel) ─── */}
                        {isLinearSystem && (
                            <div className="linear-system-screen simplified-linear-screen" style={{ marginTop: '8px', padding: 0 }}>
                                <div className="matrix-controls">
                                    <label>{t('matrix_size_label')}</label>
                                    <input
                                        type="number" min="2" max="10" value={matrixSize}
                                        onChange={(e) => setMatrixSize(Math.max(2, Math.min(10, parseInt(e.target.value) || 3)))}
                                        className="matrix-size-input"
                                    />
                                </div>

                                <div className="system-scroll-container">
                                    <div className="system-grid">
                                        {matrixA.map((row, i) => (
                                            <div key={i} className="system-row">
                                                <div className="row-equation">
                                                    {row.map((val, j) => (
                                                        <React.Fragment key={j}>
                                                            <div className="coefficient-group">
                                                                <input
                                                                    type="text" value={val}
                                                                    onFocus={() => setFocusedCell({ type: 'A', r: i, c: j })}
                                                                    onBeforeInput={handleBeforeInput}
                                                                    onChange={(e) => {
                                                                        const newA = [...matrixA];
                                                                        newA[i][j] = sanitizeInput(e.target.value);
                                                                        setMatrixA(newA);
                                                                    }}
                                                                    className="matrix-input" placeholder="1"
                                                                />
                                                                <label className="variable-label">
                                                                    x<sub>{j + 1}</sub>
                                                                    {j < row.length - 1 && <span className="plus-sign">+</span>}
                                                                </label>
                                                            </div>
                                                        </React.Fragment>
                                                    ))}
                                                    <span className="equals-sign">=</span>
                                                    <input
                                                        type="text" value={vectorB[i]}
                                                        onFocus={() => setFocusedCell({ type: 'B', r: i })}
                                                        onBeforeInput={handleBeforeInput}
                                                        onChange={(e) => {
                                                            const newB = [...vectorB];
                                                            newB[i] = sanitizeInput(e.target.value);
                                                            setVectorB(newB);
                                                        }}
                                                        className="vector-input" placeholder="0"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="initial-vector-section">
                                    <span className="section-label">{t('vector_initial_label')}</span>
                                    <div className="initial-vector-grid">
                                        {initialVector.map((val, i) => (
                                            <div key={i} className="initial-input-group">
                                                <label>x<sub>{i + 1}</sub>:</label>
                                                <input
                                                    type="text" value={val}
                                                    onFocus={() => setFocusedCell({ type: 'IV', r: i })}
                                                    onBeforeInput={handleBeforeInput}
                                                    onChange={(e) => {
                                                        const newIV = [...initialVector];
                                                        newIV[i] = sanitizeInput(e.target.value);
                                                        setInitialVector(newIV);
                                                    }}
                                                    className="initial-input" placeholder="0"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="params-grid-2">
                                    <div>
                                        <label>{t('tolerance_label')}</label>
                                        <input type="number" step="any" value={tolerance} onChange={(e) => setTolerance(parseFloat(e.target.value) || 0.0001)} />
                                    </div>
                                    <div>
                                        <label>{t('max_iterations_label')}</label>
                                        <input type="number" value={maxIterations} onChange={(e) => setMaxIterations(parseInt(e.target.value) || 50)} />
                                    </div>
                                </div>
                                <button className="solve-btn-primary" onClick={() => handleKeyPress('=')}>
                                    <Play size={16} style={{ marginRight: '6px' }} /> {t('solve_system')}
                                </button>
                            </div>
                        )}

                        {/* ─── NON-LINEAR, DIFFERENTIATION & INTEGRATION METHODS ─── */}
                        {!isLinearSystem && (
                            <>
                                {/* Formula banner for Differentiation & Integration */}
                                {isCalculusMethod && (
                                    <div className="calculus-formula-banner">
                                        <span className="calculus-banner-label">
                                            {isDifferentiation ? 'Fórmula de Diferenciación:' : 'Fórmula de Integración:'}
                                        </span>
                                        <div className="calculus-banner-math">
                                            <InlineMath math={getCalculusFormulaPreview()} />
                                        </div>
                                    </div>
                                )}

                                {/* Mode toggle for Newton / Fixed Point */}
                                {isMultiVarMethod && (
                                    <div className="mode-toggle-group">
                                        <button
                                            type="button"
                                            className={`mode-toggle-btn ${nonlinearMode === 'SINGLE' ? 'active' : ''}`}
                                            onClick={() => setNonlinearMode('SINGLE')}
                                        >
                                            1 Ecuación
                                        </button>
                                        <button
                                            type="button"
                                            className={`mode-toggle-btn ${isNxN ? 'active' : ''}`}
                                            onClick={() => {
                                                setNonlinearMode('SYSTEM_NxN');
                                                setSystemSize(Math.max(3, systemSize));
                                            }}
                                        >
                                            Sistema N×N (3+)
                                        </button>
                                    </div>
                                )}

                                {/* NxN system inputs */}
                                {isNxN && isMultiVarMethod && (
                                    <div style={{ marginBottom: '6px' }}>
                                        <div className="system-size-bar">
                                            <label htmlFor="system-size">
                                                Número de funciones:
                                            </label>
                                            <input
                                                id="system-size"
                                                type="number"
                                                min={2}
                                                max={MAX_SYSTEM_SIZE}
                                                value={systemSize}
                                                onChange={(e) => {
                                                    const value = Number(e.target.value);
                                                    if (Number.isFinite(value)) {
                                                        setSystemSize(Math.max(2, Math.min(MAX_SYSTEM_SIZE, value)));
                                                    }
                                                }}
                                                className="system-size-number"
                                                aria-label="Número de funciones del sistema"
                                            />
                                            <span className="system-size-tag">
                                                ({systemSize}×{systemSize})
                                            </span>
                                        </div>

                                        {expressions.map((expr, idx) => {
                                            const varName = variables[idx] || DEFAULT_VARS[idx] || `v${idx+1}`;
                                            const methodLabel = isNewton ? `f${idx + 1}(${variables.join(',')}) = 0` : `g${idx + 1}(${variables.join(',')})  →  ${varName}`;
                                            return (
                                                <div key={idx} style={{ marginBottom: '8px' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                                                        <span className={`eq-badge ${idx === focusedExprIdx ? 'focused' : ''}`}>
                                                            {methodLabel}
                                                        </span>
                                                    </div>
                                                    <div style={{ position: 'relative' }}>
                                                        <input
                                                            type="text"
                                                            value={expr}
                                                            onFocus={() => setFocusedExprIdx(idx)}
                                                            onChange={(e) => {
                                                                const newExprs = [...expressions];
                                                                newExprs[idx] = e.target.value;
                                                                setExpressions(newExprs);
                                                            }}
                                                            placeholder={isNewton ? `ej. ${varName}^2 + ${variables.filter((_,i)=>i!==idx).join('*')} - 10` : `ej. (10 - ${variables.filter((_,i)=>i!==idx).join('*')}) / ${varName}`}
                                                            style={{
                                                                fontSize: '0.92rem', fontWeight: 600, color: 'transparent', caretColor: 'var(--text-primary)',
                                                                padding: '8px 10px', width: '100%', boxSizing: 'border-box',
                                                                border: idx === focusedExprIdx ? '2px solid var(--accent-blue)' : '1px solid var(--border-strong)',
                                                                borderRadius: '8px', outline: 'none'
                                                            }}
                                                        />
                                                        {expr && (
                                                            <div className="latex-input-overlay">
                                                                {latexPreviews[idx] ? <InlineMath math={latexPreviews[idx]} /> : expr}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}

                                        <div className="initial-guesses-box">
                                            <span className="initial-guesses-title">
                                                Valores iniciales
                                            </span>
                                            <div className="initial-guesses-grid">
                                                {variables.map((varName, idx) => (
                                                    <div key={idx}>
                                                        <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>{varName}<sup>(0)</sup></label>
                                                        <input
                                                            type="number" step="any"
                                                            value={initialPoints[idx] ?? ''}
                                                            onChange={(e) => {
                                                                const newPts = [...initialPoints];
                                                                newPts[idx] = e.target.value === '' ? 0 : Number(e.target.value);
                                                                setInitialPoints(newPts);
                                                            }}
                                                            style={{ padding: '6px 8px', fontSize: '0.88rem' }}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Single expression input (non-NxN) */}
                                {!(isNxN && isMultiVarMethod) && (
                                    <div style={{ marginTop: '4px' }}>
                                        <label style={{ display: 'block', marginBottom: '4px' }}>
                                            {isBairstow
                                                ? 'Polinomio P(x):'
                                                : isFixedPoint
                                                ? (autoIsolate ? 'Ecuación f(x) = 0:' : 'Función despejada g(x):')
                                                : isIntegration
                                                ? 'Función a integrar f(x):'
                                                : isDifferentiation
                                                ? 'Función a derivar f(x):'
                                                : 'Función f(x):'}
                                        </label>
                                        <div style={{ position: 'relative' }}>
                                            <input
                                                type="text"
                                                value={expression}
                                                onChange={(e) => setExpression(e.target.value)}
                                                placeholder={
                                                    isBairstow ? 'ej. x^5 - 3.5x^4 + 2.75x^3 ...' :
                                                    isFixedPoint ? (autoIsolate ? 'ej. x^3 - 2x - 5' : 'ej. (2x + 5)^(1/3)') :
                                                    isCalculusMethod ? 'ej. x^2, sin(x), e^x, x^3 - 2x' :
                                                    'ej. x^3 - 2x - 5'
                                                }
                                                style={{ fontSize: '0.95rem', fontWeight: 600, color: 'transparent', caretColor: 'var(--text-primary)', padding: '10px 12px', width: '100%', boxSizing: 'border-box' }}
                                            />
                                            {expression && (
                                                <div className="latex-input-overlay">
                                                    {latexPreview ? <InlineMath math={latexPreview} /> : expression}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Math Helper Bar */}
                                <MathHelperBar onInsert={handleHelperInsert} onDelete={handleHelperDelete} onClear={handleHelperClear} extraVars={isNxN && isMultiVarMethod ? variables : ['x']} />

                                {/* ─── DIFFERENTIATION PARAMETERS (x0, h) ─── */}
                                {isDifferentiation && (
                                    <div className="params-grid-2">
                                        <div>
                                            <label>{t('param_x0')} (x₀)</label>
                                            <input
                                                type="number"
                                                step="any"
                                                value={x0}
                                                onChange={(e) => setX0(e.target.value === '' ? 0 : Number(e.target.value))}
                                            />
                                        </div>
                                        <div>
                                            <label>{t('param_h')} (h)</label>
                                            <input
                                                type="number"
                                                step="any"
                                                value={h}
                                                onChange={(e) => setH(e.target.value === '' ? 0.1 : Number(e.target.value))}
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* ─── INTEGRATION PARAMETERS (a, b, n) ─── */}
                                {isIntegration && (
                                    <>
                                        <div className="params-grid-2">
                                            <div>
                                                <label>{t('param_a')}</label>
                                                <input
                                                    type="number"
                                                    step="any"
                                                    value={a}
                                                    onChange={(e) => setA(e.target.value === '' ? 0 : Number(e.target.value))}
                                                />
                                            </div>
                                            <div>
                                                <label>{t('param_b')}</label>
                                                <input
                                                    type="number"
                                                    step="any"
                                                    value={b}
                                                    onChange={(e) => setB(e.target.value === '' ? 1 : Number(e.target.value))}
                                                />
                                            </div>
                                        </div>
                                        <div style={{ marginTop: '2px' }}>
                                            {activeMethod === 'GAUSSIAN_QUADRATURE' ? (
                                                <>
                                                    <label>Puntos de Gauss-Legendre (n):</label>
                                                    <div className="method-selector-wrap">
                                                        <select
                                                            className="method-selector"
                                                            value={Math.min(Math.max(Math.round(n), 2), 5)}
                                                            onChange={(e) => setN(Number(e.target.value))}
                                                        >
                                                            <option value={2}>2 puntos (Exacto hasta grado 3)</option>
                                                            <option value={3}>3 puntos (Exacto hasta grado 5)</option>
                                                            <option value={4}>4 puntos (Exacto hasta grado 7)</option>
                                                            <option value={5}>5 puntos (Exacto hasta grado 9)</option>
                                                        </select>
                                                    </div>
                                                </>
                                            ) : (
                                                <>
                                                    <label>
                                                        {activeMethod === 'ROMBERG'
                                                            ? 'Niveles de extrapolación (k: 2 a 8):'
                                                            : activeMethod === 'SIMPSON_1_3'
                                                            ? 'Subintervalos (n debe ser par):'
                                                            : activeMethod === 'SIMPSON_3_8'
                                                            ? 'Subintervalos (n múltiplo de 3):'
                                                            : t('param_n')}
                                                    </label>
                                                    <input
                                                        type="number"
                                                        min={activeMethod === 'SIMPSON_3_8' ? 3 : activeMethod === 'SIMPSON_1_3' || activeMethod === 'ROMBERG' ? 2 : 1}
                                                        max={activeMethod === 'ROMBERG' ? 8 : 1000}
                                                        step={activeMethod === 'SIMPSON_1_3' ? 2 : activeMethod === 'SIMPSON_3_8' ? 3 : 1}
                                                        value={n}
                                                        onChange={(e) => setN(parseInt(e.target.value) || 2)}
                                                    />
                                                </>
                                            )}
                                        </div>
                                    </>
                                )}

                                {/* Single-var initial point (non-NxN) */}
                                {!(isNxN && isMultiVarMethod) && (isNewton || isFixedPoint) && (
                                    <div style={{ marginTop: '4px' }}>
                                        <label>{t('initial_points_label')} (x₀)</label>
                                        <input
                                            type="number" step="any"
                                            value={initialPoints[0] ?? ''}
                                            onChange={(e) => setInitialPoints([e.target.value === '' ? 0 : Number(e.target.value)])}
                                        />
                                    </div>
                                )}

                                {/* Fixed point: auto-isolate toggle */}
                                {!(isNxN && isMultiVarMethod) && isFixedPoint && (
                                    <div className="info-banner-blue">
                                        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '4px', cursor: 'pointer' }} onClick={() => setAutoIsolate(!autoIsolate)}>
                                            <input type="checkbox" checked={autoIsolate} onChange={() => { }} style={{ marginRight: '8px', width: 'auto' }} />
                                            <strong>{t('auto_isolate_label')}</strong>
                                        </div>
                                        <p style={{ margin: 0, opacity: 0.9 }}>{autoIsolate ? t('auto_isolate_desc') : t('msg_enter_gx')}</p>
                                    </div>
                                )}

                                {/* Bairstow settings */}
                                {isBairstow && (
                                    <>
                                        <div className="info-banner-indigo">
                                            <strong>Formato de entrada:</strong>
                                            <p style={{ margin: '3px 0 0 0' }}>Polinomio (<code>x^5 - 3.5x^4...</code>) o coeficientes separados por coma.</p>
                                        </div>
                                        <div className="params-grid-2">
                                            <div>
                                                <label>{t('param_r0' as any) || 'r₀:'}</label>
                                                <input type="number" step="any" value={r0} onChange={(e) => setR0(parseFloat(e.target.value) || 0)} />
                                            </div>
                                            <div>
                                                <label>{t('param_s0' as any) || 's₀:'}</label>
                                                <input type="number" step="any" value={s0} onChange={(e) => setS0(parseFloat(e.target.value) || 0)} />
                                            </div>
                                        </div>
                                    </>
                                )}

                                {/* Tolerance and Max Iterations (Only for iterative root-finding methods) */}
                                {!isCalculusMethod && (
                                    <div className="params-grid-2">
                                        <div>
                                            <label>{t('tolerance_label')}</label>
                                            <input type="number" step="any" value={tolerance} onChange={(e) => setTolerance(parseFloat(e.target.value) || 0.0001)} />
                                        </div>
                                        <div>
                                            <label>{t('max_iterations_label')}</label>
                                            <input type="number" value={maxIterations} onChange={(e) => setMaxIterations(parseInt(e.target.value) || 50)} />
                                        </div>
                                    </div>
                                )}

                                <div className="action-buttons-row">
                                    <button className="solve-btn-primary" style={{ flex: 1, margin: 0 }} onClick={() => handleKeyPress('=')}>
                                        <Play size={16} /> Calcular
                                    </button>
                                    <button className="reset-btn-secondary" onClick={() => handleKeyPress('AC')} title="Limpiar">
                                        <RotateCcw size={16} />
                                    </button>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Result box */}
                    {result && result !== '0' && (
                        <div className="result-summary-box">
                            <span className="result-summary-label">
                                {isDifferentiation ? 'Derivada Aproximada' : isIntegration ? 'Integral Aproximada' : 'Resultado'}
                            </span>
                            {allRoots && allRoots.length > 0 ? (
                                <div className="roots-badges-wrap">
                                    {allRoots.map((rootVal, idx) => (
                                        <span key={idx} className="root-badge">
                                            {rootVal}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <div className="result-summary-value">
                                    {(
                                        result === t('diverged') ||
                                        result === t('error') ||
                                        (!isLinearSystem && Number.isNaN(Number(result))) ||
                                        (isLinearSystem && !result.startsWith('X =') && result !== t('converged'))
                                    )
                                        ? <span style={{ color: 'var(--accent-danger)', fontSize: '0.95rem' }}>{result}</span>
                                        : (
                                            <span>
                                                {isLinearSystem
                                                    ? result
                                                    : isDifferentiation
                                                    ? `f'(${x0}) ≈ ${result}`
                                                    : isIntegration
                                                    ? `I ≈ ${result}`
                                                    : `x ≈ ${result}`}
                                            </span>
                                        )
                                    }
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Column 2: Graph, Table & Step-by-Step */}
            <div className="data-column">
                {iterations.length > 0 && (
                    <MethodGraph
                        activeMethod={activeMethod}
                        expression={expression}
                        iterations={iterations}
                        x0={x0}
                        h={h}
                        a={a}
                        b={b}
                        n={n}
                        isNxNSystem={(isNxN && isMultiVarMethod) || isNewtonSystem}
                    />
                )}
                <div className="table-row">
                    <IterationTable iterations={iterations} onViewStep={setSelectedStep} activeMethod={activeMethod} isNxNSystem={(isNxN && isMultiVarMethod) || isNewtonSystem} systemVars={variables} />
                </div>
                <div className="step-row">
                    <StepByStepView step={selectedStep} activeMethod={activeMethod} systemVars={variables} />
                </div>
            </div>
        </div>
    );
};
