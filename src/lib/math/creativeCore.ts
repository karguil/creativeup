/**
 * CreativeCore - Implementación estricta del modelo CPSS
 * 
 * Refactorizado para coincidir de manera exacta con el pseudocódigo 
 * facilitado garantizando legibilidad y precisión.
 */

export interface EvaluacionItem {
  nota_evaluador: number; // 1 a 5
  nivel_confianza: number; // 1 a 5
}

/**
 * 4.1. Evaluación del Producto (Ecuación 1)
 */
export function calcularNotaFacetaProducto(evaluaciones: EvaluacionItem[]): number {
  if (evaluaciones.length === 0) return 0;
  
  let sumatoriaPonderada = 0;
  let sumatoriaNivelConfianza = 0;

  evaluaciones.forEach((ev) => {
    sumatoriaPonderada += ev.nota_evaluador * ev.nivel_confianza;
    sumatoriaNivelConfianza += ev.nivel_confianza;
  });

  return sumatoriaNivelConfianza === 0 ? 0 : sumatoriaPonderada / sumatoriaNivelConfianza;
}

/**
 * 4.2. Evaluación del Individuo Creativo (Ecuación 2)
 */
export function calcularEvaluacionCreativo(
  c_anterior: number,
  k: number,
  r: number,
  v_actual: number
): number {
  if (k <= 1) return v_actual;
  
  const c_actual = ((c_anterior * (k - 1) * r) + v_actual) / (((k - 1) * r) + 1);
  
  return c_actual;
}

/**
 * 4.3. Evaluación Canónica y Actualización de Evaluadores (Ecs. 4, 5, 9, 10, 11)
 */

export function calcularEvaluacionCanonica(notas_de_expertos_nivel_5: number[]): number {
  if (notas_de_expertos_nivel_5.length === 0) return 0;
  const suma = notas_de_expertos_nivel_5.reduce((acc, nota) => acc + nota, 0);
  const v_canonica = suma / notas_de_expertos_nivel_5.length;
  return v_canonica;
}

export interface EvaluacionCanonicaRelativa {
  nota_evaluador: number;
  v_canonica: number;
}

export function calcularDiferenciaCanonica(evaluaciones: EvaluacionCanonicaRelativa[]): number {
  const numero_de_facetas_evaluadas = evaluaciones.length;
  if (numero_de_facetas_evaluadas === 0) return 0;
  
  let sumatoria_diferencias = 0;
  evaluaciones.forEach(ev => {
    sumatoria_diferencias += Math.abs(ev.nota_evaluador - ev.v_canonica);
  });
  
  const diferencia_DC = sumatoria_diferencias / numero_de_facetas_evaluadas;
  return diferencia_DC;
}

export function actualizarConfianzaEvaluador(
  diferencia_DC: number,
  grado_anterior: number
): { grado_nuevo: number, nivel_confianza: number } {
  
  // Variación de Grado (Ec. 9)
  let variacion = 0;
  if (diferencia_DC <= 0.5) {
    variacion = 0.1;
  } else if (diferencia_DC > 0.5 && diferencia_DC <= 1.0) {
    variacion = 0;
  } else if (diferencia_DC > 1.0) {
    variacion = -0.1;
  }

  // Nuevo Grado (Ec. 10)
  let grado_nuevo = grado_anterior + variacion;
  grado_nuevo = Math.max(1, Math.min(5, grado_nuevo)); // Mantenemos el grado dentro del límite lógico

  // Nuevo Nivel de Confianza (Ec. 11)
  let nivel_confianza = Math.round(grado_nuevo);
  nivel_confianza = Math.max(1, Math.min(5, nivel_confianza)); 

  return { grado_nuevo, nivel_confianza };
}
