import { auth, db } from "./firebase.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export async function register(email, password, displayName) {
  const cleanName = displayName.trim();
  const credential = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  await updateProfile(credential.user, { displayName: cleanName });
  await setDoc(doc(db, "users", credential.user.uid), {
    uid: credential.user.uid, email: credential.user.email.toLowerCase(),
    displayName: cleanName, createdAt: serverTimestamp()
  });
  await setDoc(doc(db, "publicProfiles", credential.user.uid), {
    uid: credential.user.uid, displayName: cleanName,
    searchName: cleanName.toLowerCase(), createdAt: serverTimestamp()
  });
  return credential.user;
}
export async function login(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  return credential.user;
}
export async function logout() { await signOut(auth); }