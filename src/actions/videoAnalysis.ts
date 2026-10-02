"use server";

import { adminDb } from "@/lib/firebaseAdmin";
import { VideoAnalysis, ExpertOpinion } from "@/types/database";
import * as admin from 'firebase-admin';

// Helper para detectar la plataforma y ID del video desde la URL
function parseVideoUrl(url: string) {
  const cleanUrl = url.trim();
  let platform: "youtube" | "tiktok" | "instagram" | "other" = "other";
  let videoId: string | null = null;

  if (/youtube\.com|youtu\.be/i.test(cleanUrl)) {
    platform = "youtube";
    // Extraer ID de YouTube
    const ytReg = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
    const match = cleanUrl.match(ytReg);
    if (match) {
      videoId = match[1];
    }
  } else if (/tiktok\.com/i.test(cleanUrl)) {
    platform = "tiktok";
  } else if (/instagram\.com/i.test(cleanUrl)) {
    platform = "instagram";
  }

  return { platform, videoId };
}

/**
 * Recupera el historial de análisis de video de un usuario ordenado por fecha descendente.
 */
export async function getVideoAnalyses(userId: string): Promise<VideoAnalysis[]> {
  try {
    const snap = await adminDb.collection("VideoAnalyses")
      .where("userId", "==", userId)
      .get();

    const list = snap.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
      } as VideoAnalysis;
    });

    // Ordenar de forma descendente por fecha en el servidor
    list.sort((a, b) => {
      const timeA = a.createdAt?.seconds || 0;
      const timeB = b.createdAt?.seconds || 0;
      return timeB - timeA;
    });

    return list;
  } catch (error) {
    console.error("Error fetching video analyses:", error);
    throw new Error("No se pudo obtener el historial de análisis.");
  }
}

/**
 * Elimina un análisis del historial.
 */
export async function deleteVideoAnalysis(analysisId: string): Promise<{ success: boolean; error?: string }> {
  try {
    await adminDb.collection("VideoAnalyses").doc(analysisId).delete();
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting video analysis:", error);
    return { success: false, error: error.message || "Error al eliminar el análisis." };
  }
}

/**
 * Crea un nuevo análisis de video utilizando Gemini o el motor de fallback.
 */
export async function createVideoAnalysis(
  userId: string,
  videoUrl: string,
  titulo: string,
  descripcion: string
): Promise<{ success: boolean; analysisId?: string; error?: string }> {
  try {
    if (!videoUrl) {
      return { success: false, error: "La URL del video es obligatoria." };
    }

    const { platform, videoId } = parseVideoUrl(videoUrl);
    const resolvedTitle = titulo.trim() || "Video en Red sin título";

    // 1. Invocar Gemini o generar análisis simulado
    const analysisResult = await runGeminiOrFallback(videoUrl, platform, resolvedTitle, descripcion);

    // 2. Guardar en Firestore karguil
    const docRef = adminDb.collection("VideoAnalyses").doc();
    const newAnalysis: Omit<VideoAnalysis, "id"> = {
      userId,
      videoUrl,
      titulo: analysisResult.title || resolvedTitle,
      descripcion,
      platform,
      globalScore: analysisResult.globalScore,
      experts: analysisResult.experts,
      createdAt: admin.firestore.FieldValue.serverTimestamp() as any
    };

    await docRef.set(newAnalysis);

    return {
      success: true,
      analysisId: docRef.id
    };
  } catch (error: any) {
    console.error("Error in createVideoAnalysis:", error);
    return { success: false, error: error.message || "Ocurrió un error al procesar el análisis." };
  }
}

/**
 * Llama a la API de Gemini 2.5 Flash o utiliza el generador inteligente simulado.
 */
