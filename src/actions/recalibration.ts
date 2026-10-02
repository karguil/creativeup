"use server";

import { adminDb } from "@/lib/firebaseAdmin";
import { Evaluation, UserProfile, Product, EvaluatorLevel } from "@/types/database";
import { 
  calcularNotasCanonicas, 
  calcularGradoAcuerdo, 
  calcularSesgo, 
  calcularDesviacionEstandarSesgo 
} from "@/lib/math/creativeCore";

export interface RecalibrationResult {
  success: boolean;
  message?: string;
  error?: string;
  details?: {
    evaluadoresProcesados: number;
    productosProcesados: number;
    evaluacionesTotales: number;
    promedioConfianzaPre: number;
    promedioConfianzaPost: number;
  };
}

/**
 * Server Action: Ejecuta la recalibración CPSS completa en la base de datos 'karguil'.
 * Calcula las notas canónicas, determina el sesgo, acuerdo y desviación estándar
 * de cada evaluador, y finalmente actualiza el peso consolidado (nivel_confianza) 
 * de cada uno en Firestore. Luego recalcula el Consenso Ponderado (escarapela) de los productos.
 */
export async function recalibrateCPSS(): Promise<RecalibrationResult> {
  try {
    // 1. Obtener todas las evaluaciones
    const evaluationsSnap = await adminDb.collection("Evaluations").get();
    const allEvaluations: Evaluation[] = [];
    evaluationsSnap.forEach(doc => {
      const data = doc.data();
      allEvaluations.push({
        id: doc.id,
        estudio_id: data.estudio_id,
        producto_id: data.producto_id,
        evaluador_id: data.evaluador_id,
        faceta_id: data.faceta_id,
        puntuacion: data.puntuacion,
        createdAt: data.createdAt,
      });
    });

    if (allEvaluations.length === 0) {
      return {
        success: false,
        error: "No se encontraron evaluaciones registradas en el sistema para calcular el consenso.",
      };
    }

    // 2. Obtener todas las facetas para mapear faceta_id -> dimension
    const facetsSnap = await adminDb.collection("Facets").get();
    const facetDimMap = new Map<string, string>(); // id -> dimension
    facetsSnap.forEach(doc => {
      facetDimMap.set(doc.id, doc.data().dimension);
    });

    // 3. Obtener todos los perfiles de evaluadores
    const evaluatorsSnap = await adminDb.collection("Users").where("role", "==", "EVALUADOR").get();
    const evaluators: UserProfile[] = [];
    evaluatorsSnap.forEach(doc => {
      const data = doc.data();
      evaluators.push({
        id: doc.id,
        ...data,
      } as UserProfile);
    });

    if (evaluators.length === 0) {
      return {
        success: false,
        error: "No se encontraron usuarios con el rol de EVALUADOR en el sistema.",
      };
    }

    // 4. Calcular notas canónicas promedio globales
    const notasCanonicas = calcularNotasCanonicas(allEvaluations);

    // Guardaremos los niveles de confianza calculados en un mapa para el cálculo de notas de productos
    const confidenceMap = new Map<string, number>(); // evaluador_id -> nivel_confianza
    let totalConfianzaPre = 0;
    let totalConfianzaPost = 0;

    const batch = adminDb.batch();

    // 5. Procesar cada evaluador
    evaluators.forEach(ev => {
      const userEvals = allEvaluations.filter(e => e.evaluador_id === ev.id);
      
      // Registrar confianza previa
      totalConfianzaPre += ev.nivel_confianza ?? (ev.evaluator_level ?? 1);

      if (userEvals.length === 0) {
        // Sin votos: mantenemos valores por defecto
        const defaultConfidence = ev.evaluator_level ?? EvaluatorLevel.PUBLICO_GENERAL;
        confidenceMap.set(ev.id, defaultConfidence);
        totalConfianzaPost += defaultConfidence;

        batch.update(adminDb.collection("Users").doc(ev.id), {
          grado_acuerdo: 0,
          sesgo: 0,
          desviacion_estandar_sesgo: 0,
          nivel_confianza: defaultConfidence,
        });
        return;
      }

      // Calcular métricas
      const gradoAcuerdo = calcularGradoAcuerdo(ev.id, allEvaluations);
      const sesgo = calcularSesgo(ev.id, allEvaluations, notasCanonicas);
      const desviacion = calcularDesviacionEstandarSesgo(ev.id, allEvaluations, notasCanonicas, sesgo);

      // Ecuación 10: Factor de Calibración
      const factorCalibracion = Math.exp(-(gradoAcuerdo + 0.15 * Math.abs(sesgo) + 0.05 * desviacion));

      // Ecuación 11: Nivel de Confianza Consolidado (rango profesional de 1 a 5)
      const baseLevel = ev.evaluator_level ?? EvaluatorLevel.PUBLICO_GENERAL;
      const ncRaw = baseLevel * factorCalibracion;

      // Limitar el peso ponderado entre 0.1 y 5.0 y redondear
      const nivelConfianza = Math.min(5.0, Math.max(0.1, Number(ncRaw.toFixed(2))));
      confidenceMap.set(ev.id, nivelConfianza);
      totalConfianzaPost += nivelConfianza;

      // Actualizar evaluador en Firestore
      batch.update(adminDb.collection("Users").doc(ev.id), {
        grado_acuerdo: Number(gradoAcuerdo.toFixed(3)),
        sesgo: Number(sesgo.toFixed(3)),
        desviacion_estandar_sesgo: Number(desviacion.toFixed(3)),
        nivel_confianza: nivelConfianza,
      });
    });

    // 6. Recalcular las notas de consenso ponderado de los Productos
    const productsSnap = await adminDb.collection("Products").get();
    let productosProcesados = 0;

    productsSnap.forEach(prodDoc => {
      const prodId = prodDoc.id;
      const prodEvals = allEvaluations.filter(e => e.producto_id === prodId);

      if (prodEvals.length > 0) {
        // Inicializadores de sumas ponderadas por dimensión
        const dimensionSums: Record<string, { weightedSum: number; weightSum: number }> = {
          "Novedad": { weightedSum: 0, weightSum: 0 },
          "Resolucion": { weightedSum: 0, weightSum: 0 },
          "Estilo": { weightedSum: 0, weightSum: 0 },
        };

        prodEvals.forEach(ev => {
          const dim = facetDimMap.get(ev.faceta_id);
          if (dim && dimensionSums[dim]) {
            const weight = confidenceMap.get(ev.evaluador_id) ?? 1.0;
            dimensionSums[dim].weightedSum += ev.puntuacion * weight;
            dimensionSums[dim].weightSum += weight;
          }
        });

        // Calcular promedios finales
        const getWeightedAvg = (dim: string) => {
          const stats = dimensionSums[dim];
          return stats.weightSum > 0 
            ? Number((stats.weightedSum / stats.weightSum).toFixed(2)) 
            : 0;
        };

        const scoreNovedad = getWeightedAvg("Novedad");
        const scoreResolucion = getWeightedAvg("Resolucion");
        const scoreEstilo = getWeightedAvg("Estilo");

        // Actualizar el producto con notas ponderadas reales de consenso
        batch.update(adminDb.collection("Products").doc(prodId), {
          puntuaciones_globales: {
            novedad: scoreNovedad,
            resolucion: scoreResolucion,
            estilo: scoreEstilo,
          }
        });
        productosProcesados++;
      }
    });

    // 7. Comprometer el batch
    await batch.commit();

    return {
      success: true,
      message: `¡Recalibración CPSS completada con éxito en la base de datos de CreativeUP!`,
      details: {
        evaluadoresProcesados: evaluators.length,
        productosProcesados: productosProcesados,
        evaluacionesTotales: allEvaluations.length,
        promedioConfianzaPre: Number((totalConfianzaPre / evaluators.length).toFixed(2)),
        promedioConfianzaPost: Number((totalConfianzaPost / evaluators.length).toFixed(2)),
      }
    };

  } catch (error: any) {
    console.error("Error executing CPSS recalibration:", error);
    return {
      success: false,
      error: error.message || "Ocurrió un error inesperado al procesar la calibración CPSS.",
    };
  }
}

/**
 * Server Action: Permite actualizar el nivel profesional (evaluator_level) de un evaluador de forma rápida.
 */
export async function updateEvaluatorLevel(evaluatorId: string, level: EvaluatorLevel): Promise<{ success: boolean; error?: string }> {
  try {
    await adminDb.collection("Users").doc(evaluatorId).update({
      evaluator_level: level
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Server Action: Permite al administrador cambiar el ROL de cualquier usuario (ADMIN, CREATIVO, EVALUADOR).
 */
export async function updateUserRole(userId: string, newRole: "ADMIN" | "CREATIVO" | "EVALUADOR"): Promise<{ success: boolean; error?: string }> {
  try {
    await adminDb.collection("Users").doc(userId).update({
      role: newRole
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
