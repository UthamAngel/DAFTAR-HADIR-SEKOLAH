// Bootstrap Aplikasi Utama (dengan Firebase Google Sign-In & Pilihan Bulan + Tahun Global)
window.App = {
  currentView: "data-umum",

  async init() {
    this.bindGlobalEvents();
    await window.DataStore.init();

    // Pantau status login Google secara otomatis
    if (window.FirebaseDB.auth) {
      window.FirebaseDB.auth.onAuthStateChanged((user) => {
        if (user && window.AdminAuth.isAdminEmail(user.email)) {
          window.AdminAuth.setUser(user);
        } else {
          window.AdminAuth.setUser(null);
        }
        this.syncAuthUI();
        this.navigate(this.currentView, false);
      });
    }

    this.syncHeaderBrand();
    this.syncMonthSelect();
    this.syncYearSelect();
    this.syncAuthUI();
    this.navigate("data-umum");
  },

  bindGlobalEvents() {
    // Navigasi Pill
    document.querySelectorAll("#mainNav .nav-pill").forEach((btn) => {
      btn.addEventListener("click", () => this.navigate(btn.dataset.view));
    });

    // Tutup Modal
    document.addEventListener("click", (e) => {
      const target = e.target.closest("[data-close-modal]");
      if (target) window.UI.closeModal(target.dataset.closeModal);
    });

    // Buka Modal Login / Logout Admin
    document.getElementById("btnAuthToggle").addEventListener("click", async () => {
      if (window.AdminAuth.isLoggedIn()) {
        await window.AdminAuth.logout();
        this.syncAuthUI();
        this.navigate(this.currentView, false);
        window.UI.toast("Anda telah keluar dari mode admin.", "info");
      } else {
        document.getElementById("loginError").classList.add("hidden");
        window.UI.openModal("authModal");
      }
    });

    // Tombol Login dengan Google (Gmail)
    const googleBtn = document.getElementById("btnGoogleLogin");
    if (googleBtn) {
      googleBtn.addEventListener("click", async () => {
        const err = document.getElementById("loginError");
        err.classList.add("hidden");
        googleBtn.disabled = true;
        try {
          await window.AdminAuth.loginWithGoogle();
          window.UI.closeModal("authModal");
          this.syncAuthUI();
          this.navigate(this.currentView, false);
          window.UI.toast("Berhasil masuk sebagai admin.", "success");
        } catch (error) {
          err.textContent = (error && error.message) ? error.message : "Gagal masuk dengan Google.";
          err.classList.remove("hidden");
        } finally {
          googleBtn.disabled = false;
        }
      });
    }

    // Pilih Bulan Global (disamping tahun)
    const monthSel = document.getElementById("globalMonthSelect");
    if (monthSel) {
      monthSel.addEventListener("change", (e) => {
        const m = Number(e.target.value);
        if (window.Views.absensiState) window.Views.absensiState.monthIdx = m;
        if (window.Views.rekapState) window.Views.rekapState.monthIdx = m;
        if (window.Views.dataUmumState) window.Views.dataUmumState.monthIdx = m;
        this.navigate(this.currentView, false);
      });
    }

    // Pilih Tahun & Tambah Tahun (tidak dapat dihapus)
    document.getElementById("yearSelect").addEventListener("change", (e) => {
      window.DataStore.setActiveYear(Number(e.target.value));
      this.syncYearLockBadge();
      this.navigate(this.currentView);
    });

    document.getElementById("btnAddYear").addEventListener("click", () => {
      if (!window.AdminAuth.isLoggedIn()) {
        window.UI.toast("Login admin diperlukan untuk menambah tahun.", "error");
        window.UI.openModal("authModal");
        return;
      }
      const nextY = window.DataStore.addNextYear();
      window.DataStore.setActiveYear(nextY);
      this.syncYearSelect();
      window.UI.toast(`Tahun ${nextY} ditambahkan (identitas tersalin, absensi mulai dari 0).`, "success");
      this.navigate(this.currentView);
    });
  },

  syncHeaderBrand() {
    const nama = window.DataStore.state.dataUmum.namaSekolah;
    document.getElementById("headerSchoolName").textContent = nama || "Sistem Daftar Hadir Sekolah";
  },

  syncMonthSelect() {
    const sel = document.getElementById("globalMonthSelect");
    if (!sel) return;
    const activeMonth = window.Views.absensiState ? Number(window.Views.absensiState.monthIdx) : new Date().getMonth();
    sel.innerHTML = window.MONTHS
      .map((m, i) => `<option value="${i}" ${i === activeMonth ? "selected" : ""}>${m}</option>`)
      .join("");
  },

  syncYearSelect() {
    const sel = document.getElementById("yearSelect");
    const active = window.DataStore.getActiveYear();
    sel.innerHTML = window.DataStore.state.years
      .map((y) => `<option value="${y}" ${y === active ? "selected" : ""}>${y}</option>`)
      .join("");
    this.syncYearLockBadge();
  },

  syncYearLockBadge() {
    const badge = document.getElementById("yearLockBadge");
    if (window.DataStore.isYearEditable()) {
      badge.classList.add("hidden");
    } else {
      badge.classList.remove("hidden");
    }
  },

  syncAuthUI() {
    const btn = document.getElementById("btnAuthToggle");
    const logged = window.AdminAuth.isLoggedIn();
    if (logged) {
      btn.classList.add("logged-in");
      btn.innerHTML = '<i class="fa-solid fa-right-from-bracket"></i><span>Keluar Admin</span>';
    } else {
      btn.classList.remove("logged-in");
      btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i><span>Login Admin</span>';
    }
  },

  navigate(viewName, withSkeleton = true) {
    this.currentView = viewName;
    document.querySelectorAll("#mainNav .nav-pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.view === viewName);
    });
    if (withSkeleton) window.UI.showSkeleton(160);
    this.syncMonthSelect();

    const container = document.getElementById("viewContainer");
    const map = {
      "data-umum": window.Views.dataUmum,
      cover: window.Views.cover,
      identitas: window.Views.identitas,
      absensi: window.Views.absensi,
      rekap: window.Views.rekap,
      mutasi: window.Views.mutasi,
      "naik-lulus": window.Views.naikLulus,
      excel: window.Views.excel
    };
    const fn = map[viewName] || window.Views.dataUmum;
    fn(container);
  }
};

document.addEventListener("DOMContentLoaded", () => {
  window.App.init();
});
