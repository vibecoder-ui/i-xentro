import { auth, db } from "./firebase.js";
import {
  collection, doc, addDoc, query, where, orderBy, onSnapshot,
  getDocs, getDoc, setDoc, serverTimestamp, limit
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export function conversationId(uidA, uidB) { return [uidA, uidB].sort().join("_"); }

export async function findUsers(email) {
  const normalized = email.trim().toLowerCase();
  if (!normalized || normalized === auth.currentUser.email.toLowerCase()) return [];
  const q = query(collection(db, "users"), where("email", "==", normalized), limit(5));
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data()).filter(u => u.uid !== auth.currentUser.uid);
}

export async function ensureConversation(otherUser) {
  const me = auth.currentUser;
  const id = conversationId(me.uid, otherUser.uid);
  const ref = doc(db, "conversations", id);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      participants: [me.uid, otherUser.uid].sort(),
      participantNames: {
        [me.uid]: me.displayName || me.email,
        [otherUser.uid]: otherUser.displayName || otherUser.email
      },
      createdAt: serverTimestamp(), lastMessage: "", updatedAt: serverTimestamp()
    });
  }
  return id;
}

export function listenConversations(callback, onError) {
  const q = query(collection(db, "conversations"), where("participants", "array-contains", auth.currentUser.uid), orderBy("updatedAt", "desc"));
  return onSnapshot(q, callback, onError);
}
export function listenMessages(conversation, callback, onError) {
  const q = query(collection(db, "conversations", conversation, "messages"), orderBy("createdAt", "asc"));
  return onSnapshot(q, callback, onError);
}

export async function sendMessage(conversation, body) {
  const me = auth.currentUser;
  const clean = body.trim();
  if (!clean) return;
  const ref = doc(db, "conversations", conversation);
  await addDoc(collection(ref, "messages"), {
    text: clean, senderId: me.uid, createdAt: serverTimestamp()
  });
  await setDoc(ref, {
    lastMessage: clean, lastSenderId: me.uid, updatedAt: serverTimestamp()
  }, { merge: true });
}
export async function getOtherUser(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : { uid, displayName: "Unknown user", email: "" };
}