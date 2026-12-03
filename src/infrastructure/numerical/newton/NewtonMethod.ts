import { NumericalMethodSolver } from '../../../domain/interfaces/NumericalMethodSolver';
import { MathEvaluator } from '../../../domain/interfaces/MathEvaluator';
import { MethodConfig, MethodResult, IterationStep } from '../../../shared/types';
import { formatNumber } from '../../../shared/utils/mathUtils';

function preprocess(expr: string): string {
    let e = expr.replace(/×/g, '*').replace(/÷/g, '/');
    e = e.replace(/(\d)\s*([a-zA-Z])/g, '$1*$2');
    e = e.replace(/([a-zA-Z])\s+([a-zA-Z])/g, '$1*$2');
    e = e.replace(/\)\s*\(/g, ')*(');
    e = e.replace(/(\d)\s*\(/g, '$1*(');
    e = e.replace(/\)\s*([a-zA-Z0-9])/g, ')*$1');
    return e;
}

/** Solve A·x = b using Gaussian elimination (for NxN). Returns solution vector. */
function gaussianSolve(A: number[][], b: number[]): number[] | null {
    const n = b.length;
    const aug: number[][] = A.map((row, i) => [...row, b[i]]);

    for (let col = 0; col < n; col++) {
        // Find pivot
        let maxRow = col;
        for (let r = col + 1; r < n; r++) {
            if (Math.abs(aug[r][col]) > Math.abs(aug[maxRow][col])) maxRow = r;
        }
        [aug[col], aug[maxRow]] = [aug[maxRow], aug[col]];

        if (Math.abs(aug[col][col]) < 1e-14) return null; // singular

        for (let r = col + 1; r < n; r++) {
            const factor = aug[r][col] / aug[col][col];
            for (let c = col; c <= n; c++) {
                aug[r][c] -= factor * aug[col][c];
            }
        }
    }

    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
        x[i] = aug[i][n] / aug[i][i];
        for (let j = i + 1; j < n; j++) x[i] -= (aug[i][j] / aug[i][i]) * x[j];
    }
    return x;
}

/** Compute det of small NxN matrix (via LU expansion, works up to ~6x6 fine). */
function matDet(M: number[][]): number {
    const n = M.length;
    if (n === 1) return M[0][0];
    if (n === 2) return M[0][0] * M[1][1] - M[0][1] * M[1][0];
    let det = 0;
    for (let j = 0; j < n; j++) {
        const sub = M.slice(1).map(row => row.filter((_, c) => c !== j));
        det += (j % 2 === 0 ? 1 : -1) * M[0][j] * matDet(sub);
    }
    return det;
}

export class NewtonMethod implements NumericalMethodSolver {
    constructor(private evaluator: MathEvaluator) { }

    solve(config: MethodConfig): MethodResult {
        const { expressions, variables } = config;

        // NxN nonlinear system
        if (expressions && expressions.length >= 2 && variables && variables.length >= 2) {
            return this.solveSystemNxN(config);
        }

        // Legacy 2x2 fallback
        if (config.expression2 && config.expression2.trim().length > 0) {
            const exprs = [config.expression, config.expression2];
            const vars = ['x', 'y'];
            return this.solveSystemNxN({ ...config, expressions: exprs, variables: vars, nonlinearSystemSize: 2 });
        }

        // Single variable Newton
        return this.solveSingle(config);
    }

    private solveSingle(config: MethodConfig): MethodResult {
        const { expression, initialPoints, tolerance, maxIterations } = config;
        if (initialPoints.length < 1) {
            return { root: null, iterations: [], converged: false, message: 'Newton requiere al menos 1 punto inicial.' };
        }

        let xi = initialPoints[0];
        const iterations: IterationStep[] = [];
        let converged = false;
        let message = '';

        const cleanExpr = preprocess(expression);
        let derivativeExpr = '';
        try {
            derivativeExpr = this.evaluator.derivative(cleanExpr, 'x');
        } catch {
            return { root: null, iterations, converged: false, message: 'No se pudo calcular la derivada de f(x).' };
        }

        for (let i = 1; i <= maxIterations; i++) {
            const fx = this.evaluator.evaluate(cleanExpr, { x: xi });
            const fPrimeX = this.evaluator.evaluate(derivativeExpr, { x: xi });

            if (fPrimeX === 0) { message = 'La derivada es cero. El método falló.'; break; }

            const xiPlus1 = xi - (fx / fPrimeX);
            const error = Math.abs(xiPlus1 - xi);

            const substFx = this.evaluator.toTex(cleanExpr.replace(/\bx\b/g, `(${xi})`));
            const substFp = this.evaluator.toTex(derivativeExpr.replace(/\bx\b/g, `(${xi})`));

            iterations.push({
                iteration: i, xi, fx, fPrimeX, xiPlus1, error,
                details: `x${i} = ${formatNumber(xi)} - (${formatNumber(fx)} / ${formatNumber(fPrimeX)}) = ${formatNumber(xiPlus1)}`,
                formula: `x_{${i}} = ${formatNumber(xi)} - \\frac{${formatNumber(fx)}}{${formatNumber(fPrimeX)}} = ${formatNumber(xiPlus1)}`,
                symbolicFormula: `x_{n+1} = x_n - \\frac{f(x_n)}{f'(x_n)}`,
                fxFormula: `f(${formatNumber(xi)}) = ${substFx} = ${formatNumber(fx)}`,
                fPrimeXFormula: `f'(${formatNumber(xi)}) = ${substFp} = ${formatNumber(fPrimeX)}`,
                errorFormula: `E = |${formatNumber(xiPlus1)} - ${formatNumber(xi)}| = ${formatNumber(error)}`
            });

            if (error <= tolerance || Math.abs(fx) <= tolerance) {
                converged = true;
                message = `Convergió en ${i} iteraciones.`;
                xi = xiPlus1;
                break;
            }
            xi = xiPlus1;
        }

        if (!converged && !message) message = 'Se alcanzó el máximo de iteraciones sin converger.';
        return { root: converged ? xi : null, iterations, converged, message };
    }

