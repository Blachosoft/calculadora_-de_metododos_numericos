export interface MathEvaluator {
    evaluate(expression: string, variables?: Record<string, number>): number;
    derivative(expression: string, variable?: string): string;
    simplify(expression: string): string;
    toTex(expression: string): string;
}
