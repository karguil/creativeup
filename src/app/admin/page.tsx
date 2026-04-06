"use client";

import { useState } from "react";
import { Database, AlertCircle, CheckCircle2 } from "lucide-react";
import { seedDatabase } from "@/actions/seed";

export default function AdminPage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message?: string; error?: string } | null>(null);

  const handleSeed = async () => {
    if (!confirm("Esto agregará datos base (Facetas y Producto Alpha) a la base de datos Firestore apuntada. ¿Deseas continuar?")) return;
    
    setLoading(true);
    setResult(null);
    try {
      const res = await seedDatabase();
      setResult(res);
    } catch (err: any) {
      setResult({ success: false, error: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      {/* Background Lights */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-rose-600/10 blur-[130px]" />
      </div>

      <div className="w-full max-w-md bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md relative z-10 text-center">
        <div className="flex justify-center mb-6">
          <div className="p-4 bg-rose-500/10 rounded-2xl border border-rose-500/20 text-rose-400">
            <Database className="w-8 h-8" />
          </div>
        </div>
        
        <h1 className="text-2xl font-bold text-white mb-2">Panel de Administración</h1>
        <p className="text-slate-400 mb-8 text-sm leading-relaxed">
          Usa esta herramienta temporal para inicializar tu base de datos Firestore por defecto con facetas del modelo CPSS y un producto de prueba.
        </p>

        {result && (
          <div className={`mb-6 p-4 rounded-xl text-sm flex items-start gap-3 text-left border ${result.success ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-500'}`}>
            {result.success ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
            <span>{result.success ? result.message : result.error}</span>
          </div>
        )}

        <button
          onClick={handleSeed}
          disabled={loading}
          className="w-full py-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium transition-all shadow-sm border border-white/5 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
             <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <Database className="w-4 h-4" />
              Inyectar Semilla (Seed DB)
            </>
          )}
        </button>

        <p className="mt-8 text-xs text-slate-500 font-medium uppercase tracking-widest">
          Solo usar en entornos de desarrollo
        </p>
      </div>
    </div>
  );
}
