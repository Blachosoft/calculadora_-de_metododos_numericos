import { NumericalMethodSolver } from '../../../domain/interfaces/NumericalMethodSolver';
import { MathEvaluator } from '../../../domain/interfaces/MathEvaluator';
import { IterationStep, MethodConfig, MethodResult } from '../../../shared/types';
import { formatNumber } from '../../../shared/utils/mathUtils';

export const GAUSS_LEGENDRE_TABLE: Record<number, { nodes: number[]; weights: number[] }> = {
    2: {
        nodes: [-0.5773502691896257, 0.5773502691896257],
        weights: [1.0, 1.0]
    },
    3: {
        nodes: [-0.7745966692414834, 0.0, 0.7745966692414834],
        weights: [0.5555555555555556, 0.8888888888888888, 0.5555555555555556]
    },
    4: {
        nodes: [-0.8611363115940526, -0.3399810435848563, 0.3399810435848563, 0.8611363115940526],
        weights: [0.3478548451374538, 0.6521451548625461, 0.6521451548625461, 0.3478548451374538]
    },
    5: {
        nodes: [-0.9061798459386640, -0.5384693101056831, 0.0, 0.5384693101056831, 0.9061798459386640],
        weights: [0.2369268850561891, 0.4786286704993665, 0.5688888888888889, 0.4786286704993665, 0.2369268850561891]
    }
};

export function computeReferenceIntegral(f: (x: number) => number, a: number, b: number): number {
    const subIntervals = 40;
    const h = (b - a) / subIntervals;
    const { nodes, weights } = GAUSS_LEGENDRE_TABLE[5];
    let total = 0;
    for (let k = 0; k < subIntervals; k++) {
        const subA = a + k * h;
        const subB = subA + h;
        const half = (subB - subA) / 2;
        const mid = (subA + subB) / 2;
        let subSum = 0;
        for (let i = 0; i < nodes.length; i++) {
            subSum += weights[i] * f(half * nodes[i] + mid);
        }
        total += half * subSum;
    }
    return total;
}

export class IntegrationMethod implements NumericalMethodSolver {
    constructor(private evaluator: MathEvaluator) { }

