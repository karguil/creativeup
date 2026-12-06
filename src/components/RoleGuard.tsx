"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { isSuperAdminEmail } from "@/lib/utils";
import { Role } from "@/types/database";
import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: Role[];
  fallbackUrl?: string;
}

export function RoleGuard({ 
  children, 
  allowedRoles, 
  fallbackUrl 
}: RoleGuardProps) {
  const { currentUser, userProfile, loading } = useAuth();
  const router = useRouter();
  const [tookTooLong, setTookTooLong] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setTookTooLong(true);
    }, 4000);
    return () => clearTimeout(timer);
  }, []);

  const isSuperAdmin = 
    userProfile?.role === "ADMIN" || 
    isSuperAdminEmail(currentUser?.email);

  useEffect(() => {
    if (loading) return;

    // Si no está autenticado, redirigir al login
    if (!currentUser) {
      router.replace("/login");
      return;
    }

    // El Administrador Principal tiene acceso a TODO el sistema
    if (isSuperAdmin) {
      return;
    }

    // Si tiene perfil y su rol no está autorizado para esta vista, redirigir suavemente
    if (userProfile && !allowedRoles.includes(userProfile.role)) {
      if (fallbackUrl) {
        router.replace(fallbackUrl);
      }
    }
  }, [currentUser, userProfile, loading, allowedRoles, fallbackUrl, router, isSuperAdmin]);

  // Pantalla de carga suave mientras valida los roles
  if (loading || !currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-10 h-10 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4" />
        <span className="text-slate-400 text-sm font-medium mb-4">Verificando credenciales...</span>
        {tookTooLong && (
          <Link
            href="/login"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-white/10 hover:bg-white/15 text-white transition-all border border-white/10"
          >
            Ir a Iniciar Sesión
          </Link>
        )}
      </div>
    );
  }

  // El ADMIN principal nunca es bloqueado
  if (isSuperAdmin) {
    return <>{children}</>;
  }

  // Si aún no cargó el perfil o el rol no coincide
  if (!userProfile || !allowedRoles.includes(userProfile.role)) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-2xl mb-4">
          <ShieldAlert className="w-8 h-8 text-rose-400" />
        </div>
        <h3 className="text-xl font-bold text-white mb-2">Acceso Restringido</h3>
        <p className="text-slate-400 text-sm max-w-sm mb-6">
          Tu cuenta actual ({userProfile?.email || currentUser.email}) tiene rol{" "}
          <strong className="text-indigo-400">{userProfile?.role || "EVALUADOR"}</strong> y no tiene permisos para esta sección.
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link
            href="/"
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/10 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Inicio
          </Link>
          <Link
            href="/login"
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white shadow-lg shadow-indigo-500/20 transition-all"
          >
            Cambiar de Cuenta
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
