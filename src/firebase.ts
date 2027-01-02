import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

const useEmulator = import.meta.env.VITE_USE_FIRESTORE_EMULATOR === "true";
const globalForEmulator = globalThis as typeof globalThis & {
  __firestoreEmulatorConnected?: boolean;
};

if (useEmulator && !globalForEmulator.__firestoreEmulatorConnected) {
  const host = import.meta.env.VITE_FIRESTORE_EMULATOR_HOST || "127.0.0.1";
  const port = Number(import.meta.env.VITE_FIRESTORE_EMULATOR_PORT || "8080");
  connectFirestoreEmulator(db, host, port);
  globalForEmulator.__firestoreEmulatorConnected = true;
}