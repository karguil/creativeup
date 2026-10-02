"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { UserProfile } from "@/types/database";

interface AuthContextType {
  currentUser: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  currentUser: null,
  userProfile: null,
  loading: true,
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);

      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      if (user) {
        // Suscribirse al documento de perfil del usuario en tiempo real
        const docRef = doc(db, "Users", user.uid);
        unsubscribeProfile = onSnapshot(docRef, async (docSnap) => {
          if (docSnap.exists()) {
            setUserProfile(docSnap.data() as UserProfile);
            setLoading(false);
          } else {
            // Si el usuario existe en Auth pero no en Firestore, auto-crear perfil base
            try {
              const defaultProfile: any = {
                id: user.uid,
                role: "EVALUADOR",
                email: user.email || "",
                nombre: user.displayName || user.email?.split("@")[0] || "Usuario",
                evaluator_level: 1,
                createdAt: new Date(),
              };
              const { setDoc } = await import("firebase/firestore");
              await setDoc(docRef, defaultProfile, { merge: true });
              setUserProfile(defaultProfile);
            } catch (err) {
              console.error("No se pudo auto-crear el perfil del usuario:", err);
              // Asignar un perfil de fallback en memoria para no congelar la UI
              setUserProfile({
                id: user.uid,
                role: "EVALUADOR",
                email: user.email || "",
                nombre: user.displayName || user.email?.split("@")[0] || "Usuario",
                evaluator_level: 1,
              } as UserProfile);
            } finally {
              setLoading(false);
            }
          }
        }, (error) => {
          console.error("Firebase AuthContext Profile Subscription Error:", error);
          // Asignar fallback en memoria si Firestore bloquea por reglas de seguridad
          setUserProfile({
            id: user.uid,
            role: "EVALUADOR",
            email: user.email || "",
            nombre: user.displayName || user.email?.split("@")[0] || "Usuario",
            evaluator_level: 1,
          } as UserProfile);
          setLoading(false);
        });
      } else {
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) {
        unsubscribeProfile();
      }
    };
  }, []);

  return (
    <AuthContext.Provider value={{ currentUser, userProfile, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
