"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Role } from "@/types/database";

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

  useEffect(() => {
    if (loading) return;

    // Si no está autenticado, redirigir al login
    if (!currentUser) {
      router.replace("/login");
      return;
    }

    // Si tiene perfil y su rol no está autorizado para esta vista, redirigir suavemente
    if (userProfile && !allowedRoles.includes(userProfile.role)) {
      if (fallbackUrl) {
        router.replace(fallbackUrl);
      } else {
        // Redirección inteligente al área asignada al usuario
        switch (userProfile.role) {
          case "ADMIN":
            router.replace("/admin");
            break;
          case "CREATIVO":
            router.replace("/creativo/producto");
            break;
          case "EVALUADOR":
            router.replace("/evaluador");
            break;
          default:
            router.replace("/");
            break;
        }
      }
    }
  }, [currentUser, userProfile, loading, allowedRoles, fallbackUrl, router]);

  // Pantalla de carga suave mientras valida los roles
  if (loading || !currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4" />
        <span className="text-slate-500 text-sm font-medium">Verificando credenciales...</span>
      </div>
    );
  }

  // Si aún no cargó el perfil o el rol no coincide, mantener la pantalla neutra para evitar pantallazo de error
  if (!userProfile || !allowedRoles.includes(userProfile.role)) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center">
        <div className="w-8 h-8 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4" />
        <span className="text-slate-500 text-sm font-medium">Redirigiendo a tu espacio de trabajo...</span>
      </div>
    );
  }

  return <>{children}</>;
}
