import { initializeApp, getApps, getApp } from "firebase/app";
import {
  initializeAuth,
  getAuth,
  // @ts-ignore
  getReactNativePersistence,
  Auth
} from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyA6v5cA4abpppSkqXn-ks-TVHw4o5tGXCA",
  authDomain: "login-auth-d773b.firebaseapp.com",
  projectId: "login-auth-d773b",
  storageBucket: "login-auth-d773b.firebasestorage.app",
  messagingSenderId: "944995427804",
  appId: "1:944995427804:web:c315c0bb91b5a78ccd1b19"
};

// Initialize Firebase App safely
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth specifically for React Native with persistence
// Using a try-catch to avoid "already-initialized" errors during hot reloads
let auth: Auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage)
  });
} catch (e) {
  auth = getAuth(app);
}

// Initialize Firestore
const db: Firestore = getFirestore(app);

export { auth, db };
