import { useState } from 'react';
import { DeepSeekService } from '../../infrastructure/ai/DeepSeekService';

const aiService = new DeepSeekService();

export const useAI = () => {
    const [loading, setLoading] = useState(false);
    const [report, setReport] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const generateAnalysis = async (methodName: string, equation: string, iterations: any[]) => {
        if (iterations.length === 0) {
            setError('No hay iteraciones para analizar.');
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const result = await aiService.analyzeMethod(methodName, equation, iterations);
            setReport(result);
        } catch (err) {
            setError('Error al generar el análisis de IA.');
        } finally {
            setLoading(false);
        }
    };

    return {
        loading,
        report,
        error,
        generateAnalysis,
        setReport
    };
};
