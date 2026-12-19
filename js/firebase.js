// XENTRO Firebase configuration
// Uses the Nottin Xentro web app registered in Firebase.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyANWmZLRzgQPy5NinFIz3M1OxR3uZwP9Ps",
  authDomain: "xentro-5f277.firebaseapp.com",
  projectId: "xentro-5f277",
  storageBucket: "xentro-5f277.firebasestorage.app",
  messagingSenderId: "446277474278",
  appId: "1:446277474278:web:060558a615ecd956d02827"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