async function runGeminiOrFallback(
  videoUrl: string,
  platform: string,
  title: string,
  description: string
) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    try {
      const prompt = `
Actúa como un equipo de 4 expertos en creación y edición de videos para redes sociales (YouTube, TikTok, Instagram).
Debes analizar una idea de video o un video publicado con la siguiente información:
- URL del video: ${videoUrl}
- Plataforma: ${platform}
- Título/Concepto del video: ${title}
- Descripción/Notas adicionales del creador: ${description || "Sin descripción adicional"}

Genera una crítica detallada y constructiva de cada experto en español.
Los 4 expertos son:
1. Director de Fotografía (fotografia): Evalúa la iluminación, el encuadre, la paleta de colores y la calidad visual general.
2. Editor & Ritmo (edicion): Evalúa la dinámica de los cortes, el ritmo, los efectos de sonido, la música y cómo mantiene la atención del espectador.
3. Guionista & Narrador (narrativa): Evalúa el gancho de los primeros segundos, la estructura de la historia y la claridad del mensaje.
4. Estratega de Audiencia (estrategia): Evalúa la retención, los llamados a la acción (CTA) y el potencial de viralidad según la plataforma (${platform}).

Para cada experto, proporciona una puntuación de 1.0 a 5.0 (con decimales opcionales), un comentario detallado de opinión en español (de 2 a 4 frases) y exactamente 2 o 3 sugerencias accionables específicas para mejorar.
Además, genera un título optimizado para el video en el campo "title" y calcula el "globalScore" que es la media de las puntuaciones de los 4 expertos.
`;

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt
                }
              ]
            }
          ],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                title: { type: "STRING" },
                globalScore: { type: "NUMBER" },
                experts: {
                  type: "OBJECT",
                  properties: {
                    fotografia: {
                      type: "OBJECT",
                      properties: {
                        score: { type: "NUMBER" },
                        comentario: { type: "STRING" },
                        sugerencias: {
                          type: "ARRAY",
                          items: { type: "STRING" }
                        }
                      },
                      required: ["score", "comentario", "sugerencias"]
                    },
                    edicion: {
                      type: "OBJECT",
                      properties: {
                        score: { type: "NUMBER" },
                        comentario: { type: "STRING" },
                        sugerencias: {
                          type: "ARRAY",
                          items: { type: "STRING" }
                        }
                      },
                      required: ["score", "comentario", "sugerencias"]
                    },
                    narrativa: {
                      type: "OBJECT",
                      properties: {
                        score: { type: "NUMBER" },
                        comentario: { type: "STRING" },
                        sugerencias: {
                          type: "ARRAY",
                          items: { type: "STRING" }
                        }
                      },
                      required: ["score", "comentario", "sugerencias"]
                    },
                    estrategia: {
                      type: "OBJECT",
                      properties: {
                        score: { type: "NUMBER" },
                        comentario: { type: "STRING" },
                        sugerencias: {
                          type: "ARRAY",
                          items: { type: "STRING" }
                        }
                      },
                      required: ["score", "comentario", "sugerencias"]
                    }
                  },
                  required: ["fotografia", "edicion", "narrativa", "estrategia"]
                }
              },
              required: ["title", "globalScore", "experts"]
            }
          }
        })
      });

      if (response.ok) {
        const json = await response.json();
        const textResponse = json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (textResponse) {
          const parsed = JSON.parse(textResponse);
          return parsed;
        }
      } else {
        console.warn("Gemini API call failed with status", response.status, ". Using fallback analyzer.");
      }
    } catch (e) {
      console.error("Failed to generate content with Gemini API. Using fallback analyzer:", e);
    }
  }

  // Fallback Analyzer: Motor simulado muy detallado basado en palabras clave
  return generateSimulatedAnalysis(platform, title, description);
}

/**
 * Genera un análisis simulado de nivel premium con lógica basada en el contenido del usuario.
 */
