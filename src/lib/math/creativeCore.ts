/**
 * ============================================================================
 * CORE MATEMÁTICO CPSS - CREATIVEUP
 * Basado en la tesis doctoral: "Tecnologías de la información para medir socialmente la creatividad"
 * (Carlos Guillem Aldave, 2018)
 * ============================================================================
 */

import { Evaluation } from "@/types/database";

/**
 * ECUACIÓN 6: Grado de Acuerdo (Reliability)
 * Calcula el acuerdo promedio a partir de un array de diferencias absolutas con otros evaluadores.
 * GA = Sum(d_jk) / (m - 1)
 *
 * @param diferenciasConOtros Array con las diferencias absolutas medias con respecto a los otros evaluadores.
 * @returns Grado de acuerdo promedio (0 = acuerdo total / coincidencia perfecta).
 */
export function calcularGradoAcuerdoPure(diferenciasConOtros: number[]): number {
  if (!diferenciasConOtros || diferenciasConOtros.length === 0) {
    return 0;
  }
  const suma = diferenciasConOtros.reduce((acc, val) => acc + (isNaN(val) ? 0 : Math.abs(val)), 0);
  return suma / diferenciasConOtros.length;
}

/**
 * ECUACIÓN 7: Diferencia Promedio o Sesgo (Bias)
 * Mide la tendencia del evaluador a ser benevolente (+) o estricto (-).
 * Sesgo = Sum(v_ij - v_ic) / n_j
 *
 * @param diferenciasConCanonica Array de diferencias con signo: (nota_evaluador - nota_canonica)
 * @returns Sesgo promedio. Valores > 0 indican benevolencia/clemencia, < 0 dureza/estrictez.
 */
export function calcularSesgoPure(diferenciasConCanonica: number[]): number {
  if (!diferenciasConCanonica || diferenciasConCanonica.length === 0) {
    return 0;
  }
  const suma = diferenciasConCanonica.reduce((acc, val) => acc + (isNaN(val) ? 0 : val), 0);
  return suma / diferenciasConCanonica.length;
}

/**
 * ECUACIÓN 8: Desviación Estándar del Sesgo
 * Mide la dispersión/volatilidad en los juicios del evaluador.
 * s_DCj = sqrt( Sum( ((v_ij - v_ic) - SesgoPromedio)^2 ) / (n - 1) )
 * En caso de muestra n <= 1, se maneja la división por cero retornando 0.
 *
 * @param diferenciasConCanonica Array de diferencias con signo (v_ij - v_ic).
 * @param sesgoPromedio (Opcional) El sesgo previamente calculado. Si no se suministra, se calcula automáticamente.
 * @returns Desviación estándar del sesgo (>= 0).
 */
export function calcularDesviacionEstandarSesgoPure(
  diferenciasConCanonica: number[],
  sesgoPromedio?: number
): number {
  if (!diferenciasConCanonica || diferenciasConCanonica.length <= 1) {
    return 0;
  }

  const media = sesgoPromedio !== undefined ? sesgoPromedio : calcularSesgoPure(diferenciasConCanonica);
  const sumaCuadrados = diferenciasConCanonica.reduce((acc, val) => {
    const diff = (isNaN(val) ? 0 : val) - media;
    return acc + Math.pow(diff, 2);
  }, 0);

  // Muestra poblacional o muestral: en estadística muestral n - 1
  const divisor = diferenciasConCanonica.length - 1;
  if (divisor <= 0) return 0;

  return Math.sqrt(sumaCuadrados / divisor);
}

// ============================================================================
// FUNCIONES INTEGRADORAS CON MODELOS DE BASE DE DATOS (Evaluation[])
// ============================================================================

/**
 * Mapea las evaluaciones para obtener la nota canónica (promedio global) 
 * por producto y por faceta.
 * Retorna un diccionario: canonicalLogs[producto_id][faceta_id] = notaMedia
 */
