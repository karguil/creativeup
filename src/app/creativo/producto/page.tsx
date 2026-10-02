"use client";

import { useEffect, useState, useMemo } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db, storage } from "@/lib/firebase";
import { Product, Facet, Evaluation, UserProfile } from "@/types/database";
import { EscarapelaChart } from "@/components/EscarapelaChart";
import { createProduct, hideProduct } from "@/actions/products";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { RoleGuard } from "@/components/RoleGuard";
import { 
  Rocket, Fingerprint, Lightbulb, Box, Plus, Trash2, 
  ArrowLeft, Sparkles, ChevronRight, Info, Gauge, 
  TrendingUp, BarChart3, HelpCircle, X, Check, Lock, Loader2,
  UploadCloud, Image as ImageIcon
} from "lucide-react";
import { cn } from "@/lib/utils";

// Presets para facilitar la creación de productos de prueba increíbles
const PRESETS = [
  {
    titulo: "Mochila Inteligente Gravitational Alpha",
    descripcion: "Un prototipo ergonómico que suspende el peso de forma magnética activa y cosecha energía cinética para recargar dispositivos.",
    url_multimedia: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&q=80&w=800",
  },
  {
    titulo: "Wearable BCI FocusHeadband",
    descripcion: "Diadema con sensores electroencefalográficos EEG no invasivos para la medición de fatiga cognitiva y control inteligente del espacio.",
    url_multimedia: "https://images.unsplash.com/photo-1507668077129-56e32842fceb?auto=format&fit=crop&q=80&w=800",
  },
  {
    titulo: "Biorreactor Algal Bioluminiscente",
    descripcion: "Módulo purificador que combina fitoplancton marino fotosintético y bioluminiscencia activa para sumidero de CO2 doméstico.",
    url_multimedia: "https://images.unsplash.com/photo-1507413245164-6160d8298b31?auto=format&fit=crop&q=80&w=800",
  },
  {
    titulo: "Monoplaza Eléctrico Plegable 3D",
    descripcion: "Micro-vehículo urbano plegable de filamentos de carbono biodegradable impreso en 3D con un rango autónomo de 45km.",
    url_multimedia: "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&q=80&w=800",
  }
];

