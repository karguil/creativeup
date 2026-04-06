"use client";

import { useEffect, useState, useMemo } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Facet, Evaluation, Dimension } from "@/types/database";
import { EscarapelaChart } from "@/components/EscarapelaChart";
import { Rocket, Fingerprint, Lightbulb, Box } from "lucide-react";
import { cn } from "@/lib/utils";

const MOCK_PRODUCTO_ID = "producto_alpha"; // Mismo usado en Evaluador

export default function VistaCreativoProducto() {
  const [facetas, setFacetas] = useState<Facet[]>([]);
  const [evaluaciones, setEvaluaciones] = useState<Evaluation[]>([]);
  const [loading, setLoading] = useState(true);

  // 1. Escuchar Facetas
  useEffect(() => {
    const unsubF = onSnapshot(collection(db, "Facets"), (snap) => {
      setFacetas(snap.docs.map(d => ({ id: d.id, ...d.data() } as Facet)));
    });

    // 2. Escuchar Evaluaciones solo de este producto
    const q = query(collection(db, "Evaluations"), where("producto_id", "==", MOCK_PRODUCTO_ID));
    const unsubE = onSnapshot(q, (snap) => {
      setEvaluaciones(snap.docs.map(d => ({ id: d.id, ...d.data() } as Evaluation)));
      setLoading(false); // Terminamos de cargar
    });

    return () => { unsubF(); unsubE(); };
  }, []);

  // 3. Procesamiento en tiempo real de los datos para la Escarapela (Promedios por Dimensión)
  const chartData = useMemo(() => {
    if (facetas.length === 0 || evaluaciones.length === 0) return undefined;

    // Inicializar sumatorias y contadores
    const dimensionStats: Record<Dimension, { sum: number, count: number }> = {
      "Novedad": { sum: 0, count: 0 },
      "Resolucion": { sum: 0, count: 0 },
      "Estilo": { sum: 0, count: 0 }
    };

    // Diccionario para buscar la dimensión de una faceta rápido
    const facetDimMap = new Map(facetas.map(f => [f.id, f.dimension]));

    evaluaciones.forEach(ev => {
      const dim = facetDimMap.get(ev.faceta_id);
      if (dim && dimensionStats[dim]) {
        dimensionStats[dim].sum += ev.puntuacion;
        dimensionStats[dim].count += 1;
      }
    });

    // Construir la data para Recharts
    const resolveAvg = (dim: Dimension) => {
       const stat = dimensionStats[dim];
       return stat.count > 0 ? Number((stat.sum / stat.count).toFixed(2)) : 0;
    }

    return [
      { subject: "Novedad", score: resolveAvg("Novedad"), fullMark: 5 },
      { subject: "Resolución", score: resolveAvg("Resolucion"), fullMark: 5 },
      { subject: "Estilo", score: resolveAvg("Estilo"), fullMark: 5 },
    ];
  }, [facetas, evaluaciones]);

  const stats = [
    { label: "Votaciones Recibidas", value: evaluaciones.length, icon: Fingerprint, color: "text-indigo-400" },
    { label: "Facetas Involucradas", value: facetas.length, icon: Box, color: "text-fuchsia-400" },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 font-inter p-8">
      {/* Background Lights */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-600/10 blur-[130px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-fuchsia-600/10 blur-[150px]" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto space-y-8">
        
        <header className="flex justify-between items-end border-b border-white/5 pb-6">
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 flex items-center gap-3">
              <Rocket className="w-8 h-8 text-indigo-400" />
              Portal del Creador
            </h1>
            <p className="text-slate-400 mt-2">
              Visualización en vivo de la percepción de tu producto según el modelo CPSS.
            </p>
          </div>
          <div className="px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded-full text-sm font-semibold tracking-wide">
            ESTADO: EN EVALUACIÓN
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Col 1: Información del Producto y Stats Básicos */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md">
              <div className="w-full aspect-video bg-slate-900 rounded-xl border border-slate-800 mb-6 flex items-center justify-center overflow-hidden relative">
                 <div className="absolute inset-0 bg-gradient-to-tr from-indigo-900/40 to-fuchsia-900/20" />
                 <Lightbulb className="w-16 h-16 text-slate-600 absolute" />
                 {/* Aquí idealmente iría el <img> con la url_multimedia de FireStorage */}
                 <span className="absolute bottom-4 left-4 text-xs font-medium text-slate-400 tracking-widest uppercase">MOCK.JPG</span>
              </div>
              <h2 className="text-2xl font-semibold mb-2">Proyecto Alpha</h2>
              <p className="text-slate-400 leading-relaxed text-sm">
                Esta es la vista de lectura del creador. A medida que los evaluadores usen tu plataforma para votar las distintas facetas, la Escarapela de la derecha se deformará calculando las medias ponderadas en Novedad, Resolución y Estilo.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {stats.map((S, idx) => (
                <div key={idx} className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md flex flex-col justify-center">
                  <S.icon className={cn("w-6 h-6 mb-3", S.color)} />
                  <div className="text-2xl font-bold">{S.value}</div>
                  <div className="text-xs text-slate-500 uppercase font-semibold tracking-wide mt-1">{S.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Col 2: Escarapela Dinámica */}
          <div className="lg:col-span-7">
            <div className="h-full min-h-[500px] rounded-3xl bg-slate-900/40 border border-white/10 backdrop-blur-sm p-8 flex flex-col relative overflow-hidden">
              <h3 className="text-xl font-medium text-white mb-6">Mapeo del Producto (Escarapela Viva)</h3>
              
              {loading ? (
                <div className="flex-1 flex flex-col items-center justify-center space-y-4">
                  <div className="w-16 h-16 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
                  <p className="text-slate-400 animate-pulse">Sincronizando votaciones...</p>
                </div>
              ) : !chartData ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-center">
                  <Box className="w-12 h-12 mb-3 opacity-20" />
                  <p>Aún no hay suficientes datos para formar la escarapela.</p>
                </div>
              ) : (
                <div className="flex-1 w-full h-full relative">
                  <EscarapelaChart data={chartData} className="bg-transparent border-none shadow-none" />
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
