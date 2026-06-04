"use client";

import { useState } from "react";
import { QuestionnaireItemDTO } from "@/actions/evaluations";
import { Lightbulb, SkipForward, CheckCircle2, HelpCircle, Star, Sparkles, Layers } from "lucide-react";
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
  const [animatingState, setAnimatingState] = useState<'idle' | 'exiting' | 'entering'>('idle');
  const [hoveredScore, setHoveredScore] = useState<number | null>(null);
  const [selectedScore, setSelectedScore] = useState<number | null>(null);
  const [isSkipping, setIsSkipping] = useState(false);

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

  const handleNext = () => {
    setAnimatingState('exiting');
    
    // Esperar a que la tarjeta salga por la izquierda (350ms)
    setTimeout(() => {
      // Incrementar índice y reposicionar la tarjeta inmediatamente en la derecha (sin transición)
      setAnimatingState('entering');
      setSelectedScore(null);
      setIsSkipping(false);
      setCurrentIndex(prev => prev + 1);
      
      // Permitir que el DOM registre el cambio de posición antes de deslizar la tarjeta hacia adentro
      setTimeout(() => {
        setAnimatingState('idle');
      }, 50);
    }, 350);
  };

  const submitEvaluation = (score: number, skipped: boolean = false) => {
    if (selectedScore !== null || isSkipping) return; // Evitar múltiples clics rápidos

    const activeItem = items[currentIndex];
    
    if (skipped) {
      setIsSkipping(true);
    } else {
      setSelectedScore(score);
    }
    
    if (!skipped) {
      // Escritura asíncrona sin bloquear el flujo de la interfaz
      addDoc(collection(db, "Evaluations"), {
        estudio_id: "GLOBAL_SYSTEM", // Actúa de forma global
        producto_id: activeItem.producto.id,
        evaluador_id: evaluatorId,
        faceta_id: activeItem.faceta.id,
        puntuacion: score,
        createdAt: serverTimestamp(),
      }).catch((err) => {
        console.error("Error saving evaluation in background:", err);
      });
    }
    
    // Pequeño delay de 250ms antes de iniciar la transición física de la tarjeta
    // Esto da tiempo al usuario para ver el botón que ha pulsado iluminado
    setTimeout(() => {
      handleNext();
    }, 250);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-400">
        <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4" />
        <p className="animate-pulse font-medium">Preparando lote de preguntas...</p>
      </div>
    );
  }

  if (currentIndex >= items.length) {
    return (
      <div className="flex flex-col items-center justify-center p-8 sm:p-12 rounded-3xl bg-slate-900/60 border border-white/10 backdrop-blur-xl text-center max-w-lg mx-auto shadow-2xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent pointer-events-none" />
        <div className="w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-6 shadow-lg shadow-emerald-500/10 animate-pulse">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h3 className="text-2xl font-bold text-white mb-2">¡Ronda Completada con Éxito!</h3>
        <p className="text-slate-400 mb-8 text-sm leading-relaxed max-w-sm">
          Has completado todas las evaluaciones asignadas para este lote. Tus puntuaciones han sido almacenadas de forma permanente en la base de datos <strong className="text-white">karguil</strong>.
        </p>
        <button 
          onClick={loadMoreItems}
          className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-indigo-500 hover:from-emerald-600 hover:to-indigo-600 text-white font-semibold transition-all shadow-lg shadow-emerald-500/20 hover:scale-[1.02]"
        >
          Solicitar Más Preguntas
        </button>
      </div>
    );
  }

  const activeItem = items[currentIndex];
  const dimension = activeItem.faceta.dimension;

  // Temas dinámicos de colores y sombras según la faceta evaluada
  const dimTheme = {
    color: "text-indigo-400",
    border: "border-indigo-500/30",
    bg: "from-indigo-500/10 to-transparent",
    glow: "shadow-[0_0_60px_-15px_rgba(99,102,241,0.25)] border-indigo-500/30",
    gradient: "from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 shadow-indigo-500/20",
    buttonGlow: "hover:bg-indigo-500 hover:border-indigo-400 hover:shadow-[0_0_15px_rgba(99,102,241,0.5)]",
    bgLight: "bg-indigo-500/5",
    textMuted: "text-indigo-300/80",
    activeBtn: "bg-indigo-500 border-indigo-400 shadow-[0_0_20px_rgba(99,102,241,0.6)] text-white"
  };

  if (dimension === "Resolucion") {
    dimTheme.color = "text-fuchsia-400";
    dimTheme.border = "border-fuchsia-500/30";
    dimTheme.bg = "from-fuchsia-500/10 to-transparent";
    dimTheme.glow = "shadow-[0_0_60px_-15px_rgba(217,70,239,0.25)] border-fuchsia-500/30";
    dimTheme.gradient = "from-fuchsia-500 to-fuchsia-600 hover:from-fuchsia-600 hover:to-fuchsia-700 shadow-fuchsia-500/20";
    dimTheme.buttonGlow = "hover:bg-fuchsia-500 hover:border-fuchsia-400 hover:shadow-[0_0_15px_rgba(217,70,239,0.5)]";
    dimTheme.bgLight = "bg-fuchsia-500/5";
    dimTheme.textMuted = "text-fuchsia-300/80";
    dimTheme.activeBtn = "bg-fuchsia-500 border-fuchsia-400 shadow-[0_0_20px_rgba(217,70,239,0.6)] text-white";
  } else if (dimension === "Estilo") {
    dimTheme.color = "text-emerald-400";
    dimTheme.border = "border-emerald-500/30";
    dimTheme.bg = "from-emerald-500/10 to-transparent";
    dimTheme.glow = "shadow-[0_0_60px_-15px_rgba(16,185,129,0.25)] border-emerald-500/30";
    dimTheme.gradient = "from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 shadow-emerald-500/20";
    dimTheme.buttonGlow = "hover:bg-emerald-500 hover:border-emerald-400 hover:shadow-[0_0_15px_rgba(16,185,129,0.5)]";
    dimTheme.bgLight = "bg-emerald-500/5";
    dimTheme.textMuted = "text-emerald-300/80";
    dimTheme.activeBtn = "bg-emerald-500 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.6)] text-white";
  }

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center relative select-none">
      
      {/* Ghost Card Stack Effect (Física de baraja de cartas) */}
      <div className="absolute inset-x-4 top-2 h-full bg-slate-900/35 border border-white/5 rounded-3xl translate-y-3 scale-[0.96] -z-10 backdrop-blur-sm pointer-events-none" />
      <div className="absolute inset-x-8 top-2 h-full bg-slate-900/20 border border-white/5 rounded-3xl translate-y-6 scale-[0.92] -z-20 backdrop-blur-sm pointer-events-none" />

      {/* Main Interactive Deck Card */}
      <div 
        className={cn(
          "w-full bg-slate-900/80 border rounded-3xl overflow-hidden backdrop-blur-xl flex flex-col",
          animatingState === 'exiting' && "opacity-0 translate-x-[-120px] rotate-[-4deg] scale-[0.96] transition-all duration-350 ease-out",
          animatingState === 'entering' && "opacity-0 translate-x-[120px] rotate-[4deg] scale-[0.96] transition-none",
          animatingState === 'idle' && "opacity-100 translate-x-0 rotate-0 scale-100 transition-all duration-500 ease-out",
          dimTheme.glow
        )}
      >
        {/* Banner Multimedia / Cabecera */}
        <div className="w-full h-44 bg-slate-800 relative flex items-center justify-center overflow-hidden border-b border-white/5">
          <div className="absolute inset-0 bg-gradient-to-tr from-black/80 via-black/40 to-transparent z-10" />
          
          {/* Preset image dynamically mapped or defaults */}
          <img 
            src={activeItem.producto.url_multimedia || "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&q=80&w=800"} 
            alt={activeItem.producto.titulo}
            className="w-full h-full object-cover absolute inset-0 blur-[2px] opacity-70 group-hover:scale-105 transition-transform duration-700" 
          />
          <div className={cn("absolute inset-0 bg-gradient-to-r opacity-45 pointer-events-none", dimTheme.bg)} />

          <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between z-20">
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[9px] font-bold text-slate-300 tracking-widest uppercase">
                PRODUCTO A EVALUAR
              </span>
              <h2 className="text-2xl font-bold text-white mt-1.5 drop-shadow-lg leading-tight line-clamp-1">
                {activeItem.producto.titulo}
              </h2>
            </div>
            <div className="text-[10px] font-mono bg-black/40 border border-white/5 px-2.5 py-1 rounded-lg text-slate-400 font-semibold shrink-0">
              {currentIndex + 1} / {items.length}
            </div>
          </div>
        </div>

        {/* Cuerpo de la Evaluación */}
        <div className="p-6 sm:p-8 space-y-6 flex-1">
          
          {/* Criterio y Faceta actual */}
          <div className="text-center space-y-3">
            <div className="flex items-center justify-center gap-1.5">
              <span className={cn("px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border", dimTheme.bgLight, dimTheme.border, dimTheme.color)}>
                {dimension === "Resolucion" ? "Resolución" : dimension}
              </span>
            </div>

            <h3 className="text-xl sm:text-2xl font-bold text-slate-100 leading-tight">
              {activeItem.faceta.nombre}
            </h3>

            {/* Caja de descripción premium de la faceta */}
            <div className="p-4 rounded-2xl bg-white/5 border border-white/5 relative overflow-hidden">
              <div className="absolute top-0 left-0 bottom-0 w-1 bg-gradient-to-b from-indigo-500 to-fuchsia-500" />
              <p className="text-slate-300 leading-relaxed text-sm font-light italic">
                "{activeItem.faceta.descripcion}"
              </p>
            </div>
          </div>

          {/* Selector de Puntuación Semántica (Likert 1-5) */}
          <div className="pt-4 border-t border-white/5 space-y-4">
            
            <div className="flex justify-between items-center max-w-sm mx-auto">
              {[1, 2, 3, 4, 5].map((score) => {
                const isSelected = selectedScore === score;
                const isAnySelected = selectedScore !== null;
                
                return (
                  <button
                    key={score}
                    onClick={() => submitEvaluation(score)}
                    onMouseEnter={() => !isAnySelected && !isSkipping && setHoveredScore(score)}
                    onMouseLeave={() => setHoveredScore(null)}
                    disabled={isAnySelected || isSkipping}
                    className={cn(
                      "w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-lg sm:text-xl font-bold transition-all duration-300 transform outline-none",
                      // Estados normales (sin haber votado aún)
                      !isAnySelected && !isSkipping && "bg-white/5 border border-white/10 text-slate-300 hover:scale-115 hover:-translate-y-1 hover:text-white cursor-pointer",
                      !isAnySelected && !isSkipping && dimTheme.buttonGlow,
                      // Estado al ser seleccionado (voto activo)
                      isSelected && cn("scale-125 -translate-y-1.5 z-10", dimTheme.activeBtn),
                      // Estado de los demás botones deseleccionados tras votar
                      isAnySelected && !isSelected && "opacity-20 scale-90 blur-[0.5px] border-white/5 bg-white/5 text-slate-600 pointer-events-none",
                      // Estado mientras se salta la pregunta
                      isSkipping && "opacity-20 scale-90 blur-[0.5px] border-white/5 bg-white/5 text-slate-600 pointer-events-none"
                    )}
                  >
                    {score}
                  </button>
                );
              })}
            </div>

            {/* Visualización de la escala e interpretación textual */}
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-slate-500 font-bold uppercase tracking-wider max-w-sm mx-auto px-2">
                <span>Deficiente</span>
                <span>Excelente</span>
              </div>
              
              {/* Interpretación semántica en tiempo real */}
              <div className="h-4 text-center">
                <span className={cn("text-xs font-semibold tracking-wide transition-opacity duration-200", dimTheme.color)}>
                  {((hoveredScore || selectedScore) === 1) && "1 — Extremadamente deficiente / Inadecuado"}
                  {((hoveredScore || selectedScore) === 2) && "2 — Insatisfactorio / Limitado"}
                  {((hoveredScore || selectedScore) === 3) && "3 — Neutro / Aceptable"}
                  {((hoveredScore || selectedScore) === 4) && "4 — Muy satisfactorio / Sobresaliente"}
                  {((hoveredScore || selectedScore) === 5) && "5 — Excelente / Estado del arte"}
                </span>
              </div>
            </div>

          </div>
        </div>

        {/* Pie de Página de Acciones */}
        <div className="bg-white/5 px-6 py-4 flex justify-between items-center border-t border-white/5">
          <div className="flex items-center gap-1 text-[11px] text-slate-500 font-light">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Los saltos no registran valoraciones.</span>
          </div>

          <button 
            onClick={() => submitEvaluation(0, true)}
            disabled={selectedScore !== null || isSkipping}
            className={cn(
              "flex items-center gap-1.5 text-xs text-slate-400 hover:text-white font-medium transition-all px-3 py-1.5 rounded-lg hover:bg-white/5 cursor-pointer",
              isSkipping && "translate-x-3 opacity-100 text-indigo-400 bg-white/10 shadow-[0_0_10px_rgba(99,102,241,0.2)]",
              selectedScore !== null && "opacity-20 pointer-events-none"
            )}
          >
            <span>Saltar</span>
            <SkipForward className={cn("w-3.5 h-3.5 transition-transform", isSkipping && "translate-x-1 animate-pulse")} />
          </button>
        </div>

      </div>
    </div>
  );
}
