import { MathEvaluator } from '../../domain/interfaces/MathEvaluator';

export class EvaluateExpressionUseCase {
    constructor(private evaluator: MathEvaluator) { }

    execute(expression: string, variables?: Record<string, number>): number {
        if (!expression || expression.trim() === '') {
            throw new Error('Expression cannot be empty');
        }
        return this.evaluator.evaluate(expression, variables);
    }
}
