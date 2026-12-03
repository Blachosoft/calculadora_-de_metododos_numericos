import { useCallback, useState } from 'react';
import { SolveNumericalMethodUseCase } from '../../application/usecases/solveNumericalMethod';
import { MathjsEvaluator } from '../../infrastructure/math/evaluator/MathjsEvaluator';
import { NewtonMethod } from '../../infrastructure/numerical/newton/NewtonMethod';
import { SecantMethod } from '../../infrastructure/numerical/secant/SecantMethod';
import { FixedPointMethod } from '../../infrastructure/numerical/fixedPoint/FixedPointMethod';
import { BairstowMethod } from '../../infrastructure/numerical/bairstow/BairstowMethod';
import { JacobiMethod } from '../../infrastructure/numerical/jacobi/JacobiMethod';
import { GaussSeidelMethod } from '../../infrastructure/numerical/gaussSeidel/GaussSeidelMethod';
import { DifferentiationMethod } from '../../infrastructure/numerical/differentiation/DifferentiationMethod';
import { IntegrationMethod } from '../../infrastructure/numerical/integration/IntegrationMethod';
import { AutoIsolationService } from '../../infrastructure/numerical/transformation/AutoIsolationService';
import { IterationStep, MethodConfig } from '../../shared/types';
import { useLanguage } from '../../shared/i18n/LanguageContext';
import { useDetailedSteps } from './calculator/useDetailedSteps';
import { MethodPreset } from '../../shared/constants/methodPresets';

import { useExpressionState } from './calculator/useExpressionState';
import { useNumericalConfig } from './calculator/useNumericalConfig';
import { useLinearSystemState } from './calculator/useLinearSystemState';
import { normalizeExpression } from '../../shared/utils/mathUtils';

const evaluator = new MathjsEvaluator();
const solveUseCase = new SolveNumericalMethodUseCase();
const autoIsolator = new AutoIsolationService(evaluator);

const fixedPointSolver = new FixedPointMethod(evaluator);
solveUseCase.registerSolver('NEWTON', new NewtonMethod(evaluator));
solveUseCase.registerSolver('SEQUENTIAL_ITERATION', fixedPointSolver);
solveUseCase.registerSolver('SUCCESSIVE_APPROXIMATION', fixedPointSolver);
solveUseCase.registerSolver('BAIRSTOW', new BairstowMethod());
solveUseCase.registerSolver('SECANT', new SecantMethod(evaluator));
solveUseCase.registerSolver('JACOBI', new JacobiMethod());
solveUseCase.registerSolver('GAUSS_SEIDEL', new GaussSeidelMethod());

const diffMethod = new DifferentiationMethod(evaluator);
solveUseCase.registerSolver('FORWARD_DIFFERENCE', diffMethod);
solveUseCase.registerSolver('BACKWARD_DIFFERENCE', diffMethod);
solveUseCase.registerSolver('THREE_POINT', diffMethod);
solveUseCase.registerSolver('FIVE_POINT', diffMethod);
solveUseCase.registerSolver('DIFFERENTIATION_ANALYSIS', diffMethod);

const intMethod = new IntegrationMethod(evaluator);
solveUseCase.registerSolver('TRAPEZOIDAL', intMethod);
solveUseCase.registerSolver('SIMPSON_1_3', intMethod);
solveUseCase.registerSolver('SIMPSON_3_8', intMethod);
solveUseCase.registerSolver('ROMBERG', intMethod);
solveUseCase.registerSolver('GAUSSIAN_QUADRATURE', intMethod);

