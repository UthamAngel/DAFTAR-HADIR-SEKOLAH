// Bootstrap Aplikasi Utama (Curtain Loading Screen, Pilihan Login/Masuk, Google Admin & Anonymous Pelihat)
window.App = {
  currentView: "data-umum",
  dataLoaded: false,

  async init() {
    this.registerServiceWorker();
    this.bindGlobalEvents();
    this.lockCurtain();
    this.showCurtainLoading();

    // Sinkronkan nama sekolah awal (dari cache/default) pada curtain
    this.syncCurtainSchoolName();

    const startTime = Date.now();
    await window.DataStore.init();
    this.dataLoaded = true;
    this.syncHeaderBrand();
    this.syncCurtainSchoolName();
    this.syncMonthSelect();
    this.syncYearSelect();

    // Tahan minimal ~650ms agar transisi loading curtain terasa halus
    const elapsed = Date.now() - startTime;
    const waitMs = Math.max(0, 650 - elapsed);

    const proceedAuthCheck = () => {
      if (window.FirebaseDB && window.FirebaseDB.auth) {
        let initialHandled = false;
        window.FirebaseDB.auth.onAuthStateChanged(async (user) => {
          if (user && !user.isAnonymous && window.AdminAuth.isAdminEmail(user.email)) {
            window.AdminAuth.setUser(user);
            await this.refreshCloudDataAfterAuth();
            this.syncAuthUI();
            this.navigate(this.currentView, false);
            this.openCurtain();
          } else if (user && user.isAnonymous) {
            window.AdminAuth.setUser(user);
            await this.refreshCloudDataAfterAuth();
            this.syncAuthUI();
            this.navigate(this.currentView, false);
            this.openCurtain();
          } else {
            window.AdminAuth.setUser(null);
            this.syncAuthUI();
            this.navigate(this.currentView, false);
            if (!initialHandled) {
              this.showCurtainChoice();
            } else {
              this.lockCurtain();
              this.showCurtainChoice();
            }
          }
          initialHandled = true;
        });
      } else {
        this.syncAuthUI();
        this.navigate(this.currentView, false);
        this.showCurtainChoice();
      }
    };

    setTimeout(proceedAuthCheck, waitMs);
  },

  async refreshCloudDataAfterAuth() {
    // Setelah autentikasi (Admin atau Pelihat Anonim), muat ulang dari Firebase
    // agar data cloud selalu tampil jika Rules Firestore mewajibkan request.auth != null
    if (window.FirebaseDB && window.FirebaseDB.enabled && typeof window.FirebaseDB.load === "function") {
      try {
        const cloudData = await window.FirebaseDB.load();
        if (cloudData) {
          window.DataStore.state = window.DataStore.normalize(cloudData);
          localStorage.setItem(window.STORAGE_KEY, JSON.stringify(window.DataStore.state));
          this.syncHeaderBrand();
          this.syncCurtainSchoolName();
          this.syncYearSelect();
        }
      } catch (e) {
        console.warn("Gagal menyegarkan data cloud setelah masuk:", e);
      }
    }
  },

  syncCurtainSchoolName() {
    const nama =
      (window.DataStore &&
        window.DataStore.state &&
        window.DataStore.state.dataUmum &&
        window.DataStore.state.dataUmum.namaSekolah) ||
      "SMP. NEGERI 07 WAESAMA";
    const el1 = document.getElementById("curtainSchoolName");
    const el2 = document.getElementById("curtainChoiceSchoolName");
    if (el1) el1.textContent = nama;
    if (el2) el2.textContent = nama;
  },

  lockCurtain() {
    const curtain = document.getElementById("appCurtain");
    if (!curtain) return;
    curtain.classList.remove("hidden", "opening", "opened");
    document.body.classList.add("curtain-locked");
  },

  showCurtainLoading() {
    const loading = document.getElementById("curtainLoading");
    const choice = document.getElementById("curtainChoice");
    const err = document.getElementById("curtainError");
    if (loading) loading.classList.remove("hidden");
    if (choice) choice.classList.add("hidden");
    if (err) {
      err.textContent = "";
      err.classList.add("hidden");
    }
  },

  showCurtainChoice() {
    const loading = document.getElementById("curtainLoading");
    const choice = document.getElementById("curtainChoice");
    if (loading) loading.classList.add("hidden");
    if (choice) choice.classList.remove("hidden");
    this.syncCurtainSchoolName();
  },

  openCurtain() {
    const curtain = document.getElementById("appCurtain");
    if (!curtain || curtain.classList.contains("opened")) return;
    const loading = document.getElementById("curtainLoading");
    const choice = document.getElementById("curtainChoice");
    if (loading) loading.classList.add("hidden");
    if (choice) choice.classList.add("hidden");

    curtain.classList.add("opening");
    document.body.classList.remove("curtain-locked");
    setTimeout(() => {
      curtain.classList.add("opened", "hidden");
    }, 820);
  },

  registerServiceWorker() {
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
      navigator.serviceWorker.register("./sw.js").catch((err) => {
        console.warn("Pendaftaran Service Worker gagal:", err);
      });
    }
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

    // Tombol Curtain: Login (khusus Admin - Google Sign-In)
    const btnCurtainLogin = document.getElementById("btnCurtainLogin");
    if (btnCurtainLogin) {
      btnCurtainLogin.addEventListener("click", async () => {
        const err = document.getElementById("curtainError");
        if (err) err.classList.add("hidden");
        btnCurtainLogin.disabled = true;
        try {
          await window.AdminAuth.loginWithGoogle();
          await this.refreshCloudDataAfterAuth();
          this.syncAuthUI();
          this.navigate(this.currentView, false);
          this.openCurtain();
          window.UI.toast("Berhasil masuk sebagai Admin.", "success");
        } catch (error) {
          if (err) {
            err.textContent = (error && error.message) ? error.message : "Gagal login dengan Google.";
            err.classList.remove("hidden");
          }
        } finally {
          btnCurtainLogin.disabled = false;
        }
      });
    }

    // Tombol Curtain: Masuk (khusus Pelihat - Firebase Anonymous Auth)
    const btnCurtainMasuk = document.getElementById("btnCurtainMasuk");
    if (btnCurtainMasuk) {
      btnCurtainMasuk.addEventListener("click", async () => {
        const err = document.getElementById("curtainError");
        if (err) err.classList.add("hidden");
        btnCurtainMasuk.disabled = true;
        try {
          await window.AdminAuth.loginAsViewer();
          await this.refreshCloudDataAfterAuth();
          this.syncAuthUI();
          this.navigate(this.currentView, false);
          this.openCurtain();
          window.UI.toast("Masuk sebagai Pelihat (lihat, Cetak PDF & Unduh Excel).", "info");
        } catch (error) {
          if (err) {
            err.textContent = (error && error.message) ? error.message : "Gagal masuk sebagai Pelihat.";
            err.classList.remove("hidden");
          }
        } finally {
          btnCurtainMasuk.disabled = false;
        }
      });
    }

    // Tombol Header Login / Keluar Admin / Keluar Pelihat
    document.getElementById("btnAuthToggle").addEventListener("click", async () => {
      if (window.AdminAuth.isLoggedIn() || window.AdminAuth.isViewer()) {
        await window.AdminAuth.logout();
        this.syncAuthUI();
        this.navigate(this.currentView, false);
        this.lockCurtain();
        this.showCurtainChoice();
        window.UI.toast("Anda telah keluar.", "info");
      } else {
        document.getElementById("loginError").classList.add("hidden");
        window.UI.openModal("authModal");
      }
    });

    // Tombol Login dengan Google di Modal Admin
    const googleBtn = document.getElementById("btnGoogleLogin");
    if (googleBtn) {
      googleBtn.addEventListener("click", async () => {
        const err = document.getElementById("loginError");
        err.classList.add("hidden");
        googleBtn.disabled = true;
        try {
          await window.AdminAuth.loginWithGoogle();
          await this.refreshCloudDataAfterAuth();
          window.UI.closeModal("authModal");
          this.syncAuthUI();
          this.navigate(this.currentView, false);
          this.openCurtain();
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
    if (window.AdminAuth.isLoggedIn()) {
      btn.classList.add("logged-in");
      btn.innerHTML = '<i class="fa-solid fa-right-from-bracket"></i><span>Keluar Admin</span>';
    } else if (window.AdminAuth.isViewer()) {
      btn.classList.remove("logged-in");
      btn.innerHTML = '<i class="fa-solid fa-right-from-bracket"></i><span>Keluar Pelihat</span>';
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
