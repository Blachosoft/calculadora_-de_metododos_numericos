import { NumericalMethodSolver } from '../../domain/interfaces/NumericalMethodSolver';
import { MethodConfig, MethodResult } from '../../shared/types';

export class SolveNumericalMethodUseCase {
    private solvers: Map<string, NumericalMethodSolver>;

    constructor() {
        this.solvers = new Map();
    }

    registerSolver(methodName: string, solver: NumericalMethodSolver) {
        this.solvers.set(methodName, solver);
    }

    execute(config: MethodConfig): MethodResult {
        const solver = this.solvers.get(config.method);
        if (!solver) {
            throw new Error(`Numerical solver not found for method: ${config.method}`);
        }

        const isLinear = config.method === 'JACOBI' || config.method === 'GAUSS_SEIDEL';
        if (!isLinear && (!config.expression || config.expression.trim() === '')) {
            return { root: null, iterations: [], converged: false, message: 'Expression is required for non-linear methods.' };
        }

        return solver.solve(config);
    }
}
