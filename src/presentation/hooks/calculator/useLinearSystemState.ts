import { useState, useCallback } from 'react';

export const useLinearSystemState = () => {
    const [matrixSize, setMatrixSize] = useState(3);
    const [matrixA, setMatrixA] = useState<(number | string)[][]>(Array(3).fill(0).map(() => Array(3).fill(1)));
    const [vectorB, setVectorB] = useState<(number | string)[]>(Array(3).fill(0));
    const [initialVector, setInitialVector] = useState<(number | string)[]>(Array(3).fill(0));

    const updateMatrixSize = useCallback((sz: number) => {
        const size = Math.max(2, Math.min(10, sz));
        setMatrixSize(size);
        setMatrixA(Array(size).fill(0).map(() => Array(size).fill(1)) as (number | string)[][]);
        setVectorB(Array(size).fill(0) as (number | string)[]);
        setInitialVector(Array(size).fill(0) as (number | string)[]);
    }, []);

    const sanitize = (val: any): string | number => {
        if (typeof val === 'number') return val;
        return (val || '').toString().replace(/[^0-9\+\-\*\/\.\^\(\)\,\s]/g, '');
    };

    const updateMatrixA = useCallback((newA: (number | string)[][]) => {
        setMatrixA(newA.map(row => row.map(v => sanitize(v) as any)));
    }, []);

    const updateVectorB = useCallback((newB: (number | string)[]) => {
        setVectorB(newB.map(v => sanitize(v) as any));
    }, []);

    const updateInitialVector = useCallback((newIV: (number | string)[]) => {
        setInitialVector(newIV.map(v => sanitize(v) as any));
    }, []);

    return {
        matrixSize,
        setMatrixSize: updateMatrixSize,
        matrixA,
        setMatrixA: updateMatrixA,
        vectorB,
        setVectorB: updateVectorB,
        initialVector,
        setInitialVector: updateInitialVector
    };
};
