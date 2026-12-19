import { auth, db } from "./firebase.js";
import { register, login, logout, sendPhoneCode, verifyPhoneCode } from "./auth.js";
import { findUsers, ensureConversation, listenConversations, listenMessages, sendMessage, getOtherUser } from "./chat.js";
import { onAuthStateChanged, updateProfile } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const $ = id => document.getElementById(id);
const authView = $("authView"), chatView = $("chatView");
let mode = "login", currentConversation = null, stopConversations = null, stopMessages = null;
let conversationsCache = [];

function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}
function showError(error) {
  const messages = {
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/weak-password": "Choose a password with at least 6 characters.",
    "auth/invalid-email": "Enter a valid email address.",
    "permission-denied": "Access denied. Check your Firestore security rules."
  };
  return messages[error.code] || error.message || "Something went wrong.";
}
function setMode(next) {
  mode = next;
  $("loginTab").classList.toggle("active", mode === "login");
  $("signupTab").classList.toggle("active", mode === "signup");
  $("nameLabel").classList.toggle("hidden", mode === "login");
  $("displayName").classList.toggle("hidden", mode === "login");
  $("displayName").required = mode === "signup";
  $("phoneLabel").classList.toggle("hidden", mode === "login");
  $("phoneNumber").classList.toggle("hidden", mode === "login");
  $("phoneNumber").required = mode === "signup";
  $("authSubmit").textContent = mode === "login" ? "Log in" : "Create account";
  $("password").autocomplete = mode === "login" ? "current-password" : "new-password";
  $("authMessage").textContent = "";
}
$("loginTab").addEventListener("click", () => setMode("login"));
$("signupTab").addEventListener("click", () => setMode("signup"));
$("authForm").addEventListener("submit", async e => {
  e.preventDefault(); $("authSubmit").disabled = true; $("authMessage").textContent = "";
  try {
    if (mode === "signup") await register($("email").value, $("password").value, $("displayName").value.trim(), $("phoneNumber").value);
    else await login($("email").value, $("password").value);
  } catch (error) { $("authMessage").textContent = showError(error); }
  finally { $("authSubmit").disabled = false; }
});

