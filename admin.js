// Konfigurasi Admin (Google Sign-In) & Pelihat (Firebase Anonymous Auth)
window.ADMIN_CONFIG = {
  adminEmails: [
    "rustamlapodi8184@gmail.com"
  ]
};

window.AdminAuth = {
  currentUser: null,
  localViewer: false,

  isAdminEmail(email) {
    if (!email) return false;
    const normalized = String(email).trim().toLowerCase();
    return (window.ADMIN_CONFIG.adminEmails || []).some(
      (e) => String(e).trim().toLowerCase() === normalized
    );
  },

  isLoggedIn() {
    return Boolean(
      this.currentUser &&
      !this.currentUser.isAnonymous &&
      this.isAdminEmail(this.currentUser.email)
    );
  },

  isViewer() {
    return Boolean(
      (this.currentUser && this.currentUser.isAnonymous) ||
      this.localViewer
    );
  },

  hasAccess() {
    return this.isLoggedIn() || this.isViewer();
  },

  setUser(user) {
    this.currentUser = user || null;
    if (user) this.localViewer = false;
  },

  async loginWithGoogle() {
    if (!window.FirebaseDB || !window.FirebaseDB.auth) {
      throw new Error("Layanan login Google belum aktif.");
    }
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const result = await window.FirebaseDB.auth.signInWithPopup(provider);
    const user = result.user;

    if (!this.isAdminEmail(user && user.email)) {
      await window.FirebaseDB.auth.signOut();
      this.currentUser = null;
      throw new Error("Akun Google ini tidak memiliki akses admin.");
    }

    this.localViewer = false;
    this.currentUser = user;
    return user;
  },

  async loginAsViewer() {
    // Mode offline: izinkan masuk sebagai Pelihat memakai cache data lokal
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      this.currentUser = null;
      this.localViewer = true;
      return { isAnonymous: true, offline: true };
    }

    // Jika Firebase Auth tersedia, gunakan Anonymous Authentication
    if (window.FirebaseDB && window.FirebaseDB.auth) {
      try {
        const result = await window.FirebaseDB.auth.signInAnonymously();
        this.localViewer = false;
        this.currentUser = result.user;
        return result.user;
      } catch (err) {
        const code = err && err.code ? err.code : "";
        if (code === "auth/operation-not-allowed") {
          throw new Error("Mode Pelihat belum aktif di Firebase. Aktifkan 'Anonymous' di Firebase Console → Authentication → Sign-in method.");
        }
        throw new Error((err && err.message) ? err.message : "Gagal masuk sebagai Pelihat.");
      }
    }

    // Fallback khusus mode penyimpanan lokal (tanpa Firebase)
    this.currentUser = null;
    this.localViewer = true;
    return { isAnonymous: true, local: true };
  },

  async logout() {
    this.currentUser = null;
    this.localViewer = false;
    if (window.FirebaseDB && window.FirebaseDB.auth) {
      try {
        await window.FirebaseDB.auth.signOut();
      } catch (e) {
        console.warn("Gagal signOut Firebase:", e);
      }
    }
  }
};