export default function PortalDelCreador() {
  const { currentUser, userProfile, loading: authLoading } = useAuth();
  const router = useRouter();

  // Estados del Negocio
  const [productos, setProductos] = useState<Product[]>([]);
  const [facetas, setFacetas] = useState<Facet[]>([]);
  const [evaluaciones, setEvaluaciones] = useState<Evaluation[]>([]);
  const [evaluadores, setEvaluadores] = useState<UserProfile[]>([]);
  
  // UI & Loading States
  const [loading, setLoading] = useState(true);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form States para creación
  const [formTitulo, setFormTitulo] = useState("");
  const [formDescripcion, setFormDescripcion] = useState("");
  const [formUrl, setFormUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  // Redirección si no está autenticado
  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.push("/login");
    }
  }, [authLoading, currentUser, router]);

  // Suscripción a datos en tiempo real de la base de datos 'karguil'
  useEffect(() => {
    if (!currentUser) return;

    // Escuchar Facetas
    const unsubF = onSnapshot(collection(db, "Facets"), (snap) => {
      setFacetas(snap.docs.map(d => ({ id: d.id, ...d.data() } as Facet)));
    }, (err) => console.error("Error al cargar Facetas:", err));

    // Escuchar Evaluaciones
    const unsubE = onSnapshot(collection(db, "Evaluations"), (snap) => {
      setEvaluaciones(snap.docs.map(d => ({ id: d.id, ...d.data() } as Evaluation)));
    }, (err) => console.error("Error al cargar Evaluaciones:", err));

    // Escuchar Evaluadores (para ponderaciones)
    const qEvaluadores = query(collection(db, "Users"), where("role", "==", "EVALUADOR"));
    const unsubEv = onSnapshot(qEvaluadores, (snap) => {
      setEvaluadores(snap.docs.map(d => ({ id: d.id, ...d.data() } as UserProfile)));
    }, (err) => console.error("Error al cargar Evaluadores:", err));

    // Escuchar Productos activos (oculto: false)
    const qProd = query(collection(db, "Products"), where("oculto", "==", false));
    const unsubP = onSnapshot(qProd, (snap) => {
      const prodList = snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));
      
      // Ordenar por fecha de creación desc
      prodList.sort((a, b) => {
        const timeA = (a.createdAt as any)?.seconds || 0;
        const timeB = (b.createdAt as any)?.seconds || 0;
        return timeB - timeA;
      });

      setProductos(prodList);
      setLoading(false);
    }, (err) => {
      console.error("Error al cargar Productos:", err);
      setLoading(false);
    });

    return () => {
      unsubF();
      unsubE();
      unsubEv();
      unsubP();
    };
  }, [currentUser]);

  // Selección automática o manual del producto activo
  const effectiveProductId = selectedProductId || (productos.length > 0 ? productos[0].id : null);

  // Obtener producto actualmente seleccionado
  const selectedProduct = useMemo(() => {
    return productos.find(p => p.id === effectiveProductId) || null;
  }, [productos, effectiveProductId]);

  // Filtrar evaluaciones del producto activo
  const activeEvaluations = useMemo(() => {
    if (!effectiveProductId) return [];
    return evaluaciones.filter(ev => ev.producto_id === effectiveProductId);
  }, [evaluaciones, effectiveProductId]);

  // Calcular métricas ponderadas vs crudas en vivo para la visualización
  const cpssMetrics = useMemo(() => {
    if (!selectedProduct || facetas.length === 0) return null;

    // Mapa de evaluadores (id -> nivel_confianza)
    const weightMap = new Map(evaluadores.map(ev => [ev.id, ev.nivel_confianza ?? 1.0]));

    // Diccionario de faceta -> dimensión
    const facetDimMap = new Map(facetas.map(f => [f.id, f.dimension]));

    // Acumuladores para Promedio Crudo (Raw)
    const rawStats = {
      Novedad: { sum: 0, count: 0 },
      Resolucion: { sum: 0, count: 0 },
      Estilo: { sum: 0, count: 0 }
    };

    // Acumuladores para Consenso CPSS Ponderado
    const weightedStats = {
      Novedad: { weightedSum: 0, totalWeight: 0 },
      Resolucion: { weightedSum: 0, totalWeight: 0 },
      Estilo: { weightedSum: 0, totalWeight: 0 }
    };

    activeEvaluations.forEach(ev => {
      const dim = facetDimMap.get(ev.faceta_id);
      if (!dim) return;

      const score = ev.puntuacion;
      const weight = weightMap.get(ev.evaluador_id) ?? 1.0;

      // Actualizar Crudo
      if (dim === "Novedad" || dim === "Resolucion" || dim === "Estilo") {
        rawStats[dim].sum += score;
        rawStats[dim].count += 1;

        // Actualizar Ponderado
        weightedStats[dim].weightedSum += score * weight;
        weightedStats[dim].totalWeight += weight;
      }
    });

    const getRawAvg = (dim: "Novedad" | "Resolucion" | "Estilo") => {
      const stat = rawStats[dim];
      return stat.count > 0 ? Number((stat.sum / stat.count).toFixed(2)) : 0;
    };

    const getWeightedAvg = (dim: "Novedad" | "Resolucion" | "Estilo") => {
      const stat = weightedStats[dim];
      return stat.totalWeight > 0 ? Number((stat.weightedSum / stat.totalWeight).toFixed(2)) : 0;
    };

    const finalRaw = {
      novedad: getRawAvg("Novedad"),
      resolucion: getRawAvg("Resolucion"),
      estilo: getRawAvg("Estilo")
    };

    const finalWeighted = {
      novedad: getWeightedAvg("Novedad"),
      resolucion: getWeightedAvg("Resolucion"),
      estilo: getWeightedAvg("Estilo")
    };

    // Formateado para gráfico de radar
    const chartData = [
      { subject: "Novedad", score: finalWeighted.novedad, fullMark: 5 },
      { subject: "Resolución", score: finalWeighted.resolucion, fullMark: 5 },
      { subject: "Estilo", score: finalWeighted.estilo, fullMark: 5 }
    ];

    // Promedio general de las 3 facetas
    const avgRaw = Number(((finalRaw.novedad + finalRaw.resolucion + finalRaw.estilo) / 3).toFixed(2));
    const avgWeighted = Number(((finalWeighted.novedad + finalWeighted.resolucion + finalWeighted.estilo) / 3).toFixed(2));

    return {
      raw: finalRaw,
      weighted: finalWeighted,
      chartData,
      avgRaw,
      avgWeighted,
      totalVotes: activeEvaluations.length
    };

  }, [selectedProduct, facetas, activeEvaluations, evaluadores]);

  // Manejar selección de archivo local (desde el escritorio/ordenador)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMsg("Por favor, selecciona un archivo de imagen válido (PNG, JPG, WEBP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("La imagen no debe superar los 5 MB.");
      return;
    }

    setErrorMsg(null);
    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setFilePreview(objectUrl);
    setFormUrl(""); // Limpiar URL externa al elegir archivo local
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    if (filePreview) {
      URL.revokeObjectURL(filePreview);
      setFilePreview(null);
    }
  };

  // Subir archivo a Firebase Storage o convertir a dataURL si Storage falla
  const uploadImageFile = async (file: File, userId: string): Promise<string> => {
    try {
      const { ref, uploadBytes, getDownloadURL } = await import("firebase/storage");
      const fileExt = file.name.split('.').pop() || 'jpg';
      const storagePath = `products/${userId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const fileRef = ref(storage, storagePath);
      
      const snap = await uploadBytes(fileRef, file);
      const downloadUrl = await getDownloadURL(snap.ref);
      return downloadUrl;
    } catch (storageErr) {
      console.warn("Storage upload failed, falling back to base64 DataURL:", storageErr);
      // Fallback a Base64 comprimido para que siempre funcione aunque Storage no tenga reglas abiertas
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }
  };

  // Manejar el submit del nuevo producto
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    
    setErrorMsg(null);
    setActionLoading(true);

    try {
      // 1. Determinar URL final (archivo subido o URL manual o preset)
      let finalMediaUrl = formUrl.trim();

      if (selectedFile) {
        finalMediaUrl = await uploadImageFile(selectedFile, currentUser.uid);
      }

      if (!finalMediaUrl) {
        finalMediaUrl = "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&q=80&w=800";
      }

      // 2. Intentar por Server Action
      const res = await createProduct(
        currentUser.uid,
        formTitulo,
        formDescripcion,
        finalMediaUrl
      );

      if (res.success) {
        setShowCreateModal(false);
        setFormTitulo("");
        setFormDescripcion("");
        setFormUrl("");
        removeSelectedFile();
        if (res.productId) setSelectedProductId(res.productId);
      } else {
        // 3. Fallback directo con Firestore cliente
        const { addDoc, collection, serverTimestamp } = await import("firebase/firestore");
        const docRef = await addDoc(collection(db, "Products"), {
          creador_id: currentUser.uid,
          titulo: formTitulo,
          descripcion: formDescripcion,
          url_multimedia: finalMediaUrl,
          oculto: false,
          puntuaciones_globales: {
            novedad: 0,
            resolucion: 0,
            estilo: 0
          },
          createdAt: serverTimestamp()
        });

        setShowCreateModal(false);
        setFormTitulo("");
        setFormDescripcion("");
        setFormUrl("");
        removeSelectedFile();
        setSelectedProductId(docRef.id);
      }
    } catch (clientErr: any) {
      console.error("Error creating product (client fallback):", clientErr);
      setErrorMsg(clientErr.message || "Ocurrió un error al registrar el producto.");
    } finally {
      setActionLoading(false);
    }
  };

  // Cargar Preset
  const handlePresetSelect = (preset: typeof PRESETS[0]) => {
    setFormTitulo(preset.titulo);
    setFormDescripcion(preset.descripcion);
    setFormUrl(preset.url_multimedia);
    removeSelectedFile();
  };

  // Manejar Borrado lógico (ocultar)
  const handleDeleteProduct = async (id: string) => {
    if (!confirm("¿Estás seguro de que deseas eliminar este producto? Se mantendrá en la base de datos pero se ocultará de los evaluadores.")) return;

    setActionLoading(true);
    let success = false;
    let errorStr: string | null = null;

    try {
      const res = await hideProduct(id);
      if (res.success) {
        success = true;
      } else {
        // Fallback cliente
        const { doc, updateDoc } = await import("firebase/firestore");
        await updateDoc(doc(db, "Products", id), { oculto: true });
        success = true;
      }
    } catch (e: any) {
      console.error("Error hiding product:", e);
      try {
        const { doc, updateDoc } = await import("firebase/firestore");
        await updateDoc(doc(db, "Products", id), { oculto: true });
        success = true;
      } catch (clientErr: any) {
        errorStr = clientErr.message;
      }
    } finally {
      setActionLoading(false);
    }

    if (success) {
      setSelectedProductId(null);
    } else if (errorStr) {
      alert("Error al eliminar: " + errorStr);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-indigo-500 animate-spin mb-4" />
        <span className="text-slate-400 font-medium">Autenticando usuario...</span>
      </div>
    );
  }

  if (!currentUser) return null;

  return (
    <RoleGuard allowedRoles={["CREATIVO", "ADMIN"]}>
      <div className="min-h-screen bg-slate-950 text-slate-50 font-inter select-none relative pb-16">
      
      {/* Background Lights */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-25%] left-[-15%] w-[600px] h-[600px] rounded-full bg-indigo-600/10 blur-[130px]" />
        <div className="absolute bottom-[-15%] right-[-15%] w-[700px] h-[700px] rounded-full bg-fuchsia-600/10 blur-[150px]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 pt-8 space-y-8">
        
        {/* Header de la Aplicación */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-white/5 pb-6 gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-tr from-indigo-500 to-fuchsia-500 rounded-2xl shadow-xl shadow-indigo-500/25 border border-white/10">
              <Rocket className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-white bg-clip-text bg-gradient-to-r from-white to-slate-300">
                  Portal de Creación
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
                  CREATOR SPACE
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Administra tus prototipos y analiza los consensos libres de sesgo con el modelo CPSS.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 w-full sm:w-auto">
            <Link
              href="/ayuda"
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-sm font-semibold border border-white/10 transition-colors"
              title="Ver guía técnica y metodología"
            >
              <HelpCircle className="w-4 h-4 text-indigo-400" />
              <span>Ayuda</span>
            </Link>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-semibold transition-all shadow-lg shadow-indigo-500/30 hover:scale-[1.02]"
            >
              <Plus className="w-5 h-5" />
              <span>Someter Prototipo</span>
            </button>
            <button
              onClick={() => router.push("/")}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-sm font-semibold border border-white/10 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver a Inicio</span>
            </button>
          </div>
        </header>

        {/* Dashboard de Trabajo */}
        {loading ? (
          <div className="h-[500px] flex flex-col items-center justify-center text-slate-400 space-y-4">
            <Loader2 className="w-12 h-12 text-fuchsia-500 animate-spin" />
            <p className="animate-pulse font-medium">Sincronizando productos y votaciones...</p>
          </div>
        ) : productos.length === 0 ? (
          <div className="h-[450px] p-8 border border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center bg-white/5 backdrop-blur-sm text-center max-w-2xl mx-auto shadow-2xl">
            <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-6 shadow-lg shadow-indigo-500/10 animate-bounce">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-3">No tienes prototipos registrados</h3>
            <p className="text-slate-400 mb-8 leading-relaxed max-w-md">
              Comienza sometiendo tu primer prototipo o idea innovadora al sistema para que los evaluadores puedan calificar sus facetas y comience el proceso de recalibración científica.
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-fuchsia-500 hover:from-indigo-600 hover:to-fuchsia-600 text-white font-semibold shadow-lg shadow-indigo-500/25 transition-all hover:scale-105"
            >
              Someter Prototipo Ahora
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* PANEL IZQUIERDO: Listado de Prototipos del Creador (col-span-4) */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center justify-between px-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Tus Prototipos ({productos.length})
                </span>
                <span className="text-xs text-indigo-400 font-medium">BBDD: CreativeUP</span>
              </div>

              <div className="space-y-3 max-h-[650px] overflow-y-auto pr-1 no-scrollbar">
                {productos.map((prod) => {
                  const isSelected = prod.id === selectedProductId;
                  const totalEval = evaluaciones.filter(ev => ev.producto_id === prod.id).length;
                  const finalScore = prod.puntuaciones_globales
                    ? ((prod.puntuaciones_globales.novedad + prod.puntuaciones_globales.resolucion + prod.puntuaciones_globales.estilo) / 3).toFixed(1)
                    : "0.0";

                  return (
                    <div
                      key={prod.id}
                      onClick={() => setSelectedProductId(prod.id)}
                      className={cn(
                        "p-4 rounded-2xl cursor-pointer transition-all duration-300 relative border flex items-center justify-between group",
                        isSelected
                          ? "bg-gradient-to-r from-indigo-500/10 to-fuchsia-500/5 border-indigo-500/50 shadow-lg shadow-indigo-500/10"
                          : "bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10 shadow-sm"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-slate-900 overflow-hidden relative shrink-0 border border-white/10 shadow-inner">
                          <img 
                            src={prod.url_multimedia} 
                            alt={prod.titulo} 
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" 
                          />
                          <div className="absolute inset-0 bg-black/20" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-white group-hover:text-indigo-300 transition-colors truncate">
                            {prod.titulo}
                          </h4>
                          <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                            <span className="flex items-center gap-0.5">
                              <Fingerprint className="w-3.5 h-3.5 text-fuchsia-400" />
                              {totalEval} votos
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className={cn(
                          "px-2.5 py-1 rounded-lg text-xs font-bold border",
                          Number(finalScore) > 0 
                            ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-400"
                            : "bg-white/5 border-white/5 text-slate-500"
                        )}>
                          ★ {finalScore}
                        </div>
                        
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteProduct(prod.id);
                          }}
                          className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all opacity-0 group-hover:opacity-100"
                          title="Eliminar producto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* PANEL DERECHO: Detalle del Producto Seleccionado (col-span-8) */}
            <div className="lg:col-span-8 space-y-6">
              {selectedProduct ? (
                <div className="space-y-6 transition-all duration-300">
                  
                  {/* Ficha Principal con Imagen */}
                  <div className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md shadow-2xl relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/5 via-transparent to-transparent pointer-events-none" />
                    
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                      <div className="md:col-span-5 aspect-video md:aspect-[4/3] rounded-2xl bg-slate-900 border border-white/10 overflow-hidden relative shadow-lg shadow-black/40">
                        <img 
                          src={selectedProduct.url_multimedia} 
                          alt={selectedProduct.titulo} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <span className="absolute bottom-3 left-4 text-[10px] font-semibold text-slate-300 uppercase tracking-widest flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded-full border border-white/5">
                          <Box className="w-3 h-3 text-indigo-400" />
                          PROTOTIPO
                        </span>
                      </div>

                      <div className="md:col-span-7 space-y-4">
                        <h2 className="text-2xl font-bold text-white leading-snug group-hover:text-indigo-200 transition-colors">
                          {selectedProduct.titulo}
                        </h2>
                        <p className="text-sm text-slate-300 leading-relaxed font-light">
                          {selectedProduct.descripcion}
                        </p>
                        
                        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-400">
                          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/5">
                            <TrendingUp className="w-4 h-4 text-emerald-400" />
                            <span>Votos: <strong className="text-white">{cpssMetrics?.totalVotes || 0}</strong></span>
                          </div>
                          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/5">
                            <Gauge className="w-4 h-4 text-indigo-400" />
                            <span>Consenso CPSS: <strong className="text-white">{cpssMetrics?.avgWeighted || "0.0"} / 5</strong></span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Comparativa Consensuada vs Cruda y Escarapela Chart */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    {/* Tarjeta de Métricas Numéricas e Interpretación Pedagógica */}
                    <div className="p-6 rounded-3xl bg-slate-900/60 border border-white/10 backdrop-blur-sm space-y-6 flex flex-col justify-between">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-white/5">
                          <h3 className="font-semibold text-white text-base flex items-center gap-2">
                            <BarChart3 className="w-4 h-4 text-indigo-400" />
                            Puntuación de Criterios
                          </h3>
                          <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                            Calibración Activa
                          </span>
                        </div>

                        {cpssMetrics?.totalVotes === 0 ? (
                          <div className="py-8 text-center text-slate-500 text-sm">
                            Este producto aún no cuenta con evaluaciones para calcular comparativas.
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {[
                              { label: "Novedad", raw: cpssMetrics?.raw.novedad, weight: cpssMetrics?.weighted.novedad, color: "bg-indigo-500" },
                              { label: "Resolución", raw: cpssMetrics?.raw.resolucion, weight: cpssMetrics?.weighted.resolucion, color: "bg-fuchsia-500" },
                              { label: "Estilo", raw: cpssMetrics?.raw.estilo, weight: cpssMetrics?.weighted.estilo, color: "bg-emerald-500" }
                            ].map((criterion) => {
                              const diff = Number(((criterion.weight || 0) - (criterion.raw || 0)).toFixed(2));
                              const isPositive = diff >= 0;

                              return (
                                <div key={criterion.label} className="space-y-1.5 p-3 rounded-xl bg-white/5 border border-white/5">
                                  <div className="flex justify-between items-center text-xs">
                                    <span className="font-medium text-slate-300">{criterion.label}</span>
                                    <div className="flex items-center gap-3">
                                      <span className="text-slate-500">Crudo: {criterion.raw}</span>
                                      <span className="text-indigo-400 font-bold">Consenso: {criterion.weight}</span>
                                    </div>
                                  </div>
                                  {/* Progress bar visual comparison */}
                                  <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden relative">
                                    <div 
                                      className={cn("h-full rounded-full opacity-30 absolute top-0 left-0 transition-all duration-1000", criterion.color)}
                                      style={{ width: `${((criterion.raw || 0) / 5) * 100}%` }}
                                    />
                                    <div 
                                      className={cn("h-full rounded-full absolute top-0 left-0 transition-all duration-1000", criterion.color)}
                                      style={{ width: `${((criterion.weight || 0) / 5) * 100}%` }}
                                    />
                                  </div>
                                  <div className="flex justify-between items-center text-[10px] text-slate-500">
                                    <span>Escala 1 - 5</span>
                                    <span className={cn(
                                      "font-medium",
                                      diff === 0 ? "text-slate-500" : isPositive ? "text-emerald-400" : "text-rose-400"
                                    )}>
                                      {diff === 0 ? "Sin cambio" : `${isPositive ? "+" : ""}${diff} por calibración`}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Explicación del Algoritmo */}
                      <div className="p-4 rounded-2xl bg-indigo-950/20 border border-indigo-500/10 flex items-start gap-3 mt-4">
                        <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                        <div className="text-[11px] text-slate-400 leading-relaxed font-light">
                          <strong className="text-indigo-300 font-medium">¿Cómo funciona la calibración CPSS?</strong> El Consenso Ponderado no es un promedio simple. Da más peso a los evaluadores consistentes y penaliza a aquellos con sesgo excesivo o volatilidad alta. Si la puntuación aumenta, significa que los expertos más consistentes calificaron mejor tu producto.
                        </div>
                      </div>
                    </div>

                    {/* Escarapela Visualizer (Gráfico de Radar) */}
                    <div className="p-6 rounded-3xl bg-slate-900/60 border border-white/10 backdrop-blur-sm relative overflow-hidden flex flex-col items-center justify-center">
                      <h3 className="font-semibold text-white text-sm text-center mb-2 self-start px-2 flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-fuchsia-400" />
                        Escarapela CPSS
                      </h3>
                      
                      {cpssMetrics?.totalVotes === 0 ? (
                        <div className="h-[300px] flex flex-col items-center justify-center text-slate-500 text-sm">
                          Esperando votaciones de evaluadores...
                        </div>
                      ) : (
                        <div className="w-full h-[320px] flex items-center justify-center">
                          <EscarapelaChart data={cpssMetrics?.chartData} className="bg-transparent border-none shadow-none p-0 h-full w-full" />
                        </div>
                      )}
                    </div>

                  </div>

                </div>
              ) : (
                <div className="h-[400px] flex flex-col items-center justify-center text-slate-500 text-center">
                  <Box className="w-12 h-12 mb-3 opacity-20" />
                  <p>Selecciona un producto para cargar los análisis de la base de datos.</p>
                </div>
              )}
            </div>

          </div>
        )}

      </div>

      {/* MODAL DE REGISTRO / SOMETER PRODUCTO NUEVO (Glassmorphic) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-2xl bg-slate-900/90 border border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto no-scrollbar">
            
            {/* Botón cerrar */}
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/30 rounded-xl text-indigo-400">
                <Rocket className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Someter Nuevo Prototipo</h3>
                <p className="text-xs text-slate-400 mt-1">Llene los detalles de su invento para iniciar la evaluación consensual.</p>
              </div>
            </div>

            {errorMsg && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-2xl flex items-center gap-3">
                <Info className="w-5 h-5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* SECCIÓN PRESETS */}
            <div className="mb-6">
              <span className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3 ml-1">
                ¿Quieres usar un prototipo pre-cargado de prueba?
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handlePresetSelect(preset)}
                    className="p-3 text-left rounded-xl bg-white/5 border border-white/5 hover:border-indigo-500/40 hover:bg-indigo-500/5 transition-all flex items-center justify-between group"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-slate-200 truncate group-hover:text-indigo-300 transition-colors">
                        {preset.titulo}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate mt-0.5 leading-normal">
                        {preset.descripcion}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 shrink-0 ml-2" />
                  </button>
                ))}
              </div>
            </div>

            <div className="h-px bg-white/5 my-6" />

            <form onSubmit={handleCreateSubmit} className="space-y-5">
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest ml-1">
                    Título del Invento
                  </label>
                  <input
                    type="text"
                    required
                    value={formTitulo}
                    onChange={e => setFormTitulo(e.target.value)}
                    className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all placeholder:text-slate-600"
                    placeholder="Ej. Purificador Biodinámico Delta"
                  />
                </div>
                
                {/* Selector de Imagen: Subir desde Escritorio o Pegar URL */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between ml-1">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                      Imagen del Prototipo
                    </label>
                    <span className="text-[11px] text-indigo-400">Desde tu ordenador o por URL</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Opción 1: Subir desde Escritorio / Archivo Local */}
                    <div className="relative border-2 border-dashed border-white/10 hover:border-indigo-500/50 bg-white/5 hover:bg-white/[0.07] transition-all rounded-2xl p-4 flex flex-col items-center justify-center text-center group cursor-pointer min-h-[120px]">
                      {filePreview ? (
                        <div className="relative w-full h-full flex flex-col items-center justify-center">
                          <img 
                            src={filePreview} 
                            alt="Previsualización" 
                            className="h-20 w-auto object-cover rounded-lg border border-white/20 shadow-md mb-2"
                          />
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-200 font-medium truncate max-w-[180px]">
                              {selectedFile?.name}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeSelectedFile();
                              }}
                              className="p-1 rounded-full bg-rose-500/20 text-rose-300 hover:bg-rose-500/40 transition-colors"
                              title="Quitar archivo"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                          />
                          <div className="p-2.5 rounded-full bg-indigo-500/10 text-indigo-400 mb-2 group-hover:scale-110 transition-transform">
                            <UploadCloud className="w-5 h-5" />
                          </div>
                          <p className="text-xs font-semibold text-white">Subir desde tu ordenador</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">PNG, JPG o WEBP (máx. 5MB)</p>
                        </>
                      )}
                    </div>

                    {/* Opción 2: URL de imagen online */}
                    <div className="flex flex-col justify-center space-y-2 p-3 bg-white/5 border border-white/5 rounded-2xl">
                      <div className="flex items-center gap-2 text-xs text-slate-300 font-medium">
                        <ImageIcon className="w-4 h-4 text-indigo-400" />
                        <span>O escribe una URL directa:</span>
                      </div>
                      <input
                        type="url"
                        value={formUrl}
                        onChange={e => {
                          setFormUrl(e.target.value);
                          if (e.target.value) removeSelectedFile();
                        }}
                        className="w-full bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all placeholder:text-slate-600"
                        placeholder="https://images.unsplash.com/..."
                      />
                      {formUrl && (
                        <div className="relative h-14 w-full rounded-lg overflow-hidden border border-white/10 mt-1">
                          <img 
                            src={formUrl} 
                            alt="Preview URL" 
                            className="w-full h-full object-cover"
                            onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest ml-1">
                  Descripción Técnica e Innovación
                </label>
                <textarea
                  required
                  rows={4}
                  value={formDescripcion}
                  onChange={e => setFormDescripcion(e.target.value)}
                  className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all placeholder:text-slate-600 resize-none leading-relaxed"
                  placeholder="Detalla cómo funciona tu producto, qué problema resuelve de forma útil, su aspecto visual y por qué es original y único..."
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-indigo-500 to-fuchsia-500 hover:from-indigo-600 hover:to-fuchsia-600 text-white font-semibold text-sm transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {actionLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Check className="w-5 h-5" />
                  )}
                  <span>Guardar Producto</span>
                </button>
                
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => setShowCreateModal(false)}
                  className="px-6 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white font-semibold text-sm border border-white/10 transition-colors disabled:opacity-50"
                >
                  Cancelar
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
    </RoleGuard>
  );
}
