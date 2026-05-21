import * as admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import * as fs from 'fs';
import path from 'path';

// Protect from multiple initializations during hot-reload in development
if (!admin.apps.length) {
  // Use relative or absolute path from the environment variable (as configured in .env.local)
  const serviceAccountPath = process.env.FIREBASE_ADMIN_SDK_CONFIG_PATH;
  let initializedWithFile = false;

  if (serviceAccountPath) {
    try {
      // Dynamic read to avoid Webpack/Turbopack trying to bundle everything in ../../
      const fullPath = path.resolve(process.cwd(), serviceAccountPath);
      if (fs.existsSync(fullPath)) {
        const serviceAccount = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
        });
        console.log("Firebase Admin initialized using FIREBASE_ADMIN_SDK_CONFIG_PATH");
        initializedWithFile = true;
      }
    } catch (error) {
      console.error("Failed to load Firebase service account from path:", error);
    }
  }

  if (!initializedWithFile && process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    // Fallback for Vercel / serverless deployments
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // Replace escaped newlines with actual newlines
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
    });
    console.log("Firebase Admin initialized using explicit ENVs");
  } else if (!initializedWithFile) {
    // Attempt default initialization (might work in GCP/Firebase Functions but warns otherwise)
    console.warn("No specific Firebase Admin config found. Attempting default initialization...");
    try {
      admin.initializeApp();
    } catch (error) {
      console.error("Failed to initialize Firebase Admin:", error);
    }
  }
}

export const adminDb = getFirestore("karguil");
export const adminAuth = admin.auth();

