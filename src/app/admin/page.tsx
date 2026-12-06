"use client";

import { useEffect, useState } from "react";
import { 
  Database, 
  AlertCircle, 
  CheckCircle2, 
  Users, 
  Award, 
  Fingerprint, 
  TrendingUp, 
  Sliders, 
  ArrowLeft,
  RefreshCw,
  Info,
  Layers,
  HelpCircle
} from "lucide-react";
import { seedDatabase } from "@/actions/seed";
import { recalibrateCPSS, updateEvaluatorLevel, updateUserRole } from "@/actions/recalibration";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { isSuperAdminEmail } from "@/lib/utils";
import { UserProfile, EvaluatorLevel, Role } from "@/types/database";
import Link from "next/link";
import { RoleGuard } from "@/components/RoleGuard";

const LEVEL_LABELS: Record<number, string> = {
  1: "Público General",
  2: "Profesionales / Estudiantes",
  3: "Expertos Reputados",
  4: "Investigadores",
  5: "Top Expertos",
};

export default function AdminPage() {
  const [usuarios, setUsuarios] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [totalEvalsCount, setTotalEvalsCount] = useState(0);
  const [totalProductsCount, setTotalProductsCount] = useState(0);

  // Estados de acciones
  const [seeding, setSeeding] = useState(false);
  const [recalibrating, setRecalibrating] = useState(false);
  const [actionResult, setActionResult] = useState<{ success: boolean; message?: string; error?: string; details?: any } | null>(null);
  const [editToast, setEditToast] = useState<string | null>(null);

  // 1. Escuchar perfiles de TODOS los usuarios en tiempo real para que el admin pueda gestionarlos
  useEffect(() => {
    const unsubUsers = onSnapshot(collection(db, "Users"), (snap) => {
      const users: UserProfile[] = [];
      snap.forEach(doc => {
        users.push({ id: doc.id, ...doc.data() } as UserProfile);
      });
      // Ordenar: primero ADMIN, luego por confianza descendente
      users.sort((a, b) => {
        if (a.role === "ADMIN" && b.role !== "ADMIN") return -1;
        if (b.role === "ADMIN" && a.role !== "ADMIN") return 1;
        return (b.nivel_confianza ?? 0) - (a.nivel_confianza ?? 0);
      });
      setUsuarios(users);
      setLoadingUsers(false);
    }, (err) => {
      console.error("Error listening to users:", err);
      setLoadingUsers(false);
    });

    // 2. Escuchar cantidad total de evaluaciones para estadísticas
    const unsubEvals = onSnapshot(collection(db, "Evaluations"), (snap) => {
      setTotalEvalsCount(snap.size);
    });

    // 3. Escuchar cantidad total de productos para estadísticas
    const unsubProducts = onSnapshot(collection(db, "Products"), (snap) => {
      setTotalProductsCount(snap.size);
    });

    return () => {
      unsubUsers();
      unsubEvals();
      unsubProducts();
    };
  }, []);

  // Manejar el Seeding
  const handleSeed = async () => {
    setSeeding(true);
    setActionResult(null);
    try {
      const res = await seedDatabase();
      setActionResult(res);
    } catch (err: any) {
      setActionResult({ success: false, error: err.message });
    } finally {
      setSeeding(false);
    }
  };

  // Manejar la recalibración CPSS
  const handleRecalibrate = async () => {
    setRecalibrating(true);
    setActionResult(null);
    try {
      const res = await recalibrateCPSS();
      setActionResult(res);
    } catch (err: any) {
      setActionResult({ success: false, error: err.message || "Error al ejecutar recalibración." });
    } finally {
      setRecalibrating(false);
    }
  };

  // Cambiar nivel profesional directamente desde la tabla
  const handleLevelChange = async (userId: string, userName: string, levelValue: number) => {
    try {
      const res = await updateEvaluatorLevel(userId, levelValue as EvaluatorLevel);
      if (res.success) {
        showTemporaryToast(`Nivel de ${userName} actualizado a "${LEVEL_LABELS[levelValue]}".`);
      } else {
        showTemporaryToast(`Error: ${res.error || "No se pudo actualizar."}`);
      }
    } catch (err: any) {
      showTemporaryToast(`Error: ${err.message}`);
    }
  };

  // Cambiar Rol de usuario (ADMIN, CREATIVO, EVALUADOR)
  const handleRoleChange = async (userId: string, userName: string, newRole: Role) => {
    try {
      const res = await updateUserRole(userId, newRole);
      if (res.success) {
        showTemporaryToast(`Rol de ${userName} cambiado a "${newRole}".`);
      } else {
        showTemporaryToast(`Error: ${res.error || "No se pudo cambiar el rol."}`);
      }
    } catch (err: any) {
      showTemporaryToast(`Error: ${err.message}`);
    }
  };

  const showTemporaryToast = (msg: string) => {
    setEditToast(msg);
    setTimeout(() => {
      setEditToast(null);
    }, 4000);
  };

  // Filtrar evaluadores para cálculos
  const evaluadores = usuarios.filter(u => u.role === "EVALUADOR");

  // Calcular promedios para métricas globales
  const avgAgreement = evaluadores.length > 0 
    ? evaluadores.reduce((acc, ev) => acc + (ev.grado_acuerdo ?? 0), 0) / evaluadores.length 
    : 0;

  // Determinar el sesgo visual
  const renderBiasBadge = (bias: number = 0) => {
    if (bias > 0.25) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          Clemente (+{bias.toFixed(2)})
        </span>
      );
    } else if (bias < -0.25) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
          Exigente ({bias.toFixed(2)})
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
          Objetivo ({bias.toFixed(2)})
        </span>
      );
    }
  };

  return (
    <RoleGuard allowedRoles={["ADMIN"]}>
      <div className="min-h-screen bg-slate-950 text-slate-50 font-inter selection:bg-indigo-500/30">
      
      {/* Luces de Fondo */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-600/10 blur-[130px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-fuchsia-600/10 blur-[150px]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Cabecera del Dashboard */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-6">
          <div className="space-y-1">
            <Link 
              href="/" 
              className="inline-flex items-center gap-1 text-slate-400 hover:text-white text-xs font-medium uppercase tracking-wider transition-colors mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Volver al inicio
            </Link>
            <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
              <Sliders className="w-8 h-8 text-indigo-400" />
              Consenso & Calibración CPSS
            </h1>
            <p className="text-slate-400 text-sm">
              Gestión científica de evaluadores, análisis de sesgo y recalibración de pesos en la base de datos <span className="font-mono text-indigo-300">CreativeUP</span>.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <Link
              href="/ayuda"
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-sm font-medium transition-all"
              title="Ver guía técnica y fórmulas del modelo CPSS"
            >
              <HelpCircle className="w-4 h-4 text-indigo-400" />
              <span>Metodología</span>
            </Link>

            <button
              onClick={handleSeed}
              disabled={seeding || recalibrating}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-sm font-medium transition-all disabled:opacity-50"
              title="Carga datos iniciales si la base de datos está vacía"
            >
              {seeding ? (
                <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
              ) : (
                <Database className="w-4 h-4" />
              )}
              Semillar DB
            </button>

            <button
              onClick={handleRecalibrate}
              disabled={recalibrating || seeding || evaluadores.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-fuchsia-500 hover:from-indigo-400 hover:to-fuchsia-400 text-white text-sm font-bold tracking-wide transition-all shadow-lg shadow-indigo-500/25 border border-transparent disabled:opacity-50 active:scale-95"
            >
              {recalibrating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Calibrando...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Recalibrar CPSS
                </>
              )}
            </button>
          </div>
        </header>

        {/* Notificaciones flotantes / transitorias */}
        {editToast && (
          <div className="fixed bottom-6 right-6 z-50 bg-slate-900/90 backdrop-blur-md border border-indigo-500/30 text-indigo-200 px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-slide-up">
            <Info className="w-5 h-5 text-indigo-400 shrink-0" />
            <span className="text-sm font-medium">{editToast}</span>
          </div>
        )}

        {/* Resultados de Acciones (Exitosas o Erróneas) */}
        {actionResult && (
          <div className={`p-6 rounded-3xl border backdrop-blur-md relative overflow-hidden transition-all duration-300 ${
            actionResult.success 
              ? "bg-emerald-950/20 border-emerald-500/20 text-emerald-300" 
              : "bg-rose-950/20 border-rose-500/20 text-rose-300"
          }`}>
            <div className="flex gap-4">
              <div className="p-2.5 rounded-xl shrink-0 self-start bg-white/5 border border-white/10">
                {actionResult.success ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                ) : (
                  <AlertCircle className="w-6 h-6 text-rose-400" />
                )}
              </div>
              <div className="space-y-2 flex-1">
                <h3 className="text-lg font-bold text-white">
                  {actionResult.success ? "Operación Ejecutada con Éxito" : "La Operación ha Fallado"}
                </h3>
                <p className="text-sm opacity-90 leading-relaxed">
                  {actionResult.success ? actionResult.message : actionResult.error}
                </p>
                
                {actionResult.success && actionResult.details && (
                  <div className="pt-4 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-white/5 mt-4 text-xs">
                    <div>
                      <div className="text-slate-400 uppercase font-semibold tracking-wider">Evaluadores</div>
                      <div className="text-lg font-bold text-white mt-1">{actionResult.details.evaluadoresProcesados}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 uppercase font-semibold tracking-wider">Evaluaciones</div>
                      <div className="text-lg font-bold text-white mt-1">{actionResult.details.evaluacionesTotales}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 uppercase font-semibold tracking-wider">Confianza Previa</div>
                      <div className="text-lg font-bold text-white mt-1">{actionResult.details.promedioConfianzaPre}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 uppercase font-semibold tracking-wider">Confianza Calibrada</div>
                      <div className="text-lg font-bold text-white mt-1 flex items-center gap-1.5">
                        <span className="text-emerald-400">{actionResult.details.promedioConfianzaPost}</span>
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <button 
                onClick={() => setActionResult(null)}
                className="text-xs text-slate-500 hover:text-white font-medium self-start uppercase px-2 py-1"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}

        {/* Tarjetas de Estadísticas Globales */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          <div className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md">
            <div className="flex justify-between items-start mb-4">
              <span className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Evaluadores Totales</span>
              <Users className="w-5 h-5 text-indigo-400" />
            </div>
            <div className="text-3xl font-extrabold text-white">{evaluadores.length}</div>
            <p className="text-xs text-slate-500 mt-2">Usuarios con rol EVALUADOR activos</p>
          </div>

          <div className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md">
            <div className="flex justify-between items-start mb-4">
              <span className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Votos Totales</span>
              <Fingerprint className="w-5 h-5 text-fuchsia-400" />
            </div>
            <div className="text-3xl font-extrabold text-white">{totalEvalsCount}</div>
            <p className="text-xs text-slate-500 mt-2">Votos cruzados en base de datos CreativeUP</p>
          </div>

          <div className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md">
            <div className="flex justify-between items-start mb-4">
              <span className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Acuerdo General</span>
              <Award className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="text-3xl font-extrabold text-white">
              {evaluadores.length > 0 ? avgAgreement.toFixed(2) : "0.00"}
            </div>
            <p className="text-xs text-slate-500 mt-2">Desviación media absoluta con el consenso</p>
          </div>

          <div className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md">
            <div className="flex justify-between items-start mb-4">
              <span className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Fiabilidad Global</span>
              <TrendingUp className="w-5 h-5 text-amber-400" />
            </div>
            <div className="text-3xl font-extrabold text-white">
              {evaluadores.length > 0 ? (Math.max(0.1, 5 - avgAgreement)).toFixed(2) : "5.00"}
            </div>
            <p className="text-xs text-slate-500 mt-2">Nivel de consistencia global ponderada</p>
          </div>

        </section>

        {/* Sección de Explicación de CPSS */}
        <section className="p-6 rounded-3xl bg-slate-900/40 border border-white/5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-indigo-500/5 blur-2xl" />
          <div className="flex items-start gap-4">
            <Info className="w-6 h-6 text-indigo-400 shrink-0 mt-1" />
            <div className="space-y-2">
              <h3 className="font-semibold text-lg text-white">¿Cómo funciona la Calibración de Consenso CPSS?</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                El modelo CPSS utiliza el criterio de expertos para evaluar la creatividad reduciendo los sesgos cognitivos. Cada evaluador tiene un **Nivel Profesional** base establecido por la organización. Cuando ejecutas **Recalibrar CPSS**, el sistema analiza el historial de votaciones cruzadas y calcula su grado de acuerdo respecto a los demás evaluadores. Si un evaluador muestra baja coherencia o vota con un sesgo excesivo, su **Nivel de Confianza Consolidado** disminuye, reduciendo automáticamente su influencia en la nota final de consenso de los productos.
              </p>
            </div>
          </div>
        </section>

        {/* Tabla Principal de Usuarios y Evaluadores */}
        <section className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden backdrop-blur-md">
          <div className="px-6 py-5 border-b border-white/5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-400" />
              Gestión de Usuarios y Calibración
            </h2>
            <div className="text-xs font-semibold text-slate-400 bg-white/5 border border-white/10 px-3 py-1 rounded-full">
              {usuarios.length} Usuarios Registrados
            </div>
          </div>

          {loadingUsers ? (
            <div className="p-12 text-center text-slate-400">
              <div className="w-8 h-8 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mx-auto mb-4" />
              Sincronizando perfiles de usuarios...
            </div>
          ) : usuarios.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              No hay usuarios registrados en el sistema. Asegúrate de registrar usuarios o inyectar la semilla de prueba.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-white/5 text-slate-400 font-semibold uppercase tracking-wider text-xs bg-slate-950/40">
                    <th className="px-6 py-4">Usuario</th>
                    <th className="px-6 py-4">Rol en el Sistema</th>
                    <th className="px-6 py-4">Nivel Profesional</th>
                    <th className="px-6 py-4 text-center">Acuerdo ($A_i$)</th>
                    <th className="px-6 py-4 text-center">Sesgo</th>
                    <th className="px-6 py-4 text-right">Peso Calibrado ($NC_i$)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {usuarios.map((u) => {
                    const confidencePercent = Math.min(100, ((u.nivel_confianza ?? 1) / 5) * 100);
                    const isSuperAdminUser = isSuperAdminEmail(u.email);
                    return (
                      <tr key={u.id} className="hover:bg-white/5 transition-colors">
                        <td className="px-6 py-4 space-y-1">
                          <div className="font-bold text-white flex items-center gap-2">
                            <span>{u.nombre}</span>
                            {isSuperAdminUser && (
                              <span className="px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                Super Admin
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400 font-mono">{u.email}</div>
                        </td>
                        <td className="px-6 py-4">
                          <select
                            value={u.role}
                            disabled={isSuperAdminUser}
                            onChange={(e) => handleRoleChange(u.id, u.nombre, e.target.value as Role)}
                            className="bg-slate-900 border border-slate-700/80 hover:border-indigo-500/50 disabled:opacity-60 disabled:cursor-not-allowed rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors w-full sm:w-auto font-medium"
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="CREATIVO">CREATIVO</option>
                            <option value="EVALUADOR">EVALUADOR</option>
                          </select>
                        </td>
                        <td className="px-6 py-4">
                          {u.role === "EVALUADOR" ? (
                            <select
                              value={u.evaluator_level ?? 1}
                              onChange={(e) => handleLevelChange(u.id, u.nombre, Number(e.target.value))}
                              className="bg-slate-900 border border-slate-700/80 hover:border-indigo-500/50 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors w-full sm:w-auto"
                            >
                              <option value={1}>{LEVEL_LABELS[1]}</option>
                              <option value={2}>{LEVEL_LABELS[2]}</option>
                              <option value={3}>{LEVEL_LABELS[3]}</option>
                              <option value={4}>{LEVEL_LABELS[4]}</option>
                              <option value={5}>{LEVEL_LABELS[5]}</option>
                            </select>
                          ) : (
                            <span className="text-xs text-slate-500 italic">No aplica</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center font-mono text-slate-300">
                          {u.role === "EVALUADOR" ? (
                            u.grado_acuerdo !== undefined ? u.grado_acuerdo.toFixed(3) : "0.000"
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          {u.role === "EVALUADOR" ? renderBiasBadge(u.sesgo) : "—"}
                        </td>
                        <td className="px-6 py-4 text-right space-y-1">
                          {u.role === "EVALUADOR" ? (
                            <>
                              <div className="font-bold text-indigo-400 font-mono text-sm">
                                {u.nivel_confianza !== undefined ? u.nivel_confianza.toFixed(2) : (u.evaluator_level ?? 1.0).toFixed(2)}
                                <span className="text-slate-500 text-xs font-normal"> / 5.00</span>
                              </div>
                              <div className="w-28 bg-slate-900 h-1.5 rounded-full overflow-hidden inline-block ml-auto border border-white/5">
                                <div 
                                  className="h-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 rounded-full shadow-[0_0_8px_rgba(99,102,241,0.5)] transition-all duration-500" 
                                  style={{ width: `${confidencePercent}%` }}
                                />
                              </div>
                            </>
                          ) : (
                            <span className="text-xs text-indigo-400/80 font-medium">Control Total</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </div>
    </div>
    </RoleGuard>
  );
}
