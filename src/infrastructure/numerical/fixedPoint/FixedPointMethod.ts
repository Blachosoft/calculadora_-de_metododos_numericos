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

export class FixedPointMethod implements NumericalMethodSolver {
    constructor(private evaluator: MathEvaluator) { }

    solve(config: MethodConfig): MethodResult {
        const { expressions, variables } = config;

        // NxN fixed-point system: x_i = g_i(x_1, ..., x_N)
        if (expressions && expressions.length >= 2 && variables && variables.length >= 2) {
            return this.solveSystemNxN(config);
        }

        // Single variable fixed point
        return this.solveSingle(config);
    }

    private solveSingle(config: MethodConfig): MethodResult {
        const { expression, initialPoints, tolerance, maxIterations, originalExpression, convergenceNote, isolationSteps } = config;
        if (initialPoints.length < 1) {
            return { root: null, iterations: [], converged: false, message: 'Iteración Secuencial requiere al menos 1 punto inicial.' };
        }

        const cleanExpr = preprocess(expression);
        let gPrimeExpr = '';
        try { gPrimeExpr = this.evaluator.derivative(cleanExpr, 'x'); } catch { /* ignore */ }

        let transformationTex = '';
        let originalTex = '';
        if (originalExpression) {
            try {
                transformationTex = `g(x) = ${this.evaluator.toTex(this.evaluator.simplify(cleanExpr))}`;
                originalTex = `${this.evaluator.toTex(this.evaluator.simplify(originalExpression))} = 0`;
            } catch {
                transformationTex = `g(x) = ${cleanExpr}`;
                originalTex = `${originalExpression} = 0`;
            }
        }

        let xi = initialPoints[0];
        const iterations: IterationStep[] = [];
        let converged = false;
        let message = '';

        for (let i = 1; i <= maxIterations; i++) {
            const gxi = this.evaluator.evaluate(cleanExpr, { x: xi });
            if (isNaN(gxi) || !isFinite(gxi)) { message = 'Error matemático: valor indefinido o infinito.'; break; }

            let gPrimeVal = 0;
            try { gPrimeVal = Math.abs(this.evaluator.evaluate(gPrimeExpr, { x: xi })); } catch { /* ignore */ }

            const xiPlus1 = gxi;
            const absError = Math.abs(xiPlus1 - xi);
            const isDivergent = gPrimeVal >= 1;

            const substGx = this.evaluator.toTex(cleanExpr.replace(/\bx\b/g, `(${xi})`));

            iterations.push({
                iteration: i, xi, fx: gxi, xiPlus1, error: absError,
                details: `x${i} = g(${formatNumber(xi)}) = ${formatNumber(xiPlus1)}`,
                formula: `x_{${i}} = g(${formatNumber(xi)}) = ${formatNumber(xiPlus1)}`,
                symbolicFormula: `x_{n+1} = g(x_n)`,
                fxFormula: `g(${formatNumber(xi)}) = ${substGx} = ${formatNumber(xiPlus1)}`,
                errorFormula: `E = |${formatNumber(xiPlus1)} - ${formatNumber(xi)}| = ${formatNumber(absError)}`,
                gPrimeValue: gPrimeVal, isDivergent,
                transformation: i === 1 ? transformationTex : undefined,
                originalExpression: i === 1 ? originalTex : undefined,
                convergenceNote: i === 1 ? convergenceNote : undefined,
                isolationSteps: i === 1 ? isolationSteps : undefined
            });

            if (absError <= tolerance) { converged = true; message = `Convergió en ${i} iteraciones.`; xi = xiPlus1; break; }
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

        let X = Array.from({ length: N }, (_, i) =>
            initialPoints[i] !== undefined && Number.isFinite(initialPoints[i]) ? initialPoints[i] : 0
        );
        const iterations: IterationStep[] = [];
        let converged = false;
        let message = '';

        for (let k = 1; k <= maxIterations; k++) {
            const scope: Record<string, number> = {};
            vars.forEach((v, idx) => { scope[v] = X[idx]; });

            // Sequential (Gauss–Seidel style): each g_i uses already updated components
            const Xnew = [...X];
            try {
                for (let i = 0; i < N; i++) {
                    Xnew[i] = this.evaluator.evaluate(cleanExprs[i], scope);
                    scope[vars[i]] = Xnew[i];
                }
            } catch {
                message = `Error de evaluación en iteración ${k}.`; break;
            }

            if (Xnew.some(v => isNaN(v) || !isFinite(v))) {
                message = `Valor indefinido en iteración ${k}. Verifique las funciones g_i.`; break;
            }

            const errorVec = X.map((v, i) => Math.abs(Xnew[i] - v));
            const error = Math.max(...errorVec);

            const xNewTex = `\\begin{pmatrix} ${Xnew.map(v => formatNumber(v)).join(' \\\\ ')} \\end{pmatrix}`;
            const formulaTex = `X^{(k+1)} = G(X^{(k)}) = ${xNewTex}`;
            const errFormula = `E_a = \\max(|x_i^{(k+1)} - x_i^{(k)}|) = \\max(${errorVec.map(e => formatNumber(e)).join(', ')}) = ${formatNumber(error)}`;

            iterations.push({
                iteration: k,
                xi: X[0],
                xiPlus1: Xnew[0],
                fx: Xnew[0],
                error,
                xiVector: [...X],
                xiPlus1Vector: [...Xnew],
                fVals: [...Xnew],
                errorVector: errorVec,
                formula: formulaTex,
                symbolicFormula: `\\mathbf{X}^{(k+1)} = G(\\mathbf{X}^{(k)})`,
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
