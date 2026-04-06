import { Evaluation } from "@/types/database";

/**
 * Mapea las evaluaciones para obtener la nota canónica (promedio global) 
 * por producto y por faceta.
 * Retorna un diccionario: canonicalLogs[producto_id][faceta_id] = notaMedia
 */
export function calcularNotasCanonicas(evaluations: Evaluation[]): Record<string, Record<string, number>> {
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
 * Ecuación 6: Grado de Acuerdo (Reliability)
 * Calcula qué tanto difiere el usuario de las calificaciones dadas por otros usuarios
 * en los mismos productos y facetas. Valores cercanos a 0 significan alto acuerdo.
 */
export function calcularGradoAcuerdo(evaluatorId: string, allEvaluations: Evaluation[]): number {
  const userEvaluations = allEvaluations.filter((e) => e.evaluador_id === evaluatorId);
  if (userEvaluations.length === 0) return 0;

  let totalDiferencia = 0;
  let matchesCount = 0;

  userEvaluations.forEach((userEv) => {
    // Buscar cómo evaluaron los demás esta misma faceta del mismo producto
    const othersEv = allEvaluations.filter(
      (e) => 
        e.producto_id === userEv.producto_id && 
        e.faceta_id === userEv.faceta_id && 
        e.evaluador_id !== evaluatorId
    );

    if (othersEv.length > 0) {
      // Sumatoria( diferencias_con_otros_evaluadores ) / (total_evaluadores - 1)
      const sumDiffOthers = othersEv.reduce((acc, oEv) => acc + Math.abs(userEv.puntuacion - oEv.puntuacion), 0);
      const avgDiffWithOthers = sumDiffOthers / othersEv.length;
      totalDiferencia += avgDiffWithOthers;
      matchesCount++;
    }
  });

  return matchesCount > 0 ? totalDiferencia / matchesCount : 0;
}

/**
 * Ecuación 7: Diferencia Promedio (Sesgo)
 * Positivo: El usuario tiende a puntuar más alto que el consenso (clemente).
 * Negativo: El usuario tiende a puntuar más bajo que el consenso (duro).
 */
export function calcularSesgo(
  evaluatorId: string, 
  allEvaluations: Evaluation[], 
  notasCanonicas: Record<string, Record<string, number>>
): number {
  const userEvaluations = allEvaluations.filter((e) => e.evaluador_id === evaluatorId);
  if (userEvaluations.length === 0) return 0;

  let sumDifferences = 0;

  userEvaluations.forEach((userEv) => {
    const notaCanonica = notasCanonicas[userEv.producto_id]?.[userEv.faceta_id] || userEv.puntuacion;
    // (nota_evaluador - nota_canonica)
    sumDifferences += (userEv.puntuacion - notaCanonica);
  });

  return sumDifferences / userEvaluations.length;
}

/**
 * Ecuación 8: Desviación Estándar del Sesgo
 * Mide la volatilidad del sesgo del usuario.
 */
export function calcularDesviacionEstandarSesgo(
  evaluatorId: string, 
  allEvaluations: Evaluation[], 
  notasCanonicas: Record<string, Record<string, number>>,
  sesgoPromedio: number
): number {
  const userEvaluations = allEvaluations.filter((e) => e.evaluador_id === evaluatorId);
  if (userEvaluations.length === 0) return 0;

  let sumSquaredDifferences = 0;

  userEvaluations.forEach((userEv) => {
    const notaCanonica = notasCanonicas[userEv.producto_id]?.[userEv.faceta_id] || userEv.puntuacion;
    const diferenciaIndividual = userEv.puntuacion - notaCanonica;
    // (diferencia_individual - diferencia_promedio)^2
    sumSquaredDifferences += Math.pow(diferenciaIndividual - sesgoPromedio, 2);
  });

  return Math.sqrt(sumSquaredDifferences / userEvaluations.length);
}
