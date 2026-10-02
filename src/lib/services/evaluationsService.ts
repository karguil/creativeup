"use server";

import { adminDb } from "@/lib/firebaseAdmin";
import { Product, Facet, Evaluation } from "@/types/database";

export interface QuestionnaireItemDTO {
  producto: Omit<Product, "createdAt"> & { id: string };
  faceta: Omit<Facet, "createdAt"> & { id: string };
}

/**
 * Server Action: Retorna un cuestionario fragmentado compuesto de pares (Producto, Faceta)
 * aleatorios y cruzados, evitando los que el usuario ya haya evaluado.
 *
 * Utiliza Firebase Admin (servidor) buscando productos activos (oculto: false),
 * facetas disponibles, descarta las ya evaluadas por userId y devuelve un array
 * aleatorio de facetas/productos (objetos planos serializados con JSON.parse(JSON.stringify)).
 *
 * @param userId ID del evaluador solicitando el cuestionario
 * @param limitItems Cantidad de preguntas a devolver en el lote (default 5)
 */
export async function getFragmentedQuestionnaire(
  userId: string,
  limitItems: number = 5
): Promise<QuestionnaireItemDTO[] | { error: string }> {
  try {
    if (!userId) {
      return { error: "ID de usuario evaluador requerido." };
    }

    // 1. Obtener todos los productos activos (oculto: false)
    const productsSnap = await adminDb.collection("Products").where("oculto", "==", false).get();
    const productos: (Omit<Product, "createdAt"> & { id: string })[] = [];
    productsSnap.forEach((doc) => {
      const data = doc.data();
      productos.push({
        id: doc.id,
        creador_id: data.creador_id,
        titulo: data.titulo,
        descripcion: data.descripcion,
        url_multimedia: data.url_multimedia,
        puntuaciones_globales: data.puntuaciones_globales,
        oculto: data.oculto ?? false,
      });
    });

    // 2. Obtener todas las facetas posibles
    const facetsSnap = await adminDb.collection("Facets").get();
    const facetas: (Omit<Facet, "createdAt"> & { id: string })[] = [];
    facetsSnap.forEach((doc) => {
      const data = doc.data();
      facetas.push({
        id: doc.id,
        nombre: data.nombre,
        dimension: data.dimension,
        descripcion: data.descripcion,
        coeficiente_relevancia: data.coeficiente_relevancia ?? 1.0,
      });
    });

    // 3. Obtener las evaluaciones previas de este usuario para no repetir
    const evalsSnap = await adminDb.collection("Evaluations").where("evaluador_id", "==", userId).get();
    const evaluacionesPrevias: Pick<Evaluation, "producto_id" | "faceta_id">[] = [];
    evalsSnap.forEach((doc) => {
      const data = doc.data();
      evaluacionesPrevias.push({
        producto_id: data.producto_id,
        faceta_id: data.faceta_id,
      });
    });

    // Crear un Set con las firmas "prodId_facetId" que ya evaluó
    const evaluatedSignatures = new Set(
      evaluacionesPrevias.map((ev) => `${ev.producto_id}_${ev.faceta_id}`)
    );

    // 4. Generar todas las combinaciones posibles no evaluadas en RAM (servidor)
    const combinacionesPosibles: QuestionnaireItemDTO[] = [];

    for (const prod of productos) {
      for (const fac of facetas) {
        const signature = `${prod.id}_${fac.id}`;
        if (!evaluatedSignatures.has(signature)) {
          combinacionesPosibles.push({ producto: prod, faceta: fac });
        }
      }
    }

    // 5. Mezclar el array aleatoriamente (Fisher-Yates)
    for (let i = combinacionesPosibles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [combinacionesPosibles[i], combinacionesPosibles[j]] = [
        combinacionesPosibles[j],
        combinacionesPosibles[i],
      ];
    }

    // 6. Extraer el lote solicitado
    const lote = combinacionesPosibles.slice(0, limitItems);

    // 7. Devolver objetos planos estrictos para evitar fallos de hidratación con Timestamps en Next.js Server Actions
    return JSON.parse(JSON.stringify(lote)) as QuestionnaireItemDTO[];
  } catch (error: any) {
    console.error("Error generating fragmented questionnaire:", error?.message || error);
    return { error: "No se pudo generar el cuestionario fragmentado." };
  }
}
