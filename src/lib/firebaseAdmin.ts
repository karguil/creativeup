import { initializeApp, getApps, getApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import * as fs from 'fs';
import path from 'path';

// Prevenir múltiples inicializaciones durante hot-reload en Next.js
if (!getApps().length) {
  const serviceAccountPath = process.env.FIREBASE_ADMIN_SDK_CONFIG_PATH;
  let initializedWithFile = false;

  if (serviceAccountPath) {
    try {
      const fullPath = path.isAbsolute(serviceAccountPath)
        ? serviceAccountPath
        : path.resolve(process.cwd(), serviceAccountPath);

      if (fs.existsSync(fullPath)) {
        const serviceAccount = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
        initializeApp({
          credential: cert(serviceAccount),
        });
        console.log("Firebase Admin initialized using FIREBASE_ADMIN_SDK_CONFIG_PATH");
        initializedWithFile = true;
      }
    } catch (error) {
      console.error("Failed to load Firebase service account from path:", error);
    }
  }

  if (!initializedWithFile && process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    // Fallback para despliegues Serverless / Vercel
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
    });
    console.log("Firebase Admin initialized using explicit ENVs");
  } else if (!initializedWithFile) {
    console.warn("No specific Firebase Admin credentials found. Attempting default initialization...");
    try {
      initializeApp({
        projectId: process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      });
    } catch (error) {
      console.error("Failed to initialize Firebase Admin:", error);
    }
  }
}

const adminApp = getApp();
export const adminDb = getFirestore(adminApp);
export const adminAuth = getAuth(adminApp);

