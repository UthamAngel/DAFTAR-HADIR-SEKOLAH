// Konfigurasi Admin (Login Google / Gmail via Firebase Authentication)
// Daftar email yang diizinkan mengedit data. Anda dapat menambah/mengubah email di sini.
// Pastikan email yang sama juga ditulis pada Rules Cloud Firestore.
window.ADMIN_CONFIG = {
  adminEmails: [
    "rustamlapodi8184@gmail.com"
  ]
};

window.AdminAuth = {
  currentUser: null,

  isAdminEmail(email) {
    if (!email) return false;
    const normalized = String(email).trim().toLowerCase();
    return (window.ADMIN_CONFIG.adminEmails || []).some(
      (e) => String(e).trim().toLowerCase() === normalized
    );
  },

  isLoggedIn() {
    return Boolean(this.currentUser && this.isAdminEmail(this.currentUser.email));
  },

  setUser(user) {
    this.currentUser = user || null;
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

    this.currentUser = user;
    return user;
  },

  async logout() {
    this.currentUser = null;
    if (window.FirebaseDB && window.FirebaseDB.auth) {
      await window.FirebaseDB.auth.signOut();
    }
  }
};
