import { evaluate, derivative, simplify, parse } from 'mathjs';
import nerdamer from 'nerdamer';
import 'nerdamer/Algebra';
import 'nerdamer/Calculus';
import { MathEvaluator } from '../../../domain/interfaces/MathEvaluator';

export class MathjsEvaluator implements MathEvaluator {
    evaluate(expression: string, variables?: Record<string, number>): number {
        try {
            const clean = expression.replace(/\bln\s*\(/g, 'log(');
            return evaluate(clean, variables || {});
        } catch (error) {
            throw new Error(`Failed to evaluate expression: ${expression}`);
        }
    }

    derivative(expression: string, variable: string = 'x'): string {
        const clean = expression.replace(/\bln\s*\(/g, 'log(');
        try {
            return derivative(clean, variable).toString();
        } catch (e) {
            try {
                return nerdamer(`diff(${clean}, ${variable})`).text();
            } catch (err) {
                throw new Error(`Failed to calculate derivative for: ${expression}`);
            }
        }
    }

    simplify(expression: string): string {
        const clean = expression.replace(/\bln\s*\(/g, 'log(');
        try {
            return simplify(clean).toString();
        } catch (e) {
            try {
                return nerdamer(clean).expand().text();
            } catch (err) {
                return clean;
            }
        }
    }

    toTex(expression: string): string {
        const clean = expression.replace(/\bln\s*\(/g, 'log(');
        try {
            return parse(clean).toTex();
        } catch (e) {
            try {
                return nerdamer(clean).toTeX();
            } catch (err) {
                return expression;
            }
        }
    }
}
