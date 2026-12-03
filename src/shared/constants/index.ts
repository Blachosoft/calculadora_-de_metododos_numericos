export const DEFAULT_TOLERANCE = 0.0001;
export const DEFAULT_MAX_ITERATIONS = 50;

export const NUMERICAL_METHODS = {
    JACOBI: 'Método de Jacobi',
    GAUSS_SEIDEL: 'Método de Gauss-Seidel',
    SEQUENTIAL_ITERATION: 'Método de Iteración Secuencial',
    NEWTON: 'Método de Newton',
    BAIRSTOW: 'Método de Bairstow',
    FORWARD_DIFFERENCE: 'Fórmula de Diferencia Progresiva',
    BACKWARD_DIFFERENCE: 'Fórmula de Diferencia Regresiva',
    THREE_POINT: 'Fórmula de 3 Puntos',
    FIVE_POINT: 'Fórmula de 5 Puntos',
    DIFFERENTIATION_ANALYSIS: 'Diferenciación Numérica (Progresiva, Regresiva y Central)',
    TRAPEZOIDAL: 'Método del Trapecio',
    SIMPSON_1_3: 'Método de Simpson 1/3',
    SIMPSON_3_8: 'Método de Simpson 3/8',
    ROMBERG: 'Integración de Romberg',
    GAUSSIAN_QUADRATURE: 'Método de Cuadratura Gaussiana',
} as const;