export function calcularNotasCanonicas(evaluations: Evaluation[]): Record<string, Record<string, number>> {
  if (!evaluations || evaluations.length === 0) return {};

  const dictionary: Record<string, Record<string, { sum: number; count: number }>> = {};

  evaluations.forEach((ev) => {
    if (!dictionary[ev.producto_id]) dictionary[ev.producto_id] = {};
    if (!dictionary[ev.producto_id][ev.faceta_id]) {
      dictionary[ev.producto_id][ev.faceta_id] = { sum: 0, count: 0 };
    }
    dictionary[ev.producto_id][ev.faceta_id].sum += ev.puntuacion;
    dictionary[ev.producto_id][ev.faceta_id].count += 1;
  });

  const canonical: Record<string, Record<string, number>> = {};
  for (const prodId in dictionary) {
    canonical[prodId] = {};
    for (const facId in dictionary[prodId]) {
      const { sum, count } = dictionary[prodId][facId];
      canonical[prodId][facId] = count > 0 ? sum / count : 0;
    }
  }

  return canonical;
}

/**
 * Ecuación 6 aplicada sobre el conjunto de datos de evaluaciones.
 */
export function calcularGradoAcuerdo(evaluatorId: string, allEvaluations: Evaluation[]): number {
  if (!allEvaluations || allEvaluations.length === 0) return 0;
  const userEvaluations = allEvaluations.filter((e) => e.evaluador_id === evaluatorId);
  if (userEvaluations.length === 0) return 0;

  const diferenciasMediasPorFaceta: number[] = [];

  userEvaluations.forEach((userEv) => {
    const othersEv = allEvaluations.filter(
      (e) => 
        e.producto_id === userEv.producto_id && 
        e.faceta_id === userEv.faceta_id && 
        e.evaluador_id !== evaluatorId
    );

    if (othersEv.length > 0) {
      const sumDiffOthers = othersEv.reduce((acc, oEv) => acc + Math.abs(userEv.puntuacion - oEv.puntuacion), 0);
      diferenciasMediasPorFaceta.push(sumDiffOthers / othersEv.length);
    }
  });

  return calcularGradoAcuerdoPure(diferenciasMediasPorFaceta);
}

/**
 * Ecuación 7 aplicada sobre el conjunto de datos de evaluaciones.
 */
export function calcularSesgo(
  evaluatorId: string, 
  allEvaluations: Evaluation[], 
  notasCanonicas: Record<string, Record<string, number>>
): number {
  if (!allEvaluations || allEvaluations.length === 0) return 0;
  const userEvaluations = allEvaluations.filter((e) => e.evaluador_id === evaluatorId);
  if (userEvaluations.length === 0) return 0;

  const diferencias: number[] = userEvaluations.map((userEv) => {
    const notaCanonica = notasCanonicas[userEv.producto_id]?.[userEv.faceta_id] ?? userEv.puntuacion;
    return userEv.puntuacion - notaCanonica;
  });

  return calcularSesgoPure(diferencias);
}

/**
 * Ecuación 8 aplicada sobre el conjunto de datos de evaluaciones.
 */
export function calcularDesviacionEstandarSesgo(
  evaluatorId: string, 
  allEvaluations: Evaluation[], 
  notasCanonicas: Record<string, Record<string, number>>,
  sesgoPromedio?: number
): number {
  if (!allEvaluations || allEvaluations.length === 0) return 0;
  const userEvaluations = allEvaluations.filter((e) => e.evaluador_id === evaluatorId);
  if (userEvaluations.length === 0) return 0;

  const diferencias: number[] = userEvaluations.map((userEv) => {
    const notaCanonica = notasCanonicas[userEv.producto_id]?.[userEv.faceta_id] ?? userEv.puntuacion;
    return userEv.puntuacion - notaCanonica;
  });

  return calcularDesviacionEstandarSesgoPure(diferencias, sesgoPromedio);
}
