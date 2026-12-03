export class DeepSeekService {
    private apiKey: string = 'sk-28cf838c4e1e41378fb2efc191e37811';
    private apiUrl: string = 'https://api.deepseek.com/v1/chat/completions';

    async analyzeMethod(methodName: string, equation: string, iterations: any[]): Promise<string> {
        const prompt = `
        Analiza el siguiente resultado de un método numérico:
        Método: ${methodName}
        Ecuación: ${equation}
        Iteraciones: ${JSON.stringify(iterations.slice(0, 10))} ... (total ${iterations.length})

        Por favor, proporciona un informe técnico exhaustivo con las siguientes secciones:
        1. Resumen Ejecutivo.
        2. Análisis de Convergencia (fórmulas en LaTeX con $ o $$).
        3. Tabla de Resultados (USA FORMATO DE TABLA MARKDOWN ESTÁNDAR. No uses LaTeX complejo dentro de las celdas de la tabla para evitar errores de renderizado; usa números simples o notación e).
        4. Observaciones de Estabilidad y Errores.
        5. Versión Completa en Formato LaTeX (envuelta en un bloque de código \`\`\`latex ... \`\`\`).
        
        IMPORTANTE: Fuera de la tabla, usa LaTeX ($...$ para línea y $$...$$ para bloques) para todas las expresiones matemáticas.
        `;

        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify({
                    model: "deepseek-chat",
                    messages: [
                        { role: "system", content: "Eres un experto en análisis numérico y matemáticas avanzadas." },
                        { role: "user", content: prompt }
                    ],
                    stream: false
                })
            });

            if (!response.ok) {
                throw new Error(`Error en la API: ${response.statusText}`);
            }

            const data = await response.json();
            return data.choices[0].message.content;
        } catch (error) {
            console.error('DeepSeek API Error:', error);
            return 'Hubo un error al consultar a la IA para el análisis del método.';
        }
    }
}
