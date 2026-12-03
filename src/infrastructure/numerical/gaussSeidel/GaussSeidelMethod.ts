import { MethodConfig, MethodResult, IterationStep } from '../../../shared/types';
import { MatrixUtils } from '../../../shared/utils/MatrixUtils';
import { NumericalMethodSolver } from '../../../domain/interfaces/NumericalMethodSolver';

export class GaussSeidelMethod implements NumericalMethodSolver {
    constructor() { }

    solve(config: MethodConfig): MethodResult {
        const A = config.matrixA;
        const b = config.vectorB;
        let x = config.initialVector ? [...config.initialVector] : [];
        const { tolerance, maxIterations } = config;

        if (!A || !b || A.length === 0 || A.length !== b.length) {
            return { root: null, iterations: [], converged: false, message: 'Invalid matrix or vector for linear system.' };
        }

        const n = A.length;
        if (x.length !== n) {
            x = new Array(n).fill(0);
        }

        const iterations: IterationStep[] = [];
        let converged = false;
        let message = '';

        let currentA = A;
        let currentB = b;

        // Dominance & Pivoting
        const dominanceData = MatrixUtils.makeDiagonallyDominant(A, b);
        if (dominanceData.swappedRows.length > 0) {
            currentA = dominanceData.A;
            currentB = dominanceData.b;
        }

        // Check for zeros on diagonal after pivoting
        for (let i = 0; i < n; i++) {
            if (currentA[i][i] === 0) {
                return { root: null, iterations, converged: false, message: 'Diagonal contiene ceros incluso después de intentar pivotear.' };
            }
        }

        const isolationSteps = [
            { stepName: 'Sistema original', stepMath: MatrixUtils.formatMatrixAsTex(currentA, currentB) },
            { stepName: 'Despejar cada variable', stepMath: MatrixUtils.formatIsolationsAsTex(currentA, currentB) }
        ];

        for (let k = 1; k <= maxIterations; k++) {
            const xNext = [...x];
            let maxError = 0;
            const errorVector = new Array(n).fill(0);

            let maxDiff = 0;
            let maxNextVal = 0;
            for (let i = 0; i < n; i++) {
                let sum = 0;
                for (let j = 0; j < n; j++) {
                    if (j !== i) {
                        sum += currentA[i][j] * xNext[j];
                    }
                }
                const newXi = (currentB[i] - sum) / currentA[i][i];
                
                const diff = Math.abs(newXi - x[i]);
                errorVector[i] = diff;
                if (diff > maxDiff) maxDiff = diff;
                
                xNext[i] = newXi;
                if (Math.abs(xNext[i]) > maxNextVal) maxNextVal = Math.abs(xNext[i]);
            }
            maxError = maxDiff;

            iterations.push({
                iteration: k,
                xi: 0,
                fx: 0,
                xiPlus1: 0,
                error: maxError,
                xiVector: [...x],
                xiPlus1Vector: [...xNext],
                errorVector: [...errorVector],
                pivotingResult: k === 1 ? { swappedRows: dominanceData.swappedRows, isDominant: dominanceData.isDominant } : undefined,
                details: undefined,
                transformation: k === 1 ? MatrixUtils.formatMatrixAsTex(currentA, currentB, true) : undefined,
                isolationSteps: k === 1 ? isolationSteps : undefined,
                formula: `\\begin{aligned} ${xNext.map((_, i) => MatrixUtils.formatGaussSeidelIterationAsTex(currentA, currentB, x, xNext, i)).join(' \\\\ ')} \\end{aligned}`
            });

            if (maxError <= tolerance) {
                converged = true;
                message = `Converged after ${k} iterations.`;
                x = [...xNext];
                break;
            }

            x = [...xNext];
        }

        if (!converged && !message) {
            message = 'Maximum iterations reached without convergence.';
        }

        return {
            root: null, // For linear systems we don't have a single root
            iterations,
            converged,
            message,
        };
    }
}
