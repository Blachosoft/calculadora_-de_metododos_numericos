import { parse, evaluate } from 'mathjs';
import * as math from 'mathjs';
import { NumericalMethodSolver } from '../../../domain/interfaces/NumericalMethodSolver';
import { MathEvaluator } from '../../../domain/interfaces/MathEvaluator';
import { MethodConfig, MethodResult } from '../../../shared/types';
import { formatNumber } from '../../../shared/utils/mathUtils';

export class DifferentiationMethod implements NumericalMethodSolver {
    constructor(private evaluator: MathEvaluator) { }

    solve(config: MethodConfig): MethodResult {
        const { expression, method, x0 = 0, h = 0.1 } = config;

        if (!h || h === 0) {
            return { root: null, iterations: [], converged: false, message: 'El paso h debe ser distinto de cero.' };
        }

        const f = (x: number) => this.evaluator.evaluate(expression, { x });
        const funcTex = this.evaluator.toTex(expression);

        let realDerivativeValue = 0;
        let realDerivativeTex = '';
        let realExpr = '';
        try {
            realExpr = this.evaluator.derivative(expression);
            realDerivativeValue = evaluate(realExpr, { x: x0 });
            realDerivativeTex = this.evaluator.toTex(realExpr);
        } catch (e) {
            const fineH = 0.000001;
            realDerivativeValue = (f(x0 + fineH) - f(x0 - fineH)) / (2 * fineH);
            realDerivativeTex = "\\text{Aproximación Numérica Fina}";
        }

        let realSecondDerivativeValue = 0;
        let realSecondDerivativeTex = '';
        try {
            const baseExpr = realExpr || this.evaluator.derivative(expression);
            const secondExpr = this.evaluator.derivative(baseExpr);
            realSecondDerivativeValue = this.evaluator.evaluate(secondExpr, { x: x0 });
            realSecondDerivativeTex = this.evaluator.toTex(secondExpr);
        } catch (e) {
            const fineH2 = 0.0001;
            realSecondDerivativeValue = (f(x0 + fineH2) - 2 * f(x0) + f(x0 - fineH2)) / (fineH2 * fineH2);
            realSecondDerivativeTex = "\\text{Aproximación Numérica Fina}";
        }

        const calculateError = (approx: number) => Math.abs(realDerivativeValue - approx);
        const calculateSecondError = (approx: number) => Math.abs(realSecondDerivativeValue - approx);

        const getSubstTex = (val: number) => {
            try {
                const node = parse(expression);
                const substitutedNode = node.transform((n: any) => {
                    if (n.isSymbolNode && n.name === 'x') {
                        return new (math as any).ConstantNode(Number(val.toFixed(6)));
                    }
                    return n;
                });
                return substitutedNode.toTex();
            } catch (e) {
                return this.evaluator.toTex(expression.replace(/\bx\b/g, `(${formatNumber(val)})`));
            }
        };

        const realSymTex = `f'_{real} = ${formatNumber(realDerivativeValue)}`;
        const realSecondSymTex = `f''_{real} = ${formatNumber(realSecondDerivativeValue)}`;

        const buildForwardSteps = (approx: number) => {
            const fx0 = f(x0);
            const fx0_h = f(x0 + h);
            return [
                {
                    stepName: "Paso 1: Definir el problema y la Fórmula de Diferencia Progresiva",
                    stepMath: `\\begin{aligned}
                        f(x) &= ${funcTex}, \\quad x_0 = ${x0}, \\quad h = ${h} \\\\[6pt]
                        f'(x_0) &\\approx \\dfrac{f(x_0+h) - f(x_0)}{h}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 2: Evaluar la función en los nodos requeridos",
                    stepMath: `\\begin{aligned}
                        f(x_0) &= f(${formatNumber(x0)}) = ${getSubstTex(x0)} = \\mathbf{${formatNumber(fx0)}} \\\\[6pt]
                        f(x_0+h) &= f(${formatNumber(x0 + h)}) = ${getSubstTex(x0 + h)} = \\mathbf{${formatNumber(fx0_h)}}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 3: Sustituir valores y resolver la operación",
                    stepMath: `\\begin{aligned}
                        f'(${x0}) &\\approx \\dfrac{${formatNumber(fx0_h)} - (${formatNumber(fx0)})}{${h}} \\\\[8pt]
                        &= \\dfrac{${formatNumber(fx0_h - fx0)}}{${h}} = \\mathbf{${formatNumber(approx)}}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 4: Comparación con la Derivada Exacta y Cálculo del Error",
                    stepMath: `\\begin{aligned}
                        \\text{Derivada Exacta: } f'(x) &= ${realDerivativeTex} \\implies f'(${x0}) = ${formatNumber(realDerivativeValue)} \\\\[6pt]
                        \\text{Error Absoluto: } E_a &= |${formatNumber(realDerivativeValue)} - (${formatNumber(approx)})| = \\mathbf{${formatNumber(calculateError(approx))}}
                    \\end{aligned}`
                }
            ];
        };

        const buildBackwardSteps = (approx: number) => {
            const fx0 = f(x0);
            const fx0_mh = f(x0 - h);
            return [
                {
                    stepName: "Paso 1: Definir el problema y la Fórmula de Diferencia Regresiva",
                    stepMath: `\\begin{aligned}
                        f(x) &= ${funcTex}, \\quad x_0 = ${x0}, \\quad h = ${h} \\\\[6pt]
                        f'(x_0) &\\approx \\dfrac{f(x_0) - f(x_0-h)}{h}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 2: Evaluar la función en los nodos requeridos",
                    stepMath: `\\begin{aligned}
                        f(x_0) &= f(${formatNumber(x0)}) = ${getSubstTex(x0)} = \\mathbf{${formatNumber(fx0)}} \\\\[6pt]
                        f(x_0-h) &= f(${formatNumber(x0 - h)}) = ${getSubstTex(x0 - h)} = \\mathbf{${formatNumber(fx0_mh)}}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 3: Sustituir valores y resolver la operación",
                    stepMath: `\\begin{aligned}
                        f'(${x0}) &\\approx \\dfrac{${formatNumber(fx0)} - (${formatNumber(fx0_mh)})}{${h}} \\\\[8pt]
                        &= \\dfrac{${formatNumber(fx0 - fx0_mh)}}{${h}} = \\mathbf{${formatNumber(approx)}}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 4: Comparación con la Derivada Exacta y Cálculo del Error",
                    stepMath: `\\begin{aligned}
                        \\text{Derivada Exacta: } f'(x) &= ${realDerivativeTex} \\implies f'(${x0}) = ${formatNumber(realDerivativeValue)} \\\\[6pt]
                        \\text{Error Absoluto: } E_a &= |${formatNumber(realDerivativeValue)} - (${formatNumber(approx)})| = \\mathbf{${formatNumber(calculateError(approx))}}
                    \\end{aligned}`
                }
            ];
        };

        const buildThreePointMidSteps = (approx: number) => {
            const fx0_h = f(x0 + h);
            const fx0_mh = f(x0 - h);
            return [
                {
                    stepName: "Paso 1: Definir el problema y la Fórmula de 3 Puntos (Punto Medio)",
                    stepMath: `\\begin{aligned}
                        f(x) &= ${funcTex}, \\quad x_0 = ${x0}, \\quad h = ${h} \\\\[6pt]
                        f'(x_0) &\\approx \\dfrac{f(x_0+h) - f(x_0-h)}{2h}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 2: Evaluar la función en los nodos simétricos",
                    stepMath: `\\begin{aligned}
                        f(x_0+h) &= f(${formatNumber(x0 + h)}) = ${getSubstTex(x0 + h)} = \\mathbf{${formatNumber(fx0_h)}} \\\\[6pt]
                        f(x_0-h) &= f(${formatNumber(x0 - h)}) = ${getSubstTex(x0 - h)} = \\mathbf{${formatNumber(fx0_mh)}}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 3: Sustituir en la fórmula de 3 Puntos y resolver",
                    stepMath: `\\begin{aligned}
                        f'(${x0}) &\\approx \\dfrac{${formatNumber(fx0_h)} - (${formatNumber(fx0_mh)})}{2(${h})} \\\\[8pt]
                        &= \\dfrac{${formatNumber(fx0_h - fx0_mh)}}{${formatNumber(2 * h)}} = \\mathbf{${formatNumber(approx)}}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 4: Comparación con la Derivada Exacta y Cálculo del Error",
                    stepMath: `\\begin{aligned}
                        \\text{Derivada Exacta: } f'(x) &= ${realDerivativeTex} \\implies f'(${x0}) = ${formatNumber(realDerivativeValue)} \\\\[6pt]
                        \\text{Error Absoluto } O(h^2): E_a &= |${formatNumber(realDerivativeValue)} - (${formatNumber(approx)})| = \\mathbf{${formatNumber(calculateError(approx))}}
                    \\end{aligned}`
                }
            ];
        };

        const buildThreePointEndSteps = (approx: number) => {
            const fx0 = f(x0);
            const fx0_h = f(x0 + h);
            const fx0_2h = f(x0 + 2 * h);
            return [
                {
                    stepName: "Paso 1: Definir el problema y la Fórmula de 3 Puntos (Extremo Izquierdo)",
                    stepMath: `\\begin{aligned}
                        f(x) &= ${funcTex}, \\quad x_0 = ${x0}, \\quad h = ${h} \\\\[6pt]
                        f'(x_0) &\\approx \\dfrac{-3f(x_0) + 4f(x_0+h) - f(x_0+2h)}{2h}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 2: Evaluar la función en los 3 nodos hacia adelante",
                    stepMath: `\\begin{aligned}
                        f(x_0) &= f(${formatNumber(x0)}) = \\mathbf{${formatNumber(fx0)}} \\\\[6pt]
                        f(x_0+h) &= f(${formatNumber(x0 + h)}) = \\mathbf{${formatNumber(fx0_h)}} \\\\[6pt]
                        f(x_0+2h) &= f(${formatNumber(x0 + 2 * h)}) = \\mathbf{${formatNumber(fx0_2h)}}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 3: Sustituir en la fórmula y resolver",
                    stepMath: `\\begin{aligned}
                        f'(${x0}) &\\approx \\dfrac{-3(${formatNumber(fx0)}) + 4(${formatNumber(fx0_h)}) - (${formatNumber(fx0_2h)})}{2(${h})} \\\\[8pt]
                        &= \\dfrac{${formatNumber(-3 * fx0 + 4 * fx0_h - fx0_2h)}}{${formatNumber(2 * h)}} = \\mathbf{${formatNumber(approx)}}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 4: Comparación con la Derivada Exacta y Cálculo del Error",
                    stepMath: `\\begin{aligned}
                        \\text{Derivada Exacta: } f'(x) &= ${realDerivativeTex} \\implies f'(${x0}) = ${formatNumber(realDerivativeValue)} \\\\[6pt]
                        \\text{Error Absoluto } O(h^2): E_a &= |${formatNumber(realDerivativeValue)} - (${formatNumber(approx)})| = \\mathbf{${formatNumber(calculateError(approx))}}
                    \\end{aligned}`
                }
            ];
        };

        const buildThreePointRightEndSteps = (approx: number) => {
            const fx0_2mh = f(x0 - 2 * h);
            const fx0_mh = f(x0 - h);
            const fx0 = f(x0);
            return [
                {
                    stepName: "Paso 1: Definir el problema y la Fórmula de 3 Puntos (Extremo Derecho)",
                    stepMath: `\\begin{aligned}
                        f(x) &= ${funcTex}, \\quad x_0 = ${x0}, \\quad h = ${h} \\\\[6pt]
                        f'(x_0) &\\approx \\dfrac{f(x_0-2h) - 4f(x_0-h) + 3f(x_0)}{2h}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 2: Evaluar la función en los 3 nodos hacia atrás",
                    stepMath: `\\begin{aligned}
                        f(x_0-2h) &= f(${formatNumber(x0 - 2 * h)}) = \\mathbf{${formatNumber(fx0_2mh)}} \\\\[6pt]
                        f(x_0-h) &= f(${formatNumber(x0 - h)}) = \\mathbf{${formatNumber(fx0_mh)}} \\\\[6pt]
                        f(x_0) &= f(${formatNumber(x0)}) = \\mathbf{${formatNumber(fx0)}}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 3: Sustituir en la fórmula y resolver",
                    stepMath: `\\begin{aligned}
                        f'(${x0}) &\\approx \\dfrac{(${formatNumber(fx0_2mh)}) - 4(${formatNumber(fx0_mh)}) + 3(${formatNumber(fx0)})}{2(${h})} \\\\[8pt]
                        &= \\dfrac{${formatNumber(fx0_2mh - 4 * fx0_mh + 3 * fx0)}}{${formatNumber(2 * h)}} = \\mathbf{${formatNumber(approx)}}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 4: Comparación con la Derivada Exacta y Cálculo del Error",
                    stepMath: `\\begin{aligned}
                        \\text{Derivada Exacta: } f'(x) &= ${realDerivativeTex} \\implies f'(${x0}) = ${formatNumber(realDerivativeValue)} \\\\[6pt]
                        \\text{Error Absoluto } O(h^2): E_a &= |${formatNumber(realDerivativeValue)} - (${formatNumber(approx)})| = \\mathbf{${formatNumber(calculateError(approx))}}
                    \\end{aligned}`
                }
            ];
        };

        const buildSecondDerivativeSteps = (approx: number) => {
            const fx0_h = f(x0 + h);
            const fx0 = f(x0);
            const fx0_mh = f(x0 - h);
            const hSq = h * h;
            return [
                {
                    stepName: "Paso 1: Definir el problema y la Fórmula de 2.ª Derivada Centrada",
                    stepMath: `\\begin{aligned}
                        f(x) &= ${funcTex}, \\quad x_0 = ${x0}, \\quad h = ${h} \\\\[6pt]
                        f''(x_0) &\\approx \\dfrac{f(x_0+h) - 2f(x_0) + f(x_0-h)}{h^2}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 2: Evaluar la función en los nodos necesarios",
                    stepMath: `\\begin{aligned}
                        f(x_0+h) &= f(${formatNumber(x0 + h)}) = ${getSubstTex(x0 + h)} = \\mathbf{${formatNumber(fx0_h)}} \\\\[6pt]
                        f(x_0) &= f(${formatNumber(x0)}) = ${getSubstTex(x0)} = \\mathbf{${formatNumber(fx0)}} \\\\[6pt]
                        f(x_0-h) &= f(${formatNumber(x0 - h)}) = ${getSubstTex(x0 - h)} = \\mathbf{${formatNumber(fx0_mh)}}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 3: Sustituir en la fórmula y resolver",
                    stepMath: `\\begin{aligned}
                        f''(${x0}) &\\approx \\dfrac{${formatNumber(fx0_h)} - 2(${formatNumber(fx0)}) + (${formatNumber(fx0_mh)})}{(${h})^2} \\\\[8pt]
                        &= \\dfrac{${formatNumber(fx0_h - 2 * fx0 + fx0_mh)}}{${formatNumber(hSq)}} = \\mathbf{${formatNumber(approx)}}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 4: Comparación con la 2.ª Derivada Exacta y Cálculo del Error",
                    stepMath: `\\begin{aligned}
                        \\text{Segunda Derivada Exacta: } f''(x) &= ${realSecondDerivativeTex} \\implies f''(${x0}) = ${formatNumber(realSecondDerivativeValue)} \\\\[6pt]
                        \\text{Error Absoluto } O(h^2): E_a &= |${formatNumber(realSecondDerivativeValue)} - (${formatNumber(approx)})| = \\mathbf{${formatNumber(calculateSecondError(approx))}}
                    \\end{aligned}`
                }
            ];
        };

        const buildFivePointMidSteps = (approx: number) => {
            const f_m2h = f(x0 - 2 * h);
            const f_mh = f(x0 - h);
            const f_ph = f(x0 + h);
            const f_p2h = f(x0 + 2 * h);
            return [
                {
                    stepName: "Paso 1: Definir el problema y la Fórmula de 5 Puntos (Punto Medio)",
                    stepMath: `\\begin{aligned}
                        f(x) &= ${funcTex}, \\quad x_0 = ${x0}, \\quad h = ${h} \\\\[6pt]
                        f'(x_0) &\\approx \\dfrac{f(x_0-2h) - 8f(x_0-h) + 8f(x_0+h) - f(x_0+2h)}{12h}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 2: Evaluar la función en los 4 nodos alrededor de x₀",
                    stepMath: `\\begin{array}{c|c|c|c}
                        \\textbf{Nodo} & \\textbf{Valor } x & \\mathbf{f(x)} & \\textbf{Término Ponderado} \\\\ \\hline
                        x_0 - 2h & ${formatNumber(x0 - 2 * h)} & ${formatNumber(f_m2h)} & +1 \\cdot (${formatNumber(f_m2h)}) \\\\
                        x_0 - h & ${formatNumber(x0 - h)} & ${formatNumber(f_mh)} & -8 \\cdot (${formatNumber(f_mh)}) \\\\
                        x_0 + h & ${formatNumber(x0 + h)} & ${formatNumber(f_ph)} & +8 \\cdot (${formatNumber(f_ph)}) \\\\
                        x_0 + 2h & ${formatNumber(x0 + 2 * h)} & ${formatNumber(f_p2h)} & -1 \\cdot (${formatNumber(f_p2h)})
                    \\end{array}`
                },
                {
                    stepName: "Paso 3: Sustituir en la fórmula de 5 Puntos y resolver",
                    stepMath: `\\begin{aligned}
                        f'(${x0}) &\\approx \\dfrac{(${formatNumber(f_m2h)}) - 8(${formatNumber(f_mh)}) + 8(${formatNumber(f_ph)}) - (${formatNumber(f_p2h)})}{12(${h})} \\\\[8pt]
                        &= \\dfrac{${formatNumber(f_m2h - 8 * f_mh + 8 * f_ph - f_p2h)}}{${formatNumber(12 * h)}} = \\mathbf{${formatNumber(approx)}}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 4: Comparación con la Derivada Exacta y Cálculo del Error",
                    stepMath: `\\begin{aligned}
                        \\text{Derivada Exacta: } f'(x) &= ${realDerivativeTex} \\implies f'(${x0}) = ${formatNumber(realDerivativeValue)} \\\\[6pt]
                        \\text{Error Absoluto } O(h^4): E_a &= |${formatNumber(realDerivativeValue)} - (${formatNumber(approx)})| = \\mathbf{${formatNumber(calculateError(approx))}}
                    \\end{aligned}`
                }
            ];
        };

        const buildFivePointEndSteps = (approx: number) => {
            const f0 = f(x0);
            const f1 = f(x0 + h);
            const f2 = f(x0 + 2 * h);
            const f3 = f(x0 + 3 * h);
            const f4 = f(x0 + 4 * h);
            return [
                {
                    stepName: "Paso 1: Definir el problema y la Fórmula de 5 Puntos (Punto Extremo)",
                    stepMath: `\\begin{aligned}
                        f(x) &= ${funcTex}, \\quad x_0 = ${x0}, \\quad h = ${h} \\\\[6pt]
                        f'(x_0) &\\approx \\dfrac{-25f(x_0) + 48f(x_0+h) - 36f(x_0+2h) + 16f(x_0+3h) - 3f(x_0+4h)}{12h}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 2: Evaluar la función en los 5 nodos",
                    stepMath: `\\begin{array}{c|c|c|c}
                        \\textbf{Nodo} & \\textbf{Valor } x & \\mathbf{f(x)} & \\textbf{Coeficiente} \\\\ \\hline
                        x_0 & ${formatNumber(x0)} & ${formatNumber(f0)} & \\times (-25) \\\\
                        x_0 + h & ${formatNumber(x0 + h)} & ${formatNumber(f1)} & \\times (+48) \\\\
                        x_0 + 2h & ${formatNumber(x0 + 2 * h)} & ${formatNumber(f2)} & \\times (-36) \\\\
                        x_0 + 3h & ${formatNumber(x0 + 3 * h)} & ${formatNumber(f3)} & \\times (+16) \\\\
                        x_0 + 4h & ${formatNumber(x0 + 4 * h)} & ${formatNumber(f4)} & \\times (-3)
                    \\end{array}`
                },
                {
                    stepName: "Paso 3: Sustituir en la fórmula y resolver",
                    stepMath: `\\begin{aligned}
                        f'(${x0}) &\\approx \\dfrac{-25(${formatNumber(f0)}) + 48(${formatNumber(f1)}) - 36(${formatNumber(f2)}) + 16(${formatNumber(f3)}) - 3(${formatNumber(f4)})}{12(${h})} \\\\[8pt]
                        &= \\dfrac{${formatNumber(-25 * f0 + 48 * f1 - 36 * f2 + 16 * f3 - 3 * f4)}}{${formatNumber(12 * h)}} = \\mathbf{${formatNumber(approx)}}
                    \\end{aligned}`
                },
                {
                    stepName: "Paso 4: Comparación con la Derivada Exacta y Cálculo del Error",
                    stepMath: `\\begin{aligned}
                        \\text{Derivada Exacta: } f'(x) &= ${realDerivativeTex} \\implies f'(${x0}) = ${formatNumber(realDerivativeValue)} \\\\[6pt]
                        \\text{Error Absoluto } O(h^4): E_a &= |${formatNumber(realDerivativeValue)} - (${formatNumber(approx)})| = \\mathbf{${formatNumber(calculateError(approx))}}
                    \\end{aligned}`
                }
            ];
        };

        try {
            switch (method) {
                case 'FORWARD_DIFFERENCE': {
                    const approx = (f(x0 + h) - f(x0)) / h;
                    return {
                        root: approx,
                        iterations: [{
                            iteration: 1, xi: x0, fx: f(x0), xiPlus1: approx, error: calculateError(approx),
                            details: `Diferencia Progresiva, h=${h}`,
                            symbolicFormula: realSymTex,
                            formula: `f' \\approx ${formatNumber(approx)}`,
                            isolationSteps: buildForwardSteps(approx)
                        }],
                        converged: true, message: 'Diferencia progresiva calculada.'
                    };
                }

