import { NumericalMethodSolver } from '../../../domain/interfaces/NumericalMethodSolver';
import { MethodConfig, MethodResult, IterationStep } from '../../../shared/types';
import { formatNumber } from '../../../shared/utils/mathUtils';
import nerdamer from 'nerdamer';
import 'nerdamer/Algebra';

export class BairstowMethod implements NumericalMethodSolver {
    solve(config: MethodConfig): MethodResult {
        const { expression, tolerance = 0.0001, maxIterations = 50, r0 = 0, s0 = 0 } = config;

        let a_coeffs: number[] = [];
        try {
            a_coeffs = this.parsePolyCoeffs(expression);
        } catch (e: any) {
            return {
                root: null,
                iterations: [],
                converged: false,
                message: `Error al procesar el polinomio: ${e.message || 'Entrada no válida'}`
            };
        }

        if (a_coeffs.length < 2) {
            return {
                root: null,
                iterations: [],
                converged: false,
                message: 'El polinomio debe ser al menos de grado 1.'
            };
        }

        // Remove leading zero coefficients
        while (a_coeffs.length > 0 && Math.abs(a_coeffs[0]) < 1e-12) {
            a_coeffs.shift();
        }

        if (a_coeffs.length < 2) {
            return {
                root: null,
                iterations: [],
                converged: false,
                message: 'Polinomio no válido tras simplificar.'
            };
        }

        // Degree n
        let a = [...a_coeffs]; // a[0] = a_n, a[n] = a_0
        let n = a.length - 1;
        const allRoots: string[] = [];
        const iterations: IterationStep[] = [];
        let overallIter = 1;
        let allConverged = true;
        let factorNumber = 0;

        // While degree >= 3, extract quadratic factors x^2 - rx - s
        while (n >= 3) {
            let r = factorNumber === 0 ? r0 : -a[1] / a[0];
            let s = factorNumber === 0 ? s0 : -a[2] / a[0];
            let iter = 0;
            let factorConverged = false;
            let lastB: number[] = [];

            while (iter < maxIterations) {
                iter++;
                const b = this.syntheticDivide(a, r, s, n);

                // Synthetic division for c (derivatives with respect to r and s):
                // c_n = b_n
                // c_{n-1} = b_{n-1} + r * c_n
                // c_k = b_k + r * c_{k+1} + s * c_{k+2}
                const c = new Array(n + 1).fill(0);
                c[n] = b[n];
                c[n - 1] = b[n - 1] + r * c[n];
                for (let k = n - 2; k >= 1; k--) {
                    c[k] = b[k] + r * c[k + 1] + s * c[k + 2];
                }

                lastB = b;

                const c1 = c[1];
                const c2 = c[2];
                const c3 = c[3] || 0;
                const b0 = b[0];
                const b1 = b[1];

                // Linear system:
                // c2 * dr + c3 * ds = -b1
                // c1 * dr + c2 * ds = -b0
                const det = c2 * c2 - c1 * c3;
                let dr = 0;
                let ds = 0;

                if (Math.abs(det) < 1e-12) {
                    r += 0.2;
                    s += 0.2;
                    continue;
                } else {
                    dr = (-b1 * c2 + b0 * c3) / det;
                    ds = (-b0 * c2 + b1 * c1) / det;
                }

                const nextR = r + dr;
                const nextS = s + ds;

                const errR = Math.abs(dr) / (Math.abs(nextR) > 1e-10 ? Math.abs(nextR) : 1);
                const errS = Math.abs(ds) / (Math.abs(nextS) > 1e-10 ? Math.abs(nextS) : 1);
                const maxErr = Math.max(errR, errS);

                // Build LaTeX synthetic division table representation
                const synDivLatex = this.generateSyntheticTableLatex(a, b, c, r, s, n);

                const currentStep: IterationStep = {
                    iteration: overallIter++,
                    factorDegree: n,
                    r,
                    s,
                    nextR,
                    nextS,
                    dr,
                    ds,
                    b0,
                    b1,
                    c1,
                    c2,
                    c3,
                    xi: r,
                    xiPlus1: nextR,
                    fx: b0,
                    fPrimeX: b1,
                    error: maxErr,
                    bCoeffs: [...b],
                    cCoeffs: [...c],
                    syntheticDivisionLatex: synDivLatex,
                    details: `Grado ${n} (Factor x² - (${formatNumber(r)})x - (${formatNumber(s)})): Δr=${formatNumber(dr)}, Δs=${formatNumber(ds)}`,
                    symbolicFormula: `\\begin{pmatrix} c_2 & c_3 \\\\ c_1 & c_2 \\end{pmatrix} \\begin{pmatrix} \\Delta r \\\\ \\Delta s \\end{pmatrix} = \\begin{pmatrix} -b_1 \\\\ -b_0 \\end{pmatrix}`,
                    formula: `\\begin{pmatrix} ${formatNumber(c2)} & ${formatNumber(c3)} \\\\ ${formatNumber(c1)} & ${formatNumber(c2)} \\end{pmatrix} \\begin{pmatrix} \\Delta r \\\\ \\Delta s \\end{pmatrix} = \\begin{pmatrix} ${formatNumber(-b1)} \\\\ ${formatNumber(-b0)} \\end{pmatrix} \\implies \\Delta r = ${formatNumber(dr)}, \\; \\Delta s = ${formatNumber(ds)}`,
                    fxFormula: `b_1 = ${formatNumber(b1)}, \\quad b_0 = ${formatNumber(b0)}`,
                    fPrimeXFormula: `c_2 = ${formatNumber(c2)}, \\quad c_1 = ${formatNumber(c1)}, \\quad c_3 = ${formatNumber(c3)}`,
                    errorFormula: `E = \\max\\left( \\left|\\frac{\\Delta r}{r_{n+1}}\\right|, \\left|\\frac{\\Delta s}{s_{n+1}}\\right| \\right) = ${formatNumber(maxErr)}`
                };

                iterations.push(currentStep);

                r = nextR;
                s = nextS;

                if (maxErr <= tolerance || (Math.abs(b0) <= tolerance && Math.abs(b1) <= tolerance)) {
                    factorConverged = true;
                    lastB = this.syntheticDivide(a, r, s, n);
                    // Compute the two roots of x^2 - rx - s = 0:
                    const disc = r * r + 4 * s;
                    let root1Str = '';
                    let root2Str = '';
                    if (disc >= 0) {
                        const x1 = (r + Math.sqrt(disc)) / 2;
                        const x2 = (r - Math.sqrt(disc)) / 2;
                        root1Str = formatNumber(x1);
                        root2Str = formatNumber(x2);
                    } else {
                        const rawRe = r / 2;
                        const re = Math.abs(rawRe) < 1e-12 ? 0 : rawRe;
                        const im = Math.sqrt(-disc) / 2;
                        root1Str = `${formatNumber(re)} + ${formatNumber(im)}i`;
                        root2Str = `${formatNumber(re)} - ${formatNumber(im)}i`;
                    }
                    allRoots.push(root1Str, root2Str);
                    currentStep.extractedRoots = [root1Str, root2Str];
                    break;
                }
            }

            if (!factorConverged) {
                allConverged = false;
                break;
            }

            // Deflate polynomial to quotient Q(x) of degree n - 2
            const deflated: number[] = [];
            for (let k = n; k >= 2; k--) {
                deflated.push(lastB[k]);
            }
            a = deflated;
            n = a.length - 1;
            factorNumber++;
        }

        // Solve remaining polynomial of degree 2 or 1
        if (allConverged) {
            if (n === 2) {
                const a2 = a[0], a1 = a[1], a0 = a[2];
                const disc = a1 * a1 - 4 * a2 * a0;
                if (disc >= 0) {
                    const x1 = (-a1 + Math.sqrt(disc)) / (2 * a2);
                    const x2 = (-a1 - Math.sqrt(disc)) / (2 * a2);
                    allRoots.push(formatNumber(x1), formatNumber(x2));
                } else {
                    const rawRe = -a1 / (2 * a2);
                    const re = Math.abs(rawRe) < 1e-12 ? 0 : rawRe;
                    const im = Math.sqrt(-disc) / Math.abs(2 * a2);
                    allRoots.push(`${formatNumber(re)} + ${formatNumber(im)}i`, `${formatNumber(re)} - ${formatNumber(im)}i`);
                }
            } else if (n === 1) {
                const a1 = a[0], a0 = a[1];
                const x1 = -a0 / a1;
                allRoots.push(formatNumber(x1));
            }
        }

        const message = allConverged
            ? `Convergencia exitosa. Se determinaron todas las raíces (${allRoots.length}).`
            : 'No convergió en todos los factores dentro del límite de iteraciones.';

        let firstRealRoot: number | null = null;
        for (const rStr of allRoots) {
            if (!rStr.includes('i')) {
                const val = parseFloat(rStr);
                if (!isNaN(val)) {
                    firstRealRoot = val;
                    break;
                }
            }
        }

        return {
            root: firstRealRoot,
            allRoots,
            iterations,
            converged: allConverged,
            message
        };
    }

