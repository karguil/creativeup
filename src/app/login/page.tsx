"use client";

import { useState } from "react";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { doc, setDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { Layers } from "lucide-react";
import { EvaluatorLevel, Role } from "@/types/database";

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("EVALUADOR");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
        router.push("/");
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        // Creamos el perfil explicitamente aquí para capturar el Rol preferido
        await setDoc(doc(db, "Users", user.uid), {
          id: user.uid,
          role: role,
          email: user.email,
          nombre: user.email?.split('@')[0] || "Usuario",
          ...(role === "EVALUADOR" && { evaluator_level: EvaluatorLevel.PUBLICO_GENERAL }),
          createdAt: new Date(),
        });
        
        router.push("/");
      }
    } catch (err: any) {
      setError(err.message || "Ocurrió un error. Verifica tus credenciales.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Lights */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-600/10 blur-[130px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-fuchsia-600/10 blur-[150px]" />

      <div className="w-full max-w-md bg-slate-900/50 backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-2xl relative z-10">
        <div className="flex justify-center mb-6">
          <div className="p-3 bg-gradient-to-tr from-indigo-500 to-fuchsia-500 rounded-2xl shadow-lg shadow-indigo-500/20">
            <Layers className="w-8 h-8 text-white" />
          </div>
        </div>
        
        <h2 className="text-2xl font-bold text-center text-white mb-2">
          {isLogin ? "Bienvenido de nuevo" : "Únete a Creative UP"}
        </h2>
        <p className="text-slate-400 text-center mb-8 text-sm">
          {isLogin ? "Ingresa tus credenciales para continuar" : "Regístrate y comienza a evaluar o crear"}
        </p>

        {error && <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-xl">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Email</label>
            <input 
              type="email" 
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-transparent transition-all"
              placeholder="tu@correo.com"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Contraseña</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-transparent transition-all"
              placeholder="••••••••"
            />
          </div>

          {!isLogin && (
            <div className="pt-2">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2 ml-1">Quiero ser un...</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole("EVALUADOR")}
                  className={`py-2 rounded-xl text-sm font-medium transition-all ${role === "EVALUADOR" ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 border border-transparent" : "bg-white/5 text-slate-400 border border-white/10 hover:bg-white/10"}`}
                >
                  Evaluador
                </button>
                <button
                  type="button"
                  onClick={() => setRole("CREATIVO")}
                  className={`py-2 rounded-xl text-sm font-medium transition-all ${role === "CREATIVO" ? "bg-fuchsia-500 text-white shadow-lg shadow-fuchsia-500/20 border border-transparent" : "bg-white/5 text-slate-400 border border-white/10 hover:bg-white/10"}`}
                >
                  Creativo
                </button>
              </div>
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full mt-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-fuchsia-500 hover:from-indigo-400 hover:to-fuchsia-400 text-white font-semibold transition-all shadow-lg shadow-indigo-500/25 disabled:opacity-50"
          >
            {loading ? "Procesando..." : isLogin ? "Iniciar Sesión" : "Crear Cuenta"}
          </button>
        </form>

        <div className="mt-8 text-center">
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="text-sm text-slate-400 hover:text-white transition-colors"
          >
            {isLogin ? "¿No tienes cuenta? Regístrate aquí" : "¿Ya tienes cuenta? Inicia sesión"}
          </button>
        </div>
      </div>
    </div>
  );
}
