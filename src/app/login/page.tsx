"use client";

import { useState, useEffect } from "react";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { Layers } from "lucide-react";
import { EvaluatorLevel, Role } from "@/types/database";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("EVALUADOR");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const { currentUser, loading: authLoading } = useAuth();

  // Redirigir si el usuario ya está autenticado
  useEffect(() => {
    if (!authLoading && currentUser) {
      router.push("/");
    }
  }, [authLoading, currentUser, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isLogin) {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        try {
          // Crear perfil por defecto si no existe (por si acaso falló antes)
          const docRef = doc(db, "Users", user.uid);
          const docSnap = await getDoc(docRef);
          if (!docSnap.exists()) {
            await setDoc(docRef, {
              id: user.uid,
              role: "EVALUADOR",
              email: user.email,
              nombre: user.email?.split('@')[0] || "Usuario",
              evaluator_level: EvaluatorLevel.PUBLICO_GENERAL,
              createdAt: new Date(),
            });
          }
        } catch (dbErr) {
          console.error("Error al verificar/crear el perfil en Firestore durante el login:", dbErr);
          // Permitir el paso ya que el Auth fue exitoso, pero registrar el error en consola
        }

        router.push("/");
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        try {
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
        } catch (dbErr: any) {
          // Si falla la base de datos, hacemos rollback deslogueando al usuario
          console.error("Error al crear el perfil en Firestore durante el registro, haciendo rollback:", dbErr);
          await auth.signOut();
          throw dbErr;
        }
      }
    } catch (err: any) {
      setError(err.message || "Ocurrió un error. Verifica tus credenciales.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;

      try {
        // Verificar si el usuario ya existe en Firestore
        const docRef = doc(db, "Users", user.uid);
        const docSnap = await getDoc(docRef);

        if (!docSnap.exists()) {
          // Creamos su perfil la primera vez que entra con Google
          // Si estaba en el panel de Registro, usa el rol que eligió, sino asume EVALUADOR
          const activeRole = isLogin ? "EVALUADOR" : role;
          await setDoc(docRef, {
            id: user.uid,
            role: activeRole,
            email: user.email,
            nombre: user.displayName || user.email?.split('@')[0] || "Usuario",
            ...(activeRole === "EVALUADOR" && { evaluator_level: EvaluatorLevel.PUBLICO_GENERAL }),
            createdAt: new Date(),
          });
        }
        router.push("/");
      } catch (dbErr: any) {
        // Rollback para evitar estado inconsistente de autenticado sin perfil
        console.error("Error al escribir el perfil de Google en Firestore, haciendo rollback:", dbErr);
        await auth.signOut();
        throw dbErr;
      }
    } catch (err: any) {
      setError(err.message || "No se pudo iniciar sesión con Google.");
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

        <div className="mt-6 flex items-center gap-4">
           <div className="flex-1 h-px bg-white/10" />
           <span className="text-xs uppercase font-semibold tracking-widest text-slate-500">O también</span>
           <div className="flex-1 h-px bg-white/10" />
        </div>

        <button 
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full mt-6 py-3 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-semibold transition-all shadow-md flex items-center justify-center gap-3 disabled:opacity-50"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          Acceder con Google
        </button>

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