                case 'BACKWARD_DIFFERENCE': {
                    const approx = (f(x0) - f(x0 - h)) / h;
                    return {
                        root: approx,
                        iterations: [{
                            iteration: 1, xi: x0, fx: f(x0), xiPlus1: approx, error: calculateError(approx),
                            details: `Diferencia Regresiva, h=${h}`,
                            symbolicFormula: realSymTex,
                            formula: `f' \\approx ${formatNumber(approx)}`,
                            isolationSteps: buildBackwardSteps(approx)
                        }],
                        converged: true, message: 'Diferencia regresiva calculada.'
                    };
                }

                case 'THREE_POINT': {
                    const approxMid = (f(x0 + h) - f(x0 - h)) / (2 * h);
                    const approxLeftEnd = (-3 * f(x0) + 4 * f(x0 + h) - f(x0 + 2 * h)) / (2 * h);
                    const approxRightEnd = (f(x0 - 2 * h) - 4 * f(x0 - h) + 3 * f(x0)) / (2 * h);
                    return {
                        root: approxMid,
                        iterations: [
                            {
                                iteration: 1, xi: x0, fx: f(x0), xiPlus1: approxMid, error: calculateError(approxMid),
                                details: `3 Puntos (Punto Medio), h=${h}`,
                                symbolicFormula: realSymTex,
                                formula: `f' \\approx ${formatNumber(approxMid)}`,
                                isolationSteps: buildThreePointMidSteps(approxMid)
                            },
                            {
                                iteration: 2, xi: x0, fx: f(x0), xiPlus1: approxLeftEnd, error: calculateError(approxLeftEnd),
                                details: `3 Puntos (Extremo Izquierdo), h=${h}`,
                                symbolicFormula: realSymTex,
                                formula: `f' \\approx ${formatNumber(approxLeftEnd)}`,
                                isolationSteps: buildThreePointEndSteps(approxLeftEnd)
                            },
                            {
                                iteration: 3, xi: x0, fx: f(x0), xiPlus1: approxRightEnd, error: calculateError(approxRightEnd),
                                details: `3 Puntos (Extremo Derecho), h=${h}`,
                                symbolicFormula: realSymTex,
                                formula: `f' \\approx ${formatNumber(approxRightEnd)}`,
                                isolationSteps: buildThreePointRightEndSteps(approxRightEnd)
                            }
                        ],
                        converged: true, message: 'Fórmulas de 3 puntos calculadas.'
                    };
                }

