import { NumericalMethodSolver } from '../../../domain/interfaces/NumericalMethodSolver';
import { MathEvaluator } from '../../../domain/interfaces/MathEvaluator';
import { MethodConfig, MethodResult, IterationStep } from '../../../shared/types';
import { formatNumber } from '../../../shared/utils/mathUtils';

export class SecantMethod implements NumericalMethodSolver {
    constructor(private evaluator: MathEvaluator) { }

    solve(config: MethodConfig): MethodResult {
        const { expression, initialPoints, tolerance, maxIterations } = config;
        if (initialPoints.length < 2) {
            return { root: null, iterations: [], converged: false, message: 'Secant method requires 2 initial points.' };
        }

        let x0 = initialPoints[0];
        let x1 = initialPoints[1];
        const iterations: IterationStep[] = [];
        let converged = false;
        let message = '';

        for (let i = 1; i <= maxIterations; i++) {
            const fx0 = this.evaluator.evaluate(expression, { x: x0 });
            const fx1 = this.evaluator.evaluate(expression, { x: x1 });

            if (fx1 - fx0 === 0) {
                message = 'Division by zero in secant method formula.';
                break;
            }

            const xiPlus1 = x1 - (fx1 * (x0 - x1)) / (fx0 - fx1);
            const error = Math.abs(xiPlus1 - x1);

            const substFx1 = this.evaluator.toTex(expression.replace(/\bx\b/g, `(${x1})`));
            const substFx0 = this.evaluator.toTex(expression.replace(/\bx\b/g, `(${x0})`));

            iterations.push({
                iteration: i,
                xiMinus1: x0,
                xi: x1,
                fx: fx1,
                f0: fx0,
                xiPlus1,
                error: error,
                details: `x${i + 1} = ${formatNumber(x1)} - (${formatNumber(fx1)} * (${formatNumber(x0)} - ${formatNumber(x1)})) / (${formatNumber(fx0)} - ${formatNumber(fx1)}) = ${formatNumber(xiPlus1)}`,
                formula: `x_{${i + 1}} = ${formatNumber(x1)} - \\frac{f(${formatNumber(x1)})(${formatNumber(x1)} - ${formatNumber(x0)})}{f(${formatNumber(x1)}) - f(${formatNumber(x0)})} = ${formatNumber(xiPlus1)}`,
                symbolicFormula: `x_{n+1} = x_n - \\frac{f(x_n)(x_n - x_{n-1})}{f(x_n) - f(x_{n-1})}`,
                fxFormula: `f(x_n): ${substFx1} = ${formatNumber(fx1)}`,
                fPrimeXFormula: `f(x_{n-1}): ${substFx0} = ${formatNumber(fx0)}`, // Using this for f0
                errorFormula: `E = |${formatNumber(xiPlus1)} - ${formatNumber(x1)}| = ${formatNumber(error)}`
            });

            if (error <= tolerance) {
                converged = true;
                message = `Converged after ${i} iterations.`;
                x1 = xiPlus1;
                break;
            }

            x0 = x1;
            x1 = xiPlus1;
        }

        if (!converged && !message) {
            message = 'Maximum iterations reached without convergence.';
        }

        return {
            root: converged ? x1 : null,
            iterations,
            converged,
            message,
        };
    }
}
