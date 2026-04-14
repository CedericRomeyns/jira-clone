import { getApps, initializeApp } from "firebase/app";
import type { FirebaseApp, FirebaseOptions } from "firebase/app";
import type { Analytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? null,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? null,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? null,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? null,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? null,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? null,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID ?? null,
};

let app: FirebaseApp | null = null;

const hasRequired = !!(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  firebaseConfig.appId
);

if (hasRequired) {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig as FirebaseOptions);
} else {
  const missing = Object.entries(firebaseConfig).filter(([, v]) => !v).map(([k]) => k);
  const mask = (val: string | null) => {
    if (!val) return null;
    if (val.length <= 8) return "****";
    return `${val.slice(0, 4)}...${val.slice(-4)}`;
  };

  const summary = {
    apiKey: mask(firebaseConfig.apiKey),
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId,
    appId: mask(firebaseConfig.appId),
  };

  console.warn("Firebase not initialized — missing keys:", missing, "summary:", summary);
}

export function getFirebaseDiagnostics() {
  const missing = Object.entries(firebaseConfig).filter(([, v]) => !v).map(([k]) => k);
  const isInitialized = !!app;
  return {
    missing,
    isInitialized,
    summary: {
      apiKey: firebaseConfig.apiKey ? `${firebaseConfig.apiKey.slice(0, 4)}...${firebaseConfig.apiKey.slice(-4)}` : null,
      projectId: firebaseConfig.projectId,
      authDomain: firebaseConfig.authDomain,
      appId: firebaseConfig.appId ? `${firebaseConfig.appId.slice(0, 4)}...${firebaseConfig.appId.slice(-4)}` : null,
    },
  };
}

export const auth = app ? getAuth(app) : undefined;
export const db = app ? getFirestore(app) : undefined;

let analyticsInstance: Analytics | null = null;

export async function getFirebaseAnalytics() {
  if (analyticsInstance || typeof window === "undefined") {
    return analyticsInstance;
  }

  if (!app) {
    return null;
  }

  const { getAnalytics, isSupported } = await import("firebase/analytics");
  const supported = await isSupported();
  if (!supported) {
    return null;
  }

  analyticsInstance = getAnalytics(app);
  return analyticsInstance;
}
