// Konfigurasi Firebase Firestore & Authentication (Google / Gmail)
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyC4zs450xIuea-utvFEkijEZ-2InBAIOA4",
  authDomain: "daftar-hadir-sekolah-bd81b.firebaseapp.com",
  projectId: "daftar-hadir-sekolah-bd81b",
  storageBucket: "daftar-hadir-sekolah-bd81b.firebasestorage.app",
  messagingSenderId: "315891978404",
  appId: "1:315891978404:web:e6189ff5bf5421cbeb1631",
  measurementId: "G-8LJFTNEQTQ"
};

window.FirebaseDB = {
  enabled: false,
  db: null,
  auth: null,
  docRef: null,

  init() {
    const cfg = window.FIREBASE_CONFIG || {};
    const ready = Boolean(cfg.apiKey && cfg.projectId && typeof firebase !== "undefined");
    if (!ready) {
      this.enabled = false;
      this.updateBadge(false);
      return false;
    }
    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(cfg);
      }
      this.db = firebase.firestore();
      this.auth = typeof firebase.auth === "function" ? firebase.auth() : null;
      this.docRef = this.db.collection("sekolah_daftar_hadir").doc("master_data");
      this.enabled = true;
      this.updateBadge(true);
      return true;
    } catch (err) {
      console.warn("Firebase belum aktif, beralih ke localStorage:", err);
      this.enabled = false;
      this.updateBadge(false);
      return false;
    }
  },

  updateBadge(isCloud) {
    const el = document.getElementById("syncStatus");
    if (!el) return;
    if (isCloud) {
      el.className = "sync-badge sync-cloud";
      el.innerHTML = '<i class="fa-solid fa-cloud"></i> Terhubung Firebase';
    } else {
      el.className = "sync-badge sync-local";
      el.innerHTML = '<i class="fa-solid fa-hard-drive"></i> Penyimpanan Lokal';
    }
  },

  async load() {
    if (!this.enabled || !this.docRef) return null;
    try {
      const snap = await this.docRef.get();
      if (snap.exists) return snap.data();
      return null;
    } catch (err) {
      console.warn("Gagal memuat dari Firebase:", err);
      return null;
    }
  },

  async save(payload) {
    if (!this.enabled || !this.docRef) return false;
    try {
      await this.docRef.set(payload);
      return true;
    } catch (err) {
      console.warn("Gagal menyimpan ke Firebase:", err);
      if (window.UI && typeof window.UI.toast === "function") {
        window.UI.toast("Gagal simpan ke Firebase (cek login Gmail & Rules Firestore).", "error");
      }
      return false;
    }
  }
};