                case 'FIVE_POINT': {
                    const approxMid = (f(x0 - 2 * h) - 8 * f(x0 - h) + 8 * f(x0 + h) - f(x0 + 2 * h)) / (12 * h);
                    const approxEnd = (-25 * f(x0) + 48 * f(x0 + h) - 36 * f(x0 + 2 * h) + 16 * f(x0 + 3 * h) - 3 * f(x0 + 4 * h)) / (12 * h);
                    return {
                        root: approxMid,
                        iterations: [
                            {
                                iteration: 1, xi: x0, fx: f(x0), xiPlus1: approxMid, error: calculateError(approxMid),
                                details: `5 Puntos (Punto Medio), h=${h}`,
                                symbolicFormula: realSymTex,
                                formula: `f' \\approx ${formatNumber(approxMid)}`,
                                isolationSteps: buildFivePointMidSteps(approxMid)
                            },
                            {
                                iteration: 2, xi: x0, fx: f(x0), xiPlus1: approxEnd, error: calculateError(approxEnd),
                                details: `5 Puntos (Punto Extremo), h=${h}`,
                                symbolicFormula: realSymTex,
                                formula: `f' \\approx ${formatNumber(approxEnd)}`,
                                isolationSteps: buildFivePointEndSteps(approxEnd)
                            }
                        ],
                        converged: true, message: 'Fórmulas de 5 puntos calculadas.'
                    };
                }

