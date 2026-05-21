"use server";

import { adminDb } from "@/lib/firebaseAdmin";
import { Product } from "@/types/database";
import * as admin from 'firebase-admin';

export interface CreateProductResult {
  success: boolean;
  error?: string;
  productId?: string;
}

/**
 * Server Action: Crea un nuevo producto de forma segura en el servidor.
 */
export async function createProduct(
  creadorId: string,
  titulo: string,
  descripcion: string,
  urlMultimedia: string
): Promise<CreateProductResult> {
  try {
    if (!titulo || !descripcion) {
      return { success: false, error: "El título y la descripción son obligatorios." };
    }

    const docRef = adminDb.collection("Products").doc();
    const newProduct = {
      creador_id: creadorId,
      titulo,
      descripcion,
      url_multimedia: urlMultimedia || "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&q=80&w=800",
      oculto: false,
      puntuaciones_globales: {
        novedad: 0,
        resolucion: 0,
        estilo: 0
      },
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    };

    await docRef.set(newProduct);

    return {
      success: true,
      productId: docRef.id
    };
  } catch (error: any) {
    console.error("Error creating product:", error);
    return { success: false, error: error.message || "Error al crear el producto." };
  }
}

/**
 * Server Action: Oculta (elimina lógicamente) un producto.
 */
export async function hideProduct(productId: string): Promise<{ success: boolean; error?: string }> {
  try {
    await adminDb.collection("Products").doc(productId).update({
      oculto: true
    });
    return { success: true };
  } catch (error: any) {
    console.error("Error hiding product:", error);
    return { success: false, error: error.message || "Error al eliminar el producto." };
  }
}
