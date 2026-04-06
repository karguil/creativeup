"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, addDoc, deleteDoc, doc, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Facet, Dimension } from "@/types/database";
import { Plus, Trash2, Tag, Info } from "lucide-react";

export default function FacetasAdmin() {
  const [facetas, setFacetas] = useState<Facet[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newDim, setNewDim] = useState<Dimension>("Novedad");

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "Facets"), (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as Facet));
      setFacetas(data);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDesc.trim()) return;

    await addDoc(collection(db, "Facets"), {
      nombre: newTitle,
      dimension: newDim,
      descripcion: newDesc,
      createdAt: Timestamp.now()
    });

    setNewTitle("");
    setNewDesc("");
  };

  const handleDelete = async (id: string) => {
    if(confirm("¿Seguro que deseas eliminar esta faceta?")) {
      await deleteDoc(doc(db, "Facets", id));
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        <header>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-fuchsia-400">
            Gestor de Facetas
          </h1>
          <p className="text-slate-400 mt-2">
            Administra los criterios de evaluación (Novedad, Resolución, Estilo) que usarán los evaluadores para medir los productos en los estudios.
          </p>
        </header>

        {/* Add Form */}
        <section className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
          <h2 className="text-lg font-semibold mb-4 text-white">Añadir Nueva Faceta</h2>
          <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Nombre de la Faceta</label>
              <input 
                type="text" 
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-indigo-500 transition-colors"
                placeholder="Ej. Originalidad temática..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-slate-400">Dimensión</label>
              <select 
                value={newDim}
                onChange={e => setNewDim(e.target.value as Dimension)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-indigo-500 transition-colors"
              >
                <option value="Novedad">Novedad</option>
                <option value="Resolucion">Resolución</option>
                <option value="Estilo">Estilo</option>
              </select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm text-slate-400">Descripción detallada</label>
              <textarea 
                value={newDesc}
                onChange={e => setNewDesc(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-indigo-500 transition-colors"
                placeholder="Explica qué debe entender el evaluador por esta faceta..."
                rows={3}
              />
            </div>
            <div className="md:col-span-2 flex justify-end mt-2">
              <button 
                type="submit"
                className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                Guardar Faceta
              </button>
            </div>
          </form>
        </section>

        {/* List */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-white">Facetas Registradas</h2>
          {loading ? (
            <div className="text-slate-400">Cargando facetas desde Firebase...</div>
          ) : facetas.length === 0 ? (
            <div className="text-slate-500 bg-slate-900/50 p-6 rounded-xl border border-slate-800 text-center">
              No hay facetas creadas todavía. Añade la primera arriba.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {facetas.map(f => (
                <div key={f.id} className="group bg-white/5 border border-white/10 rounded-xl p-5 hover:border-indigo-500/50 transition-all relative">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-lg text-white">{f.nombre}</h3>
                    <button 
                      onClick={() => handleDelete(f.id)}
                      className="text-slate-500 hover:text-red-400 p-1 rounded-md transition-colors opacity-0 group-hover:opacity-100"
                      title="Eliminar faceta"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="inline-flex items-center gap-1 text-xs font-medium bg-slate-800 text-indigo-300 px-2.5 py-0.5 rounded-full border border-indigo-500/20">
                      <Tag className="w-3 h-3" />
                      {f.dimension}
                    </span>
                  </div>
                  <p className="text-sm text-slate-400 flex items-start gap-2">
                    <Info className="w-4 h-4 mt-0.5 shrink-0 text-slate-500" />
                    {f.descripcion}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </div>
  );
}
