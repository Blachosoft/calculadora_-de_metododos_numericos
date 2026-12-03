import React from 'react';
import { IterationStep } from '../../../shared/types';
import { Eye } from 'lucide-react';
import { useLanguage } from '../../../shared/i18n/LanguageContext';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { formatNumber } from '../../../shared/utils/mathUtils';
import './IterationTable.css';

import { InlineMath } from 'react-katex';

interface IterationTableProps {
    iterations: IterationStep[];
    onViewStep: (step: IterationStep) => void;
    activeMethod: string | null;
    isNxNSystem?: boolean;
    systemVars?: string[];
}

export const IterationTable: React.FC<IterationTableProps> = ({ iterations, onViewStep, activeMethod, isNxNSystem, systemVars }) => {
    const { t } = useLanguage();
    const { theme } = useTheme();

    if (iterations.length === 0) {
        return <div className="no-data">{t('no_data')}</div>;
    }

    const isFixedPointLike = activeMethod === 'SUCCESSIVE_APPROXIMATION' || activeMethod === 'SEQUENTIAL_ITERATION';
    const isBairstow = activeMethod === 'BAIRSTOW';
    const isLinearSystem = activeMethod === 'JACOBI' || activeMethod === 'GAUSS_SEIDEL';
    const isNonlinearNxN = Boolean(
        isNxNSystem ||
        (!isLinearSystem && iterations.some(s => (s.xiVector && s.xiVector.length >= 2) || (s.fVals && s.fVals.length >= 2)))
    );
    const isDifferentiation = ['FORWARD_DIFFERENCE', 'BACKWARD_DIFFERENCE', 'THREE_POINT', 'FIVE_POINT', 'DIFFERENTIATION_ANALYSIS'].includes(activeMethod!);
    const isIntegration = ['TRAPEZOIDAL', 'SIMPSON_1_3', 'SIMPSON_3_8', 'ROMBERG', 'GAUSSIAN_QUADRATURE'].includes(activeMethod!);
    const isCalculusMethod = isDifferentiation || isIntegration;
    const colors = theme === 'dark'
        ? ['#60a5fa', '#34d399', '#818cf8', '#38bdf8', '#fbbf24', '#a78bfa', '#2dd4bf', '#fb7185', '#93c5fd', '#22d3ee']
        : ['#2563eb', '#059669', '#4f46e5', '#0284c7', '#d97706', '#7c3aed', '#0d9488', '#e11d48', '#6366f1', '#0891b2'];
    const varNames = systemVars && systemVars.length > 0
        ? systemVars
        : (iterations[0]?.xiVector || []).map((_, i) => `x${i + 1}`);

    const renderVector = (vec?: number[], names?: string[]) => {
        if (!vec) return null;
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', alignItems: 'flex-start', fontSize: '0.85em' }}>
                {vec.map((v, i) => (
                    <span key={i} style={{ color: colors[i % colors.length], fontWeight: 'bold' }}>
                        {names?.[i] || `x${i+1}`} = {formatNumber(v)}
                    </span>
                ))}
            </div>
        );
    };

    return (
        <div className="table-container">
            <h3>{isCalculusMethod ? t('table_title_simple') : t('iteration_table_title')}</h3>
            <div className="table-wrapper">
                <table>
                    <thead>
                        <tr>
                            <th>{isCalculusMethod ? 'Método / Nivel' : t('col_iteration')}</th>
                            {isLinearSystem || isNonlinearNxN ? (
                                <>
                                    <th><InlineMath math="\vec{X}_n" /></th>
                                    {isNonlinearNxN && isFixedPointLike && <th><InlineMath math="G(\vec{X}_n)" /></th>}
                                    {isNonlinearNxN && activeMethod === 'NEWTON' && <th><InlineMath math="F(\vec{X}_n)" /></th>}
                                    <th><InlineMath math="\vec{X}_{n+1}" /></th>
                                </>
                            ) : isBairstow ? (
                                <>
                                    <th><InlineMath math="n" /></th>
                                    <th><InlineMath math="r_k" /></th>
                                    <th><InlineMath math="s_k" /></th>
                                    <th><InlineMath math="b_1" /></th>
                                    <th><InlineMath math="b_0" /></th>
                                    <th><InlineMath math="\Delta r" /></th>
                                    <th><InlineMath math="\Delta s" /></th>
                                    <th><InlineMath math="r_{k+1}" /></th>
                                    <th><InlineMath math="s_{k+1}" /></th>
                                </>
                            ) : (
                                <>
                                    {activeMethod === 'SECANT' && <th><InlineMath math="x_{n-1}" /></th>}
                                    {isDifferentiation ? (
                                        <>
                                             <th><InlineMath math="x_0" /></th>
                                             <th><InlineMath math="h" /></th>
                                             <th><InlineMath math="f'(x_0)" /></th>
                                             <th>{t('col_real_val' as any)}</th>
                                             <th>{t('col_error')}</th>
                                         </>
                                     ) : isIntegration ? (
                                         <>
                                             <th><InlineMath math="[a, b]" /></th>
                                             <th><InlineMath math="h" /></th>
                                             <th><InlineMath math="\int_a^b f(x)dx" /></th>
                                             <th>{t('col_real_val' as any)}</th>
                                             <th>{t('col_error')}</th>
                                         </>
                                     ) : (
                                         <>
                                             <th><InlineMath math="x_n" /></th>
                                             {activeMethod === 'NEWTON' && <th><InlineMath math="f(x_n)" /></th>}
                                             {activeMethod === 'NEWTON' && <th><InlineMath math="f'(x_n)" /></th>}
                                             {activeMethod === 'SECANT' && <th><InlineMath math="f(x_n)" /></th>}
                                             {isFixedPointLike && <th><InlineMath math="g(x_n)" /></th>}
                                             {isFixedPointLike && <th><InlineMath math="|g'(x_n)|" /></th>}
                                             <th><InlineMath math="x_{n+1}" /></th>
                                         </>
                                     )}
                                </>
                            )}
                            {!isCalculusMethod && (
                                <th>{isLinearSystem ? t('col_error_rel') : t('col_error')}</th>
                            )}
                            <th style={{ textAlign: 'center' }}>{t('col_view')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {iterations.map((step) => (
                            <tr key={step.iteration} className={step.isDivergent ? 'row-divergent' : ''}>
                                <td style={isCalculusMethod ? { fontWeight: 700, color: 'var(--text-primary)' } : undefined}>
                                    {isCalculusMethod ? (step.details?.split(',')[0] || step.iteration) : step.iteration}
                                </td>
                                {isLinearSystem || isNonlinearNxN ? (
                                    <>
                                        <td>{renderVector(step.xiVector, varNames)}</td>
                                        {isNonlinearNxN && isFixedPointLike && <td>{renderVector(step.fVals || step.xiPlus1Vector, varNames)}</td>}
                                        {isNonlinearNxN && activeMethod === 'NEWTON' && <td>{renderVector(step.fVals, varNames.map((_, i) => `f${i + 1}`))}</td>}
                                        <td>{renderVector(step.xiPlus1Vector, varNames)}</td>
                                    </>
                                ) : isBairstow ? (
                                    <>
                                        <td style={{ fontWeight: 'bold', color: 'var(--accent-indigo)' }}>{step.factorDegree}</td>
                                        <td>{formatNumber(step.r)}</td>
                                        <td>{formatNumber(step.s)}</td>
                                        <td style={{ color: 'var(--accent-cyan)' }}>{formatNumber(step.b1)}</td>
                                        <td style={{ color: 'var(--accent-cyan)' }}>{formatNumber(step.b0)}</td>
                                        <td style={{ color: 'var(--accent-blue)' }}>{formatNumber(step.dr)}</td>
                                        <td style={{ color: 'var(--accent-blue)' }}>{formatNumber(step.ds)}</td>
                                        <td style={{ fontWeight: '600' }}>{formatNumber(step.nextR)}</td>
                                        <td style={{ fontWeight: '600' }}>{formatNumber(step.nextS)}</td>
                                    </>
                                ) : (
                                    <>
                                        {activeMethod === 'SECANT' && <td>{formatNumber(step.xiMinus1)}</td>}
                                        {isDifferentiation ? (
                                            <>
                                                <td>{formatNumber(step.xi)}</td>
                                                <td style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{step.details?.match(/h=([\d.-]+)/)?.[1] || 'h'}</td>
                                                <td style={{ color: 'var(--accent-blue)', fontWeight: 700 }}>{formatNumber(step.xiPlus1)}</td>
                                                <td style={{ color: 'var(--accent-success)', fontWeight: 700 }}>{step.symbolicFormula?.split('=')[1]?.trim() || '-'}</td>
                                                <td style={{ color: 'var(--accent-danger)', fontWeight: 600 }}>{formatNumber(step.error)}</td>
                                            </>
                                        ) : isIntegration ? (
                                            <>
                                                <td>[{formatNumber(step.xi)}, {formatNumber(step.f0)}]</td>
                                                <td style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{formatNumber(step.fx)}</td>
                                                <td style={{ color: 'var(--accent-blue)', fontWeight: 700 }}>{formatNumber(step.xiPlus1)}</td>
                                                <td style={{ color: 'var(--accent-success)', fontWeight: 700 }}>{step.symbolicFormula?.split('=')[1]?.trim() || '-'}</td>
                                                <td style={{ color: 'var(--accent-danger)', fontWeight: 600 }}>{formatNumber(step.error)}</td>
                                            </>
                                        ) : (
                                            <>
                                                <td>{formatNumber(step.xi)}</td>
                                                {(activeMethod === 'NEWTON' || activeMethod === 'SECANT') && <td>{formatNumber(step.fx)}</td>}
                                                {activeMethod === 'NEWTON' && <td>{formatNumber(step.fPrimeX)}</td>}
                                                {isFixedPointLike && <td>{formatNumber(step.fx)}</td>}
                                                {isFixedPointLike && (
                                                    <td className={step.isDivergent ? 'text-divergent' : 'text-convergent'}>
                                                        {formatNumber(step.gPrimeValue)}
                                                        {step.isDivergent && <span className="divergence-icon" title="Divergence condition: |g'(x)| >= 1">⚠️</span>}
                                                    </td>
                                                )}
                                                <td>{formatNumber(step.xiPlus1)}</td>
                                            </>
                                        )}
                                    </>
                                )}
                                {!isCalculusMethod && (
                                    <td>
                                        {step.errorVector ? (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', alignItems: 'flex-start', fontSize: '0.85em' }}>
                                                {step.errorVector.map((e, i) => (
                                                    <span key={i} style={{ color: colors[i % colors.length] }}>
                                                        {formatNumber(e)}
                                                    </span>
                                                ))}
                                                <span style={{ fontWeight: 'bold', marginTop: '2px', borderTop: '1px solid var(--border-strong)', paddingTop: '2px' }}>Max: {formatNumber(step.error)}</span>
                                            </div>
                                        ) : (
                                            formatNumber(step.error)
                                        )}
                                    </td>
                                )}
                                <td style={{ textAlign: 'center', verticalAlign: 'middle', padding: '12px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
                                        <button className="view-btn" style={{ display: 'inline-flex', justifyContent: 'center', alignItems: 'center' }} onClick={() => onViewStep(step)} title="View Step Details">
                                            <Eye size={18} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
