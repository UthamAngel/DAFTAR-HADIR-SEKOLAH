// Konfigurasi Login Admin
// Silakan ubah username dan password di bawah ini kapan saja.
// Kredensial ini TIDAK pernah ditampilkan di halaman web.
window.ADMIN_CONFIG = {
  username: "Utham",
  password: "Utham1984",
  sessionKey: "dhs_admin_logged_in"
};

window.AdminAuth = {
  isLoggedIn() {
    return sessionStorage.getItem(window.ADMIN_CONFIG.sessionKey) === "1";
  },
  login(user, pass) {
    const ok =
      String(user || "").trim() === window.ADMIN_CONFIG.username &&
      String(pass || "") === window.ADMIN_CONFIG.password;
    if (ok) {
      sessionStorage.setItem(window.ADMIN_CONFIG.sessionKey, "1");
    }
    return ok;
  },
  logout() {
    sessionStorage.removeItem(window.ADMIN_CONFIG.sessionKey);
  }
};
