import { useState } from 'react';
import { NumericalMethod } from '../../../shared/types';
import { DEFAULT_TOLERANCE, DEFAULT_MAX_ITERATIONS } from '../../../shared/constants';

export type NonlinearMode = 'SINGLE' | 'SYSTEM_NxN';

export const useNumericalConfig = () => {
    const [activeMethod, setActiveMethod] = useState<NumericalMethod | null>('SEQUENTIAL_ITERATION');
    const [tolerance, setTolerance] = useState(DEFAULT_TOLERANCE);
    const [maxIterations, setMaxIterations] = useState(DEFAULT_MAX_ITERATIONS);
    const [autoIsolate, setAutoIsolate] = useState(true);
    const [initialPoints, setInitialPoints] = useState<number[]>([0, 0, 0]);

    // Nonlinear system: NxN support (default 3 equations)
    const [nonlinearMode, setNonlinearMode] = useState<NonlinearMode>('SYSTEM_NxN');
    const [systemSize, setSystemSize] = useState<number>(3);
    const [expressions, setExpressions] = useState<string[]>(['', '', '']);
    const [variables, setVariables] = useState<string[]>(['x', 'y', 'z']);

    // Legacy single-var expression (for 1D methods: single newton, single fixed point, bairstow)
    const [expression2, setExpression2] = useState('');

    // Bairstow method initial guesses
    const [r0, setR0] = useState<number>(0);
    const [s0, setS0] = useState<number>(0);

    // Differentiation & Integration
    const [x0, setX0] = useState(0);
    const [h, setH] = useState(0.1);
    const [a, setA] = useState(0);
    const [b, setB] = useState(1);
    const [n, setN] = useState(10);

    const updateSystemSize = (newSize: number) => {
        const sz = Math.max(2, Math.min(10, newSize));
        setSystemSize(sz);
        setExpressions(prev => {
            const arr = [...prev];
            while (arr.length < sz) arr.push('');
            return arr.slice(0, sz);
        });
        const defaultVars = ['x', 'y', 'z', 'w', 'u', 'v', 'p', 'q', 'r', 's'];
        setVariables(defaultVars.slice(0, sz));
        setInitialPoints(prev => {
            const arr = [...prev];
            while (arr.length < sz) arr.push(0);
            return arr.slice(0, sz);
        });
    };

    const resetConfig = () => {
        setTolerance(DEFAULT_TOLERANCE);
        setMaxIterations(DEFAULT_MAX_ITERATIONS);
        setInitialPoints([0, 0, 0]);
        setAutoIsolate(true);
        setNonlinearMode('SYSTEM_NxN');
        setSystemSize(3);
        setExpressions(['', '', '']);
        setVariables(['x', 'y', 'z']);
        setExpression2('');
        setR0(0);
        setS0(0);
        setX0(0);
        setH(0.1);
        setA(0);
        setB(1);
        setN(10);
    };

    return {
        activeMethod, setActiveMethod,
        tolerance, setTolerance,
        maxIterations, setMaxIterations,
        autoIsolate, setAutoIsolate,
        initialPoints, setInitialPoints,
        // NxN system state
        nonlinearMode, setNonlinearMode,
        systemSize, setSystemSize: updateSystemSize,
        expressions, setExpressions,
        variables, setVariables,
        // Legacy
        expression2, setExpression2,
        r0, setR0,
        s0, setS0,
        x0, setX0,
        h, setH,
        a, setA,
        b, setB,
        n, setN,
        resetConfig
    };
};
