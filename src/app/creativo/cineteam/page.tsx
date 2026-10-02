"use client";

import { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { RoleGuard } from "@/components/RoleGuard";
import { 
  getVideoAnalyses, 
  createVideoAnalysis, 
  deleteVideoAnalysis 
} from "@/actions/videoAnalysis";
import { VideoAnalysis } from "@/types/database";
import { 
  Video, Sparkles, Trash2, ArrowLeft, 
  Calendar, Star, TrendingUp, Info, 
  Loader2, Clapperboard, PenTool, Edit3, 
  BarChart2, Play, ExternalLink, RefreshCw,
  HelpCircle
} from "lucide-react";
import { cn } from "@/lib/utils";

// Iconos personalizados de plataformas en SVG para una estética premium
const YoutubeIcon = () => (
  <svg className="w-5 h-5 text-red-500 fill-current shrink-0" viewBox="0 0 24 24">
    <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.11C19.517 3.545 12 3.545 12 3.545s-7.516 0-9.387.508a3.003 3.003 0 0 0-2.11 2.11C0 8.033 0 12 0 12s0 3.969.503 5.837a3.002 3.002 0 0 0 2.11 2.11c1.871.507 9.387.507 9.387.507s7.517 0 9.387-.507a3.002 3.002 0 0 0 2.11-2.11C24 15.969 24 12 24 12s0-3.969-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);

const InstagramIcon = () => (
  <svg className="w-5 h-5 text-fuchsia-500 fill-none stroke-current stroke-2 shrink-0" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

const TiktokIcon = () => (
  <svg className="w-5 h-5 text-slate-100 fill-current shrink-0" viewBox="0 0 24 24">
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.02 1.59 4.23.95.84 2.18 1.41 3.48 1.63v3.91c-1.84.05-3.64-.53-5.06-1.57-.14-.1-.28-.2-.42-.31v7.62c0 1.94-.74 3.82-2.07 5.17-1.33 1.37-3.18 2.15-5.11 2.16-1.99-.02-3.92-.86-5.27-2.3C2.25 19.1 1.5 17.11 1.51 15.08c-.02-2.14.86-4.22 2.45-5.63 1.6-1.42 3.73-2.12 5.86-1.92v3.96c-1.12-.11-2.26.17-3.11.89-.83.72-1.28 1.8-1.25 2.91.01 1.05.47 2.04 1.25 2.72.78.69 1.83 1.05 2.88 1.01 1.09.02 2.14-.42 2.82-1.27.67-.84 1-1.93.99-3.01V.02h-.88z"/>
  </svg>
);

// Helper para extraer el ID de YouTube
function getYoutubeId(url: string) {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=|shorts\/)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

export default function CineTeamVideoAnalyzer() {
  const { currentUser, userProfile, loading: authLoading } = useAuth();
  const router = useRouter();

  // Estados de datos
  const [history, setHistory] = useState<VideoAnalysis[]>([]);
  const [selectedAnalysis, setSelectedAnalysis] = useState<VideoAnalysis | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Estados de formulario
  const [videoUrl, setVideoUrl] = useState("");
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");

  // Redirección si no está autenticado
  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.push("/login");
    }
  }, [authLoading, currentUser, router]);

  // Cargar historial
  useEffect(() => {
    if (!currentUser) return;
    let isCancelled = false;

    const fetchHistory = async () => {
      try {
        const data = await getVideoAnalyses(currentUser.uid);
        if (!isCancelled) {
          setHistory(data);
          setErrorMsg(null);
        }
      } catch (e) {
        console.error(e);
        if (!isCancelled) {
          setErrorMsg("Error al conectar con la base de datos.");
        }
      } finally {
        if (!isCancelled) {
          setLoadingHistory(false);
        }
      }
    };

    fetchHistory();

    return () => {
      isCancelled = true;
    };
  }, [currentUser]);

  const loadHistory = async () => {
    if (!currentUser) return;
    try {
      setLoadingHistory(true);
      const data = await getVideoAnalyses(currentUser.uid);
      setHistory(data);
      setErrorMsg(null);
    } catch (e) {
      console.error(e);
      setErrorMsg("Error al conectar con la base de datos.");
    } finally {
      setLoadingHistory(false);
    }
  };

  // Procesar nuevo análisis
  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!videoUrl) {
      setErrorMsg("Por favor, introduce un enlace de video válido.");
      return;
    }

    try {
      setErrorMsg(null);
      setAnalyzing(true);
      
      const res = await createVideoAnalysis(
        currentUser.uid,
        videoUrl,
        titulo,
        descripcion
      );

      if (res.success && res.analysisId) {
        // Resetear campos del formulario
        setVideoUrl("");
        setTitulo("");
        setDescripcion("");
        
        // Recargar historial y seleccionar el nuevo análisis
        const data = await getVideoAnalyses(currentUser.uid);
        setHistory(data);
        const newDoc = data.find(item => item.id === res.analysisId);
        if (newDoc) {
          setSelectedAnalysis(newDoc);
        }
      } else {
        setErrorMsg(res.error || "Ocurrió un error al procesar el análisis con Gemini.");
      }
    } catch (e: any) {
      console.error(e);
      setErrorMsg(e.message || "Error al conectar con el servidor.");
    } finally {
      setAnalyzing(false);
    }
  };

  // Eliminar análisis
  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("¿Estás seguro de que deseas eliminar este análisis del historial?")) return;

    try {
      const res = await deleteVideoAnalysis(id);
      if (res.success) {
        setHistory(prev => prev.filter(item => item.id !== id));
        if (selectedAnalysis?.id === id) {
          const remaining = history.filter(item => item.id !== id);
          setSelectedAnalysis(remaining.length > 0 ? remaining[0] : null);
        }
      } else {
        alert(res.error || "Error al eliminar.");
      }
    } catch (err) {
      console.error(err);
      alert("Error al intentar borrar el registro.");
    }
  };

  // Helper para renderizar logo de plataforma
  const renderPlatformBadge = (platform: string) => {
    switch (platform) {
      case "youtube":
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-xs text-red-400 font-semibold uppercase tracking-wider">
            <YoutubeIcon />
            <span>YouTube</span>
          </span>
        );
      case "instagram":
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-fuchsia-500/10 border border-fuchsia-500/20 text-xs text-fuchsia-400 font-semibold uppercase tracking-wider">
            <InstagramIcon />
            <span>Instagram</span>
          </span>
        );
      case "tiktok":
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100/10 border border-slate-100/20 text-xs text-slate-200 font-semibold uppercase tracking-wider">
            <TiktokIcon />
            <span>TikTok</span>
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-500/10 border border-slate-500/20 text-xs text-slate-400 font-semibold uppercase tracking-wider">
            <Video className="w-3.5 h-3.5" />
            <span>Video</span>
          </span>
        );
    }
  };

  // Obtener análisis activo (seleccionado o el primero del historial)
  const activeAnalysis = selectedAnalysis || (history.length > 0 ? history[0] : null);

  // Obtener ID de YouTube para embeber
  const activeYtId = useMemo(() => {
    if (activeAnalysis && activeAnalysis.platform === "youtube") {
      return getYoutubeId(activeAnalysis.videoUrl);
    }
    return null;
  }, [activeAnalysis]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-indigo-500 animate-spin mb-4" />
        <span className="text-slate-400 font-medium">Cargando sesión de CreativeUP...</span>
      </div>
    );
  }

  if (!currentUser) return null;

  return (
    <RoleGuard allowedRoles={["CREATIVO", "ADMIN"]}>
      <div className="min-h-screen bg-slate-950 text-slate-50 font-inter select-none relative pb-16">
      
      {/* Luces de fondo de diseño premium */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-30%] left-[-20%] w-[800px] h-[800px] rounded-full bg-indigo-600/10 blur-[150px]" />
        <div className="absolute bottom-[-20%] right-[-20%] w-[900px] h-[900px] rounded-full bg-fuchsia-600/10 blur-[170px]" />
      </div>

      {/* Pantalla de carga animada (glassmorphism) al realizar análisis */}
      {analyzing && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/70 backdrop-blur-md transition-all duration-300">
          <div className="p-8 rounded-3xl bg-white/5 border border-white/10 shadow-2xl flex flex-col items-center max-w-md text-center space-y-6">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin" />
              <div className="absolute inset-2 rounded-full border-4 border-fuchsia-500/10 border-t-fuchsia-500 animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
              <Sparkles className="w-8 h-8 text-amber-400 animate-pulse" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-white">Reuniendo al equipo de expertos</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                El Director de Fotografía, el Editor de Video, el Guionista y el Estratega de Audiencia están revisando tu contenido y elaborando pautas específicas...
              </p>
            </div>
            <div className="text-xs text-indigo-400 font-mono tracking-widest uppercase animate-pulse">
              Invocando Gemini API...
            </div>
          </div>
        </div>
      )}

      <div className="relative z-10 max-w-7xl mx-auto px-6 pt-8 space-y-8">
        
        {/* Cabecera principal */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-white/5 pb-6 gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-tr from-indigo-500 via-purple-500 to-fuchsia-500 rounded-2xl shadow-xl shadow-indigo-500/25 border border-white/10">
              <Video className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-white bg-clip-text bg-gradient-to-r from-white via-slate-100 to-slate-300">
                  CreativeUP Video Analyzer
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-semibold text-indigo-400 uppercase tracking-widest">
                  AI EXPERTS
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Vincula videos publicados y recibe opiniones de mejora instantáneas de 4 expertos profesionales.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Link
              href="/ayuda"
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-sm font-semibold border border-white/10 transition-colors"
              title="¿Cómo funciona el análisis con IA?"
            >
              <HelpCircle className="w-4 h-4 text-indigo-400" />
              <span>Ayuda</span>
            </Link>
            <button
              onClick={() => router.push("/")}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-sm font-semibold border border-white/10 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver a Inicio</span>
            </button>
          </div>
        </header>

        {/* Mensaje de Error si lo hay */}
        {errorMsg && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-2xl flex items-center gap-3 shadow-lg">
            <Info className="w-5 h-5 shrink-0" />
            <div className="flex-1">{errorMsg}</div>
            <button onClick={() => setErrorMsg(null)} className="text-xs font-bold uppercase hover:underline ml-2">Cerrar</button>
          </div>
        )}

        {/* Dashboard de Dos Columnas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* COLUMNA IZQUIERDA: Formulario e Historial (col-span-4) */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Panel de Análisis Nuevo */}
            <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm shadow-xl space-y-4">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                Analizar Nuevo Video
              </h3>
              
              <form onSubmit={handleAnalyze} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                    Enlace del Video (YouTube / IG / TikTok)
                  </label>
                  <input
                    type="url"
                    required
                    value={videoUrl}
                    onChange={e => setVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full bg-black/20 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all placeholder:text-slate-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                    Título o Concepto (Opcional)
                  </label>
                  <input
                    type="text"
                    value={titulo}
                    onChange={e => setTitulo(e.target.value)}
                    placeholder="Ej. Entrevista de calle sobre café"
                    className="w-full bg-black/20 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all placeholder:text-slate-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                    Notas o Guion (Opcional)
                  </label>
                  <textarea
                    rows={3}
                    value={descripcion}
                    onChange={e => setDescripcion(e.target.value)}
                    placeholder="Detalles sobre cómo se grabó, ideas clave, problemas percibidos o intenciones..."
                    className="w-full bg-black/20 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all placeholder:text-slate-600 resize-none leading-relaxed"
                  />
                </div>

                <button
                  type="submit"
                  disabled={analyzing}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-fuchsia-500 hover:from-indigo-600 hover:to-fuchsia-600 text-white text-sm font-semibold transition-all shadow-lg shadow-indigo-500/25 hover:scale-[1.01] active:scale-95 flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Obtener Opinión de Expertos</span>
                </button>
              </form>
            </div>

            {/* Panel de Historial */}
            <div className="space-y-3">
              <div className="flex items-center justify-between px-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Historial de Análisis ({history.length})
                </span>
                <button 
                  onClick={loadHistory}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1"
                  title="Sincronizar historial"
                >
                  <RefreshCw className="w-3 h-3" />
                  Actualizar
                </button>
              </div>

              {loadingHistory ? (
                <div className="py-12 text-center text-slate-500 flex flex-col items-center gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
                  <span className="text-xs">Cargando tratamientos pasados...</span>
                </div>
              ) : history.length === 0 ? (
                <div className="py-12 border border-dashed border-white/5 rounded-2xl text-center text-slate-500 text-xs px-4">
                  No has analizado ningún video todavía. Tus análisis guardados aparecerán aquí.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1 no-scrollbar">
                  {history.map((item) => {
                    const isSelected = item.id === selectedAnalysis?.id;
                    const dateText = item.createdAt 
                      ? new Date(item.createdAt.seconds * 1000).toLocaleDateString("es-ES", { day: 'numeric', month: 'short' })
                      : "Hoy";

                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedAnalysis(item)}
                        className={cn(
                          "p-3.5 rounded-xl cursor-pointer transition-all duration-300 border flex items-center justify-between group",
                          isSelected
                            ? "bg-gradient-to-r from-indigo-500/10 to-fuchsia-500/5 border-indigo-500/50 shadow-md shadow-indigo-500/5"
                            : "bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10 shadow-sm"
                        )}
                      >
                        <div className="min-w-0 space-y-1.5 flex-1 pr-2">
                          <h4 className={cn(
                            "font-semibold text-xs truncate transition-colors",
                            isSelected ? "text-indigo-300" : "text-white group-hover:text-indigo-300"
                          )}>
                            {item.titulo}
                          </h4>
                          <div className="flex items-center gap-2.5">
                            {/* Icono de plataforma */}
                            {item.platform === "youtube" && <YoutubeIcon />}
                            {item.platform === "instagram" && <InstagramIcon />}
                            {item.platform === "tiktok" && <TiktokIcon />}
                            {item.platform === "other" && <Video className="w-3.5 h-3.5 text-slate-400" />}
                            
                            <span className="text-[10px] text-slate-500 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {dateText}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                            ★ {item.globalScore}
                          </span>
                          <button
                            onClick={(e) => handleDelete(item.id, e)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all opacity-0 group-hover:opacity-100"
                            title="Eliminar análisis"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>

          {/* COLUMNA DERECHA: Detalle del análisis activo (col-span-8) */}
          <div className="lg:col-span-8">
            {selectedAnalysis ? (
              <div className="space-y-6">
                
                {/* Cabecera del Análisis Seleccionado */}
                <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm shadow-xl space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {renderPlatformBadge(selectedAnalysis.platform)}
                        <span className="text-[10px] font-mono text-slate-500">
                          ID: {selectedAnalysis.id.slice(0, 8)}
                        </span>
                      </div>
                      <h2 className="text-xl font-bold text-white tracking-tight leading-snug">
                        {selectedAnalysis.titulo}
                      </h2>
                    </div>

                    <div className="px-4 py-2.5 rounded-2xl bg-gradient-to-tr from-indigo-500/15 to-fuchsia-500/5 border border-indigo-500/25 flex flex-col items-center shrink-0 shadow-md">
                      <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest">Global Score</span>
                      <div className="flex items-center gap-1 mt-0.5">
                        <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                        <span className="text-xl font-extrabold text-white">{selectedAnalysis.globalScore}</span>
                        <span className="text-xs text-slate-500">/ 5</span>
                      </div>
                    </div>
                  </div>

                  {selectedAnalysis.descripcion && (
                    <div className="p-3.5 rounded-xl bg-slate-900/60 border border-white/5 text-xs text-slate-300 leading-relaxed font-light">
                      <strong className="text-slate-400 font-semibold block mb-1">Notas del creador:</strong>
                      {selectedAnalysis.descripcion}
                    </div>
                  )}

                  {/* Reproductor de Video Embebido / Enlace */}
                  {selectedAnalysis.platform === "youtube" && activeYtId ? (
                    <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black border border-white/5 shadow-inner shadow-black/80">
                      <iframe
                        className="w-full h-full"
                        src={`https://www.youtube.com/embed/${activeYtId}`}
                        title={selectedAnalysis.titulo}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      ></iframe>
                    </div>
                  ) : (
                    <div className="p-5 rounded-2xl bg-slate-900/40 border border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "p-3 rounded-xl border",
                          selectedAnalysis.platform === "instagram" ? "bg-fuchsia-500/10 border-fuchsia-500/20 text-fuchsia-400" : "bg-slate-100/10 border-slate-100/20 text-slate-100"
                        )}>
                          {selectedAnalysis.platform === "instagram" ? <InstagramIcon /> : <TiktokIcon />}
                        </div>
                        <div className="text-left">
                          <h4 className="text-sm font-semibold text-white">Visualización externa</h4>
                          <p className="text-xs text-slate-400 mt-0.5">Debido a restricciones de seguridad, abre el enlace original para ver el video.</p>
                        </div>
                      </div>
                      <a
                        href={selectedAnalysis.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold border border-white/5 transition-all shadow-sm shrink-0"
                      >
                        <span>Ver video en {selectedAnalysis.platform === "instagram" ? "Instagram" : "TikTok"}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>

                {/* Grid de las opiniones de los 4 expertos */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Dirección de Fotografía */}
                  <div className="p-5 rounded-2xl bg-slate-900/60 border border-indigo-500/20 backdrop-blur-sm space-y-4 hover:border-indigo-500/30 transition-colors shadow-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-indigo-500/5 blur-xl group-hover:bg-indigo-500/10 transition-all" />
                    
                    <div className="flex justify-between items-center pb-2.5 border-b border-white/5">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
                          <Clapperboard className="w-4.5 h-4.5" />
                        </div>
                        <h3 className="font-bold text-xs text-slate-300 uppercase tracking-widest">Fotografía</h3>
                      </div>
                      <div className="flex items-center gap-1 text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-lg">
                        <span>★</span>
                        <span>{selectedAnalysis.experts.fotografia.score}</span>
                      </div>
                    </div>
                    
                    <p className="text-xs text-slate-300 leading-relaxed font-light">
                      {selectedAnalysis.experts.fotografia.comentario}
                    </p>
                    
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block">Sugerencias:</span>
                      <ul className="space-y-1.5">
                        {selectedAnalysis.experts.fotografia.sugerencias.map((sug, i) => (
                          <li key={i} className="text-[11px] text-slate-400 leading-relaxed flex items-start gap-1.5">
                            <span className="text-indigo-400 select-none font-bold mt-0.5">•</span>
                            <span>{sug}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Edición y Ritmo */}
                  <div className="p-5 rounded-2xl bg-slate-900/60 border border-fuchsia-500/20 backdrop-blur-sm space-y-4 hover:border-fuchsia-500/30 transition-colors shadow-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-fuchsia-500/5 blur-xl group-hover:bg-fuchsia-500/10 transition-all" />
                    
                    <div className="flex justify-between items-center pb-2.5 border-b border-white/5">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-fuchsia-500/10 text-fuchsia-400">
                          <BarChart2 className="w-4.5 h-4.5" />
                        </div>
                        <h3 className="font-bold text-xs text-slate-300 uppercase tracking-widest">Edición & Ritmo</h3>
                      </div>
                      <div className="flex items-center gap-1 text-xs font-bold text-fuchsia-400 bg-fuchsia-500/10 px-2 py-0.5 rounded-lg">
                        <span>★</span>
                        <span>{selectedAnalysis.experts.edicion.score}</span>
                      </div>
                    </div>
                    
                    <p className="text-xs text-slate-300 leading-relaxed font-light">
                      {selectedAnalysis.experts.edicion.comentario}
                    </p>
                    
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-fuchsia-400 uppercase tracking-wider block">Sugerencias:</span>
                      <ul className="space-y-1.5">
                        {selectedAnalysis.experts.edicion.sugerencias.map((sug, i) => (
                          <li key={i} className="text-[11px] text-slate-400 leading-relaxed flex items-start gap-1.5">
                            <span className="text-fuchsia-400 select-none font-bold mt-0.5">•</span>
                            <span>{sug}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Guion y Narrativa */}
                  <div className="p-5 rounded-2xl bg-slate-900/60 border border-amber-500/20 backdrop-blur-sm space-y-4 hover:border-amber-500/30 transition-colors shadow-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-amber-500/5 blur-xl group-hover:bg-amber-500/10 transition-all" />
                    
                    <div className="flex justify-between items-center pb-2.5 border-b border-white/5">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
                          <PenTool className="w-4.5 h-4.5" />
                        </div>
                        <h3 className="font-bold text-xs text-slate-300 uppercase tracking-widest">Narrativa & Guion</h3>
                      </div>
                      <div className="flex items-center gap-1 text-xs font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-lg">
                        <span>★</span>
                        <span>{selectedAnalysis.experts.narrativa.score}</span>
                      </div>
                    </div>
                    
                    <p className="text-xs text-slate-300 leading-relaxed font-light">
                      {selectedAnalysis.experts.narrativa.comentario}
                    </p>
                    
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">Sugerencias:</span>
                      <ul className="space-y-1.5">
                        {selectedAnalysis.experts.narrativa.sugerencias.map((sug, i) => (
                          <li key={i} className="text-[11px] text-slate-400 leading-relaxed flex items-start gap-1.5">
                            <span className="text-amber-400 select-none font-bold mt-0.5">•</span>
                            <span>{sug}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Estrategia de Audiencia */}
                  <div className="p-5 rounded-2xl bg-slate-900/60 border border-emerald-500/20 backdrop-blur-sm space-y-4 hover:border-emerald-500/30 transition-colors shadow-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-emerald-500/5 blur-xl group-hover:bg-emerald-500/10 transition-all" />
                    
                    <div className="flex justify-between items-center pb-2.5 border-b border-white/5">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                          <TrendingUp className="w-4.5 h-4.5" />
                        </div>
                        <h3 className="font-bold text-xs text-slate-300 uppercase tracking-widest">Estrategia</h3>
                      </div>
                      <div className="flex items-center gap-1 text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg">
                        <span>★</span>
                        <span>{selectedAnalysis.experts.estrategia.score}</span>
                      </div>
                    </div>
                    
                    <p className="text-xs text-slate-300 leading-relaxed font-light">
                      {selectedAnalysis.experts.estrategia.comentario}
                    </p>
                    
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">Sugerencias:</span>
                      <ul className="space-y-1.5">
                        {selectedAnalysis.experts.estrategia.sugerencias.map((sug, i) => (
                          <li key={i} className="text-[11px] text-slate-400 leading-relaxed flex items-start gap-1.5">
                            <span className="text-emerald-400 select-none font-bold mt-0.5">•</span>
                            <span>{sug}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                </div>

              </div>
            ) : (
              <div className="h-[500px] border border-dashed border-white/5 rounded-3xl flex flex-col items-center justify-center text-slate-500 text-center bg-white/2">
                <Video className="w-16 h-16 mb-4 opacity-15 text-indigo-400" />
                <h3 className="text-lg font-bold text-white/80">Ningún video seleccionado</h3>
                <p className="text-xs text-slate-400 max-w-sm mt-1 leading-relaxed">
                  Por favor, somete un video en el formulario de la izquierda o selecciona un análisis de la lista para ver el reporte de los expertos.
                </p>
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
    </RoleGuard>
  );
}
