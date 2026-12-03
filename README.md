# Calculadora Interactiva de Métodos Numéricos

Aplicación web interactiva desarrollada con **React + TypeScript + Vite** para la resolución, visualización gráfica y desglose algebraico paso a paso (en **LaTeX / KaTeX**) de problemas de análisis numérico.

---
<img width="1920" height="949" alt="image" src="https://github.com/user-attachments/assets/ff3c5d20-0525-4182-b424-f036c9f901e1" />

<img width="1920" height="949" alt="image" src="https://github.com/user-attachments/assets/f619bb6e-bcc3-4d6e-b240-e85cc36824d9" />



## Características Principales

- **Resolución Paso a Paso en LaTeX:** Sustitución simbólica y numérica detallada de cada iteración, matrices Jacobianas, divisiones sintéticas cuadráticas, tablas de nodos y cálculo de errores.
- **Gráficas Interactivas (SVG):** Visualización geométrica de raíces, rectas tangentes en diferenciación, áreas bajo la curva en integración y curvas de convergencia del error en sistemas $N \times N$.
- **Tablas de Iteraciones Completas:** Seguimiento ciclo a ciclo de aproximaciones, evaluaciones funcionales y errores absolutos/relativos con inspección individual de cada paso.
- **Ejercicios de Prueba Integrados:** Selector rápido de ejemplos precargados en tres niveles de dificultad (**Fácil**, **Medio** y **Difícil**) para cada método.
- **Despeje Automático $g(x)$:** Transformación algebraica asistida para métodos de Punto Fijo e Iteración Secuencial, además de pivoteo para dominancia diagonal en sistemas lineales.
- **Modo Claro / Oscuro y Barra de Ayuda Matemática:** Entrada con vista previa en tiempo real en formato matemático.

<img width="606" height="941" alt="image" src="https://github.com/user-attachments/assets/2cd52628-9470-489a-81d7-0dc9b110e912" />

---

## Métodos Numéricos Incluidos

### 1. Sistemas de Ecuaciones Lineales ($A\mathbf{x} = \mathbf{b}$)
- **Método de Jacobi** (con verificación de dominancia diagonal y reordenamiento de filas)
- **Método de Gauss-Seidel**

### 2. Ecuaciones y Sistemas No Lineales
- **Iteración Secuencial / Punto Fijo** (1 ecuación con despeje automático o manual, y sistemas $N \times N$)
- **Método de Newton-Raphson** (1 ecuación y sistemas no lineales $N \times N$ mediante matriz Jacobiana)
- **Método de Bairstow** (raíces reales y complejas de polinomios de grado arbitrario por deflación cuadrática)
- **Método de la Secante**

### 3. Diferenciación Numérica
- **Diferencia Progresiva**
- **Diferencia Regresiva**
- **Fórmula de 3 Puntos** (Punto medio, extremo izquierdo y extremo derecho)
- **Fórmula de 5 Puntos** (Punto medio y punto extremo)
- **Análisis Completo de Diferenciación** (comparativa general + segunda derivada centrada frente al valor exacto)

### 4. Integración Numérica
- **Método del Trapecio Compuesto**
- **Regla de Simpson 1/3**
- **Regla de Simpson 3/8**
- **Integración de Romberg** (extrapolación de Richardson por niveles)
- **Cuadratura de Gauss-Legendre** (2 a 5 puntos)

---

## Tecnologías Utilizadas

- **Frontend:** React 19, TypeScript, Vite 7
- **Motor Matemático y Simbólico:** Math.js, Nerdamer
- **Renderizado Matemático:** KaTeX, `react-katex`
- **Iconografía y Estilos:** Lucide React, CSS Variables (temas claro y oscuro)

---

## Estructura del Proyecto

El proyecto sigue una separación por capas inspirada en **Clean Architecture**:

```text
src/
├── domain/           # Interfaces y contratos (NumericalMethodSolver, MathEvaluator)
├── application/      # Casos de uso (solveNumericalMethod, evaluateExpression)
├── infrastructure/   # Implementaciones de métodos numéricos y evaluadores matemáticos
├── presentation/     # Componentes UI, páginas, gráficas, tablas y hooks de estado
└── shared/           # Tipos globales, presets de ejercicios, utilidades, tema e i18n
```

---

## Instalación y Ejecución Local

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/Blachosoft/calculadora_-de_metododos_numericos.git
   cd calculadora_-de_metododos_numericos
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Iniciar servidor de desarrollo:**
   ```bash
   npm run dev
   ```

4. **Compilar para producción:**
   ```bash
   npm run build
   ```

---

## Autores

- **BLADIMIR QUINTERO PAEZ**
- **SIRLEY SOFIA MOLINA LEON**
- **DIANYS NICOL LOPEZ VALDEZ**
