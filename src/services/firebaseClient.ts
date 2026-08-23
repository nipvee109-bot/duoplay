import { initializeApp, getApps, getApp } from 'firebase/app';
import { getDatabase, ref, set, get, update, onValue, off, remove, Database } from 'firebase/database';

export function cleanFirebasePayload<T>(obj: T): T {
  if (obj === undefined) return null as any;
  if (obj === null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map(cleanFirebasePayload) as any;
  }
  const clean: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      clean[k] = cleanFirebasePayload(v);
    }
  }
  return clean as any;
}

const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyB1oVwCAR-F4J6cBZjdUXzPH-hwhE9Z_vA',
  authDomain: 'time-banana.firebaseapp.com',
  databaseURL: 'https://time-banana-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'time-banana',
  storageBucket: 'time-banana.firebasestorage.app',
  messagingSenderId: '82280072435',
  appId: '1:82280072435:web:5d4d8bcd10be39c65b2386',
};

export function getSharedFirebase() {
  try {
    const apiKey = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_API_KEY) ||
      (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_API_KEY) || DEFAULT_FIREBASE_CONFIG.apiKey;
    const databaseURL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_DATABASE_URL) ||
      (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_DATABASE_URL) || DEFAULT_FIREBASE_CONFIG.databaseURL;
    const authDomain = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN) ||
      (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_AUTH_DOMAIN) || DEFAULT_FIREBASE_CONFIG.authDomain;
    const projectId = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_PROJECT_ID) ||
      (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_PROJECT_ID) || DEFAULT_FIREBASE_CONFIG.projectId;
    const storageBucket = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET) ||
      (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_STORAGE_BUCKET) || DEFAULT_FIREBASE_CONFIG.storageBucket;
    const messagingSenderId = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_MESSAGING_SENDER_ID) ||
      (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_MESSAGING_SENDER_ID) || DEFAULT_FIREBASE_CONFIG.messagingSenderId;
    const appId = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_APP_ID) ||
      (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_APP_ID) || DEFAULT_FIREBASE_CONFIG.appId;

    if (!apiKey) return null;

    const app = getApps().length > 0 ? getApp() : initializeApp({
      apiKey,
      authDomain,
      databaseURL,
      projectId,
      storageBucket,
      messagingSenderId,
      appId,
    });

    const db = databaseURL ? getDatabase(app, databaseURL) : getDatabase(app);
    return { db, ref, set, get, update, onValue, off, remove };
  } catch (err) {
    console.warn('[FIREBASE_CLIENT] Init warning:', err);
    return null;
  }
}

export function getFirebaseConfigMetadata() {
  const apiKey = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_API_KEY) ||
    (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_API_KEY) || DEFAULT_FIREBASE_CONFIG.apiKey;
  const databaseURL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_DATABASE_URL) ||
    (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_DATABASE_URL) || DEFAULT_FIREBASE_CONFIG.databaseURL;
  const projectId = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_PROJECT_ID) ||
    (typeof process !== 'undefined' && process.env?.VITE_FIREBASE_PROJECT_ID) || DEFAULT_FIREBASE_CONFIG.projectId;

  return {
    initialized: Boolean(apiKey),
    projectId,
    databaseURL,
    appName: getApps().length > 0 ? getApps()[0].name : '[DEFAULT]',
  };
}
