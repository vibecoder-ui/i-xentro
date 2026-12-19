import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const style = document.createElement("style");
style.textContent = `
.topbar-brand{display:flex;align-items:center;gap:11px}
.topbar-logo{width:42px;height:42px;object-fit:contain;border-radius:13px;background:#101827;padding:6px}
.topbar-brand h1{font-size:24px!important;letter-spacing:1px!important}
.self-avatar{overflow:hidden;padding:0}
.xentro-avatar-photo{width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block}
.xentro-photo-row{display:flex;align-items:center;gap:14px;margin:16px 0}
.xentro-photo-preview{width:76px;height:76px;object-fit:cover;border-radius:20px;background:#edf2ff;border:1px solid #e9edf1}
.xentro-photo-controls{flex:1;min-width:0}
.xentro-photo-controls input{font-size:12px;padding:8px!important}
`;
document.head.append(style);

const header = document.querySelector(".topbar > div");
if (header && !header.classList.contains("topbar-brand")) {
  const logo = document.createElement("img");
  logo.className = "topbar-logo";
  logo.src = "./assets/icons/xentro-mark.svg";
  logo.alt = "XENTRO logo";
  const brand = document.createElement("div");
  brand.className = "topbar-brand";
  header.parentNode.insertBefore(brand, header);
  brand.append(logo, header);
  const eyebrow = header.querySelector(".eyebrow");
  const title = header.querySelector("h1");
  if (eyebrow) eyebrow.textContent = "NOTTIN";
  if (title) title.textContent = "XENTRO";
}

const dialog = document.getElementById("profileDialog");
const nameInput = document.getElementById("profileName");
const saveButton = document.getElementById("saveProfile");
const accountButton = document.getElementById("profileButton");
if (!dialog || !nameInput || !saveButton || !accountButton) {
  console.warn("XENTRO profile controls could not be initialized.");
} else {
  const row = document.createElement("div");
  row.className = "xentro-photo-row";
  row.innerHTML = `
    <img class="xentro-photo-preview" alt="Profile photo preview">
    <div class="xentro-photo-controls">
      <label for="xentroPhotoInput">Profile picture</label>
      <input id="xentroPhotoInput" type="file" accept="image/*">
      <p class="tiny muted">Choose a photo from your device. Images are resized before saving.</p>
    </div>`;
  const nameLabel = dialog.querySelector('label[for="profileName"]');
  nameLabel?.before(row);
  const photoInput = row.querySelector("input");
  const preview = row.querySelector("img");
  let currentPhoto = "";

  function showAvatar(url, fallback = "U") {
    accountButton.innerHTML = "";
    if (url) {
      const image = document.createElement("img");
      image.className = "xentro-avatar-photo";
      image.src = url;
      image.alt = "Your profile picture";
      accountButton.append(image);
    } else {
      accountButton.textContent = (fallback || "U").charAt(0).toUpperCase();
    }
  }

  onAuthStateChanged(auth, async user => {
    if (!user) { currentPhoto = ""; return; }
    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      currentPhoto = snap.exists() ? (snap.data().photoURL || "") : "";
    } catch (error) {
      console.error("Could not load profile picture:", error);
      currentPhoto = "";
    }
    showAvatar(currentPhoto, user.displayName || user.email);
    preview.src = currentPhoto || "./assets/icons/icon-192.png";
  });

  accountButton.addEventListener("click", () => {
    photoInput.value = "";
    preview.src = currentPhoto || "./assets/icons/icon-192.png";
  });

  photoInput.addEventListener("change", () => {
    const file = photoInput.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please choose an image file.");
      photoInput.value = "";
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      alert("Choose an image smaller than 8 MB.");
      photoInput.value = "";
      return;
    }
    const reader = new FileReader();
    const image = new Image();
    reader.onload = () => {
      image.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 256 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        preview.src = canvas.toDataURL("image/jpeg", 0.68);
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  saveButton.addEventListener("click", async () => {
    const user = auth.currentUser;
    if (!user) return;
    const displayName = nameInput.value.trim();
    if (!displayName) return;
    const photoURL = preview.src.startsWith("data:image/") ? preview.src : currentPhoto;
    try {
      await setDoc(doc(db, "users", user.uid), {
        displayName,
        ...(photoURL ? { photoURL } : {})
      }, { merge: true });
      currentPhoto = photoURL;
      showAvatar(currentPhoto, displayName);
    } catch (error) {
      console.error("Could not save profile:", error);
      alert("Could not save your profile picture. Check your connection and try again.");
    }
  });
}
