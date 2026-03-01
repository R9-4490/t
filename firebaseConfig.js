// Import Firebase SDK
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB7WyzXbPWTZubxHE9M_qkkEf-O-GanEck",
  authDomain: "kimo-6b319.firebaseapp.com",
  projectId: "kimo-6b319",
  storageBucket: "kimo-6b319.appspot.com",
  messagingSenderId: "461250933233",
  appId: "1:461250933233:web:ac12ffb3ab0ae2ceac5450",
  measurementId: "G-2PLQC35SCW"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Initialize Firebase services
export const auth = getAuth(app);         // Authentication
export const db = getFirestore(app);      // Firestore database
export const storage = getStorage(app);   // Storage for images/audio

// Admin email – أدخل هنا البريد الإلكتروني للأدمن
export const adminEmail = "k81269962@gmail.com";