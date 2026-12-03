import { parse } from 'mathjs';
import * as math from 'mathjs';
import { MethodConfig, MethodResult, NumericalMethod } from '../../../shared/types';
import { formatNumber } from '../../../shared/utils/mathUtils';
import { MathEvaluator } from '../../../domain/interfaces/MathEvaluator';
import { GAUSS_LEGENDRE_TABLE, computeReferenceIntegral } from '../../../infrastructure/numerical/integration/IntegrationMethod';

export const useDetailedSteps = (evaluator: MathEvaluator) => {

    const getSubstTex = (expression: string, val: number): string => {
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
            const valStr = val < 0 ? `(${formatNumber(val)})` : formatNumber(val);
            return evaluator.toTex(expression).replace(/\bx\b/g, valStr);
        }
    };

    const enrichSteps = (
        method: NumericalMethod,
        config: MethodConfig,
        res: MethodResult
    ): MethodResult => {
        const { expression, a = 0, b = 1, n = 10 } = config;

        if (!res.converged || res.iterations.length === 0) {
            return res;
        }

        const f = (x: number) => evaluator.evaluate(expression, { x });
        const funcTex = evaluator.toTex(expression);

        const steps: { stepName: string; stepMath: string }[] = [];

        switch (method) {
            case 'TRAPEZOIDAL': {
                const intervals = Math.max(1, Math.round(n));
                const stepH = (b - a) / intervals;
                const approx = res.root ?? 0;
                const realIntegral = computeReferenceIntegral(f, a, b);
                const f_a = f(a);
                const f_b = f(b);

                steps.push({
                    stepName: "Paso 1: Definir el problema y calcular el paso (h)",
                    stepMath: `\\begin{aligned}
                        f(x) &= ${funcTex}, \\quad [a, b] = [${a}, ${b}], \\quad n = ${intervals} \\\\[6pt]
                        h &= \\dfrac{b - a}{n} = \\dfrac{${b} - (${a})}{${intervals}} = \\mathbf{${formatNumber(stepH)}}
                    \\end{aligned}`
                });

                steps.push({
                    stepName: "Paso 2: Evaluar la función en los extremos del intervalo",
                    stepMath: `\\begin{aligned}
                        x_0 &= a = ${a} &\\implies f(x_0) &= ${getSubstTex(expression, a)} = \\mathbf{${formatNumber(f_a)}} \\\\[6pt]
                        x_{${intervals}} &= b = ${b} &\\implies f(x_{${intervals}}) &= ${getSubstTex(expression, b)} = \\mathbf{${formatNumber(f_b)}}
                    \\end{aligned}`
                });

                let sumInt = 0;
                const rowsTex: string[] = [];
                const maxShow = 8;

                for (let i = 1; i < intervals; i++) {
                    const xi = a + i * stepH;
                    const fi = f(xi);
                    sumInt += fi;
                    if (intervals <= maxShow || i <= 4 || i === intervals - 1) {
                        if (intervals > maxShow && i === intervals - 1) {
                            rowsTex.push(`\\vdots & \\vdots & \\vdots & \\vdots`);
                        }
                        rowsTex.push(`${i} & ${formatNumber(xi)} & ${formatNumber(fi)} & 2 \\cdot (${formatNumber(fi)}) = ${formatNumber(2 * fi)}`);
                    }
                }

                if (intervals > 1) {
                    steps.push({
                        stepName: "Paso 3: Evaluar nodos intermedios y calcular sumatoria",
                        stepMath: `\\begin{aligned}
                            &\\begin{array}{c|c|c|c}
                                \\textbf{i} & \\mathbf{x_i = a + i\\cdot h} & \\mathbf{f(x_i)} & \\textbf{Término } \\mathbf{2f(x_i)} \\\\ \\hline
                                ${rowsTex.join(' \\\\ ')}
                            \\end{array} \\\\[8pt]
                            &\\sum_{i=1}^{${intervals - 1}} f(x_i) = \\mathbf{${formatNumber(sumInt)}}
                        \\end{aligned}`
                    });
                } else {
                    steps.push({
                        stepName: "Paso 3: Nodos intermedios",
                        stepMath: `\\text{Trapecio simple } (n = 1)\\text{: no existen nodos intermedios.}`
                    });
                }

                steps.push({
                    stepName: "Paso 4: Aplicar la Fórmula del Trapecio",
                    stepMath: `\\begin{aligned}
                        I &\\approx \\dfrac{h}{2} \\left[ f(x_0) + 2 \\sum_{i=1}^{n-1} f(x_i) + f(x_n) \\right] \\\\[8pt]
                        &= \\dfrac{${formatNumber(stepH)}}{2} \\Big[ ${formatNumber(f_a)} + 2(${formatNumber(sumInt)}) + ${formatNumber(f_b)} \\Big] \\\\[8pt]
                        &= \\dfrac{${formatNumber(stepH)}}{2} \\Big[ ${formatNumber(f_a + 2 * sumInt + f_b)} \\Big] = \\mathbf{${formatNumber(approx)}}
                    \\end{aligned}`
                });

                steps.push({
                    stepName: "Paso 5: Comparación con Valor Real y Cálculo del Error",
                    stepMath: `\\begin{aligned}
                        \\text{Valor Real (Exacto): } I_{\\text{real}} &= ${formatNumber(realIntegral)} \\\\[6pt]
                        \\text{Aproximación Trapecio: } I_{\\text{aprox}} &= ${formatNumber(approx)} \\\\[6pt]
                        \\text{Error Absoluto: } E_a &= |${formatNumber(realIntegral)} - (${formatNumber(approx)})| = \\mathbf{${formatNumber(Math.abs(realIntegral - approx))}}
                    \\end{aligned}`
                });

                break;
            }

            case 'SIMPSON_1_3': {
                const intervals = Math.max(2, Math.round(n));
                const stepH = (b - a) / intervals;
                const approx = res.root ?? 0;
                const realIntegral = computeReferenceIntegral(f, a, b);
                const f_a = f(a);
                const f_b = f(b);

                steps.push({
                    stepName: "Paso 1: Definir el problema y calcular el paso (h)",
                    stepMath: `\\begin{aligned}
                        f(x) &= ${funcTex}, \\quad [a, b] = [${a}, ${b}], \\quad n = ${intervals} \\text{ (par)} \\\\[6pt]
                        h &= \\dfrac{b - a}{n} = \\dfrac{${b} - (${a})}{${intervals}} = \\mathbf{${formatNumber(stepH)}}
                    \\end{aligned}`
                });

                steps.push({
                    stepName: "Paso 2: Evaluar la función en los extremos del intervalo",
                    stepMath: `\\begin{aligned}
                        x_0 &= a = ${a} &\\implies f(x_0) &= ${getSubstTex(expression, a)} = \\mathbf{${formatNumber(f_a)}} \\\\[6pt]
                        x_{${intervals}} &= b = ${b} &\\implies f(x_{${intervals}}) &= ${getSubstTex(expression, b)} = \\mathbf{${formatNumber(f_b)}}
                    \\end{aligned}`
                });

                let sumOdd = 0;
                let sumEven = 0;
                const rowsTex: string[] = [];
                const maxShow = 8;

                for (let i = 1; i < intervals; i++) {
                    const xi = a + i * stepH;
                    const fi = f(xi);
                    const isEven = i % 2 === 0;
                    if (isEven) sumEven += fi;
                    else sumOdd += fi;

                    if (intervals <= maxShow || i <= 4 || i === intervals - 1) {
                        if (intervals > maxShow && i === intervals - 1) {
                            rowsTex.push(`\\vdots & \\vdots & \\vdots & \\vdots`);
                        }
                        rowsTex.push(`${i} \\text{ (${isEven ? 'Par' : 'Impar'})} & ${formatNumber(xi)} & ${formatNumber(fi)} & \\times ${isEven ? 2 : 4}`);
                    }
                }

                steps.push({
                    stepName: "Paso 3: Evaluar nodos intermedios y agrupar sumatorias",
                    stepMath: `\\begin{aligned}
                        &\\begin{array}{c|c|c|c}
                            \\textbf{Nodo } i & \\mathbf{x_i = a + i\\cdot h} & \\mathbf{f(x_i)} & \\textbf{Peso} \\\\ \\hline
                            ${rowsTex.join(' \\\\ ')}
                        \\end{array} \\\\[8pt]
                        &\\sum_{i \\text{ impar}} f(x_i) = \\mathbf{${formatNumber(sumOdd)}}, \\qquad \\sum_{i \\text{ par}} f(x_i) = \\mathbf{${formatNumber(sumEven)}}
                    \\end{aligned}`
                });

                steps.push({
                    stepName: "Paso 4: Aplicar la Regla de Simpson 1/3",
                    stepMath: `\\begin{aligned}
                        I &\\approx \\dfrac{h}{3} \\left[ f(x_0) + 4 \\sum_{i \\text{ impar}} f(x_i) + 2 \\sum_{i \\text{ par}} f(x_i) + f(x_n) \\right] \\\\[8pt]
                        &= \\dfrac{${formatNumber(stepH)}}{3} \\Big[ ${formatNumber(f_a)} + 4(${formatNumber(sumOdd)}) + 2(${formatNumber(sumEven)}) + ${formatNumber(f_b)} \\Big] \\\\[8pt]
                        &= \\dfrac{${formatNumber(stepH)}}{3} \\Big[ ${formatNumber(f_a + 4 * sumOdd + 2 * sumEven + f_b)} \\Big] = \\mathbf{${formatNumber(approx)}}
                    \\end{aligned}`
                });

                steps.push({
                    stepName: "Paso 5: Comparación con Valor Real y Cálculo del Error",
                    stepMath: `\\begin{aligned}
                        \\text{Valor Real (Exacto): } I_{\\text{real}} &= ${formatNumber(realIntegral)} \\\\[6pt]
                        \\text{Aproximación Simpson 1/3: } I_{\\text{aprox}} &= ${formatNumber(approx)} \\\\[6pt]
                        \\text{Error Absoluto: } E_a &= |${formatNumber(realIntegral)} - (${formatNumber(approx)})| = \\mathbf{${formatNumber(Math.abs(realIntegral - approx))}}
                    \\end{aligned}`
                });

                break;
            }

            case 'SIMPSON_3_8': {
                const intervals = Math.max(3, Math.round(n));
                const stepH = (b - a) / intervals;
                const approx = res.root ?? 0;
                const realIntegral = computeReferenceIntegral(f, a, b);
                const f_a = f(a);
                const f_b = f(b);

                steps.push({
                    stepName: "Paso 1: Definir el problema y calcular el paso (h)",
                    stepMath: `\\begin{aligned}
                        f(x) &= ${funcTex}, \\quad [a, b] = [${a}, ${b}], \\quad n = ${intervals} \\text{ (múltiplo de 3)} \\\\[6pt]
                        h &= \\dfrac{b - a}{n} = \\dfrac{${b} - (${a})}{${intervals}} = \\mathbf{${formatNumber(stepH)}}
                    \\end{aligned}`
                });

                steps.push({
                    stepName: "Paso 2: Evaluar la función en los extremos del intervalo",
                    stepMath: `\\begin{aligned}
                        x_0 &= a = ${a} &\\implies f(x_0) &= ${getSubstTex(expression, a)} = \\mathbf{${formatNumber(f_a)}} \\\\[6pt]
                        x_{${intervals}} &= b = ${b} &\\implies f(x_{${intervals}}) &= ${getSubstTex(expression, b)} = \\mathbf{${formatNumber(f_b)}}
                    \\end{aligned}`
                });

                let sumMult3 = 0;
                let sumNonMult3 = 0;
                const rowsTex: string[] = [];
                const maxShow = 8;

                for (let i = 1; i < intervals; i++) {
                    const xi = a + i * stepH;
                    const fi = f(xi);
                    const isMult3 = i % 3 === 0;
                    if (isMult3) sumMult3 += fi;
                    else sumNonMult3 += fi;

                    if (intervals <= maxShow || i <= 4 || i === intervals - 1) {
                        if (intervals > maxShow && i === intervals - 1) {
                            rowsTex.push(`\\vdots & \\vdots & \\vdots & \\vdots`);
                        }
                        rowsTex.push(`${i}\\;(${isMult3 ? '3k' : '\\neq 3k'}) & ${formatNumber(xi)} & ${formatNumber(fi)} & \\times ${isMult3 ? 2 : 3}`);
                    }
                }

                steps.push({
                    stepName: "Paso 3: Evaluar nodos intermedios y agrupar sumatorias",
                    stepMath: `\\begin{aligned}
                        &\\begin{array}{c|c|c|c}
                            \\textbf{Nodo } i & \\mathbf{x_i = a + i\\cdot h} & \\mathbf{f(x_i)} & \\textbf{Peso} \\\\ \\hline
                            ${rowsTex.join(' \\\\ ')}
                        \\end{array} \\\\[8pt]
                        &\\sum_{i \\neq 3k} f(x_i) = \\mathbf{${formatNumber(sumNonMult3)}}, \\qquad \\sum_{i = 3k} f(x_i) = \\mathbf{${formatNumber(sumMult3)}}
                    \\end{aligned}`
                });

                steps.push({
                    stepName: "Paso 4: Aplicar la Regla de Simpson 3/8",
                    stepMath: `\\begin{aligned}
                        I &\\approx \\dfrac{3h}{8} \\left[ f(x_0) + 3 \\sum_{i \\neq 3k} f(x_i) + 2 \\sum_{i = 3k} f(x_i) + f(x_n) \\right] \\\\[8pt]
                        &= \\dfrac{3(${formatNumber(stepH)})}{8} \\Big[ ${formatNumber(f_a)} + 3(${formatNumber(sumNonMult3)}) + 2(${formatNumber(sumMult3)}) + ${formatNumber(f_b)} \\Big] \\\\[8pt]
                        &= \\dfrac{${formatNumber(3 * stepH)}}{8} \\Big[ ${formatNumber(f_a + 3 * sumNonMult3 + 2 * sumMult3 + f_b)} \\Big] = \\mathbf{${formatNumber(approx)}}
                    \\end{aligned}`
                });

                steps.push({
                    stepName: "Paso 5: Comparación con Valor Real y Cálculo del Error",
                    stepMath: `\\begin{aligned}
                        \\text{Valor Real (Exacto): } I_{\\text{real}} &= ${formatNumber(realIntegral)} \\\\[6pt]
                        \\text{Aproximación Simpson 3/8: } I_{\\text{aprox}} &= ${formatNumber(approx)} \\\\[6pt]
                        \\text{Error Absoluto: } E_a &= |${formatNumber(realIntegral)} - (${formatNumber(approx)})| = \\mathbf{${formatNumber(Math.abs(realIntegral - approx))}}
                    \\end{aligned}`
                });

                break;
            }

            case 'ROMBERG': {
                const R: number[][] = [];
                const rombergH = (i: number) => (b - a) / Math.pow(2, i);
                const realIntegral = computeReferenceIntegral(f, a, b);

                const r00_f_a = f(a);
                const r00_f_b = f(b);
                const h0 = rombergH(0);
                const r00 = (h0 / 2) * (r00_f_a + r00_f_b);
                R[0] = [r00];

                const maxLevels = Math.min(Math.max(Math.round(n), 2), 8);

                steps.push({
                    stepName: "Paso 1: Definir el problema y calcular R[0,0] (Trapecio Simple)",
                    stepMath: `\\begin{aligned}
                        f(x) &= ${funcTex}, \\quad [a, b] = [${a}, ${b}], \\quad \\text{Niveles} = ${maxLevels} \\\\[6pt]
                        R[0,0] &= \\dfrac{b - a}{2}\\big[f(a) + f(b)\\big] = \\dfrac{${formatNumber(h0)}}{2}\\big[${formatNumber(r00_f_a)} + ${formatNumber(r00_f_b)}\\big] = \\mathbf{${formatNumber(r00)}}
                    \\end{aligned}`
                });

                const trapLines: string[] = [];
                const richardsonLines: string[] = [];

                for (let i = 1; i < maxLevels; i++) {
                    R[i] = [];
                    let sum = 0;
                    const points = Math.pow(2, i);
                    const hi = rombergH(i);
                    for (let k = 1; k <= points - 1; k += 2) {
                        sum += f(a + k * hi);
                    }

                    const r_i_0 = 0.5 * R[i - 1][0] + hi * sum;
                    R[i][0] = r_i_0;
                    trapLines.push(`R[${i},0] &= \\dfrac{1}{2}R[${i - 1},0] + h_{${i}}\\sum f(\\text{nodos}) = 0.5(${formatNumber(R[i - 1][0])}) + ${formatNumber(hi)}(${formatNumber(sum)}) = \\mathbf{${formatNumber(r_i_0)}}`);

                    for (let j = 1; j <= i; j++) {
                        const factor = Math.pow(4, j) - 1;
                        const val = R[i][j - 1] + (R[i][j - 1] - R[i - 1][j - 1]) / factor;
                        R[i][j] = val;
                        richardsonLines.push(`R[${i},${j}] &= R[${i},${j - 1}] + \\dfrac{R[${i},${j - 1}] - R[${i - 1},${j - 1}]}{4^{${j}} - 1} = ${formatNumber(R[i][j - 1])} + \\dfrac{${formatNumber(R[i][j - 1] - R[i - 1][j - 1])}}{${factor}} = \\mathbf{${formatNumber(val)}}`);
                    }
                }

                steps.push({
                    stepName: "Paso 2: Refinamiento sucesivo del Trapecio Compuesto R[i, 0]",
                    stepMath: `\\begin{aligned}
                        ${trapLines.join(' \\\\[8pt] ')}
                    \\end{aligned}`
                });

                steps.push({
                    stepName: "Paso 3: Extrapolación de Richardson R[i, j]",
                    stepMath: `\\begin{aligned}
                        R[i,j] &= R[i,j-1] + \\dfrac{R[i,j-1] - R[i-1,j-1]}{4^j - 1} \\\\[8pt]
                        ${richardsonLines.join(' \\\\[6pt] ')}
                    \\end{aligned}`
                });

                const matrixRows = R.map((row, rIdx) => {
                    const cells: string[] = [];
                    for (let cIdx = 0; cIdx < maxLevels; cIdx++) {
                        cells.push(cIdx <= rIdx ? formatNumber(row[cIdx]) : '\\text{—}');
                    }
                    return cells.join(' & ');
                }).join(' \\\\ ');
                const approx = R[maxLevels - 1][maxLevels - 1];

                steps.push({
                    stepName: "Paso 4: Matriz Triangular de Romberg R[i, j]",
                    stepMath: `R = \\begin{pmatrix} ${matrixRows} \\end{pmatrix}`
                });

                steps.push({
                    stepName: "Paso 5: Comparación con Valor Real y Cálculo del Error",
                    stepMath: `\\begin{aligned}
                        \\text{Resultado Romberg } R[${maxLevels - 1},${maxLevels - 1}] &= \\mathbf{${formatNumber(approx)}} \\\\[6pt]
                        \\text{Valor Real (Exacto): } I_{\\text{real}} &= ${formatNumber(realIntegral)} \\\\[6pt]
                        \\text{Error Absoluto: } E_a &= |${formatNumber(realIntegral)} - (${formatNumber(approx)})| = \\mathbf{${formatNumber(Math.abs(realIntegral - approx))}}
                    \\end{aligned}`
                });

                break;
            }

            case 'GAUSSIAN_QUADRATURE': {
                const pts = Math.min(Math.max(Math.round(n), 2), 5);
                const { nodes, weights } = GAUSS_LEGENDRE_TABLE[pts];
                const halfDiff = (b - a) / 2;
                const midPoint = (b + a) / 2;
                const approx = res.root ?? 0;
                const realIntegral = computeReferenceIntegral(f, a, b);

                steps.push({
                    stepName: "Paso 1: Definir el problema y el cambio de intervalo a [-1, 1]",
                    stepMath: `\\begin{aligned}
                        f(x) &= ${funcTex}, \\quad [a, b] = [${a}, ${b}], \\quad n = ${pts} \\text{ puntos} \\\\[6pt]
                        x(t) &= \\dfrac{b - a}{2}t + \\dfrac{b + a}{2} = \\mathbf{${formatNumber(halfDiff)}t + (${formatNumber(midPoint)})}, \\qquad dx = \\mathbf{${formatNumber(halfDiff)}\\,dt}
                    \\end{aligned}`
                });

                const rowsTex: string[] = [];
                const termsTex: string[] = [];
                for (let i = 0; i < nodes.length; i++) {
                    const ti = nodes[i];
                    const wi = weights[i];
                    const xi = halfDiff * ti + midPoint;
                    const fxi = f(xi);
                    const weighted = wi * fxi;
                    termsTex.push(formatNumber(weighted));
                    rowsTex.push(`${i + 1} & ${formatNumber(ti)} & ${formatNumber(wi)} & ${formatNumber(xi)} & ${formatNumber(fxi)} & ${formatNumber(weighted)}`);
                }

                steps.push({
                    stepName: `Paso 2: Tabla de Nodos de Gauss-Legendre (P_${pts}) y Evaluaciones`,
                    stepMath: `\\begin{array}{c|c|c|c|c|c}
                        \\textbf{i} & \\textbf{Raíz } \\mathbf{t_i} & \\textbf{Peso } \\mathbf{w_i} & \\textbf{Nodo } \\mathbf{x_i} & \\mathbf{f(x_i)} & \\mathbf{w_i \\cdot f(x_i)} \\\\ \\hline
                        ${rowsTex.join(' \\\\ ')}
                    \\end{array}`
                });

                const weightedSum = halfDiff !== 0 ? approx / halfDiff : 0;

                steps.push({
                    stepName: "Paso 3: Aplicar la Fórmula de Cuadratura Gaussiana",
                    stepMath: `\\begin{aligned}
                        I &\\approx \\dfrac{b - a}{2} \\sum_{i=1}^{${pts}} w_i f(x_i) \\\\[8pt]
                        &= ${formatNumber(halfDiff)} \\Big[ ${termsTex.join(' + ')} \\Big] \\\\[8pt]
                        &= ${formatNumber(halfDiff)} \\Big[ ${formatNumber(weightedSum)} \\Big] = \\mathbf{${formatNumber(approx)}}
                    \\end{aligned}`
                });

                steps.push({
                    stepName: "Paso 4: Comparación con Valor Real y Cálculo del Error",
                    stepMath: `\\begin{aligned}
                        \\text{Valor Real (Exacto): } I_{\\text{real}} &= ${formatNumber(realIntegral)} \\\\[6pt]
                        \\text{Aproximación Gauss-Legendre: } I_{\\text{aprox}} &= ${formatNumber(approx)} \\\\[6pt]
                        \\text{Error Absoluto: } E_a &= |${formatNumber(realIntegral)} - (${formatNumber(approx)})| = \\mathbf{${formatNumber(Math.abs(realIntegral - approx))}}
                    \\end{aligned}`
                });

                break;
            }

            default:
                break;
        }

        if (steps.length > 0) {
            const enrichedIterations = res.iterations.map((step) => ({
                ...step,
                isolationSteps: steps
            }));
            return {
                ...res,
                iterations: enrichedIterations
            };
        }

        return res;
    };

    return { enrichSteps };
};
