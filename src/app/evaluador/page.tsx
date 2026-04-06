"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, addDoc, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Facet } from "@/types/database";
import { CheckCircle2, ChevronRight, FileCheck, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

export default function EvaluadorFormulario() {
  const [facetas, setFacetas] = useState<Facet[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Mapeamos el ID de la faceta al número de calificación
  const [puntuaciones, setPuntuaciones] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Mocks de entorno para poder guardar datos directamente mientras montamos el Estudio
  const MOCK_ESTUDIO_ID = "estudio_101";
  const MOCK_PRODUCTO_ID = "producto_alpha";
  const MOCK_EVALUADOR_ID = "user_eval_01"; 

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "Facets"), (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as Facet));
      setFacetas(data);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleScoreChange = (facetaId: string, score: number) => {
    setPuntuaciones(prev => ({
      ...prev,
      [facetaId]: score
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Verificamos que todas las facetas tengan puntuación
    if (Object.keys(puntuaciones).length !== facetas.length) {
      alert("Por favor, califica todas y cada una de las facetas para continuar.");
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Guardar cada evaluación a Firestore resolviendo el modelo CPSS básico de la Tesis
      const promesas = facetas.map(faceta => {
        return addDoc(collection(db, "Evaluations"), {
          estudio_id: MOCK_ESTUDIO_ID,
          producto_id: MOCK_PRODUCTO_ID,
          evaluador_id: MOCK_EVALUADOR_ID,
          faceta_id: faceta.id,
          puntuacion: puntuaciones[faceta.id],
          createdAt: Timestamp.now()
        });
      });

      await Promise.all(promesas);
      setSuccess(true);
      
    } catch (error) {
      console.error("Falló la escritura:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-indigo-500/10 p-4 rounded-full mb-6">
          <CheckCircle2 className="w-16 h-16 text-indigo-400" />
        </div>
        <h2 className="text-3xl font-bold text-white mb-4">Evaluación Confirmada</h2>
        <p className="text-slate-400 max-w-md">
          Tus valoraciones han sido captadas de forma segura. El algoritmo de calibración ajustará automáticamente tu nivel de confianza para próximos estudios.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 selection:bg-fuchsia-500/30 font-inter">
      
      {/* Background Lights */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-[20%] w-[500px] h-[500px] rounded-full bg-indigo-900/20 blur-[130px] mix-blend-screen" />
        <div className="absolute bottom-0 left-[-10%] w-[600px] h-[600px] rounded-full bg-fuchsia-900/10 blur-[150px] mix-blend-screen" />
      </div>

      <div className="relative z-10 max-w-3xl mx-auto px-6 py-12">
        <header className="mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-slate-300 mb-6 drop-shadow-sm">
             <Layers className="w-3.5 h-3.5 text-indigo-400" />
             Evaluación de Producto
          </div>
          <h1 className="text-4xl font-bold leading-tight bg-clip-text text-transparent bg-gradient-to-br from-white to-slate-400 mb-4">
            Análisis Creativo
          </h1>
          <p className="text-lg text-slate-400">
            Evalúa el producto presentado bajo las siguientes facetas (escala del 1 al 5). Recuerda que la objetividad afinará tu nivel de confianza en la plataforma.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-8">
          
          {loading ? (
            <div className="animate-pulse flex space-x-4">
              <div className="flex-1 space-y-6 py-1">
                <div className="h-24 bg-slate-800 rounded-2xl w-full"></div>
                <div className="h-24 bg-slate-800 rounded-2xl w-full"></div>
              </div>
            </div>
          ) : facetas.length === 0 ? (
            <div className="p-8 text-center border font-medium border-slate-800 bg-slate-900/50 rounded-2xl text-slate-400">
              El administrador no ha definido Facetas activas para evaluar.
            </div>
          ) : (
            facetas.map((faceta) => (
              <div 
                key={faceta.id} 
                className="group p-6 rounded-3xl bg-white/5 border border-white/5 hover:border-indigo-500/20 hover:bg-white/[0.07] transition-all backdrop-blur-md"
              >
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2">{faceta.nombre}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed max-w-xl">{faceta.descripcion}</p>
                  </div>
                  <span className="shrink-0 inline-flex items-center justify-center text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                    {faceta.dimension}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 mt-8 max-w-lg mx-auto">
                  {[1, 2, 3, 4, 5].map((score) => {
                    const isSelected = puntuaciones[faceta.id] === score;
                    return (
                      <button
                        key={score}
                        type="button"
                        onClick={() => handleScoreChange(faceta.id, score)}
                        className={cn(
                          "relative flex flex-col items-center justify-center w-14 h-14 rounded-2xl font-bold text-lg transition-all duration-300",
                          isSelected 
                            ? "bg-indigo-500 text-white shadow-[0_0_20px_rgba(99,102,241,0.4)] scale-110 border-none" 
                            : "bg-slate-800/80 text-slate-400 border border-slate-700/50 hover:bg-slate-700 hover:text-white"
                        )}
                      >
                        {score}
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-between text-xs text-slate-500 mt-4 max-w-lg mx-auto font-medium px-2">
                  <span>Nada Resuelto</span>
                  <span>Totalmente Resuelto</span>
                </div>
              </div>
            ))
          )}

          {facetas.length > 0 && (
            <div className="pt-8 flex justify-end border-t border-white/5">
              <button
                type="submit"
                disabled={isSubmitting || Object.keys(puntuaciones).length !== facetas.length}
                className="flex items-center gap-2 px-8 py-4 bg-white text-slate-950 font-semibold rounded-2xl hover:bg-indigo-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_40px_rgba(255,255,255,0.1)]"
              >
                {isSubmitting ? (
                  <span className="animate-pulse">Procesando Ecuaciones...</span>
                ) : (
                  <>
                    <span>Someter Evaluación Oculta</span>
                    <ChevronRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
          )}

        </form>
      </div>
    </div>
  );
}
