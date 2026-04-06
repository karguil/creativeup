"use client";

import { useState } from "react";
import { QuestionnaireItemDTO } from "@/actions/evaluations";
import { Lightbulb, SkipForward, CheckCircle2 } from "lucide-react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { cn } from "@/lib/utils";

interface EvaluationDeckProps {
  initialItems: QuestionnaireItemDTO[];
  evaluatorId: string;
  fetchMore: () => Promise<QuestionnaireItemDTO[] | { error: string }>;
}

export function EvaluationDeck({ initialItems, evaluatorId, fetchMore }: EvaluationDeckProps) {
  const [items, setItems] = useState<QuestionnaireItemDTO[]>(initialItems);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [animatingOut, setAnimatingOut] = useState(false);

  const loadMoreItems = async () => {
    setLoading(true);
    const newItems = await fetchMore();
    if (Array.isArray(newItems)) {
      setItems(newItems);
      setCurrentIndex(0);
    } else {
      console.error(newItems?.error);
    }
    setLoading(false);
  };

  const handleNext = async () => {
    setAnimatingOut(true);
    setTimeout(() => {
      setAnimatingOut(false);
      setCurrentIndex(prev => prev + 1);
    }, 300); // 300ms exit animation
  };

  const submitEvaluation = async (score: number, skipped: boolean = false) => {
    const activeItem = items[currentIndex];
    
    // Si no fue saltado, registrar voto en db
    if (!skipped) {
      try {
        await addDoc(collection(db, "Evaluations"), {
          estudio_id: "GLOBAL_SYSTEM", // By default since we act globally here
          producto_id: activeItem.producto.id,
          evaluador_id: evaluatorId,
          faceta_id: activeItem.faceta.id,
          puntuacion: score,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.error("Error saving evaluation:", err);
      }
    }
    
    handleNext();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-400">
        <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4" />
        <p>Preparando más preguntas...</p>
      </div>
    );
  }

  if (currentIndex >= items.length) {
    return (
      <div className="flex flex-col items-center justify-center p-12 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md text-center max-w-lg mx-auto">
        <CheckCircle2 className="w-16 h-16 text-emerald-400 mb-6" />
        <h3 className="text-2xl font-bold text-white mb-2">¡Lote completado!</h3>
        <p className="text-slate-400 mb-8">
          Has completado todas las preguntas de esta ronda. ¿Deseas evaluar más productos?
        </p>
        <button 
          onClick={loadMoreItems}
          className="px-6 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-medium transition-all shadow-lg shadow-indigo-500/20"
        >
          Solicitar más preguntas
        </button>
      </div>
    );
  }

  const activeItem = items[currentIndex];

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center perspective-1000">
      <div 
        className={cn(
          "w-full bg-slate-900/80 border border-white/10 rounded-3xl overflow-hidden backdrop-blur-xl shadow-2xl transition-all duration-300",
          animatingOut ? "opacity-0 translate-x-[-100px] scale-95" : "opacity-100 translate-x-0 scale-100"
        )}
      >
        {/* Media / Header area */}
        <div className="w-full h-48 bg-slate-800 relative flex items-center justify-center overflow-hidden border-b border-white/5">
          <div className="absolute inset-0 bg-gradient-to-tr from-indigo-900/60 to-fuchsia-900/40" />
          <Lightbulb className="w-16 h-16 text-white/20 absolute" />
          <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between">
            <div>
              <span className="px-3 py-1 rounded-full bg-black/40 backdrop-blur-sm border border-white/10 text-xs font-semibold text-slate-300 tracking-wider">
                PRODUCTO A EVALUAR
              </span>
              <h2 className="text-3xl font-bold text-white mt-2 drop-shadow-md">{activeItem.producto.titulo}</h2>
            </div>
            <div className="text-xs text-slate-400 font-medium tracking-widest uppercase">
              {currentIndex + 1} / {items.length}
            </div>
          </div>
        </div>

        {/* Content area */}
        <div className="p-8 space-y-8">
          <div className="text-center space-y-4">
            <h3 className="text-sm font-semibold text-indigo-400 tracking-widest uppercase mb-1">
              Dimensión: {activeItem.faceta.dimension}
            </h3>
            <h1 className="text-2xl font-semibold text-slate-100">
              {activeItem.faceta.nombre}
            </h1>
            <p className="text-slate-400 leading-relaxed text-lg max-w-lg mx-auto">
              "{activeItem.faceta.descripcion}"
            </p>
          </div>

          {/* Voting Controls */}
          <div className="pt-6 border-t border-white/10">
            <div className="flex justify-between items-center max-w-sm mx-auto">
              {[1, 2, 3, 4, 5].map((score) => (
                <button
                  key={score}
                  onClick={() => submitEvaluation(score)}
                  className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-xl font-bold text-slate-300 hover:bg-indigo-500 hover:text-white hover:border-indigo-400 hover:scale-110 transition-all duration-200"
                >
                  {score}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-xs text-slate-500 font-medium mt-4 max-w-sm mx-auto px-2 uppercase tracking-wide">
              <span>Deficiente</span>
              <span>Excelente</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-white/5 p-4 flex justify-end">
          <button 
            onClick={() => submitEvaluation(0, true)}
            className="flex items-center gap-2 text-slate-400 hover:text-white text-sm font-medium transition-colors px-4 py-2"
          >
            Saltar pregunta
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
