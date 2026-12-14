// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-analytics.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  signInWithPopup,
  GoogleAuthProvider,
  FacebookAuthProvider,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  doc,
  updateDoc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBVfMQ5gw7qHJGbB_AmmKOL3VqLlfNfDrE",
  authDomain: "kedi-pharmacy.firebaseapp.com",
  projectId: "kedi-pharmacy",
  storageBucket: "kedi-pharmacy.firebasestorage.app",
  messagingSenderId: "113444919872",
  appId: "1:113444919872:web:3d25cd7341902d6f0ddda5",
  measurementId: "G-CJM97JTG3B"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
let analytics = null;
try {
  analytics = getAnalytics(app);
} catch (err) {
  console.warn("Firebase Analytics unavailable in this environment:", err?.message || err);
}
const auth = getAuth(app);
const db = getFirestore(app);

// Expose globally for HTML scripts
window.AuraFirebase = {
  app,
  analytics,
  auth,
  db,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  doc,
  updateDoc,
  onSnapshot,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  signInWithPopup,
  GoogleAuthProvider,
  FacebookAuthProvider,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail
};

// Active Authentication State Synchronization Listener
onAuthStateChanged(auth, (user) => {
  if (user) {
    let existing = null;
    try {
      existing = JSON.parse(localStorage.getItem('kedi_user_session') || 'null');
    } catch (_) {}

    const userData = {
      id: user.uid,
      name: user.displayName || existing?.name || user.email.split('@')[0].replace(/[._-]+/g, ' '),
      displayName: existing?.displayName || user.displayName || '',
      email: String(user.email || '').trim().toLowerCase(),
      phone: existing?.phone || user.phoneNumber || '',
      picture: user.photoURL || existing?.picture || '',
      role: existing?.role || 'member',
      authProvider: 'firebase'
    };

    localStorage.setItem('kedi_user', JSON.stringify(userData));
    localStorage.setItem('aura_user', JSON.stringify(userData));
    localStorage.setItem('kedi_user_session', JSON.stringify(userData));
    localStorage.setItem('kedi_token', 'firebase-token');
    if (window.AuraAuth?.checkAuthState) window.AuraAuth.checkAuthState();
    window.dispatchEvent(new CustomEvent('auraAuthChanged', { detail: { user: userData } }));
  } else {
    // Only clear sessions that originated from Firebase; preserve local/offline/mock sessions
    const token = localStorage.getItem('kedi_token') || '';
    let existing = null;
    try {
      existing = JSON.parse(localStorage.getItem('kedi_user_session') || 'null');
    } catch (_) {}

    const isLocalOrMock =
      token.startsWith('local-') ||
      token.startsWith('mock-') ||
      existing?.authProvider === 'local' ||
      String(existing?.id || '').startsWith('local-');

    if (!isLocalOrMock && (token === 'firebase-token' || existing?.authProvider === 'firebase')) {
      localStorage.removeItem('kedi_user');
      localStorage.removeItem('aura_user');
      localStorage.removeItem('kedi_user_session');
      localStorage.removeItem('kedi_token');
      if (window.AuraAuth?.checkAuthState) window.AuraAuth.checkAuthState();
      window.dispatchEvent(new CustomEvent('auraAuthChanged', { detail: { user: null } }));
    }
  }
});
