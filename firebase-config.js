// Konfigurasi Firebase Firestore & Authentication (Google / Gmail + Anonymous)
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
  _listenersBound: false,
  status: "connecting", // live | connecting | offline | disconnected

  bindNetworkListeners() {
    if (this._listenersBound) return;
    this._listenersBound = true;

    window.addEventListener("offline", () => {
      this.setStatus("disconnected");
    });

    window.addEventListener("online", () => {
      if (!this.enabled) {
        this.setStatus("offline");
      } else {
        this.setStatus("connecting");
        this.pingConnection();
      }
    });
  },

  async pingConnection() {
    if (!navigator.onLine) {
      this.setStatus("disconnected");
      return false;
    }
    if (!this.enabled || !this.docRef) {
      this.setStatus("offline");
      return false;
    }
    try {
      await this.docRef.get();
      this.setStatus("live");
      return true;
    } catch (err) {
      if (!navigator.onLine) {
        this.setStatus("disconnected");
      } else if (err && err.code === "permission-denied") {
        // Koneksi ke Firebase berhasil (hanya terkunci Rules sebelum Login/Masuk)
        this.setStatus("live");
      } else {
        this.setStatus("offline");
      }
      return false;
    }
  },

  setStatus(mode) {
    this.status = mode;
    const el = document.getElementById("syncStatus");
    if (!el) return;

    if (mode === "live") {
      el.className = "sync-badge sync-live";
      el.innerHTML = '<i class="fa-solid fa-circle-dot"></i> Live';
    } else if (mode === "connecting") {
      el.className = "sync-badge sync-connecting";
      el.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menunggu Koneksi';
    } else if (mode === "disconnected") {
      el.className = "sync-badge sync-disconnected";
      el.innerHTML = '<i class="fa-solid fa-wifi"></i> terputus';
    } else {
      el.className = "sync-badge sync-offline";
      el.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i> Offline';
    }
  },

  updateBadge(isCloud) {
    if (!navigator.onLine) {
      this.setStatus("disconnected");
      return;
    }
    this.setStatus(isCloud ? "live" : "offline");
  },

  init() {
    this.bindNetworkListeners();

    if (!navigator.onLine) {
      this.setStatus("disconnected");
    } else {
      this.setStatus("connecting");
    }

    const cfg = window.FIREBASE_CONFIG || {};
    const ready = Boolean(cfg.apiKey && cfg.projectId && typeof firebase !== "undefined");
    if (!ready) {
      this.enabled = false;
      this.setStatus(navigator.onLine ? "offline" : "disconnected");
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
      this.setStatus(navigator.onLine ? "connecting" : "disconnected");
      return true;
    } catch (err) {
      console.warn("Firebase belum aktif, beralih ke localStorage:", err);
      this.enabled = false;
      this.setStatus(navigator.onLine ? "offline" : "disconnected");
      return false;
    }
  },

  async load() {
    if (!navigator.onLine) {
      this.setStatus("disconnected");
      return null;
    }
    if (!this.enabled || !this.docRef) {
      this.setStatus("offline");
      return null;
    }
    this.setStatus("connecting");
    try {
      const snap = await this.docRef.get();
      this.setStatus("live");
      if (snap.exists) return snap.data();
      return null;
    } catch (err) {
      console.warn("Gagal memuat dari Firebase:", err);
      if (!navigator.onLine) {
        this.setStatus("disconnected");
      } else if (err && err.code === "permission-denied") {
        // Sebelum pengguna Login/Masuk, koneksi tetap Live namun akses baca menunggu auth
        this.setStatus("live");
      } else {
        this.setStatus("offline");
      }
      return null;
    }
  },

  async save(payload) {
    if (!navigator.onLine) {
      this.setStatus("disconnected");
      return false;
    }
    if (!this.enabled || !this.docRef) {
      this.setStatus("offline");
      return false;
    }
    this.setStatus("connecting");
    try {
      await this.docRef.set(payload);
      this.setStatus("live");
      return true;
    } catch (err) {
      console.warn("Gagal menyimpan ke Firebase:", err);
      if (!navigator.onLine) {
        this.setStatus("disconnected");
      } else {
        this.setStatus("offline");
      }
      if (window.UI && typeof window.UI.toast === "function") {
        window.UI.toast("Gagal simpan ke Firebase (cek login Gmail & Rules Firestore).", "error");
      }
      return false;
    }
  }
};