async function showPhoneVerification(user) {
  authView.classList.remove("hidden"); chatView.classList.add("hidden");
  $("authForm").classList.add("hidden"); $("loginTab").classList.add("hidden"); $("signupTab").classList.add("hidden");
  $("phoneVerifyPanel").classList.remove("hidden");
  const profile = await getDoc(doc(db, "users", user.uid));
  const pendingPhone = profile.exists() ? profile.data().pendingPhone : "";
  $("verifyPhoneNumber").value = pendingPhone || "";
  $("phoneMessage").textContent = pendingPhone ? "Verify " + pendingPhone + " to finish creating your account." : "Enter your phone number to secure your account.";
  $("sendPhoneCode").onclick = async () => {
    $("sendPhoneCode").disabled = true;
    try {
      const phone = $("verifyPhoneNumber").value.trim();
      if (!phone) throw new Error("Enter your phone number with country code.");
      await setDoc(doc(db, "users", user.uid), { pendingPhone: phone }, { merge: true });
      await sendPhoneCode(phone);
      $("phoneMessage").textContent = "Code sent. Check your SMS messages.";
    catch (error) { $("phoneMessage").textContent = showError(error); }
    finally { $("sendPhoneCode").disabled = false; }
  };
  $("verifyPhoneCode").onclick = async () => {
    $("verifyPhoneCode").disabled = true;
    try { await verifyPhoneCode($("phoneCode").value); $("phoneMessage").textContent = "Phone verified. Loading Xentro…"; }
    catch (error) { $("phoneMessage").textContent = showError(error); }
    finally { $("verifyPhoneCode").disabled = false; }
  };
}
$("cancelPhoneVerify").addEventListener("click", logout);
onAuthStateChanged(auth, async user => {
  if (user) {
    if (!user.phoneNumber) { await showPhoneVerification(user); return; }
    $("authForm").classList.remove("hidden"); $("loginTab").classList.remove("hidden"); $("signupTab").classList.remove("hidden"); $("phoneVerifyPanel").classList.add("hidden");
    authView.classList.add("hidden"); chatView.classList.remove("hidden");
    $("profileEmail").textContent = user.email;
    $("profileName").value = user.displayName || "";
    $("profileButton").textContent = (user.displayName || user.email || "U")[0].toUpperCase();
    startInbox();
  } else {
    $("authForm").classList.remove("hidden"); $("loginTab").classList.remove("hidden"); $("signupTab").classList.remove("hidden"); $("phoneVerifyPanel").classList.add("hidden");
    setMode("login");
    if (stopConversations) { stopConversations(); stopConversations = null; }
    if (stopMessages) { stopMessages(); stopMessages = null; }
    chatView.classList.add("hidden"); authView.classList.remove("hidden");
    closeConversation();
  }
});

function startInbox() {
  if (stopConversations) stopConversations();
  stopConversations = listenConversations(snapshot => {
    conversationsCache = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    renderConversations();
  }, error => toast(showError(error)));
}
function renderConversations() {
  const list = $("conversationList"); list.innerHTML = "";
  $("chatCount").textContent = conversationsCache.length ? String(conversationsCache.length) : "";
  if (!conversationsCache.length) {
    list.innerHTML = '<div class="empty-state"><div class="empty-icon">✉</div><h3>No conversations yet</h3><p>Search for someone above to start a private chat.</p></div>';
    return;
  }
  conversationsCache.forEach(c => {
    const otherUid = c.participants.find(uid => uid !== auth.currentUser.uid);
    const name = c.participantNames?.[otherUid] || "Conversation";
    const button = document.createElement("button"); button.className = "conversation-item";
    const avatar = document.createElement("span"); avatar.className = "avatar"; avatar.textContent = name[0]?.toUpperCase() || "?";
    const meta = document.createElement("span"); meta.className = "conversation-meta";
    const strong = document.createElement("strong"); strong.textContent = name;
    const preview = document.createElement("span"); preview.textContent = c.lastMessage || "Start chatting";
    meta.append(strong, preview); button.append(avatar, meta);
    button.addEventListener("click", async () => {
      try { const person = await getOtherUser(otherUid); openConversation(c.id, person); }
      catch (error) { toast(showError(error)); }
    });
    list.append(button);
  });
}
function openConversation(id, person) {
  currentConversation = id;
  $("inboxPanel").classList.add("hidden"); $("conversationPanel").classList.remove("hidden");
  $("conversationName").textContent = person.displayName || "Conversation";
  $("conversationAvatar").textContent = (person.displayName || "?")[0].toUpperCase();
  $("conversationStatus").textContent = "Private conversation";
  if (stopMessages) stopMessages();
  stopMessages = listenMessages(id, snapshot => {
    const box = $("messages"); box.innerHTML = "";
    if (snapshot.empty) { box.innerHTML = '<div class="empty-state"><p>Send the first message.</p></div>'; return; }
    snapshot.forEach(d => {
      const m = d.data(), bubble = document.createElement("div");
      bubble.className = "bubble " + (m.senderId === auth.currentUser.uid ? "mine" : "theirs");
      const body = document.createElement("span"); body.textContent = m.text;
      const time = document.createElement("time");
      time.textContent = m.createdAt?.toDate ? m.createdAt.toDate().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}) : "Sending…";
      bubble.append(body, time); box.append(bubble);
    });
    box.scrollTop = box.scrollHeight;
  }, error => toast(showError(error)));
}
function closeConversation() {
  currentConversation = null;
  if (stopMessages) { stopMessages(); stopMessages = null; }
  $("conversationPanel").classList.add("hidden"); $("inboxPanel").classList.remove("hidden");
}
$("backButton").addEventListener("click", closeConversation);
$("messageForm").addEventListener("submit", async e => {
  e.preventDefault(); if (!currentConversation) return;
  const input = $("messageInput"), body = input.value.trim(); if (!body) return;
  input.value = "";
  try { await sendMessage(currentConversation, body); }
  catch (error) { input.value = body; toast(showError(error)); }
});

let searchTimer;
$("userSearch").addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(runSearch, 350);
});
async function runSearch() {
  const term = $("userSearch").value.trim(), results = $("searchResults");
  if (!term) { results.classList.add("hidden"); results.innerHTML = ""; return; }
  results.classList.remove("hidden"); results.textContent = "Searching exact display name…";
  try {
    const users = await findUsers(term); results.innerHTML = "";
    if (!users.length) { results.textContent = "No account found with that display name."; return; }
    users.forEach(user => {
      const b = document.createElement("button"); b.className = "search-result";
      const name = document.createElement("strong"); name.textContent = user.displayName || "Xentro user";
      const hint = document.createElement("small"); hint.textContent = "Start chat";
      b.append(name, hint);
      b.addEventListener("click", async () => {
        try {
          const id = await ensureConversation(user);
          $("userSearch").value = ""; results.classList.add("hidden");
          openConversation(id, user); startInbox();
        } catch (error) { toast(showError(error)); }
      });
      results.append(b);
    });
  } catch (error) { results.textContent = showError(error); }
}
$("profileButton").addEventListener("click", () => $("profileDialog").showModal());
$("closeProfile").addEventListener("click", () => $("profileDialog").close());
$("saveProfile").addEventListener("click", async () => {
  const name = $("profileName").value.trim();
  if (!name) return toast("Enter a display name.");
  try {
    await updateProfile(auth.currentUser, { displayName: name });
    await setDoc(doc(db, "users", auth.currentUser.uid), { displayName: name }, { merge: true });
    await setDoc(doc(db, "publicProfiles", auth.currentUser.uid), {
      uid: auth.currentUser.uid, displayName: name, searchName: name.toLowerCase()
    }, { merge: true });
    $("profileDialog").close(); toast("Profile updated."); startInbox();
  } catch (error) { toast(showError(error)); }
});
$("logoutButton").addEventListener("click", async () => {
  $("profileDialog").close(); await logout();
});
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(console.warn));
}