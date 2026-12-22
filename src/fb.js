// Firebase set-up shared by the hub pages and the sync script on every course site.
import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, sendPasswordResetEmail, updateProfile, connectAuthEmulator,
} from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, serverTimestamp, connectFirestoreEmulator } from 'firebase/firestore/lite';
import { firebaseConfig } from './config.js';

const app = initializeApp(__EMU__ ? { apiKey: 'demo-key', authDomain: 'demo-nlm.firebaseapp.com', projectId: 'demo-nlm', appId: 'demo' } : firebaseConfig);
export const auth = getAuth(app);
const db = getFirestore(app);
if (__EMU__) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

// Resolves once Firebase knows whether someone is signed in on this browser.
export const ready = () => new Promise((res) => { const stop = onAuthStateChanged(auth, (u) => { stop(); res(u); }); });
export const onUser = (fn) => onAuthStateChanged(auth, fn);

export async function loadDoc(uid) {
  const s = await getDoc(doc(db, 'users', uid));
  return s.exists() ? s.data() : null;
}
export async function saveDoc(uid, data) {
  await setDoc(doc(db, 'users', uid), { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

export async function signUp(name, email, password) {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  if (name) await updateProfile(user, { displayName: name });
  return user;
}
export const logIn = (email, password) => signInWithEmailAndPassword(auth, email, password).then((r) => r.user);
export const logOut = () => signOut(auth);
export const resetPassword = (email) => sendPasswordResetEmail(auth, email);

// Plain-language messages for the errors learners are likely to meet.
export function friendly(err) {
  const c = (err && err.code) || '';
  const m = {
    'auth/email-already-in-use': 'There is already an account with this email. Try logging in instead.',
    'auth/invalid-email': 'That email address doesn\'t look right.',
    'auth/weak-password': 'Please choose a password of at least 6 characters.',
    'auth/missing-password': 'Please enter your password.',
    'auth/invalid-credential': 'The email or password is wrong.',
    'auth/wrong-password': 'The email or password is wrong.',
    'auth/user-not-found': 'There is no account with this email.',
    'auth/too-many-requests': 'Too many tries. Please wait a few minutes and try again.',
    'auth/network-request-failed': 'Can\'t reach the server. Check your internet connection.',
    'auth/operation-not-allowed': 'Sign-up is switched off for now.',
  };
  return m[c] || 'Something went wrong. Please try again.';
}
