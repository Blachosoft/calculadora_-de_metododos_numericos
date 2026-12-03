import React, { useMemo } from 'react';
import { evaluate } from 'mathjs';
import { TrendingUp } from 'lucide-react';
import { IterationStep, NumericalMethod } from '../../../shared/types';
import { formatNumber, normalizeExpression } from '../../../shared/utils/mathUtils';
import { GAUSS_LEGENDRE_TABLE } from '../../../infrastructure/numerical/integration/IntegrationMethod';
import './MethodGraph.css';

interface MethodGraphProps {
    activeMethod: NumericalMethod | null;
    expression: string;
    iterations: IterationStep[];
    x0?: number;
    h?: number;
    a?: number;
    b?: number;
    n?: number;
    isNxNSystem?: boolean;
}

export const MethodGraph: React.FC<MethodGraphProps> = ({
    activeMethod,
    expression,
    iterations,
    x0 = 0,
    h = 0.1,
    a = 0,
    b = 1,
    n = 4,
    isNxNSystem = false
}) => {
    const isDifferentiation = ['FORWARD_DIFFERENCE', 'BACKWARD_DIFFERENCE', 'THREE_POINT', 'FIVE_POINT', 'DIFFERENTIATION_ANALYSIS'].includes(activeMethod || '');
    const isIntegration = ['TRAPEZOIDAL', 'SIMPSON_1_3', 'SIMPSON_3_8', 'ROMBERG', 'GAUSSIAN_QUADRATURE'].includes(activeMethod || '');
    const isLinearSystem = activeMethod === 'JACOBI' || activeMethod === 'GAUSS_SEIDEL';
    const isConvergencePlot = isLinearSystem || isNxNSystem;

    const plotData = useMemo(() => {
        if (!activeMethod || iterations.length === 0) return null;

        const W = 680;
        const H = 260;
        const padL = 54;
        const padR = 24;
        const padT = 20;
        const padB = 34;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;

        // 1. Convergence chart for Linear Systems & NxN Non-Linear Systems
        if (isConvergencePlot) {
            const errors = iterations.map((it, idx) => ({
                k: it.iteration || idx + 1,
                err: Number.isFinite(it.error) ? Math.max(0, it.error) : 0
            }));
            if (errors.length === 0) return null;

            const maxK = Math.max(2, errors.length);
            const maxErr = Math.max(...errors.map(e => e.err), 1e-6);
            const minErr = 0;

            const toX = (k: number) => padL + ((k - 1) / Math.max(1, maxK - 1)) * plotW;
            const toY = (val: number) => padT + plotH - ((val - minErr) / (maxErr - minErr || 1)) * plotH;

            const pathPoints = errors.map(p => `${toX(p.k).toFixed(1)},${toY(p.err).toFixed(1)}`);
            const linePath = `M ${pathPoints.join(' L ')}`;
            const areaPath = `${linePath} L ${toX(errors[errors.length - 1].k).toFixed(1)},${(padT + plotH).toFixed(1)} L ${toX(errors[0].k).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

            return {
                mode: 'CONVERGENCE' as const,
                W, H, padL, padR, padT, padB, plotW, plotH,
                linePath,
                areaPath,
                dots: errors.map(p => ({ cx: toX(p.k), cy: toY(p.err), label: `Iter ${p.k}: ${formatNumber(p.err)}`, k: p.k })),
                yTicks: [0, 0.25, 0.5, 0.75, 1].map(t => ({
                    y: padT + plotH * (1 - t),
                    val: minErr + t * (maxErr - minErr)
                }))
            };
        }

        // Evaluate 1D expression f(x)
        const normExpr = normalizeExpression(expression);
        if (!normExpr.trim()) return null;

        const safeEval = (xVal: number): number | null => {
            try {
                const v = evaluate(normExpr, { x: xVal });
                return typeof v === 'number' && Number.isFinite(v) ? v : null;
            } catch {
                return null;
            }
        };

        // Determine [xMin, xMax]
        let xMin = -5;
        let xMax = 5;

        if (isIntegration) {
            const lo = Math.min(a, b);
            const hi = Math.max(a, b);
            const span = Math.max(hi - lo, 0.5);
            xMin = lo - span * 0.18;
            xMax = hi + span * 0.18;
        } else if (isDifferentiation) {
            const stepAbs = Math.max(Math.abs(h), 0.05);
            const factor = activeMethod === 'FIVE_POINT' ? 3.2 : 2.5;
            xMin = x0 - factor * stepAbs;
            xMax = x0 + factor * stepAbs;
        } else {
            // 1D Root finding (Newton, Fixed Point, Bairstow, Secant)
            const xs = iterations.flatMap(it => [it.xi, it.xiPlus1]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
            if (xs.length > 0) {
                const minIt = Math.min(...xs);
                const maxIt = Math.max(...xs);
                const span = Math.max(maxIt - minIt, 2);
                xMin = minIt - span * 0.35;
                xMax = maxIt + span * 0.35;
            }
        }

        const samples = 160;
        const curvePts: { x: number; y: number }[] = [];
        for (let i = 0; i <= samples; i++) {
            const xv = xMin + (i / samples) * (xMax - xMin);
            const yv = safeEval(xv);
            if (yv !== null) {
                curvePts.push({ x: xv, y: yv });
            }
        }
        if (curvePts.length < 2) return null;

        let yMin = Math.min(...curvePts.map(p => p.y));
        let yMax = Math.max(...curvePts.map(p => p.y));

        if (isIntegration || !isDifferentiation) {
            yMin = Math.min(yMin, 0);
            yMax = Math.max(yMax, 0);
        }

        if (isDifferentiation) {
            const slope = iterations[0]?.xiPlus1 ?? 0;
            const y0 = safeEval(x0) ?? 0;
            const tanY1 = y0 + slope * (xMin - x0);
            const tanY2 = y0 + slope * (xMax - x0);
            yMin = Math.min(yMin, tanY1, tanY2);
            yMax = Math.max(yMax, tanY1, tanY2);
        }

        const ySpan = Math.max(yMax - yMin, 1e-4);
        yMin -= ySpan * 0.12;
        yMax += ySpan * 0.12;

        const toX = (xv: number) => padL + ((xv - xMin) / (xMax - xMin || 1)) * plotW;
        const toY = (yv: number) => padT + plotH - ((yv - yMin) / (yMax - yMin || 1)) * plotH;

        const curvePath = curvePts
            .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.x).toFixed(1)},${toY(p.y).toFixed(1)}`)
            .join(' ');

        const zeroY = toY(0);
        const zeroX = toX(0);

        // Build mode-specific overlays
        if (isIntegration) {
            const lo = Math.min(a, b);
            const hi = Math.max(a, b);
            const intSamples = 100;
            const areaCoords: string[] = [`M ${toX(lo).toFixed(1)},${zeroY.toFixed(1)}`];
            for (let i = 0; i <= intSamples; i++) {
                const xv = lo + (i / intSamples) * (hi - lo);
                const yv = safeEval(xv) ?? 0;
                areaCoords.push(`L ${toX(xv).toFixed(1)},${toY(yv).toFixed(1)}`);
            }
            areaCoords.push(`L ${toX(hi).toFixed(1)},${zeroY.toFixed(1)} Z`);

            const nodesList: { cx: number; cy: number; xVal: number; yVal: number }[] = [];
            let trapPolygon = '';

            if (activeMethod === 'GAUSSIAN_QUADRATURE') {
                const pts = Math.min(Math.max(Math.round(n), 2), 5);
                const { nodes } = GAUSS_LEGENDRE_TABLE[pts];
                nodes.forEach(ti => {
                    const xv = ((b - a) / 2) * ti + (b + a) / 2;
                    const yv = safeEval(xv) ?? 0;
                    nodesList.push({ cx: toX(xv), cy: toY(yv), xVal: xv, yVal: yv });
                });
            } else {
                const intervals = activeMethod === 'ROMBERG'
                    ? Math.pow(2, Math.min(Math.max(Math.round(n) - 1, 1), 4))
                    : Math.min(Math.max(Math.round(n), 1), 24);
                const stepH = (b - a) / intervals;
                const trapPts: string[] = [`M ${toX(a).toFixed(1)},${zeroY.toFixed(1)}`];
                for (let i = 0; i <= intervals; i++) {
                    const xv = a + i * stepH;
                    const yv = safeEval(xv) ?? 0;
                    nodesList.push({ cx: toX(xv), cy: toY(yv), xVal: xv, yVal: yv });
                    trapPts.push(`L ${toX(xv).toFixed(1)},${toY(yv).toFixed(1)}`);
                }
                trapPts.push(`L ${toX(b).toFixed(1)},${zeroY.toFixed(1)} Z`);
                if (activeMethod === 'TRAPEZOIDAL') {
                    trapPolygon = trapPts.join(' ');
                }
            }

            return {
                mode: 'INTEGRATION' as const,
                W, H, padL, padR, padT, padB, plotW, plotH,
                curvePath,
                zeroY,
                zeroX,
                areaPath: areaCoords.join(' '),
                trapPolygon,
                nodesList,
                yTicks: [0, 0.5, 1].map(t => ({ y: padT + plotH * (1 - t), val: yMin + t * (yMax - yMin) })),
                xTicks: [0, 0.25, 0.5, 0.75, 1].map(t => ({ x: padL + plotW * t, val: xMin + t * (xMax - xMin) }))
            };
        }

        if (isDifferentiation) {
            const slope = iterations[0]?.xiPlus1 ?? 0;
            const y0 = safeEval(x0) ?? 0;
            const tanLine = {
                x1: toX(xMin),
                y1: toY(y0 + slope * (xMin - x0)),
                x2: toX(xMax),
                y2: toY(y0 + slope * (xMax - x0))
            };

            const stencilOffsets =
                activeMethod === 'FORWARD_DIFFERENCE' ? [0, 1] :
                activeMethod === 'BACKWARD_DIFFERENCE' ? [-1, 0] :
                activeMethod === 'FIVE_POINT' ? [-2, -1, 0, 1, 2] :
                [-1, 0, 1];

            const stencilNodes = stencilOffsets.map(k => {
                const xv = x0 + k * h;
                const yv = safeEval(xv) ?? 0;
                return {
                    cx: toX(xv),
                    cy: toY(yv),
                    isCenter: k === 0,
                    label: k === 0 ? `x₀=${formatNumber(xv)}` : `x₀${k > 0 ? '+' : ''}${k}h`
                };
            });

            return {
                mode: 'DIFFERENTIATION' as const,
                W, H, padL, padR, padT, padB, plotW, plotH,
                curvePath,
                zeroY,
                zeroX,
                tanLine,
                stencilNodes,
                yTicks: [0, 0.5, 1].map(t => ({ y: padT + plotH * (1 - t), val: yMin + t * (yMax - yMin) })),
                xTicks: [0, 0.25, 0.5, 0.75, 1].map(t => ({ x: padL + plotW * t, val: xMin + t * (xMax - xMin) }))
            };
        }

        // Default 1D Root-Finding
        const lastStep = iterations[iterations.length - 1];
        const rootX = lastStep?.xiPlus1 ?? lastStep?.xi ?? 0;
        const rootY = safeEval(rootX) ?? 0;
        const iterDots = iterations.slice(0, 8).map((it, idx) => {
            const xv = it.xi;
            const yv = safeEval(xv) ?? 0;
            return { cx: toX(xv), cy: toY(yv), label: `x_${idx}` };
        });

        return {
            mode: 'ROOT_1D' as const,
            W, H, padL, padR, padT, padB, plotW, plotH,
            curvePath,
            zeroY,
            zeroX,
            iterDots,
            rootPoint: { cx: toX(rootX), cy: toY(rootY), xVal: rootX },
            yTicks: [0, 0.5, 1].map(t => ({ y: padT + plotH * (1 - t), val: yMin + t * (yMax - yMin) })),
            xTicks: [0, 0.25, 0.5, 0.75, 1].map(t => ({ x: padL + plotW * t, val: xMin + t * (xMax - xMin) }))
        };
    }, [activeMethod, expression, iterations, x0, h, a, b, n, isConvergencePlot, isIntegration, isDifferentiation]);

    if (!plotData) return null;

    return (
        <div className="method-graph-card">
            <div className="method-graph-header">
                <h3 className="method-graph-title">
                    <TrendingUp size={18} color="var(--accent-blue)" />
                    {plotData.mode === 'INTEGRATION' && 'Representación Gráfica del Área bajo la Curva'}
                    {plotData.mode === 'DIFFERENTIATION' && 'Interpretación Geométrica de la Derivada (Recta Tangente)'}
                    {plotData.mode === 'ROOT_1D' && 'Gráfica de la Función y Convergencia a la Raíz'}
                    {plotData.mode === 'CONVERGENCE' && 'Gráfico de Convergencia del Error por Iteración'}
                </h3>

                <div className="method-graph-legend">
                    {plotData.mode === 'INTEGRATION' && (
                        <>
                            <span className="legend-item"><span className="legend-line" style={{ background: 'var(--accent-blue)' }} /> f(x)</span>
                            <span className="legend-item"><span className="legend-swatch" style={{ background: 'var(--graph-area-fill)', border: '1px solid var(--accent-blue)' }} /> Área Integrada [a, b]</span>
                            <span className="legend-item"><span className="legend-dot" style={{ background: 'var(--accent-success)' }} /> Nodos xᵢ</span>
                        </>
                    )}
                    {plotData.mode === 'DIFFERENTIATION' && (
                        <>
                            <span className="legend-item"><span className="legend-line" style={{ background: 'var(--accent-blue)' }} /> f(x)</span>
                            <span className="legend-item"><span className="legend-line" style={{ background: 'var(--accent-success)' }} /> Tangente Aproximada</span>
                            <span className="legend-item"><span className="legend-dot" style={{ background: 'var(--accent-danger)' }} /> Punto x₀</span>
                        </>
                    )}
                    {plotData.mode === 'ROOT_1D' && (
                        <>
                            <span className="legend-item"><span className="legend-line" style={{ background: 'var(--accent-blue)' }} /> f(x)</span>
                            <span className="legend-item"><span className="legend-dot" style={{ background: 'var(--graph-amber)' }} /> Iteraciones xₖ</span>
                            <span className="legend-item"><span className="legend-dot" style={{ background: 'var(--accent-success)' }} /> Raíz Aproximada</span>
                        </>
                    )}
                    {plotData.mode === 'CONVERGENCE' && (
                        <span className="legend-item"><span className="legend-line" style={{ background: 'var(--accent-blue)' }} /> Error Máximo ||ΔX||</span>
                    )}
                </div>
            </div>

            <div className="method-graph-svg-wrap">
                <svg
                    viewBox={`0 0 ${plotData.W} ${plotData.H}`}
                    className="method-graph-svg"
                    role="img"
                    aria-label="Gráfico del método numérico"
                >
                    {/* Grid lines */}
                    {plotData.yTicks.map((t, i) => (
                        <g key={`yt-${i}`}>
                            <line
                                x1={plotData.padL}
                                y1={t.y}
                                x2={plotData.W - plotData.padR}
                                y2={t.y}
                                stroke="var(--graph-grid)"
                                strokeDasharray="4 4"
                            />
                            <text
                                x={plotData.padL - 8}
                                y={t.y + 4}
                                textAnchor="end"
                                fontSize="10"
                                fill="var(--graph-label)"
                                fontFamily="Inter, sans-serif"
                            >
                                {Number(t.val.toFixed(2))}
                            </text>
                        </g>
                    ))}

                    {plotData.mode !== 'CONVERGENCE' && plotData.xTicks.map((t, i) => (
                        <g key={`xt-${i}`}>
                            <line
                                x1={t.x}
                                y1={plotData.padT}
                                x2={t.x}
                                y2={plotData.H - plotData.padB}
                                stroke="var(--graph-grid-subtle)"
                            />
                            <text
                                x={t.x}
                                y={plotData.H - 10}
                                textAnchor="middle"
                                fontSize="10"
                                fill="var(--graph-label)"
                                fontFamily="Inter, sans-serif"
                            >
                                {Number(t.val.toFixed(2))}
                            </text>
                        </g>
                    ))}

                    {/* Zero Axes */}
                    {plotData.mode !== 'CONVERGENCE' && plotData.zeroY >= plotData.padT && plotData.zeroY <= plotData.H - plotData.padB && (
                        <line
                            x1={plotData.padL}
                            y1={plotData.zeroY}
                            x2={plotData.W - plotData.padR}
                            y2={plotData.zeroY}
                            stroke="var(--graph-axis)"
                            strokeWidth="1.5"
                        />
                    )}
                    {plotData.mode !== 'CONVERGENCE' && plotData.zeroX >= plotData.padL && plotData.zeroX <= plotData.W - plotData.padR && (
                        <line
                            x1={plotData.zeroX}
                            y1={plotData.padT}
                            x2={plotData.zeroX}
                            y2={plotData.H - plotData.padB}
                            stroke="var(--graph-axis)"
                            strokeWidth="1.5"
                        />
                    )}

                    {/* Mode: CONVERGENCE */}
                    {plotData.mode === 'CONVERGENCE' && (
                        <>
                            <path d={plotData.areaPath} fill="var(--graph-conv-fill)" />
                            <path d={plotData.linePath} fill="none" stroke="var(--accent-blue)" strokeWidth="2.5" />
                            {plotData.dots.map((d, idx) => (
                                <g key={idx}>
                                    <circle cx={d.cx} cy={d.cy} r={4} fill="var(--accent-blue)" stroke="var(--graph-point-stroke)" strokeWidth="1.5">
                                        <title>{d.label}</title>
                                    </circle>
                                    {(idx === 0 || idx === plotData.dots.length - 1 || idx % Math.ceil(plotData.dots.length / 6) === 0) && (
                                        <text x={d.cx} y={plotData.H - 10} textAnchor="middle" fontSize="10" fill="var(--graph-label)">
                                            k={d.k}
                                        </text>
                                    )}
                                </g>
                            ))}
                        </>
                    )}

                    {/* Mode: INTEGRATION */}
                    {plotData.mode === 'INTEGRATION' && (
                        <>
                            <path d={plotData.areaPath} fill="var(--graph-area-fill)" />
                            {plotData.trapPolygon && (
                                <path d={plotData.trapPolygon} fill="var(--graph-trap-fill)" stroke="var(--accent-success)" strokeWidth="1.2" strokeDasharray="4 2" />
                            )}
                            {plotData.nodesList.map((nd, i) => (
                                <g key={i}>
                                    <line
                                        x1={nd.cx}
                                        y1={ Math.min(Math.max(plotData.zeroY, plotData.padT), plotData.H - plotData.padB) }
                                        x2={nd.cx}
                                        y2={nd.cy}
                                        stroke="var(--graph-axis)"
                                        strokeWidth="1"
                                        strokeDasharray="3 3"
                                    />
                                </g>
                            ))}
                            <path d={plotData.curvePath} fill="none" stroke="var(--accent-blue)" strokeWidth="2.5" />
                            {plotData.nodesList.map((nd, i) => (
                                <circle key={`c-${i}`} cx={nd.cx} cy={nd.cy} r={3.8} fill="var(--accent-success)" stroke="var(--graph-point-stroke)" strokeWidth="1.5">
                                    <title>{`x = ${formatNumber(nd.xVal)}, f(x) = ${formatNumber(nd.yVal)}`}</title>
                                </circle>
                            ))}
                        </>
                    )}

                    {/* Mode: DIFFERENTIATION */}
                    {plotData.mode === 'DIFFERENTIATION' && (
                        <>
                            <path d={plotData.curvePath} fill="none" stroke="var(--accent-blue)" strokeWidth="2.5" />
                            <line
                                x1={plotData.tanLine.x1}
                                y1={plotData.tanLine.y1}
                                x2={plotData.tanLine.x2}
                                y2={plotData.tanLine.y2}
                                stroke="var(--accent-success)"
                                strokeWidth="2.2"
                                strokeDasharray="6 3"
                            />
                            {plotData.stencilNodes.map((nd, i) => (
                                <g key={i}>
                                    <circle
                                        cx={nd.cx}
                                        cy={nd.cy}
                                        r={nd.isCenter ? 5.5 : 4}
                                        fill={nd.isCenter ? 'var(--accent-danger)' : 'var(--accent-indigo)'}
                                        stroke="var(--graph-point-stroke)"
                                        strokeWidth="1.5"
                                    >
                                        <title>{nd.label}</title>
                                    </circle>
                                </g>
                            ))}
                        </>
                    )}

                    {/* Mode: ROOT_1D */}
                    {plotData.mode === 'ROOT_1D' && (
                        <>
                            <path d={plotData.curvePath} fill="none" stroke="var(--accent-blue)" strokeWidth="2.5" />
                            {plotData.iterDots.map((d, i) => (
                                <circle key={i} cx={d.cx} cy={d.cy} r={3.5} fill="var(--graph-amber)" stroke="var(--graph-point-stroke)" strokeWidth="1.2">
                                    <title>{d.label}</title>
                                </circle>
                            ))}
                            <circle
                                cx={plotData.rootPoint.cx}
                                cy={plotData.rootPoint.cy}
                                r={6}
                                fill="var(--accent-success)"
                                stroke="var(--graph-point-stroke)"
                                strokeWidth="2"
                            >
                                <title>{`Raíz ≈ ${formatNumber(plotData.rootPoint.xVal)}`}</title>
                            </circle>
                        </>
                    )}
                </svg>
            </div>
        </div>
    );
};