    private solveSystemNxN(config: MethodConfig): MethodResult {
        const { expressions, variables, initialPoints, tolerance, maxIterations } = config;
        const N = expressions!.length;
        const vars = variables!;
        const cleanExprs = expressions!.map(preprocess);

        // Compute symbolic partial derivatives (Jacobian)
        const dF: string[][] = [];
        for (let i = 0; i < N; i++) {
            dF[i] = [];
            for (let j = 0; j < N; j++) {
                try {
                    dF[i][j] = this.evaluator.derivative(cleanExprs[i], vars[j]);
                } catch {
                    return { root: null, iterations: [], converged: false, message: `Error calculando ∂f${i+1}/∂${vars[j]}` };
                }
            }
        }

        let X = Array.from({ length: N }, (_, i) =>
            initialPoints[i] !== undefined && Number.isFinite(initialPoints[i]) ? initialPoints[i] : 0
        );
        const iterations: IterationStep[] = [];
        let converged = false;
        let message = '';

        for (let k = 1; k <= maxIterations; k++) {
            const scope: Record<string, number> = {};
            vars.forEach((v, idx) => { scope[v] = X[idx]; });

            let fVals: number[];
            let J: number[][];
            try {
                fVals = cleanExprs.map(expr => this.evaluator.evaluate(expr, scope));
                J = dF.map(row => row.map(expr => this.evaluator.evaluate(expr, scope)));
            } catch {
                message = `Error de evaluación en iteración ${k}.`; break;
            }

            const det = matDet(J);
            if (Math.abs(det) < 1e-15) { message = `Jacobiano singular en iteración ${k}.`; break; }

            // Solve J·delta = -F
            const negF = fVals.map(f => -f);
            const delta = gaussianSolve(J, negF);
            if (!delta) { message = `Sistema lineal singular en iteración ${k}.`; break; }

            const Xnew = X.map((v, i) => v + delta[i]);
            const error = Math.max(...delta.map(Math.abs));

            // Build LaTeX for Jacobian
            const jRows = J.map(row => row.map(v => formatNumber(v)).join(' & '));
            const jLatex = `\\begin{pmatrix} ${jRows.join(' \\\\ ')} \\end{pmatrix}`;
            const xVecTex = `\\begin{pmatrix} ${X.map(v => formatNumber(v)).join(' \\\\ ')} \\end{pmatrix}`;
            const deltaVecTex = `\\begin{pmatrix} ${delta.map(v => formatNumber(v)).join(' \\\\ ')} \\end{pmatrix}`;
            const xNewTex = `\\begin{pmatrix} ${Xnew.map(v => formatNumber(v)).join(' \\\\ ')} \\end{pmatrix}`;
            const deltaLatex = `J \\cdot \\Delta = -F \\Rightarrow \\Delta = ${deltaVecTex}`;
            const formulaTex = `X^{(k+1)} = ${xVecTex} + ${deltaVecTex} = ${xNewTex}`;
            const errFormula = `E_a = \\max(|\\Delta_i|) = \\max(${delta.map(d => formatNumber(Math.abs(d))).join(', ')}) = ${formatNumber(error)}`;

            iterations.push({
                iteration: k,
                xi: X[0],
                xiPlus1: Xnew[0],
                fx: fVals[0],
                error,
                xiVector: [...X],
                xiPlus1Vector: [...Xnew],
                fVals,
                errorVector: delta.map(d => Math.abs(d)),
                deltaVec: delta,
                jMatrix: J,
                detJ: det,
                jLatex,
                deltaLatex,
                formula: formulaTex,
                symbolicFormula: `\\mathbf{X}^{(k+1)} = \\mathbf{X}^{(k)} - J^{-1}(\\mathbf{X}^{(k)})\\,\\mathbf{F}(\\mathbf{X}^{(k)})`,
                errorFormula: errFormula,
                details: vars.map((v, i) => `${v}=${formatNumber(Xnew[i])}`).join(', ')
            });

            if (error <= tolerance) {
                converged = true;
                message = `Convergió en ${k} iteraciones: ${vars.map((v, i) => `${v}=${formatNumber(Xnew[i])}`).join(', ')}.`;
                X = Xnew;
                break;
            }
            X = Xnew;
        }

        if (!converged && !message) message = 'Se alcanzó el máximo de iteraciones sin converger.';
        return {
            root: converged ? X[0] : null,
            allRoots: converged ? vars.map((v, i) => `${v} = ${formatNumber(X[i])}`) : undefined,
            iterations, converged, message
        };
    }
}