export const useCalculator = () => {
    const { t } = useLanguage();
    const { enrichSteps } = useDetailedSteps(evaluator);
    
    const { 
        expression, setExpression, result, setResult, 
        clearExpression, deleteLastChar, appendToExpression 
    } = useExpressionState();
    
    const {
        activeMethod, setActiveMethod,
        tolerance, setTolerance,
        maxIterations, setMaxIterations,
        autoIsolate, setAutoIsolate,
        initialPoints, setInitialPoints,
        nonlinearMode, setNonlinearMode,
        systemSize, setSystemSize,
        expressions, setExpressions,
        variables, setVariables,
        expression2, setExpression2,
        r0, setR0, s0, setS0,
        x0, setX0, h, setH, a, setA, b, setB, n, setN
    } = useNumericalConfig();
    
    const {
        matrixSize, setMatrixSize, matrixA, setMatrixA,
        vectorB, setVectorB, initialVector, setInitialVector
    } = useLinearSystemState();

    const [iterations, setIterations] = useState<IterationStep[]>([]);
    const [allRoots, setAllRoots] = useState<string[]>([]);
    const [selectedStep, setSelectedStep] = useState<IterationStep | null>(null);
    const [focusedCell, setFocusedCell] = useState<{ type: 'A'|'B'|'IV', r: number, c?: number } | null>(null);

    const changeMethod = useCallback((method: any) => {
        setActiveMethod(method);
        setFocusedCell(null);
        setIterations([]);
        setAllRoots([]);
        setSelectedStep(null);
        setResult('0');
        if (method === 'JACOBI' || method === 'GAUSS_SEIDEL') {
            setExpression('');
        }
        if (method === 'NEWTON' || method === 'SEQUENTIAL_ITERATION' || method === 'SUCCESSIVE_APPROXIMATION') {
            setNonlinearMode('SYSTEM_NxN');
            if (systemSize < 3) setSystemSize(3);
        }
        if (method === 'SIMPSON_1_3') {
            if (n < 2 || n % 2 !== 0) setN(4);
        } else if (method === 'SIMPSON_3_8') {
            if (n < 3 || n % 3 !== 0) setN(6);
        } else if (method === 'ROMBERG') {
            if (n < 2 || n > 8) setN(4);
        } else if (method === 'GAUSSIAN_QUADRATURE') {
            if (n < 2 || n > 5) setN(3);
        } else if (method === 'TRAPEZOIDAL') {
            if (n < 1) setN(4);
        }
    }, [setActiveMethod, setFocusedCell, setIterations, setAllRoots, setSelectedStep, setResult, setExpression, setNonlinearMode, setSystemSize, systemSize, n, setN]);

    const isMultiVariableMethod = activeMethod === 'NEWTON'
        || activeMethod === 'SEQUENTIAL_ITERATION'
        || activeMethod === 'SUCCESSIVE_APPROXIMATION';
    const isNonlinearSystem = isMultiVariableMethod && nonlinearMode === 'SYSTEM_NxN';

    const handleEvaluate = useCallback(() => {
        const isLinearM = activeMethod === 'JACOBI' || activeMethod === 'GAUSS_SEIDEL';
        const normalizedExpression = normalizeExpression(expression);
        const normalizedExpressions = expressions.map(normalizeExpression);
        if (!activeMethod && !expression) return;
        if (!isLinearM && !isNonlinearSystem && !expression) return;
        if (isNonlinearSystem && normalizedExpressions.some(e => !e.trim())) return;

        try {
            let solverExpression = normalizedExpression;
            let introNote = '';
            let isolationSteps: { stepName: string; stepMath: string }[] | undefined = undefined;

            const parseCell = (val: any) => {
                try {
                    if (typeof val === 'number') return val;
                    const str = val || '';
                    if (str.trim() === '') return 1;
                    return evaluator.evaluate(str);
                } catch { return 0; }
            };

            const parsedMatrixA = matrixA.map(row => row.map(val => parseCell(val)));
            const parsedVectorB = vectorB.map(val => parseCell(val));
            const parsedInitialVector = initialVector.map(val => parseCell(val));

            // Auto-isolate for single-var fixed point
            if (autoIsolate && !isNonlinearSystem &&
                (activeMethod === 'SUCCESSIVE_APPROXIMATION' || activeMethod === 'SEQUENTIAL_ITERATION')) {
                const x0val = initialPoints[0] || 1;
                const bestG = autoIsolator.getBestG(normalizedExpression, x0val);
                solverExpression = bestG.expression;
                introNote = bestG.note;
                isolationSteps = bestG.steps;
            }

            const config: MethodConfig = {
                method: activeMethod!,
                expression: isNonlinearSystem ? (normalizedExpressions[0] || '') : solverExpression,
                expressions: isNonlinearSystem ? normalizedExpressions : undefined,
                variables: isNonlinearSystem ? variables : undefined,
                nonlinearSystemSize: isNonlinearSystem ? systemSize : 1,
                initialPoints,
                tolerance,
                maxIterations,
                originalExpression: normalizedExpression,
                convergenceNote: introNote,
                isolationSteps,
                matrixA: parsedMatrixA,
                vectorB: parsedVectorB,
                initialVector: parsedInitialVector,
                r0, s0, x0, h, a, b, n
            };

            const res = solveUseCase.execute(config);
            const enrichedRes = enrichSteps(activeMethod!, config, res);

            setIterations(enrichedRes.iterations);
            setAllRoots(res.converged && res.allRoots ? res.allRoots : []);
            
            if (enrichedRes.iterations.length > 0) {
                const defaultIdx = activeMethod === 'ROMBERG' ? enrichedRes.iterations.length - 1 : 0;
                setSelectedStep(enrichedRes.iterations[defaultIdx]);
            } else {
                setSelectedStep(null);
            }

            if (res.converged && res.allRoots && res.allRoots.length > 0) {
                setResult(res.allRoots.join('  |  '));
            } else if (res.converged && res.root !== null) {
                const root = res.root;
                const formattedRoot = Math.abs(root) > 1e12 || (Math.abs(root) < 1e-6 && root !== 0)
                    ? root.toExponential(6)
                    : Number(root.toFixed(6)).toString();
                setResult(formattedRoot);
            } else if (!isLinearM) {
                setResult(res.message || t('diverged'));
            } else {
                if (res.converged && res.iterations.length > 0) {
                    const lastStep = res.iterations[res.iterations.length - 1];
                    if (lastStep.xiPlus1Vector) {
                        setResult(`X = [${lastStep.xiPlus1Vector.map(v => Number(v.toFixed(4)).toString()).join(', ')}]`);
                    } else {
                        setResult(t('converged'));
                    }
                } else {
                    setResult(res.converged ? t('converged') : (res.message || t('diverged')));
                }
            }
        } catch (err) {
            setResult(t('error'));
            setIterations([]);
            setAllRoots([]);
        }
    }, [
        expression, activeMethod, initialPoints, tolerance, maxIterations,
        matrixA, vectorB, initialVector, autoIsolate, t, r0, s0, x0, h, a, b, n,
        isNonlinearSystem, expressions, variables, systemSize
    ]);

    const handleKeyPress = useCallback((key: string) => {
        const isLinear = activeMethod === 'JACOBI' || activeMethod === 'GAUSS_SEIDEL';
        if (key === 'AC') {
            if (focusedCell && isLinear) {
               updateFocusedCellValue('0');
            } else {
                clearExpression();
                setIterations([]);
                setAllRoots([]);
                setSelectedStep(null);
            }
        } else if (key === 'DEL') {
            if (focusedCell && isLinear) {
                updateFocusedCellValue('del');
            } else {
                deleteLastChar();
            }
        } else if (key === '=') {
            handleEvaluate();
        } else {
            if (focusedCell && isLinear) {
                const val = key === '×' ? '*' : (key === '÷' ? '/' : key);
                updateFocusedCellValue(val);
            } else {
                appendToExpression(key);
            }
        }
    }, [activeMethod, clearExpression, deleteLastChar, appendToExpression, handleEvaluate, focusedCell, matrixA, vectorB, initialVector]);

    const updateFocusedCellValue = useCallback((input: string) => {
        if (!focusedCell) return;
        const { type, r, c } = focusedCell;
        const updateValue = (prev: number | string) => {
            const prevStr = prev === undefined || prev === null ? '0' : prev.toString();
            if (input === 'del') return prevStr.length > 1 ? prevStr.slice(0, -1) : '0';
            const sanitizedInput = input.replace(/[^0-9\+\-\*\/\.\^\(\)\,\s]/g, '');
            if (!sanitizedInput && input !== 'del') return prevStr;
            if (sanitizedInput === '0' && prevStr === '0') return '0';
            return (prevStr === '0' ? '' : prevStr) + sanitizedInput;
        };
        if (type === 'A' && c !== undefined) {
            const newA = [...matrixA].map(row => [...row]);
            newA[r][c] = updateValue(newA[r][c]);
            setMatrixA(newA);
        } else if (type === 'B') {
            const newB = [...vectorB];
            newB[r] = updateValue(newB[r]);
            setVectorB(newB);
        } else if (type === 'IV') {
            const newIV = [...initialVector];
            newIV[r] = updateValue(newIV[r]);
            setInitialVector(newIV);
        }
    }, [focusedCell, matrixA, vectorB, initialVector, setMatrixA, setVectorB, setInitialVector]);

    const applyPreset = useCallback((preset: MethodPreset) => {
        setIterations([]);
        setAllRoots([]);
        setSelectedStep(null);
        setResult('0');

        if (preset.systemSize !== undefined) setSystemSize(preset.systemSize);
        if (preset.expression !== undefined) setExpression(preset.expression);
        if (preset.expressions !== undefined) setExpressions(preset.expressions);
        if (preset.variables !== undefined) setVariables(preset.variables);
        if (preset.nonlinearMode !== undefined) setNonlinearMode(preset.nonlinearMode);
        if (preset.initialPoints !== undefined) setInitialPoints(preset.initialPoints);
        if (preset.tolerance !== undefined) setTolerance(preset.tolerance);
        if (preset.maxIterations !== undefined) setMaxIterations(preset.maxIterations);
        if (preset.autoIsolate !== undefined) setAutoIsolate(preset.autoIsolate);

        if (preset.matrixSize !== undefined) setMatrixSize(preset.matrixSize);
        if (preset.matrixA !== undefined) setMatrixA(preset.matrixA);
        if (preset.vectorB !== undefined) setVectorB(preset.vectorB);
        if (preset.initialVector !== undefined) setInitialVector(preset.initialVector);

        if (preset.r0 !== undefined) setR0(preset.r0);
        if (preset.s0 !== undefined) setS0(preset.s0);

        if (preset.x0 !== undefined) setX0(preset.x0);
        if (preset.h !== undefined) setH(preset.h);
        if (preset.a !== undefined) setA(preset.a);
        if (preset.b !== undefined) setB(preset.b);
        if (preset.n !== undefined) setN(preset.n);
    }, [
        setExpression, setExpressions, setVariables, setSystemSize, setNonlinearMode,
        setInitialPoints, setTolerance, setMaxIterations, setAutoIsolate, setMatrixSize, setMatrixA,
        setVectorB, setInitialVector, setR0, setS0, setX0, setH, setA, setB, setN,
        setIterations, setAllRoots, setSelectedStep, setResult
    ]);

    return {
        expression, setExpression,
        result, handleKeyPress,
        iterations, allRoots,
        selectedStep, setSelectedStep,
        activeMethod,
        setActiveMethod: changeMethod,
        applyPreset,
        // NxN system state
        nonlinearMode, setNonlinearMode,
        systemSize, setSystemSize,
        expressions, setExpressions,
        variables, setVariables,
        // Legacy
        expression2, setExpression2,
        initialPoints, setInitialPoints,
        r0, setR0, s0, setS0,
        tolerance, setTolerance,
        maxIterations, setMaxIterations,
        autoIsolate, setAutoIsolate,
        x0, setX0, h, setH, a, setA, b, setB, n, setN,
        matrixSize, setMatrixSize,
        matrixA, setMatrixA,
        vectorB, setVectorB,
        initialVector, setInitialVector,
        focusedCell, setFocusedCell
    };
};
