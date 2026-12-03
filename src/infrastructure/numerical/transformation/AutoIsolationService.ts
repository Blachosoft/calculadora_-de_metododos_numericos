import { MathjsEvaluator } from '../../math/evaluator/MathjsEvaluator';

export interface TransformationStrategy {
    expr: string;
    note: string;
    gPrime: number;
    priority: number;
    steps?: { stepName: string; stepMath: string }[];
}

export class AutoIsolationService {
    constructor(private evaluator: MathjsEvaluator) { }

    public getBestG(expression: string, x0: number): { expression: string; note: string; steps?: { stepName: string; stepMath: string }[] } {
        try {
            // --- ROOT PRE-ESTIMATION (Silent) ---
            let r = x0;
            try {
                const fp = this.evaluator.derivative(expression, 'x');
                for (let i = 0; i < 3; i++) {
                    const val = this.evaluator.evaluate(expression, { x: r });
                    const der = this.evaluator.evaluate(fp, { x: r });
                    if (Math.abs(der) > 1e-10) r = r - val / der;
                }
            } catch (e) { r = x0; }

            const testPoint = isNaN(r) || !isFinite(r) ? x0 : r;
            const strategies: TransformationStrategy[] = [];

            this.collectStrategies(expression, testPoint, strategies);

            // --- HIERARCHICAL SELECTION ---
            const convergent = strategies
                .filter(s => s.gPrime < 1.0)
                .sort((a, b) => a.priority - b.priority || a.gPrime - b.gPrime);

            if (convergent.length > 0) {
                const best = convergent[0];
                return { 
                    expression: best.expr, 
                    note: `${best.note} Estabilidad local g'(r) ≈ ${best.gPrime.toFixed(4)}. Selección óptima.`, 
                    steps: best.steps 
                };
            } else if (strategies.length > 0) {
                const algebraic = strategies.filter(s => s.priority === 1).sort((a, b) => a.gPrime - b.gPrime);
                const best = algebraic.length > 0 ? algebraic[0] : strategies.sort((a, b) => a.gPrime - b.gPrime)[0];
                const warning = best.gPrime > 1.1 ? '⚠️ Advertencia de divergencia: ' : '';
                return { 
                    expression: best.expr, 
                    note: `${warning}${best.note} g'(r) ≈ ${best.gPrime.toFixed(4)}. Priorizado por tipo de ecuación.`, 
                    steps: best.steps 
                };
            }

            // Default fallback
            return this.getDefaultIsolation(expression);

        } catch (e) {
            return { expression: `x + (${expression})`, note: `Despeje básico x = x + f(x).` };
        }
    }

    private collectStrategies(expression: string, testPoint: number, strategies: TransformationStrategy[]) {
        // 1. Nth Root Strategy
        this.addNthRootStrategy(expression, testPoint, strategies);
        
        // 2. Factorization Strategy
        this.addFactorizationStrategy(expression, testPoint, strategies);
        
        // 3. Newton-Raphson Transformation Strategy
        this.addNewtonStrategy(expression, testPoint, strategies);
        
        // 4. Logarithmic / Power Strategy (x^x)
        this.addLogStrategy(expression, testPoint, strategies);

        // 5. Linear Isolation Strategy
        this.addLinearStrategy(expression, testPoint, strategies);
    }