                case 'DIFFERENTIATION_ANALYSIS': {
                    const fp = (f(x0 + h) - f(x0)) / h;
                    const fr = (f(x0) - f(x0 - h)) / h;
                    const fc3 = (f(x0 + h) - f(x0 - h)) / (2 * h);
                    const fc5 = (f(x0 - 2 * h) - 8 * f(x0 - h) + 8 * f(x0 + h) - f(x0 + 2 * h)) / (12 * h);
                    const f2 = (f(x0 + h) - 2 * f(x0) + f(x0 - h)) / (h * h);

                    return {
                        root: fc5,
                        iterations: [
                            {
                                iteration: 1, xi: x0, fx: f(x0), xiPlus1: fp, error: calculateError(fp),
                                details: `Diferencia Progresiva, h=${h}`,
                                symbolicFormula: realSymTex,
                                formula: `f' \\approx ${formatNumber(fp)}`,
                                isolationSteps: buildForwardSteps(fp)
                            },
                            {
                                iteration: 2, xi: x0, fx: f(x0), xiPlus1: fr, error: calculateError(fr),
                                details: `Diferencia Regresiva, h=${h}`,
                                symbolicFormula: realSymTex,
                                formula: `f' \\approx ${formatNumber(fr)}`,
                                isolationSteps: buildBackwardSteps(fr)
                            },
                            {
                                iteration: 3, xi: x0, fx: f(x0), xiPlus1: fc3, error: calculateError(fc3),
                                details: `3 Puntos (Central), h=${h}`,
                                symbolicFormula: realSymTex,
                                formula: `f' \\approx ${formatNumber(fc3)}`,
                                isolationSteps: buildThreePointMidSteps(fc3)
                            },
                            {
                                iteration: 4, xi: x0, fx: f(x0), xiPlus1: fc5, error: calculateError(fc5),
                                details: `5 Puntos (Central), h=${h}`,
                                symbolicFormula: realSymTex,
                                formula: `f' \\approx ${formatNumber(fc5)}`,
                                isolationSteps: buildFivePointMidSteps(fc5)
                            },
                            {
                                iteration: 5, xi: x0, fx: f(x0), xiPlus1: f2, error: calculateSecondError(f2),
                                details: `2.ª Derivada f'', h=${h}`,
                                symbolicFormula: realSecondSymTex,
                                formula: `f'' \\approx ${formatNumber(f2)}`,
                                isolationSteps: buildSecondDerivativeSteps(f2)
                            }
                        ],
                        converged: true,
                        message: 'Análisis detallado completado.'
                    };
                }
                default:
                    return { root: null, iterations: [], converged: false, message: `Unsupported differentiation method: ${method}` };
            }
        } catch (e) {
            return { root: null, iterations: [], converged: false, message: 'Error al evaluar la expresión.' };
        }
    }
}