    private generateSyntheticTableLatex(a: number[], b: number[], c: number[], r: number, s: number, n: number): string {
        const aHeader = a.map((_, idx) => `a_{${n - idx}}`).join(' & ');
        const aRow = a.map(val => formatNumber(val)).join(' & ');
        const bRow = b.slice(0, n + 1).reverse().map(val => formatNumber(val)).join(' & ');
        const cRow = c.slice(1, n + 1).reverse().map(val => formatNumber(val)).join(' & ') + ' & -';

        return `\\begin{array}{r|${'c'.repeat(n + 1)}}
\\text{Factor } x^2 - (${formatNumber(r)})x - (${formatNumber(s)}) & ${aHeader} \\\\
\\hline
a_k & ${aRow} \\\\
b_k & ${bRow} \\\\
c_k & ${cRow}
\\end{array}`;
    }

    private syntheticDivide(a: number[], r: number, s: number, n: number): number[] {
        const b = new Array(n + 1).fill(0);
        b[n] = a[0];
        b[n - 1] = a[1] + r * b[n];
        for (let k = n - 2; k >= 0; k--) {
            const aIndex = n - k;
            b[k] = a[aIndex] + r * b[k + 1] + s * b[k + 2];
        }
        return b;
    }

    private parsePolyCoeffs(expression: string): number[] {
        const trimmed = expression.trim();
        // Check if comma or space separated numbers
        if (/^[-\d\s,.]+$/.test(trimmed) && (trimmed.includes(',') || trimmed.includes(' '))) {
            const parts = trimmed.split(/[\s,]+/).filter(Boolean).map(Number);
            if (parts.length >= 2 && parts.every(n => !isNaN(n))) {
                return parts;
            }
        }

        const cleanExpr = trimmed
            .replace(/(\d)\s*([a-zA-Z])/g, '$1*$2')
            .replace(/([a-zA-Z])\s*(\d)/g, '$1*$2');

        const text = nerdamer(`coeffs(${cleanExpr}, x)`).text();
        const raw = text.replace(/^\[|\]$/g, '').split(',').map(s => {
            return Number(nerdamer(s.trim()).evaluate().text());
        });
        return raw.reverse(); // high degree to low degree [a_n, ..., a_0]
    }
}