    private addNthRootStrategy(expression: string, testPoint: number, strategies: TransformationStrategy[]) {
        const polyMatches = [...expression.matchAll(/x\s*\^\s*([0-9]+)/g)];
        polyMatches.forEach(match => {
            const n = parseInt(match[1]);
            if (n > 1) {
                try {
                    const rest = `(${expression}) - x^${n}`;
                    const isolation = n === 2 ? `sqrt(abs(-(${rest})))` : `nthRoot(abs(-(${rest})), ${n})`;
                    const simplified = this.evaluator.simplify(isolation);
                    const deriv = this.evaluator.derivative(simplified, 'x');
                    const gPrime = Math.abs(this.evaluator.evaluate(deriv, { x: testPoint }));

                    const restTex = this.evaluator.toTex(`-(${this.evaluator.simplify(rest)})`);
                    const xnTex = this.evaluator.toTex(`x^${n}`);

                    strategies.push({
                        expr: simplified,
                        note: `Despeje por raíz n-ésima (n=${n}).`,
                        gPrime,
                        priority: 2,
                        steps: [
                            { stepName: `Mover el resto de la ecuación`, stepMath: `${xnTex} = ${restTex}` },
                            { stepName: `Aplicar raíz a ambos lados`, stepMath: `x = ${n === 2 ? '\\sqrt{' : `\\sqrt[${n}]{`}${restTex.replace(/^[+|\\-]/, '')}}` }
                        ]
                    });
                } catch (e) { }
            }
        });
    }

    private addFactorizationStrategy(expression: string, testPoint: number, strategies: TransformationStrategy[]) {
        try {
            const c = this.evaluator.evaluate(expression, { x: 0 });
            if (c !== 0 && !isNaN(c)) {
                const isolated = `(-(${c})) / ((${expression} - (${c})) / x)`;
                const simplified = this.evaluator.simplify(isolated);
                const deriv = this.evaluator.derivative(simplified, 'x');
                const gPrime = Math.abs(this.evaluator.evaluate(deriv, { x: testPoint }));

                const fxMinusC = this.evaluator.simplify(`${expression} - (${c})`);
                const fxMinusCTex = this.evaluator.toTex(fxMinusC);
                const cTex = this.evaluator.toTex(`-(${c})`);

                strategies.push({
                    expr: simplified,
                    note: `Despeje por factorización de x.`,
                    gPrime,
                    priority: 4,
                    steps: [
                        { stepName: `Mover el término constante (${c})`, stepMath: `${fxMinusCTex} = ${cTex}` },
                        { stepName: `Extraer factor común x`, stepMath: `x \\cdot \\left(\\frac{${fxMinusCTex}}{x}\\right) = ${cTex}` },
                        { stepName: `Despejar x dividiendo`, stepMath: `x = \\frac{${cTex}}{\\frac{${fxMinusCTex}}{x}}` }
                    ]
                });
            }
        } catch (e) { }
    }

    private addNewtonStrategy(expression: string, testPoint: number, strategies: TransformationStrategy[]) {
        try {
            const fp = this.evaluator.derivative(expression, 'x');
            const simplified = this.evaluator.simplify(`x - (${expression}) / (${fp})`);
            const deriv = this.evaluator.derivative(simplified, 'x');
            const gPrime = Math.abs(this.evaluator.evaluate(deriv, { x: testPoint }));

            const exprTex = this.evaluator.toTex(expression);
            const fpTex = this.evaluator.toTex(fp);

            strategies.push({
                expr: simplified,
                note: `Transformación Newton-Raphson (Alta estabilidad).`,
                gPrime,
                priority: 3,
                steps: [
                    { stepName: `Aplicar fórmula de transformación estable (Newton-Raphson)`, stepMath: `x = x - \\frac{f(x)}{f'(x)}` },
                    { stepName: `Sustituir f(x) y f'(x)`, stepMath: `x = x - \\frac{${exprTex}}{${fpTex}}` }
                ]
            });
        } catch (e) { }
    }

    private addLogStrategy(expression: string, testPoint: number, strategies: TransformationStrategy[]) {
        if (expression.match(/x\s*\^\s*x/) || expression.match(/pow\s*\(x,\s*x\)/)) {
            try {
                const rest = this.evaluator.simplify(`${expression} - x^x`);
                const isolated = `ln(abs(-(${rest}))) / ln(x)`;
                const simplified = this.evaluator.simplify(isolated);
                const deriv = this.evaluator.derivative(simplified, 'x');
                const gPrime = Math.abs(this.evaluator.evaluate(deriv, { x: testPoint }));

                const restValTex = this.evaluator.toTex(this.evaluator.simplify(`-(${rest})`));

                strategies.push({
                    expr: simplified,
                    note: `Despeje logarítmico para x^x.`,
                    gPrime,
                    priority: 1,
                    steps: [
                        { stepName: `Definir ecuación original`, stepMath: `x^x + (${this.evaluator.toTex(rest)}) = 0` },
                        { stepName: `Aislar la expresión principal (Mover constante)`, stepMath: `x^x = ${restValTex}` },
                        { stepName: `Aplicar logaritmo natural a ambos lados`, stepMath: `\\ln(x^x) = \\ln(${restValTex})` },
                        { stepName: `Usar propiedad: ln(a^b) = b * ln(a)`, stepMath: `x \\cdot \\ln(x) = \\ln(${restValTex})` },
                        { stepName: `Despejar x para forma de punto fijo`, stepMath: `x = \\frac{\\ln(${restValTex})}{\\ln(x)}` }
                    ]
                });

                // Exponential candidate (very stable)
                const expIsolated = `exp(ln(abs(-(${rest}))) / x)`;
                const expSimplified = this.evaluator.simplify(expIsolated);
                const expDeriv = this.evaluator.derivative(expSimplified, 'x');
                const expGPrime = Math.abs(this.evaluator.evaluate(expDeriv, { x: testPoint }));

                strategies.push({
                    expr: expSimplified,
                    note: `Despeje exponencial (x = e^(ln(c)/x)).`,
                    gPrime: expGPrime,
                    priority: 1,
                    steps: [
                        { stepName: `Transformar vía logaritmo y exponente`, stepMath: `x^x = ${restValTex}` },
                        { stepName: `Aislar base vía raíz x-ésima`, stepMath: `x = (${restValTex})^{1/x}` },
                        { stepName: `Identidad exponencial`, stepMath: `x = e^{\\frac{\\ln(${restValTex})}{x}}` }
                    ]
                });
            } catch (e) { }
        }
    }

    private addLinearStrategy(expression: string, testPoint: number, strategies: TransformationStrategy[]) {
        try {
            const directGX = this.evaluator.simplify(`(${expression}) + x`);
            if (directGX !== expression) {
                const deriv = this.evaluator.derivative(directGX, 'x');
                const gPrime = Math.abs(this.evaluator.evaluate(deriv, { x: testPoint }));

                strategies.push({
                    expr: directGX,
                    note: `Aislamiento básico (x = f(x) + x).`,
                    gPrime,
                    priority: 5,
                    steps: [
                        { stepName: `Definir la ecuación original`, stepMath: `${this.evaluator.toTex(expression)} = 0` },
                        { stepName: `Sumar x a ambos lados`, stepMath: `${this.evaluator.toTex(expression)} + x = x` },
                        { stepName: `Resultado final g(x)`, stepMath: `x = ${this.evaluator.toTex(directGX)}` }
                    ]
                });
            }
        } catch (e) { }
    }

    private getDefaultIsolation(expression: string): { expression: string; note: string; steps?: { stepName: string; stepMath: string }[] } {
        const finalExpression = `x + (${expression})`;
        const exprTex = this.evaluator.toTex(expression);
        return {
            expression: finalExpression,
            note: `Despeje básico x = x + f(x).`,
            steps: [
                { stepName: `Sumar x a ambos lados`, stepMath: `${exprTex} + x = x` },
                { stepName: `Invertir ecuación`, stepMath: `x = x + (${exprTex})` }
            ]
        };
    }
}
