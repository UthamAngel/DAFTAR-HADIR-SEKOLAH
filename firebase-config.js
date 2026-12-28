// Konfigurasi Firebase Firestore
// 1. Buka https://console.firebase.google.com/ -> Buat Project -> Aktifkan Cloud Firestore
// 2. Buka Project Settings -> Web App -> salin konfigurasi firebaseConfig di bawah ini.
// Selama apiKey masih kosong, aplikasi otomatis memakai penyimpanan lokal (localStorage)
// sehingga tetap langsung bisa digunakan.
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
      return false;
    }
  }
};
```[cite: 1]

### Catatan penting
* File ini menggunakan gaya global `firebase.*` (bukan sintaks `import ...` modul ES), jadi nilai konfigurasi dimasukkan ke `window.FIREBASE_CONFIG` agar `window.FirebaseDB.init()` tetap berjalan tanpa error sintaks saat dimuat sebagai skrip biasa[cite: 1].
* Pastikan SDK Firebase (`firebase-app-compat.js` dan `firebase-firestore-compat.js`) sudah dimuat di file HTML sebelum `firebase-config.js`, serta aturan keamanan (Security Rules) di Cloud Firestore mengizinkan akses baca/tulis sesuai kebutuhan aplikasi.
