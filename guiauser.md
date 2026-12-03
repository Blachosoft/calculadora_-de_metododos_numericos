# Guía de Usuario - Calculadora de Métodos Numéricos

Bienvenido a la Calculadora de Métodos Numéricos. Esta aplicación interactiva te permite resolver problemas matemáticos complejos utilizando diversos métodos numéricos, ofreciendo visualizaciones paso a paso y análisis impulsado por Inteligencia Artificial.

---

## 1. Características Principales

*   **Interfaz Intuitiva:** Diseño fácil de usar con un teclado matemático especializado (KatsioKeypad) para ingresar expresiones fácilmente.
*   **Análisis Paso a Paso (Step by Step):** Desglose detallado de cada iteración y cálculo interno del método seleccionado.
*   **Tablas de Iteración:** Visualización clara de la convergencia y la progresión de los errores en cada paso hasta llegar al resultado.
*   **Asistente de Inteligencia Artificial (AI Report View):** Reportes y análisis en lenguaje natural de los resultados generados por DeepSeek AI.

---

## 2. Métodos Numéricos Disponibles

La aplicación cuenta con las siguientes categorías y métodos numéricos:

### 2.1. Solución de Ecuaciones (Búsqueda de Raíces)
Permite encontrar las raíces de funciones no lineales:
*   **Punto Fijo:** Requiere una función despejada $g(x)$ y un valor inicial.
*   **Newton-Raphson:** Utiliza la derivada de la función para lograr una convergencia rápida.
*   **Secante:** Aproxima la derivada utilizando dos puntos iniciales, ideal cuando la derivada es difícil de calcular.

### 2.2. Sistemas de Ecuaciones Lineales
Resuelve sistemas iterativos de la forma $Ax = b$:
*   **Método de Jacobi:** Método iterativo clásico para la resolución de sistemas de ecuaciones lineales.
*   **Método de Gauss-Seidel:** Versión mejorada de Jacobi que utiliza los valores calculados inmediatamente, resultando en una convergencia generalmente más rápida.

### 2.3. Cálculo Diferencial e Integral
*   **Diferenciación Numérica:** Aproximación de derivadas de funciones utilizando métodos de diferencias finitas.
*   **Integración Numérica:** Cálculo del área bajo la curva mediante métodos matemáticos aproximados.

---

## 3. ¿Cómo usar la aplicación?

### Paso 1: Seleccionar el Método
Navega a través del menú principal de la aplicación y selecciona el método numérico que deseas utilizar según tu problema matemático.

### Paso 2: Ingresar la Ecuación o Sistema
Utiliza la pantalla (KatsioDisplay) y el teclado en pantalla (KatsioKeypad) para ingresar la función $f(x)$ o la matriz del sistema de ecuaciones. La aplicación cuenta con un evaluador matemático robusto (`MathjsEvaluator`) que interpreta y procesa las expresiones ingresadas correctamente.

### Paso 3: Configurar los Parámetros Iniciales
Dependiendo del método seleccionado, se te pedirá configurar los siguientes parámetros:
*   **Valor(es) Inicial(es) ($x_0$):** El punto o los puntos de partida teóricos para los métodos iterativos.
*   **Tolerancia:** El error máximo permitido o criterio de parada (por ejemplo, `0.0001`).
*   **Máximo de Iteraciones:** Un límite de ciclos de seguridad para evitar bucles infinitos en caso de que la función diverja.

### Paso 4: Calcular y Analizar Resultados
Haz clic en el botón para iniciar el cálculo. La pantalla cambiará para mostrarte:
1.  **Vista de Pasos (StepByStepView):** Explicación matemática de cómo se está resolviendo la fórmula.
2.  **Tabla de Iteraciones:** Una tabla completa de todos los valores calculados en cada ciclo hasta alcanzar la convergencia o el límite de iteraciones.
3.  **Reporte de IA:** Si deseas un análisis más profundo, puedes consultar la vista de reporte de inteligencia artificial para obtener una interpretación narrativa del desempeño del método.

---

## 4. Consejos para un Mejor Uso

*   **Sintaxis Matemática:** Asegúrate de escribir correctamente las expresiones y usar paréntesis adecuadamente para funciones complejas.
*   **Problemas de Convergencia:** Si un método diverge (el error crece en lugar de disminuir) o alcanza el límite de iteraciones sin éxito, intenta proporcionar un valor inicial más cercano a la raíz esperada o verifica que la función cumpla con las condiciones teóricas de convergencia del método elegido.
*   **Aislamiento Automático (Auto Isolation):** En ciertos métodos, el sistema utiliza un servicio interno de transformación matemática para ayudarte a despejar y reorganizar variables si es necesario.