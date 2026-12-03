import { useState, useCallback } from 'react';

export const useExpressionState = () => {
    const [expression, setExpression] = useState('');
    const [result, setResult] = useState('');

    const clearExpression = useCallback(() => {
        setExpression('');
        setResult('');
    }, []);

    const deleteLastChar = useCallback(() => {
        setExpression((prev) => prev.slice(0, -1));
    }, []);

    const appendToExpression = useCallback((char: string) => {
        setExpression((prev) => prev + char);
    }, []);

    return {
        expression,
        setExpression,
        result,
        setResult,
        clearExpression,
        deleteLastChar,
        appendToExpression
    };
};
