/**
 * CreativeCore - Implementación estricta del modelo CPSS
 * 
 * Basado en las Ecuaciones de evaluación de creatividad web (tesis doctoral).
 */

export interface EvaluacionItem {
  puntuacion: number; // v_{ij} (1 a 5)
  confianzaEvaluador: number; // l_j (1 a 5)
}

/**
 * 4.1. Evaluación del Producto (Ecuación 1)
 * La evaluación de una faceta vi es la media de la puntuación dada por los evaluadores, 
 * ponderada por el nivel de confianza de dichos evaluadores.
 */
export function calcularNotaFacetaProducto(evaluaciones: EvaluacionItem[]): number {
  if (evaluaciones.length === 0) return 0;
  
  let sumaPonderada = 0;
  let sumaConfianzas = 0;

  evaluaciones.forEach((ev) => {
    sumaPonderada += ev.puntuacion * ev.confianzaEvaluador;
    sumaConfianzas += ev.confianzaEvaluador;
  });

  return sumaConfianzas === 0 ? 0 : sumaPonderada / sumaConfianzas;
}

/**
 * 4.2. Evaluación del Individuo Creativo (Ecuación 2)
 * La evaluación del individuo creador ci(k) en el instante k debe tener un factor de 
 * reducción temporal r para que las creaciones más recientes tengan mayor peso.
 * 
 * @param evaluacionPrevia c_i(k-1)
 * @param k instante k (número de evaluaciones previas + 1)
 * @param r factor de reducción temporal [0,1]
 * @param nuevaEvaluacionProducto v_i(k)
 */
export function calcularEvaluacionCreativo(
  evaluacionPrevia: number,
  k: number,
  r: number,
  nuevaEvaluacionProducto: number
): number {
  if (k <= 1) return nuevaEvaluacionProducto;
  
  const numerador = (evaluacionPrevia * (k - 1) * r) + nuevaEvaluacionProducto;
  const denominador = ((k - 1) * r) + 1;
  
  return numerador / denominador;
}

/**
 * 4.3. Evaluación Canónica y Actualización de Evaluadores (Ecuaciones 5, 4, 9, 10 y 11)
 */

/**
 * Evaluación Canónica (Ecuación 5): vic (Media de los expertos Ec de nivel 5)
 */
export function calcularEvaluacionCanonica(puntuacionesExpertos: number[]): number {
  if (puntuacionesExpertos.length === 0) return 0;
  const suma = puntuacionesExpertos.reduce((acc, curr) => acc + curr, 0);
  return suma / puntuacionesExpertos.length;
}

export interface EvaluacionCanonicaRelativa {
  puntuacionEvaluador: number; // v_{ij}
  puntuacionCanonica: number; // v_{ic}
}

/**
 * Diferencia con Evaluación Canónica (Ecuación 4): DCj
 */
export function calcularDiferenciaCanonica(evaluaciones: EvaluacionCanonicaRelativa[]): number {
  if (evaluaciones.length === 0) return 0;
  
  let sumaDiferencias = 0;
  evaluaciones.forEach(ev => {
    sumaDiferencias += Math.abs(ev.puntuacionEvaluador - ev.puntuacionCanonica);
  });
  
  return sumaDiferencias / evaluaciones.length;
}

/**
 * Secuencia completa para actualizar la confianza de un evaluador 
 * (Ecuaciones 9, 10 y 11)
 * 
 * @param diferenciaCanonica DC_j
 * @param gradoConfianzaAnterior g_j(k-1)
 * @returns El nuevo grado g_j(k) y nivel l_j(k) de confianza
 */
export function actualizarConfianzaEvaluador(
  diferenciaCanonica: number,
  gradoConfianzaAnterior: number
): { nuevoGrado: number, nuevoNivel: number } {
  
  // Constantes recomendadas
  const delta = 0.5; // δ
  const DeltaO = 1.0; // Δ
  const gamma = 0.1; // γ

  // Actualización de Grado (uj) (Ecuación 9)
  let uj = 0;
  if (diferenciaCanonica <= delta) {
    uj = gamma;
  } else if (diferenciaCanonica > delta && diferenciaCanonica <= DeltaO) {
    uj = 0;
  } else if (diferenciaCanonica > DeltaO) {
    uj = -gamma;
  }

  // Nuevo Grado de Confianza (Ecuación 10)
  let gj_k = gradoConfianzaAnterior + uj;
  gj_k = Math.max(1, Math.min(5, gj_k));

  // Nuevo Nivel de Confianza (Ecuación 11)
  let lj_k = Math.round(gj_k);
  lj_k = Math.max(1, Math.min(5, lj_k));

  return { nuevoGrado: gj_k, nuevoNivel: lj_k };
}
