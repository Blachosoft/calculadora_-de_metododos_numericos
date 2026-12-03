import { MethodConfig, MethodResult } from '../../shared/types';

export interface NumericalMethodSolver {
    solve(config: MethodConfig): MethodResult;
}
