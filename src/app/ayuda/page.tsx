"use client";

import React, { useState } from "react";
import { 
  BookOpen, 
  HelpCircle, 
  Settings, 
  Cpu, 
  ArrowLeft, 
  Layers, 
  ShieldCheck, 
  Info,
  LineChart,
  User,
  Users,
  Film,
  Zap,
  CheckCircle2,
  ChevronDown,
  Sparkles
} from "lucide-react";
import { useRouter } from "next/navigation";

type TabType = "general" | "cpss" | "workflow" | "faq";

export default function AyudaPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>("general");
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setExpandedFaq(expandedFaq === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 font-inter selection:bg-indigo-500/30 relative pb-16">
      {/* Background gradients */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-15%] w-[600px] h-[600px] rounded-full bg-indigo-600/10 blur-[130px]" />
        <div className="absolute bottom-[-15%] right-[-15%] w-[700px] h-[700px] rounded-full bg-fuchsia-600/10 blur-[150px]" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        
        {/* Cabecera */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-white/5 pb-6 gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-tr from-indigo-500 to-fuchsia-500 rounded-2xl shadow-xl shadow-indigo-500/25 border border-white/10">
              <HelpCircle className="w-7 h-7 text-white animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white bg-clip-text bg-gradient-to-r from-white via-slate-100 to-slate-300">
                Centro de Ayuda & Metodología
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                Conoce el funcionamiento científico de CreativeUP, el modelo CPSS y los flujos del sistema.
              </p>
            </div>
          </div>

          <button
            onClick={() => router.back()}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-sm font-semibold border border-white/10 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver atrás</span>
          </button>
        </header>

        {/* Tabs de Navegación */}
        <nav className="flex flex-wrap gap-2 p-1.5 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md">
          {[
            { id: "general", label: "Concepto General", icon: <BookOpen className="w-4 h-4" /> },
            { id: "cpss", label: "Algoritmo CPSS", icon: <Cpu className="w-4 h-4" /> },
            { id: "workflow", label: "Flujos de Interacción", icon: <Layers className="w-4 h-4" /> },
            { id: "faq", label: "Preguntas Frecuentes", icon: <Settings className="w-4 h-4" /> }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all duration-300 ${
                activeTab === tab.id
                  ? "bg-gradient-to-r from-indigo-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/20"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Contenido Dinámico */}
        <main className="min-h-[400px]">
          
          {/* TAB 1: CONCEPTO GENERAL */}
          {activeTab === "general" && (
            <div className="space-y-8 animate-fadeIn">
              <section className="p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md space-y-4">
                <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-indigo-400" />
                  ¿Qué es CreativeUP y el modelo CPSS?
                </h2>
                <div className="text-slate-300 text-sm leading-relaxed space-y-4">
                  <p>
                    <strong>CreativeUP</strong> es una plataforma de análisis y evaluación diseñada para creadores de productos, diseñadores, evaluadores y administradores de proyectos de innovación. Su propósito central es medir y optimizar la <strong>creatividad</strong> de productos, conceptos o artefactos mediante un enfoque riguroso y libre de sesgos individuales.
                  </p>
                  <p>
                    Para lograr esto, CreativeUP implementa la metodología <strong>CPSS (Consenso Ponderado para Selección de Soluciones)</strong>. A diferencia de las evaluaciones tradicionales donde se promedian directamente las puntuaciones de un grupo, el modelo CPSS analiza matemáticamente el comportamiento de cada evaluador (su grado de acuerdo histórico con el grupo, su sesgo y su volatilidad) para ajustar de forma dinámica el peso que tiene su voto en el consenso final.
                  </p>
                </div>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 rounded-2xl bg-slate-900/50 border border-white/5 space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20">
                    <Zap className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-white text-base">Consenso Justo</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Evita que evaluadores inusualmente exigentes o demasiado complacientes distorsionen la calificación real de un prototipo.
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-slate-900/50 border border-white/5 space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-fuchsia-500/10 flex items-center justify-center text-fuchsia-400 border border-fuchsia-500/20">
                    <LineChart className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-white text-base">Escarapela CPSS</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Visualiza en un gráfico de radar las tres dimensiones fundamentales: <strong>Novedad</strong> (originalidad), <strong>Resolución</strong> (utilidad práctica) y <strong>Estilo</strong> (cuidado formal y de diseño).
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-slate-900/50 border border-white/5 space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 border border-emerald-500/20">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-white text-base">Análisis con Inteligencia Artificial</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    A través del <strong>CreativeUP Video & Concept Analyzer</strong>, los creadores pueden someter enlaces de redes sociales para recibir pautas y opiniones instantáneas de 4 expertos virtuales accionados por la API de Gemini.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ALGORITMO CPSS (MATEMÁTICO) */}
          {activeTab === "cpss" && (
            <div className="space-y-8 animate-fadeIn">
              <section className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md space-y-6">
                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
                    <Cpu className="w-5 h-5 text-indigo-400" />
                    El Modelo de Calibración Matemática
                  </h2>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    A continuación se desglosan las ecuaciones científicas implementadas en nuestro archivo core de cálculo matemático para la recalibración.
                  </p>
                </div>

                <div className="space-y-6 divide-y divide-white/5">
                  
                  {/* Nota Canónica */}
                  <div className="pt-0 space-y-3">
                    <h3 className="font-semibold text-sm text-indigo-300 uppercase tracking-widest">1. Notas Canónicas (Promedios Crudos)</h3>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Representa la media simple de todas las puntuaciones asignadas a un producto $p$ en una faceta $f$. Sirve como punto de referencia preliminar de consenso.
                    </p>
                    <div className="p-3 bg-slate-950/80 rounded-xl border border-white/5 font-mono text-xs text-center text-slate-300">
                      Nota Canónica (p, f) = Σ(puntuaciones asignadas) / total_evaluaciones
                    </div>
                  </div>

                  {/* Grado de Acuerdo */}
                  <div className="pt-6 space-y-3">
                    <h3 className="font-semibold text-sm text-indigo-300 uppercase tracking-widest">2. Grado de Acuerdo ($A_i$)</h3>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Mide qué tan dispar es la calificación del evaluador $i$ respecto a las opiniones del resto de los evaluadores en los mismos productos y facetas. Valores más pequeños (cercanos a 0) denotan un mayor acuerdo.
                    </p>
                    <div className="p-3 bg-slate-950/80 rounded-xl border border-white/5 font-mono text-xs text-center text-slate-300">
                      A_i = Σ_v [ (Σ_o |Voto_i - Voto_o|) / (n_o) ] / total_votos_usuario
                    </div>
                    <p className="text-[10px] text-slate-500 italic">Donde $Voto_o$ son los votos de otros evaluadores en la misma faceta-producto y $n_o$ es el número de otros evaluadores.</p>
                  </div>

                  {/* Sesgo */}
                  <div className="pt-6 space-y-3">
                    <h3 className="font-semibold text-sm text-indigo-300 uppercase tracking-widest">3. Diferencia Promedio o Sesgo ($Sesgo_i$)</h3>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Determina la tendencia constante del evaluador $i$ a puntuar por encima o por debajo del consenso general.
                    </p>
                    <div className="p-3 bg-slate-950/80 rounded-xl border border-white/5 font-mono text-xs text-center text-slate-300">
                      Sesgo_i = Σ_v (Voto_i - Nota_Canónica) / total_votos_usuario
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-400 pt-2">
                      <li className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" /> <strong>Sesgo &gt; 0.25:</strong> Clemente (Blando)</li>
                      <li className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-indigo-500" /> <strong>-0.25 a 0.25:</strong> Objetivo</li>
                      <li className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-500" /> <strong>Sesgo &lt; -0.25:</strong> Exigente (Duro)</li>
                    </ul>
                  </div>

                  {/* Desviación Estandar del Sesgo */}
                  <div className="pt-6 space-y-3">
                    <h3 className="font-semibold text-sm text-indigo-300 uppercase tracking-widest">4. Desviación Estándar de Sesgo o Inconsistencia ($SD_i$)</h3>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Mide la volatilidad del sesgo. Un evaluador puede tener un sesgo promedio cercano a cero, pero calificar de forma muy errática (muy alto unas veces y muy bajo otras). La desviación estándar captura esa inconsistencia.
                    </p>
                    <div className="p-3 bg-slate-950/80 rounded-xl border border-white/5 font-mono text-xs text-center text-slate-300">
                      SD_i = √[ Σ_v ((Voto_i - Nota_Canónica) - Sesgo_i)² / total_votos_usuario ]
                    </div>
                  </div>

                  {/* Peso de Calibración */}
                  <div className="pt-6 space-y-3">
                    <h3 className="font-semibold text-sm text-indigo-300 uppercase tracking-widest">5. Factor de Calibración & Nivel de Confianza Consolidado ($NC_i$)</h3>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      El **Factor de Calibración** aplica una penalización exponencial en función del acuerdo, el valor absoluto del sesgo y la inconsistencia. El peso calibrado final ($NC_i$) se calcula multiplicando el Nivel Profesional base del evaluador por este factor.
                    </p>
                    <div className="p-4 bg-gradient-to-tr from-indigo-950/40 to-fuchsia-950/40 rounded-xl border border-indigo-500/20 text-slate-200 text-xs space-y-2">
                      <div className="font-mono text-center text-sm font-bold py-1">
                        Factor_Calibracion_i = exp( - ( A_i + 0.15 * |Sesgo_i| + 0.05 * SD_i ) )
                      </div>
                      <div className="font-mono text-center text-sm font-bold py-1 border-t border-white/5">
                        NC_i = Nivel_Profesional_i * Factor_Calibracion_i
                      </div>
                      <div className="text-[10px] text-slate-400 mt-2 leading-relaxed">
                        *El peso calibrado final ($NC_i$) se limita en un rango seguro de <strong>0.1 a 5.0</strong>. Este peso ponderará directamente los votos del evaluador sobre cualquier producto en el sistema al ejecutar la recalibración.
                      </div>
                    </div>
                  </div>

                </div>
              </section>
            </div>
          )}

          {/* TAB 3: FLUJOS DE INTERACCIÓN */}
          {activeTab === "workflow" && (
            <div className="space-y-8 animate-fadeIn">
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Flujo Creador */}
                <div className="p-6 rounded-3xl bg-white/5 border border-white/10 space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
                      <User className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-white text-base">Rol del Creador</h3>
                  </div>
                  
                  <div className="space-y-4 text-xs text-slate-300">
                    <div className="flex gap-3">
                      <span className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-bold text-indigo-400 border border-indigo-500/30 shrink-0">1</span>
                      <p className="leading-relaxed"><strong>Someter Prototipo:</strong> El creador registra un concepto o producto físico proporcionando título, descripción y una imagen de referencia URL.</p>
                    </div>
                    <div className="flex gap-3">
                      <span className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-bold text-indigo-400 border border-indigo-500/30 shrink-0">2</span>
                      <p className="leading-relaxed"><strong>Someter Video en Red:</strong> Registra un enlace multimedia (YouTube, IG, TikTok). El sistema invoca automáticamente a <strong>Gemini 2.5 Flash</strong> (o ejecuta un motor simulado inteligente) para actuar como 4 expertos: Director de Fotografía, Editor, Guionista y Estratega, quienes devuelven opiniones escritas y calificaciones de 1 a 5 estrellas.</p>
                    </div>
                    <div className="flex gap-3">
                      <span className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-bold text-indigo-400 border border-indigo-500/30 shrink-0">3</span>
                      <p className="leading-relaxed"><strong>Visualización:</strong> El creador puede comparar las notas crudas promedio con el Consenso CPSS calibrado y ver su gráfico de radar en tiempo real.</p>
                    </div>
                  </div>
                </div>

                {/* Flujo Evaluador */}
                <div className="p-6 rounded-3xl bg-white/5 border border-white/10 space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-fuchsia-500/10 text-fuchsia-400">
                      <Users className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-white text-base">Rol del Evaluador</h3>
                  </div>

                  <div className="space-y-4 text-xs text-slate-300">
                    <div className="flex gap-3">
                      <span className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-bold text-fuchsia-400 border border-fuchsia-500/30 shrink-0">1</span>
                      <p className="leading-relaxed"><strong>Cuestionario Fragmentado:</strong> Al entrar a su panel, el sistema consulta dinámicamente las combinaciones (producto, faceta) menos evaluadas para presentárselas.</p>
                    </div>
                    <div className="flex gap-3">
                      <span className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-bold text-fuchsia-400 border border-fuchsia-500/30 shrink-0">2</span>
                      <p className="leading-relaxed"><strong>Evaluación Rápida:</strong> Se presenta una interfaz tipo &ldquo;Deck de cartas&rdquo;. El evaluador califica de 1 a 5 puntos la faceta activa y pasa a la siguiente, evitando fatiga cognitiva o sesgo por orden de productos.</p>
                    </div>
                  </div>
                </div>

              </div>

              {/* Flujo Admin */}
              <section className="p-6 rounded-3xl bg-white/5 border border-white/10 space-y-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                    <Settings className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-white text-base">Flujo del Administrador</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-slate-300 leading-relaxed">
                  <div className="space-y-1.5 p-4 rounded-xl bg-slate-900/60 border border-white/5">
                    <strong className="text-white block font-semibold mb-1">Ajuste de Nivel Profesional</strong>
                    El administrador puede cambiar en tiempo real la categoría del evaluador (ej. de Público General a Top Experto) influyendo en su peso inicial.
                  </div>
                  <div className="space-y-1.5 p-4 rounded-xl bg-slate-900/60 border border-white/5">
                    <strong className="text-white block font-semibold mb-1">Recalibrar CPSS (Batch)</strong>
                    Al dar clic en este botón, el servidor procesa de forma retrospectiva todas las evaluaciones cruzadas de la base de datos de CreativeUP, recalcula el sesgo e inconsistencia, y reajusta el peso consolidado de cada evaluador.
                  </div>
                  <div className="space-y-1.5 p-4 rounded-xl bg-slate-900/60 border border-white/5">
                    <strong className="text-white block font-semibold mb-1">Inyección de Semilla (Seed)</strong>
                    Permite inyectar datos de prueba consistentes para simular un volumen realista de evaluaciones y probar el comportamiento de calibración.
                  </div>
                </div>
              </section>

            </div>
          )}

          {/* TAB 4: PREGUNTAS FRECUENTES (FAQ) */}
          {activeTab === "faq" && (
            <div className="space-y-4 animate-fadeIn">
              {[
                {
                  q: "¿Por qué no se actualizan los pesos de los evaluadores inmediatamente al emitir un voto?",
                  a: "El cálculo de sesgo, acuerdo y volatilidad del modelo CPSS requiere analizar el historial cruzado completo en lotes (batch). Los pesos se actualizan científicamente cuando el administrador ejecuta el proceso de 'Recalibrar CPSS' desde el panel de control."
                },
                {
                  q: "¿Qué sucede si no tengo una conexión estable con la API de Gemini en el Video Analyzer?",
                  a: "El sistema incorpora un motor inteligente de fallback local. Si la API de Gemini falla o carece de una clave activa en el archivo de variables `.env.local`, el sistema analizará la temática del video buscando palabras clave y formulará opiniones muy detalladas y sugerencias personalizadas de forma simulada."
                },
                {
                  q: "¿Qué significan los términos 'Exigente', 'Objetivo' y 'Clemente' en la tabla de evaluadores?",
                  a: "Son clasificaciones automáticas del sesgo ($Sesgo_i$). Un evaluador 'Exigente' tiende a dar notas inferiores a las canónicas, un 'Clemente' da notas superiores, y un 'Objetivo' califica de manera alineada con el consenso."
                },
                {
                  q: "¿Cómo configuro mis credenciales de Firebase para evitar fallos de inicialización?",
                  a: "Debes descargar tu archivo de clave privada JSON desde tu panel de Firebase Console (Proyecto -> Configuración -> Cuentas de servicio -> Generar clave), renombrarlo a 'firebase-service-account.json' y colocarlo en la raíz del proyecto. El SDK del servidor utilizará este archivo de manera segura mediante la variable de entorno local."
                }
              ].map((faq, index) => {
                const isExpanded = expandedFaq === index;
                return (
                  <div 
                    key={index} 
                    className="rounded-2xl border border-white/5 bg-slate-900/40 overflow-hidden hover:border-white/10 transition-colors"
                  >
                    <button
                      onClick={() => toggleFaq(index)}
                      className="w-full px-6 py-4 flex items-center justify-between text-left focus:outline-none"
                    >
                      <span className="font-semibold text-xs sm:text-sm text-white pr-4">{faq.q}</span>
                      <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-300 ${isExpanded ? "rotate-180 text-indigo-400" : ""}`} />
                    </button>
                    <div 
                      className={`transition-all duration-300 overflow-hidden ${
                        isExpanded ? "max-h-60 border-t border-white/5" : "max-h-0"
                      }`}
                    >
                      <p className="p-6 text-xs sm:text-sm text-slate-300 leading-relaxed font-light bg-slate-950/20">
                        {faq.a}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </main>
        
        {/* Banner de Información Flotante */}
        <section className="p-6 rounded-3xl bg-slate-900/50 border border-indigo-500/10 flex items-start gap-4">
          <Info className="w-6 h-6 text-indigo-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-semibold text-sm text-white">¿Necesitas soporte técnico adicional?</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Recuerda que todas las operaciones locales de base de datos se ejecutan contra tu proyecto de Cloud Firestore de <span className="font-mono text-indigo-300">CreativeUP</span>. Si encuentras errores inesperados, verifica que tu conexión de red local no esté bloqueando los puertos de Firebase y que las reglas de seguridad de Firestore permitan el acceso.
            </p>
          </div>
        </section>

      </div>
    </div>
  );
}
