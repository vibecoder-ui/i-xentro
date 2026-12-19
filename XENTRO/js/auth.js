import { auth, db } from "./firebase.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile, RecaptchaVerifier, linkWithPhoneNumber } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
let recaptcha = null, confirmation = null;
export async function register(email, password, displayName, phoneNumber) {
  const cleanName = displayName.trim();
  const cleanPhone = phoneNumber.trim().replace(/[\s()-]/g, "");
  if (!/^\+[1-9]\d{7,14}$/.test(cleanPhone)) throw new Error("Enter a valid phone number with country code, e.g. +2348012345678.");
  const credential = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  await updateProfile(credential.user, { displayName: cleanName });
  await setDoc(doc(db, "users", credential.user.uid), { uid: credential.user.uid, email: credential.user.email.toLowerCase(), displayName: cleanName, pendingPhone: cleanPhone, createdAt: serverTimestamp() });
  await setDoc(doc(db, "publicProfiles", credential.user.uid), { uid: credential.user.uid, displayName: cleanName, searchName: cleanName.toLowerCase(), createdAt: serverTimestamp() });
  return credential.user;
}
export async function login(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  return credential.user;
}
export async function sendPhoneCode(phoneNumber) {
  if (!auth.currentUser) throw new Error("Please log in again.");
  if (!recaptcha) { recaptcha = new RecaptchaVerifier(auth, "recaptcha-container", { size: "normal" }); await recaptcha.render(); }
  confirmation = await linkWithPhoneNumber(auth.currentUser, phoneNumber, recaptcha);
}
export async function verifyPhoneCode(code) {
  if (!confirmation) throw new Error("Request a verification code first.");
  const result = await confirmation.confirm(code.trim());
  await setDoc(doc(db, "users", result.user.uid), { phoneNumber: result.user.phoneNumber, phoneVerified: true, phoneVerifiedAt: serverTimestamp() }, { merge: true });
  confirmation = null;
  return result.user;
}
export async function logout() { await signOut(auth); }
