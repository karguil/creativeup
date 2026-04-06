import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCDnC0KSCBVgQPCQNGyZ1ueD3wPULjTq6g",
  authDomain: "creativeup-914b8.firebaseapp.com",
  projectId: "creativeup-914b8",
  storageBucket: "creativeup-914b8.firebasestorage.app",
  messagingSenderId: "139486208384",
  appId: "1:139486208384:web:0d6a234e8a3c303bb0e165",
  measurementId: "G-9PCBXGPGYY"
};

// Initialize Firebase only once
export const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Manejo seguro de analytics para SSR en Next.js
export const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;

// The user's (Carlos) Firestore database name is 'karguil', not the default.
export const db = getFirestore(app, "karguil");
export const auth = getAuth(app);
export const storage = getStorage(app);
