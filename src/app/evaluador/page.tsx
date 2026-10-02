"use client";

import { useEffect, useState } from "react";
import { getFragmentedQuestionnaire, QuestionnaireItemDTO } from "@/actions/evaluations";
import { EvaluationDeck } from "@/components/EvaluationDeck";
import { Users, Lock, HelpCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { RoleGuard } from "@/components/RoleGuard";

export default function VistaEvaluador() {
  const { currentUser, userProfile, loading: authLoading } = useAuth();
  const [initialItems, setInitialItems] = useState<QuestionnaireItemDTO[] | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Redirigir a login si no hay sesión
  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.push("/login");
    }
  }, [authLoading, currentUser, router]);

  // Cargar datos reales asociados al ID del Evaluador
  useEffect(() => {
    if (!currentUser) {
      if (!authLoading) setLoading(false);
      return;
    }

    let isMounted = true;
    const fetchInitial = async () => {
      setLoading(true);
      try {
        const res = await getFragmentedQuestionnaire(currentUser.uid, 5);
        if (!isMounted) return;
        if (Array.isArray(res)) {
          setInitialItems(res);
        } else {
          setErrorMsg(res.error || "Ocurrió un error consultando el servidor.");
        }
      } catch (err: any) {
        if (!isMounted) return;
        setErrorMsg(err.message || "Error al conectar con la base de datos.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchInitial();
    return () => { isMounted = false; };
  }, [currentUser, authLoading]);

  // Wrapper del action para poder pasarle el ID correcto por Closure
  const fetchMoreAction = async () => {
    if (!currentUser) return { error: "No user authenticated" };
    return getFragmentedQuestionnaire(currentUser.uid, 5);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!currentUser) {
    return null; // Will redirect in useEffect
  }

  return (
    <RoleGuard allowedRoles={["EVALUADOR", "ADMIN"]}>
      <div className="min-h-screen bg-slate-950 text-slate-50 font-inter p-4 sm:p-8 flex flex-col selection:bg-indigo-500/30">
      {/* Background Lights */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-slate-800/20 blur-[130px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-indigo-900/10 blur-[150px]" />
      </div>

      <div className="relative z-10 w-full max-w-6xl mx-auto flex-1 flex flex-col">
        {/* Header */}
        <header className="flex justify-between items-center border-b border-white/5 pb-6 mb-8 lg:mb-16">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-tr from-slate-700 to-indigo-800 rounded-xl shadow-lg border border-white/5 border border-white/10">
              <Users className="w-6 h-6 text-indigo-100" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white line-clamp-1">
                Panel del Evaluador
              </h1>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-widest mt-1 text-ellipsis overflow-hidden">
                Bienvenido, {userProfile?.nombre || "Cargando perfil..."}
              </p>
            </div>
          </div>
          <div className="flex gap-2 items-center shrink-0">
            <Link 
              href="/ayuda" 
              className="flex items-center gap-1.5 px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-xs font-medium text-indigo-300 hover:text-indigo-200 transition-colors"
              title="¿Cómo funciona el cuestionario?"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Ayuda</span>
            </Link>
            {userProfile?.role !== "EVALUADOR" && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full text-xs font-medium text-amber-500">
                <Lock className="w-3 h-3" />
                VISTA PREVIA
              </div>
            )}
            <div className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-xs font-medium text-slate-300">
              IDE: <span className="font-mono ml-1 text-slate-500">{currentUser.uid.slice(0, 6)}</span>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 flex items-center justify-center">
          {loading ? (
             <div className="text-slate-500 flex flex-col items-center">
               <div className="w-8 h-8 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4" />
               Cargando cuestionario...
             </div>
          ) : Array.isArray(initialItems) && initialItems.length > 0 ? (
            <EvaluationDeck 
              initialItems={initialItems} 
              evaluatorId={currentUser.uid}
              fetchMore={fetchMoreAction}
            />
          ) : errorMsg ? (
            <div className="text-center text-red-400 p-4 rounded-xl border border-red-500/20 bg-red-500/10">
              {errorMsg}
            </div>
          ) : (
            <div className="text-center space-y-4 max-w-sm">
              <p className="text-slate-400">¡Increíble! Has evaluado todas las combinaciones activas en el sistema actualmente.</p>
              <div className="px-4 py-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-sm font-medium">No hay más preguntas</div>
            </div>
          )}
        </main>
      </div>
    </div>
    </RoleGuard>
  );
}