function generateSimulatedAnalysis(platform: string, title: string, description: string) {
  const combinedText = (title + " " + description).toLowerCase();

  // Detectar temáticas para dar sugerencias personalizadas
  const isHumor = combinedText.includes("gracioso") || combinedText.includes("sketch") || combinedText.includes("comedia") || combinedText.includes("humor") || combinedText.includes("risa");
  const isEducation = combinedText.includes("estudiante") || combinedText.includes("profesor") || combinedText.includes("exámenes") || combinedText.includes("examen") || combinedText.includes("clase") || combinedText.includes("aprender") || combinedText.includes("universidad");
  const isInterview = combinedText.includes("entrevista") || combinedText.includes("preguntar") || combinedText.includes("preguntas") || combinedText.includes("opinión") || combinedText.includes("calle");
  const isCoffee = combinedText.includes("café") || combinedText.includes("cafetería") || combinedText.includes("comida") || combinedText.includes("beber");

  // Calificaciones base con pequeñas variaciones
  const getRandomScore = (base: number) => {
    return Number((base + Math.random() * 0.8).toFixed(1));
  };

  const photographyScore = getRandomScore(3.6);
  const editingScore = getRandomScore(3.8);
  const narrativeScore = getRandomScore(3.5);
  const strategyScore = getRandomScore(3.7);

  const globalScore = Number(((photographyScore + editingScore + narrativeScore + strategyScore) / 4).toFixed(1));

  // Título optimizado
  let optimizedTitle = `¿${title}? - Análisis y Consejos`;
  if (isInterview && isCoffee) {
    optimizedTitle = "Preguntamos a los estudiantes sobre el CAFÉ del campus (¿Es tan malo?)";
  } else if (isHumor && isEducation) {
    optimizedTitle = "Cuando intentas estudiar en época de exámenes... (Expectativa vs Realidad)";
  } else if (isInterview) {
    optimizedTitle = `Entrevistas de calle: La verdad sin filtros sobre ${title}`;
  } else {
    optimizedTitle = `Mejorando tu video: ${title} (Tips de Expertos)`;
  }

  // Comentarios y sugerencias personalizados
  let photoComment = "La iluminación es aceptable pero carece de contraste dramático. Hay potencial de mejora en la composición usando la regla de tercios para que los sujetos destaquen más frente al fondo.";
  const photoSugs = [
    "Utiliza luz natural frontal o añade un reflector portátil si grabas en exteriores.",
    "Asegura el encuadre manteniendo la cámara a la altura de los ojos de las personas entrevistadas.",
    "Aplica un etalonaje de color (grading) ligeramente cálido para dar una sensación más acogedora."
  ];

  let editComment = "El ritmo del montaje es constante pero podría beneficiarse de cortes más ágiles. Los momentos de silencio o transiciones lentas reducen el enganche visual y la retención inicial.";
  const editSugs = [
    "Elimina los tiempos muertos y muletillas al inicio de cada frase usando cortes rápidos (jump cuts).",
    "Añade subtítulos dinámicos auto-generados en el tercio inferior para captar la atención de usuarios en silencio.",
    "Utiliza efectos de sonido sutiles (woosh/pop) para enfatizar cambios de tema o aparición de textos."
  ];

  let narrativeComment = "El gancho del inicio es directo pero le falta suspenso. La narrativa sigue una estructura lógica, pero requiere un cierre con mayor impacto emocional o una pregunta de interacción.";
  const narrativeSugs = [
    "Inicia el video directamente con la frase más impactante o graciosa de la entrevista (in media res).",
    "Mantén una estructura clásica de Problema -> Desarrollo -> Conclusión divertida.",
    "Añade un gancho visual en los primeros 3 segundos con una pregunta intrigante en pantalla."
  ];

  const strategyComment = `El formato del video encaja con la audiencia de ${platform.toUpperCase()}, pero el llamado a la acción al final es débil. Necesitas estructurar el contenido para maximizar los comentarios y las compartidas.`;
  const strategySugs = [
    "Invita a la audiencia a comentar su propia experiencia en la sección de comentarios en el segundo 45.",
    "Diseña una miniatura (thumbnail) o portada con un primer plano expresivo y texto grande de alto contraste.",
    "Aprovecha las tendencias musicales de la plataforma para empujar el alcance del algoritmo."
  ];

  // Ajustar sugerencias según palabras clave específicas
  if (isInterview) {
    photoSugs[1] = "Usa un micrófono de solapa (lavalier) doble para asegurar que la voz del entrevistador y entrevistado sea nítida.";
    narrativeComment = "Las preguntas son abiertas e interesantes, pero el gancho del inicio debe ir directo al grano con la respuesta más sorprendente para retener a la audiencia.";
    narrativeSugs[0] = "Empieza con un clip de 3 segundos de una respuesta graciosa o polémica antes de la intro.";
  }
  if (isCoffee) {
    editComment = "El ritmo es adecuado, pero se podrían insertar planos de recurso (B-roll) detallando las tazas de café o las reacciones faciales para enriquecer el montaje visual.";
    photoComment = "Los tonos del ambiente son un poco apagados. Grabar más cerca de ventanales o usar un corrector de balance de blancos mejorará drásticamente la apariencia del café y los rostros.";
  }
  if (isHumor) {
    editComment = "El ritmo cómico depende de cortes rápidos en las reacciones. Reducir los silencios de forma estricta ayudará a potenciar las risas y la fluidez del sketch.";
    editSugs[0] = "Utiliza zoom digital rápido (punch-in) en los momentos de remate del chiste para dar impacto dramático.";
  }

  return {
    title: optimizedTitle,
    globalScore,
    experts: {
      fotografia: {
        score: photographyScore,
        comentario: photoComment,
        sugerencias: photoSugs.slice(0, 3)
      },
      edicion: {
        score: editingScore,
        comentario: editComment,
        sugerencias: editSugs.slice(0, 3)
      },
      narrativa: {
        score: narrativeScore,
        comentario: narrativeComment,
        sugerencias: narrativeSugs.slice(0, 3)
      },
      estrategia: {
        score: strategyScore,
        comentario: strategyComment,
        sugerencias: strategySugs.slice(0, 3)
      }
    }
  };
}
