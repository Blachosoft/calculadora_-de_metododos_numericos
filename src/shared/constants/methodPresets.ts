import { NumericalMethod } from '../../shared/types';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface MethodPreset {
    difficulty: DifficultyLevel;
    label: string;
    description: string;
    expression?: string;
    expressions?: string[];
    variables?: string[];
    systemSize?: number;
    nonlinearMode?: 'SINGLE' | 'SYSTEM_NxN';
    initialPoints?: number[];
    tolerance?: number;
    maxIterations?: number;
    autoIsolate?: boolean;
    // Linear system
    matrixSize?: number;
    matrixA?: (number | string)[][];
    vectorB?: (number | string)[];
    initialVector?: (number | string)[];
    // Bairstow
    r0?: number;
    s0?: number;
    // Differentiation & Integration
    x0?: number;
    h?: number;
    a?: number;
    b?: number;
    n?: number;
}

export const METHOD_PRESETS: Record<NumericalMethod, Record<DifficultyLevel, MethodPreset>> = {
    // 1. JACOBI
    JACOBI: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (3×3 Diagonal Dominante)',
            description: 'Sistema estándar de 3×3 con diagonal estrictamente dominante.',
            matrixSize: 3,
            matrixA: [
                ['10', '1', '1'],
                ['2', '10', '1'],
                ['2', '2', '10']
            ],
            vectorB: ['12', '13', '14'],
            initialVector: ['0', '0', '0'],
            tolerance: 0.0001,
            maxIterations: 30
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (3×3 con signos mixtos)',
            description: 'Sistema 3×3 con términos negativos y convergencia progresiva.',
            matrixSize: 3,
            matrixA: [
                ['5', '-2', '1'],
                ['-1', '-7', '2'],
                ['2', '1', '8']
            ],
            vectorB: ['4', '-10', '17'],
            initialVector: ['0', '0', '0'],
            tolerance: 0.00001,
            maxIterations: 40
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (4×4 Mayor escala)',
            description: 'Sistema 4×4 con mayor número de incógnitas.',
            matrixSize: 4,
            matrixA: [
                ['9', '-2', '1', '1'],
                ['1', '10', '-1', '2'],
                ['-2', '2', '11', '-1'],
                ['1', '1', '2', '8']
            ],
            vectorB: ['15', '27', '-10', '20'],
            initialVector: ['0', '0', '0', '0'],
            tolerance: 0.00001,
            maxIterations: 50
        }
    },

    // 2. GAUSS_SEIDEL
    GAUSS_SEIDEL: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (3×3 Rápida Convergencia)',
            description: 'Sistema 3×3 clásico con convergencia acelerada por Seidel.',
            matrixSize: 3,
            matrixA: [
                ['10', '2', '-1'],
                ['-2', '-10', '-1'],
                ['2', '-1', '10']
            ],
            vectorB: ['27', '-61.5', '-21.5'],
            initialVector: ['0', '0', '0'],
            tolerance: 0.0001,
            maxIterations: 25
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (3×3 Aplicación de Ingeniería)',
            description: 'Circuito eléctrico resistivo con coeficientes fraccionarios o decimales.',
            matrixSize: 3,
            matrixA: [
                ['8', '2', '-2'],
                ['1', '-6', '2'],
                ['2', '1', '7']
            ],
            vectorB: ['16', '-15', '23'],
            initialVector: ['0', '0', '0'],
            tolerance: 0.00001,
            maxIterations: 35
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (4×4 Alta Precisión)',
            description: 'Sistema 4×4 que requiere convergencia estricta.',
            matrixSize: 4,
            matrixA: [
                ['10', '-1', '2', '0'],
                ['-1', '11', '-1', '3'],
                ['2', '-1', '10', '-1'],
                ['0', '3', '-1', '8']
            ],
            vectorB: ['6', '25', '-11', '15'],
            initialVector: ['0', '0', '0', '0'],
            tolerance: 0.000001,
            maxIterations: 60
        }
    },

    // 3. SEQUENTIAL_ITERATION (Punto Fijo)
    SEQUENTIAL_ITERATION: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (Despeje cúbico g(x))',
            description: 'x = (x + 2)^(1/3) con x₀ = 1.5, converge a 1.52138',
            nonlinearMode: 'SINGLE',
            expression: '(x + 2)^(1/3)',
            initialPoints: [1.5],
            tolerance: 0.0001,
            maxIterations: 30,
            autoIsolate: false
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (Trascendente con Euler)',
            description: 'x = e^(-x) con x₀ = 0.5, converge a 0.567143',
            nonlinearMode: 'SINGLE',
            expression: 'e^(-x)',
            initialPoints: [0.5],
            tolerance: 0.0001,
            maxIterations: 35,
            autoIsolate: false
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (Sistema 3×3 No Lineal)',
            description: 'Sistema de tres funciones multivariable acopladas.',
            nonlinearMode: 'SYSTEM_NxN',
            systemSize: 3,
            expressions: [
                '(10 - y*z) / 4',
                '(15 - x*z) / 5',
                '(8 - x*y) / 6'
            ],
            variables: ['x', 'y', 'z'],
            initialPoints: [1, 1, 1],
            tolerance: 0.0001,
            maxIterations: 40
        }
    },

    // SUCCESSIVE_APPROXIMATION (alias a Fixed Point)
    SUCCESSIVE_APPROXIMATION: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (Despeje cúbico g(x))',
            description: 'x = (x + 2)^(1/3) con x₀ = 1.5',
            nonlinearMode: 'SINGLE',
            expression: '(x + 2)^(1/3)',
            initialPoints: [1.5],
            tolerance: 0.0001,
            maxIterations: 30,
            autoIsolate: false
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (Exponencial e^(-x))',
            description: 'x = e^(-x) con x₀ = 0.5',
            nonlinearMode: 'SINGLE',
            expression: 'e^(-x)',
            initialPoints: [0.5],
            tolerance: 0.0001,
            maxIterations: 35,
            autoIsolate: false
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (Sistema 3×3 No Lineal)',
            description: 'Sistema no lineal acoplado',
            nonlinearMode: 'SYSTEM_NxN',
            systemSize: 3,
            expressions: [
                '(10 - y*z) / 4',
                '(15 - x*z) / 5',
                '(8 - x*y) / 6'
            ],
            variables: ['x', 'y', 'z'],
            initialPoints: [1, 1, 1],
            tolerance: 0.0001,
            maxIterations: 40
        }
    },

    // 4. NEWTON (Newton-Raphson)
    NEWTON: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (1 Ecuación Polinómica)',
            description: 'f(x) = x^3 - 2x - 5 con punto inicial x₀ = 2.',
            nonlinearMode: 'SINGLE',
            expression: 'x^3 - 2*x - 5',
            initialPoints: [2],
            tolerance: 0.0001,
            maxIterations: 20
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (Trascendente con Euler)',
            description: 'f(x) = e^x - 3*x - 2, involucra Euler y tangente curva.',
            nonlinearMode: 'SINGLE',
            expression: 'e^x - 3*x - 2',
            initialPoints: [1.5],
            tolerance: 0.00001,
            maxIterations: 25
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (Sistema No Lineal 3×3 con Jacobiano)',
            description: 'Sistema 3×3 no lineal con derivadas parciales cruzadas.',
            nonlinearMode: 'SYSTEM_NxN',
            systemSize: 3,
            expressions: [
                'x^2 + y^2 + z^2 - 9',
                'x*y*z - 1',
                'x + y - z^2'
            ],
            variables: ['x', 'y', 'z'],
            initialPoints: [2, 0.5, 1.5],
            tolerance: 0.0001,
            maxIterations: 30
        }
    },

    // 5. BAIRSTOW
    BAIRSTOW: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (Polinomio Grado 4)',
            description: 'P(x) = x^4 - 3x^3 + 20x^2 - 44x + 54',
            expression: 'x^4 - 3*x^3 + 20*x^2 - 44*x + 54',
            r0: 1,
            s0: -1,
            tolerance: 0.0001,
            maxIterations: 40
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (Polinomio Grado 5)',
            description: 'P(x) = x^5 - 3.5x^4 + 2.75x^3 + 2.125x^2 - 3.875x + 1.25',
            expression: 'x^5 - 3.5*x^4 + 2.75*x^3 + 2.125*x^2 - 3.875*x + 1.25',
            r0: -1,
            s0: -1,
            tolerance: 0.0001,
            maxIterations: 50
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (Polinomio Grado 6)',
            description: 'P(x) = x^6 - 2x^5 + 5x^4 - 8x^3 + 12x^2 - 6x + 8',
            expression: 'x^6 - 2*x^5 + 5*x^4 - 8*x^3 + 12*x^2 - 6*x + 8',
            r0: 0.5,
            s0: -0.5,
            tolerance: 0.00001,
            maxIterations: 60
        }
    },

    // 6. SECANT
    SECANT: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (Polinómica)',
            description: 'f(x) = x^3 - 2x - 5 con x₀=2, x₁=3.',
            expression: 'x^3 - 2*x - 5',
            initialPoints: [2, 3],
            tolerance: 0.0001,
            maxIterations: 25
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (Trascendente)',
            description: 'f(x) = e^(-x) - x con x₀=0, x₁=1.',
            expression: 'e^(-x) - x',
            initialPoints: [0, 1],
            tolerance: 0.00001,
            maxIterations: 25
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (Logaritmo y Coseno)',
            description: 'f(x) = log(x) - cos(x) con x₀=1, x₁=2.',
            expression: 'log(x) - cos(x)',
            initialPoints: [1, 2],
            tolerance: 0.00001,
            maxIterations: 30
        }
    },

    // 7. FORWARD_DIFFERENCE
    FORWARD_DIFFERENCE: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (Polinómica x²)',
            description: 'f(x) = x^2, x₀ = 2, h = 0.1',
            expression: 'x^2',
            x0: 2,
            h: 0.1
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (Euler e^(2x))',
            description: 'f(x) = e^(2*x), x₀ = 1, h = 0.05',
            expression: 'e^(2*x)',
            x0: 1,
            h: 0.05
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (Logaritmo Natural y Seno)',
            description: 'f(x) = ln(x) + sin(x), x₀ = 3, h = 0.01',
            expression: 'ln(x) + sin(x)',
            x0: 3,
            h: 0.01
        }
    },

    // 8. BACKWARD_DIFFERENCE
    BACKWARD_DIFFERENCE: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (Polinómica x³)',
            description: 'f(x) = x^3 - 2*x, x₀ = 2, h = 0.1',
            expression: 'x^3 - 2*x',
            x0: 2,
            h: 0.1
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (Exponencial e^(-x))',
            description: 'f(x) = x * e^(-x), x₀ = 1, h = 0.05',
            expression: 'x * e^(-x)',
            x0: 1,
            h: 0.05
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (Racional con Logaritmo)',
            description: 'f(x) = ln(x^2 + 1) / x, x₀ = 2, h = 0.01',
            expression: 'ln(x^2 + 1) / x',
            x0: 2,
            h: 0.01
        }
    },

    // 9. THREE_POINT
    THREE_POINT: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (x³ - 3x)',
            description: 'f(x) = x^3 - 3*x, x₀ = 2, h = 0.1',
            expression: 'x^3 - 3*x',
            x0: 2,
            h: 0.1
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (Euler e^x * cos(x))',
            description: 'f(x) = e^x * cos(x), x₀ = 0, h = 0.05',
            expression: 'e^x * cos(x)',
            x0: 0,
            h: 0.05
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (Trigonométrica y Logarítmica)',
            description: 'f(x) = ln(x) * tan(x), x₀ = 1, h = 0.01',
            expression: 'ln(x) * tan(x)',
            x0: 1,
            h: 0.01
        }
    },

    // 10. FIVE_POINT
    FIVE_POINT: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (Polinomio Grado 4)',
            description: 'f(x) = x^4 - 2*x^2 + 1, x₀ = 1.5, h = 0.1',
            expression: 'x^4 - 2*x^2 + 1',
            x0: 1.5,
            h: 0.1
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (Euler e^(x^2))',
            description: 'f(x) = e^(x^2), x₀ = 1, h = 0.05',
            expression: 'e^(x^2)',
            x0: 1,
            h: 0.05
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (Amortiguada con Logaritmo)',
            description: 'f(x) = e^(-0.5*x) * ln(x + 1), x₀ = 2, h = 0.02',
            expression: 'e^(-0.5*x) * ln(x + 1)',
            x0: 2,
            h: 0.02
        }
    },

    // 11. DIFFERENTIATION_ANALYSIS
    DIFFERENTIATION_ANALYSIS: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (x³ + 2x)',
            description: 'Comparación general con f(x) = x^3 + 2*x, x₀ = 2, h = 0.1',
            expression: 'x^3 + 2*x',
            x0: 2,
            h: 0.1
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (e^x / x)',
            description: 'Comparación con f(x) = e^x / x, x₀ = 1.5, h = 0.05',
            expression: 'e^x / x',
            x0: 1.5,
            h: 0.05
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (ln(x) * sin(2x))',
            description: 'Comparación de alta precisión, x₀ = 2, h = 0.02',
            expression: 'ln(x) * sin(2*x)',
            x0: 2,
            h: 0.02
        }
    },

    // 12. TRAPEZOIDAL
    TRAPEZOIDAL: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (Parábola x²)',
            description: '∫₀² x² dx, n = 4',
            expression: 'x^2',
            a: 0,
            b: 2,
            n: 4
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (Exponencial e^x)',
            description: '∫₀¹ e^x dx, n = 6',
            expression: 'e^x',
            a: 0,
            b: 1,
            n: 6
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (Campana de Gauss e^(-x²))',
            description: '∫₀² e^(-x^2) dx, n = 12',
            expression: 'e^(-x^2)',
            a: 0,
            b: 2,
            n: 12
        }
    },

    // 13. SIMPSON_1_3
    SIMPSON_1_3: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (Cúbica x³)',
            description: '∫₀² x³ dx, n = 4 (par)',
            expression: 'x^3',
            a: 0,
            b: 2,
            n: 4
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (Euler e^(2x))',
            description: '∫₀¹ e^(2*x) dx, n = 6 (par)',
            expression: 'e^(2*x)',
            a: 0,
            b: 1,
            n: 6
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (Logaritmo y Raíz)',
            description: '∫₁⁴ sqrt(x) * ln(x) dx, n = 10',
            expression: 'sqrt(x) * ln(x)',
            a: 1,
            b: 4,
            n: 10
        }
    },

    // 14. SIMPSON_3_8
    SIMPSON_3_8: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (x² + 2x)',
            description: '∫₀³ (x² + 2x) dx, n = 3 (múltiplo de 3)',
            expression: 'x^2 + 2*x',
            a: 0,
            b: 3,
            n: 3
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (Trigonométrica sin(x))',
            description: '∫₀^π sin(x) dx, n = 6',
            expression: 'sin(x)',
            a: 0,
            b: 3.14159,
            n: 6
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (Euler y Racional)',
            description: '∫₀¹ 1 / (1 + e^x) dx, n = 9',
            expression: '1 / (1 + e^x)',
            a: 0,
            b: 1,
            n: 9
        }
    },

    // 15. ROMBERG
    ROMBERG: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (x² en [0, 2])',
            description: '∫₀² x² dx, k = 3 niveles',
            expression: 'x^2',
            a: 0,
            b: 2,
            n: 3
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (Euler e^x)',
            description: '∫₀¹ e^x dx, k = 4 niveles',
            expression: 'e^x',
            a: 0,
            b: 1,
            n: 4
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (1 / (1 + x²))',
            description: '∫₀¹ 1 / (1 + x²) dx (= π/4), k = 5 niveles',
            expression: '1 / (1 + x^2)',
            a: 0,
            b: 1,
            n: 5
        }
    },

    // 16. GAUSSIAN_QUADRATURE
    GAUSSIAN_QUADRATURE: {
        easy: {
            difficulty: 'easy',
            label: 'Fácil (2 Puntos de Gauss)',
            description: '∫₀¹ (x³ + 1) dx con n = 2 puntos',
            expression: 'x^3 + 1',
            a: 0,
            b: 1,
            n: 2
        },
        medium: {
            difficulty: 'medium',
            label: 'Intermedio (3 Puntos con Euler)',
            description: '∫₀¹ e^x dx con n = 3 puntos',
            expression: 'e^x',
            a: 0,
            b: 1,
            n: 3
        },
        hard: {
            difficulty: 'hard',
            label: 'Difícil (4 Puntos con Campana e^(-x²))',
            description: '∫₀² e^(-x^2) dx con n = 4 puntos',
            expression: 'e^(-x^2)',
            a: 0,
            b: 2,
            n: 4
        }
    }
};
