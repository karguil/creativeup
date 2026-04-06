import { Timestamp } from "firebase/firestore";

export type Role = "ADMIN" | "CREATIVO" | "EVALUADOR";

export interface UserProfile {
  id: string; // The uid from Auth
  role: Role;
  email: string;
  nombre: string;
  createdAt: Timestamp;
  // Specific to EVALUADOR role
  nivel_confianza?: number; // 1-5 scale (from equation 9-11)
  grado_acuerdo?: number;
  sesgo?: number;
}

export type Dimension = "Novedad" | "Resolucion" | "Estilo";

export interface Facet {
  id: string;
  nombre: string;
  dimension: Dimension;
  descripcion: string;
  createdAt: Timestamp;
}

export interface DimensionScore {
  novedad: number;
  resolucion: number;
  estilo: number;
}

export interface Product {
  id: string;
  creador_id: string; // reference to User (Role: CREATIVO)
  titulo: string;
  descripcion: string;
  url_multimedia: string; // url from Storage
  puntuaciones_globales?: DimensionScore; // aggregated dimension metrics calculation
  createdAt: Timestamp;
}

export interface Study {
  id: string;
  admin_id: string;
  producto_id: string;
  evaluadores_asignados: string[]; // array of UIDs of evaluators
  facetas: string[]; // array of Facet IDs
  createdAt: Timestamp;
}

export interface Evaluation {
  id: string;
  estudio_id: string;
  producto_id: string;
  evaluador_id: string;
  faceta_id: string;
  puntuacion: number; // Likert scale 1-5
  createdAt: Timestamp;
}
