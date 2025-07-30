import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics } from 'firebase/analytics';

// Your Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'default-api-key',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'default-auth-domain',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'default-project-id',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'default-storage-bucket',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || 'default-sender-id',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || 'default-app-id',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'default-measurement-id'
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);

// Only initialize analytics if measurementId is provided
let analytics;
try {
  if (firebaseConfig.measurementId && firebaseConfig.measurementId !== 'default-measurement-id') {
    analytics = getAnalytics(app);
  }
} catch (error) {
  console.warn('Analytics initialization failed:', error);
}

export { analytics };

export default app; 