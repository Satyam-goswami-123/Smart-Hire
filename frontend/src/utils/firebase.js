import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

// Firebase Web SDK configuration (client-side public identifiers; secured via Firebase Authorized Domains & Rules)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDtDTl-KFccpD7bxQRed3MC-w7oFb_sbHE',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'smart-hire-ai-d9ac0.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'smart-hire-ai-d9ac0',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'smart-hire-ai-d9ac0.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '113150197130',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:113150197130:web:045681fbdbe1d8771d1c73',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-C55BD7WH1M',
};

const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId
);

let app = null;
let auth = null;
let analytics = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);

  // Initialize Analytics safely in supported browser environments only
  isSupported()
    .then((supported) => {
      if (supported && firebaseConfig.measurementId) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {});
}

export const googleProvider = new GoogleAuthProvider();

export { app, auth, analytics, isFirebaseConfigured };
