"use server";

import { adminDb } from "@/lib/firebaseAdmin";
import { Facet, Product } from "@/types/database";
import * as admin from 'firebase-admin';

export async function seedDatabase() {
  try {
    const batch = adminDb.batch();

    // 1. Crear algunas Facetas base (Modelo CPSS)
    const facetas: Omit<Facet, 'id'>[] = [
      {
        nombre: "Originalidad Estética",
        dimension: "Novedad",
        descripcion: "Qué tan único, diferente y sorprendente es el aspecto visual del producto en comparación a las normas establecidas.",
        coeficiente_relevancia: 1.0,
        createdAt: admin.firestore.FieldValue.serverTimestamp() as any,
      },
      {
        nombre: "Utilidad Práctica",
        dimension: "Resolucion",
        descripcion: "Grado en el que el producto resuelve un problema real de manera lógica, funcional y útil.",
        coeficiente_relevancia: 1.0,
        createdAt: admin.firestore.FieldValue.serverTimestamp() as any,
      },
      {
        nombre: "Cohesión Intelectual",
        dimension: "Estilo",
        descripcion: "La elegancia y la articulación con la que las distintas partes del producto encajan para formar un todo armonioso.",
        coeficiente_relevancia: 1.0,
        createdAt: admin.firestore.FieldValue.serverTimestamp() as any,
      }
    ];

    for (const f of facetas) {
      const docRef = adminDb.collection("Facets").doc();
      batch.set(docRef, f);
    }

    // 2. Crear un Producto simulado ("Producto Alpha")
    const productoRef = adminDb.collection("Products").doc("producto_alpha");
    const productoData: Omit<Product, 'id'> = {
      creador_id: "admin_seed",
      titulo: "Mochila Antigravedad Alpha",
      descripcion: "Un prototipo de mochila escolar que distribuye el peso de manera dinámica usando resortes e imanes, reduciendo la carga percibida.",
      url_multimedia: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&q=80&w=800",
      oculto: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp() as any,
    };
    batch.set(productoRef, productoData);

    await batch.commit();

    return { success: true, message: "¡Semilla inyectada correctamente! Se agregaron facetas y el Producto Alpha." };
  } catch (error: any) {
    console.error("Error seeding database:", error);
    return { success: false, error: error.message || "Error al inyectar semilla." };
  }
}