    solve(config: MethodConfig): MethodResult {
        const { expression, method, a = 0, b = 1, n = 10 } = config;
        let result = 0;
        let formula = '';
        let symbolicFormula = '';

        const f = (x: number) => this.evaluator.evaluate(expression, { x });

        try {
            const realIntegral = computeReferenceIntegral(f, a, b);
            const realSymTex = `I_{real} = ${formatNumber(realIntegral)}`;

            switch (method) {
                case 'TRAPEZOIDAL': {
                    const intervals = Math.max(1, Math.round(n));
                    const h = (b - a) / intervals;
                    let sum = f(a) + f(b);
                    for (let i = 1; i < intervals; i++) {
                        sum += 2 * f(a + i * h);
                    }
                    result = (h / 2) * sum;
                    symbolicFormula = realSymTex;
                    formula = `\\int_{${a}}^{${b}} f(x)dx \\approx ${formatNumber(result)}`;
                    return {
                        root: result,
                        iterations: [{
                            iteration: 1,
                            xi: a,
                            f0: b,
                            fx: h,
                            xiPlus1: result,
                            error: Math.abs(realIntegral - result),
                            details: `Trapecio (n=${intervals}), h=${formatNumber(h)}`,
                            formula,
                            symbolicFormula
                        }],
                        converged: true,
                        message: 'Método del Trapecio completado.'
                    };
                }

                case 'SIMPSON_1_3': {
                    const intervals = Math.max(2, Math.round(n));
                    if (intervals % 2 !== 0) {
                        return {
                            root: null,
                            iterations: [],
                            converged: false,
                            message: 'Simpson 1/3 requiere un número par de intervalos (n = 2, 4, 6...).'
                        };
                    }
                    const h = (b - a) / intervals;
                    let sum = f(a) + f(b);
                    for (let i = 1; i < intervals; i++) {
                        sum += (i % 2 === 0 ? 2 : 4) * f(a + i * h);
                    }
                    result = (h / 3) * sum;
                    symbolicFormula = realSymTex;
                    formula = `\\int_{${a}}^{${b}} f(x)dx \\approx ${formatNumber(result)}`;
                    return {
                        root: result,
                        iterations: [{
                            iteration: 1,
                            xi: a,
                            f0: b,
                            fx: h,
                            xiPlus1: result,
                            error: Math.abs(realIntegral - result),
                            details: `Simpson 1/3 (n=${intervals}), h=${formatNumber(h)}`,
                            formula,
                            symbolicFormula
                        }],
                        converged: true,
                        message: 'Método de Simpson 1/3 completado.'
                    };
                }

                case 'SIMPSON_3_8': {
                    const intervals = Math.max(3, Math.round(n));
                    if (intervals % 3 !== 0) {
                        return {
                            root: null,
                            iterations: [],
                            converged: false,
                            message: 'Simpson 3/8 requiere que n sea múltiplo de 3 (n = 3, 6, 9...).'
                        };
                    }
                    const h = (b - a) / intervals;
                    let sum = f(a) + f(b);
                    for (let i = 1; i < intervals; i++) {
                        sum += (i % 3 === 0 ? 2 : 3) * f(a + i * h);
                    }
                    result = (3 * h / 8) * sum;
                    symbolicFormula = realSymTex;
                    formula = `\\int_{${a}}^{${b}} f(x)dx \\approx ${formatNumber(result)}`;
                    return {
                        root: result,
                        iterations: [{
                            iteration: 1,
                            xi: a,
                            f0: b,
                            fx: h,
                            xiPlus1: result,
                            error: Math.abs(realIntegral - result),
                            details: `Simpson 3/8 (n=${intervals}), h=${formatNumber(h)}`,
                            formula,
                            symbolicFormula
                        }],
                        converged: true,
                        message: 'Método de Simpson 3/8 completado.'
                    };
                }

                case 'ROMBERG': {
                    const R: number[][] = [];
                    const h = (i: number) => (b - a) / Math.pow(2, i);
                    R[0] = [(h(0) / 2) * (f(a) + f(b))];
                    const levels = Math.min(Math.max(Math.round(n), 2), 8);
                    const rombergIterations: IterationStep[] = [
                        {
                            iteration: 1,
                            xi: a,
                            f0: b,
                            fx: h(0),
                            xiPlus1: R[0][0],
                            error: Math.abs(realIntegral - R[0][0]),
                            details: `Nivel 1 (R[0,0], n=1), h=${formatNumber(h(0))}`,
                            formula: `R_{0,0} = ${formatNumber(R[0][0])}`,
                            symbolicFormula: realSymTex
                        }
                    ];

                    for (let i = 1; i < levels; i++) {
                        R[i] = [];
                        let sum = 0;
                        const points = Math.pow(2, i);
                        const hi = h(i);
                        for (let k = 1; k <= points - 1; k += 2) {
                            sum += f(a + k * hi);
                        }
                        R[i][0] = 0.5 * R[i - 1][0] + hi * sum;
                        for (let j = 1; j <= i; j++) {
                            R[i][j] = R[i][j - 1] + (R[i][j - 1] - R[i - 1][j - 1]) / (Math.pow(4, j) - 1);
                        }
                        const bestAtLevel = R[i][i];
                        rombergIterations.push({
                            iteration: i + 1,
                            xi: a,
                            f0: b,
                            fx: hi,
                            xiPlus1: bestAtLevel,
                            error: Math.abs(realIntegral - bestAtLevel),
                            details: `Nivel ${i + 1} (R[${i},${i}], n=${points}), h=${formatNumber(hi)}`,
                            formula: `R_{${i},${i}} = ${formatNumber(bestAtLevel)}`,
                            symbolicFormula: realSymTex
                        });
                    }
                    result = R[R.length - 1][R.length - 1];
                    return {
                        root: result,
                        iterations: rombergIterations,
                        converged: true,
                        message: 'Integración de Romberg completada.'
                    };
                }

                case 'GAUSSIAN_QUADRATURE': {
                    const pts = Math.min(Math.max(Math.round(n), 2), 5);
                    const { nodes, weights } = GAUSS_LEGENDRE_TABLE[pts];
                    const halfDiff = (b - a) / 2;
                    const midPoint = (b + a) / 2;
                    let sum = 0;
                    for (let i = 0; i < nodes.length; i++) {
                        const x = halfDiff * nodes[i] + midPoint;
                        sum += weights[i] * f(x);
                    }
                    result = halfDiff * sum;
                    symbolicFormula = realSymTex;
                    formula = `Cuadratura Gaussiana (${pts} pts): ${formatNumber(result)}`;
                    return {
                        root: result,
                        iterations: [{
                            iteration: 1,
                            xi: a,
                            f0: b,
                            fx: halfDiff,
                            xiPlus1: result,
                            error: Math.abs(realIntegral - result),
                            details: `Gauss-Legendre (${pts} puntos), h=${formatNumber(halfDiff)}`,
                            formula,
                            symbolicFormula
                        }],
                        converged: true,
                        message: 'Cuadratura Gaussiana completada.'
                    };
                }

                default:
                    return { root: null, iterations: [], converged: false, message: `Unsupported integration method: ${method}` };
            }
        } catch (e) {
            return { root: null, iterations: [], converged: false, message: 'Error al evaluar la expresión.' };
        }
    }
}
