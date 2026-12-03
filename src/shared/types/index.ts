export type NumericalMethod = 
  | 'SEQUENTIAL_ITERATION'
  | 'SUCCESSIVE_APPROXIMATION' 
  | 'NEWTON' 
  | 'BAIRSTOW'
  | 'SECANT' 
  | 'JACOBI' 
  | 'GAUSS_SEIDEL'
  | 'FORWARD_DIFFERENCE'
  | 'BACKWARD_DIFFERENCE'
  | 'THREE_POINT'
  | 'FIVE_POINT'
  | 'DIFFERENTIATION_ANALYSIS'
  | 'TRAPEZOIDAL'
  | 'SIMPSON_1_3'
  | 'SIMPSON_3_8'
  | 'ROMBERG'
  | 'GAUSSIAN_QUADRATURE';

export interface Point {
  x: number;
  y?: number;
}

export interface IterationStep {
  iteration: number;
  xiMinus1?: number; // Preceding x for methods like Secant
  xi: number; // Current x
  fx: number; // f(xi)
  f0?: number; // f(xi-1) for Secant step details
  fPrimeX?: number; // f'(xi) for Newton
  xiPlus1: number; // Next x
  error: number; // Error percentage or absolute
  details?: string; // Plain text details
  formula?: string; // LaTeX numeric result formula
  symbolicFormula?: string; // LaTeX symbolic formula (e.g. x_{n+1} = ...)
  errorFormula?: string; // LaTeX for error calculation
  gPrimeValue?: number; // |g'(x)| for convergence check
  isDivergent?: boolean; // Flag to indicate if |g'(x)| >= 1
  transformation?: string; // LaTeX for the transformation f(x) -> g(x)
  fxFormula?: string; // LaTeX for f(xi) substitution
  fPrimeXFormula?: string; // LaTeX for f'(xi) substitution
  convergenceNote?: string; // Explanation of why this g(x) was chosen
  isolationSteps?: { stepName: string; stepMath: string }[]; // Step-by-step algebraic isolation
  originalExpression?: string; // The original f(x)
  // For linear systems:
  xiVector?: number[]; // Current x vector
  xiPlus1Vector?: number[]; // Next x vector
  errorVector?: number[]; // Error vector for each component
  pivotingResult?: { swappedRows: [number, number][]; isDominant: boolean }; // Row swapping info
  // For Bairstow method:
  factorDegree?: number;
  r?: number;
  s?: number;
  nextR?: number;
  nextS?: number;
  dr?: number;
  ds?: number;
  b0?: number;
  b1?: number;
  c1?: number;
  c2?: number;
  c3?: number;
  bCoeffs?: number[];
  cCoeffs?: number[];
  extractedRoots?: string[];
  deflatedPolyTex?: string;
  syntheticDivisionLatex?: string;
  // For Multivariable Newton / Fixed Point NxN:
  fVals?: number[];         // [f1, f2, ... fN] evaluations
  deltaVec?: number[];      // [dx, dy, dz, ...] increments
  jMatrix?: number[][];     // Full NxN Jacobian values
  detJ?: number;            // det(J)
  jLatex?: string;          // LaTeX for Jacobian matrix
  deltaLatex?: string;      // LaTeX for delta vector calculation
  // Legacy 2x2 compat:
  yi?: number;
  yiPlus1?: number;
  f1Val?: number;
  f2Val?: number;
}

export interface MethodConfig {
  method: NumericalMethod;
  expression: string;       // primary/single expression
  expression2?: string;     // legacy 2x2 compat
  expressions?: string[];   // NxN array of equations [f1, f2, ... fN]
  variables?: string[];     // variable names ['x','y','z',...]
  initialPoints: number[];  // initial guess vector
  tolerance: number;
  maxIterations: number;
  originalExpression?: string;
  convergenceNote?: string;
  isolationSteps?: { stepName: string; stepMath: string }[];
  // For linear systems:
  matrixA?: number[][];
  vectorB?: number[];
  initialVector?: number[];
  // For differentiation and integration:
  x0?: number;
  h?: number;
  a?: number;
  b?: number;
  n?: number;
  // For Bairstow method:
  r0?: number;
  s0?: number;
  // Mode for non-linear multi-var methods
  nonlinearSystemSize?: number; // 1 = single var, N >= 2 = NxN system
}

export interface MethodResult {
  root: number | null;
  allRoots?: string[];
  iterations: IterationStep[];
  converged: boolean;
  message: string;
}
