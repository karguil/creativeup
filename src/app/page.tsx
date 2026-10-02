"use client";

import { Box, Layers, LogIn, LogOut, Upload, Users, User, Shield } from "lucide-react";
import { EscarapelaChart } from "@/components/EscarapelaChart";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { auth } from "@/lib/firebase";

export default function Home() {
  const { currentUser, userProfile, loading } = useAuth();

  const handleLogout = async () => {
    await auth.signOut();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 selection:bg-indigo-500/30">
      {/* Background gradients */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-600/10 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-fuchsia-600/10 blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 py-4 border-b border-white/5 mb-12">
          <div className="flex items-center gap-3 text-white">
            <div className="p-2 bg-gradient-to-tr from-indigo-500 to-fuchsia-500 rounded-xl shadow-lg shadow-indigo-500/20">
              <Layers className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">CreativeUP</h1>
          </div>
          <nav className="flex items-center gap-4 sm:gap-6 flex-wrap">
            <Link href="/ayuda" className="text-sm font-medium text-slate-300 hover:text-white transition-colors duration-200">
              Metodología CPSS & Tesis
            </Link>
            <Link href="/admin" className="text-sm font-medium text-slate-300 hover:text-white transition-colors duration-200">
              Panel Admin
            </Link>
            
            {!loading && currentUser ? (
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-slate-300">
                  <User className="w-3.5 h-3.5 text-indigo-400" />
                  {userProfile?.nombre || currentUser.email?.split("@")[0]}
                  <span className="text-[10px] uppercase font-bold text-indigo-400 ml-1">
                    ({userProfile?.role || "EVALUADOR"})
                  </span>
                </span>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-500/30 text-white font-medium text-xs transition-all border border-white/5 shadow-sm"
                  title="Cerrar sesión"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Salir</span>
                </button>
              </div>
            ) : !loading ? (
              <Link href="/login" className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white font-medium text-sm transition-all backdrop-blur-md border border-white/5 shadow-sm">
                <LogIn className="w-4 h-4" />
                <span>Acceder</span>
              </Link>
            ) : null}
          </nav>
        </header>

        {/* Main Content Dashboard */}
        <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Info & Actions */}
          <div className="lg:col-span-2 space-y-8">
            <section className="p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-sm relative overflow-hidden group hover:border-indigo-500/30 transition-colors">
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
              <div className="relative z-10">
                <h2 className="text-3xl font-semibold mb-4 leading-tight">
                  Evaluación Científica de Creatividad <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-fuchsia-400">CreativeUP</span>
                </h2>
                <p className="text-slate-400 text-lg leading-relaxed mb-8 max-w-2xl">
                  CreativeUP aplica el modelo <strong>CPSS (Consenso Ponderado para Selección de Soluciones)</strong> de la tesis doctoral de Carlos Guillem para medir socialmente la creatividad (Novedad, Resolución y Estilo), calibrando los sesgos y ponderando a los evaluadores en tiempo real.
                </p>
                <div className="flex flex-wrap gap-4">
                  <Link 
                    href="/creativo/producto" 
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 active:scale-95 text-white font-medium transition-all shadow-lg shadow-indigo-500/20 cursor-pointer"
                  >
                    <Upload className="w-5 h-5" />
                    Portal del Creador (Productos)
                  </Link>
                  <Link 
                    href="/evaluador" 
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 active:scale-95 text-white font-medium transition-all border border-white/10 cursor-pointer"
                  >
                    <Users className="w-5 h-5" />
                    Panel del Evaluador (Test CPSS)
                  </Link>
                  <Link 
                    href="/admin" 
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 active:scale-95 text-white font-medium transition-all border border-white/5 cursor-pointer"
                  >
                    <Box className="w-5 h-5" />
                    Recalibrar Consenso (Admin)
                  </Link>
                </div>
              </div>
            </section>

            {/* Facets Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { title: "Novedad", value: "8.4", icon: <Box className="w-5 h-5 text-indigo-400" /> },
                { title: "Resolución", value: "9.1", icon: <Box className="w-5 h-5 text-fuchsia-400" /> },
                { title: "Estilo", value: "7.8", icon: <Box className="w-5 h-5 text-emerald-400" /> },
              ].map((stat, i) => (
                <div key={i} className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors cursor-default">
                  <div className="flex items-center gap-3 mb-2">
                    {stat.icon}
                    <span className="font-medium text-slate-300">{stat.title}</span>
                  </div>
                  <div className="text-3xl font-bold text-white">{stat.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Visualizer */}
          <div className="lg:col-span-1 border border-white/10 rounded-3xl overflow-hidden bg-slate-900/50 backdrop-blur-sm relative">
            <EscarapelaChart className="border-none shadow-none bg-transparent" />
          </div>
          
        </main>
      </div>
    </div>
  );
}
