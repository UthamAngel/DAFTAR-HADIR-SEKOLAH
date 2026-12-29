// Utilitas UI: Escape HTML, Toast, Modal, Skeleton, Akses Edit, dan Cetak PDF (Landscape / Portrait)
window.UI = {
  esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  canEdit() {
    return window.AdminAuth.isLoggedIn() && window.DataStore.isYearEditable();
  },

  requireEdit() {
    if (!window.AdminAuth.isLoggedIn()) {
      this.toast("Silakan login sebagai admin untuk mengubah data.", "error");
      this.openModal("authModal");
      return false;
    }
    if (!window.DataStore.isYearEditable()) {
      this.toast("Data tahun sebelumnya sudah terkunci dan tidak dapat diedit.", "error");
      return false;
    }
    return true;
  },

  toast(message, type = "info") {
    const wrap = document.getElementById("toastContainer");
    if (!wrap) return;
    const div = document.createElement("div");
    div.className = "toast toast-" + type;
    const icon = type === "success" ? "fa-circle-check" : type === "error" ? "fa-circle-exclamation" : "fa-circle-info";
    div.innerHTML = `<i class="fa-solid ${icon}"></i><span>${this.esc(message)}</span>`;
    wrap.appendChild(div);
    setTimeout(() => {
      div.style.opacity = "0";
      div.style.transform = "translateY(8px)";
      div.style.transition = "all 0.25s ease";
      setTimeout(() => div.remove(), 260);
    }, 2800);
  },

  openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove("hidden");
  },

  closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
  },

  openFormModal(title, html, onReady) {
    document.getElementById("genericModalTitle").textContent = title;
    const body = document.getElementById("genericModalBody");
    body.innerHTML = html;
    this.openModal("genericModal");
    if (typeof onReady === "function") onReady(body);
  },

  showSkeleton(durationMs = 180) {
    const sk = document.getElementById("skeletonScreen");
    const vc = document.getElementById("viewContainer");
    if (!sk || !vc) return;
    sk.classList.remove("hidden");
    vc.classList.add("hidden");
    setTimeout(() => {
      sk.classList.add("hidden");
      vc.classList.remove("hidden");
    }, durationMs);
  },

  getTodayIndonesian() {
    const d = new Date();
    return `${d.getDate()} ${window.MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  },

  applyPageOrientation(orientation = "landscape") {
    let stEl = document.getElementById("dynamicPageStyle");
    if (!stEl) {
      stEl = document.createElement("style");
      stEl.id = "dynamicPageStyle";
      document.head.appendChild(stEl);
    }
    const mode = orientation === "portrait" ? "portrait" : "landscape";
    stEl.textContent = `@media print { @page { size: A4 ${mode}; margin: 12mm; } }`;
  },

  executePrint({ title, subtitle, tableHtml, orientation }) {
    this.applyPageOrientation(orientation);

    const umum = window.DataStore.state.dataUmum || {};
    const yd = window.DataStore.getYearData();
    const ks = (yd.kepalaSekolah && yd.kepalaSekolah[0]) || { nama: "................................", nip: "................................" };

    const kab = umum.kabupaten ? `PEMERINTAH KABUPATEN ${umum.kabupaten.toUpperCase()}` : "PEMERINTAH KABUPATEN BURU SELATAN";
    const school = umum.namaSekolah ? umum.namaSekolah.toUpperCase() : "SMP. NEGERI 07 WAESAMA";
    const addr = umum.alamatJalan ? `Alamat : ${umum.alamatJalan}` : "Alamat : Jalan Pattimura \u2013 Lena";
    const desa = umum.desa || "Lena";

    document.getElementById("printCover").innerHTML = `
      <div class="print-cover-logo-wrap">
        <img src="logo.jpg" alt="Logo Tut Wuri Handayani" class="print-cover-logo">
      </div>
      <div class="print-cover-text">
        <div class="cover-line-1">${this.esc(kab)}</div>
        <div class="cover-line-2">DINAS PENDIDIKAN</div>
        <div class="cover-line-3">${this.esc(school)}</div>
        <div class="cover-line-4">${this.esc(addr)}</div>
      </div>
      <div class="print-cover-spacer" aria-hidden="true"></div>
    `;
    document.getElementById("printMainTitle").textContent = title || "LAPORAN SEKOLAH";
    document.getElementById("printSubTitle").textContent = subtitle || "";
    const printBody = document.getElementById("printBody");
    printBody.innerHTML = tableHtml || "";
    // Ganti setiap sel tabel hasil cetak yang bernilai nol ("0") menjadi tanda kurang ("-")
    printBody.querySelectorAll("td").forEach((td) => {
      if (td.textContent.trim() === "0") {
        td.textContent = "-";
      }
    });
    const activeYear = (window.DataStore && window.DataStore.getActiveYear)
      ? window.DataStore.getActiveYear()
      : new Date().getFullYear();
    document.getElementById("printSignature").innerHTML = `
      <div>${this.esc(desa)}, ........................ ${this.esc(activeYear)}</div>
      <div>Kepala Sekolah,</div>
      <div class="sig-space"></div>
      <div class="sig-name">${this.esc(ks.nama || "")}</div>
      <div>NIP. ${this.esc(ks.nip || "-")}</div>
    `;

    setTimeout(() => window.print(), 80);
  },

  // Menampilkan pilihan orientasi cetak A4: Landscape atau Portrait
  printPDF(opts) {
    this.openFormModal(
      "Pilih Orientasi Cetak PDF (A4)",
      `
        <p class="modal-desc">Pilih posisi kertas sebelum mencetak dokumen <strong>${this.esc(opts.title || "Laporan")}</strong>:</p>
        <div class="orientation-grid">
          <button type="button" class="orient-card" data-orient="landscape">
            <span class="orient-icon orient-land"><i class="fa-regular fa-file-lines"></i></span>
            <strong>Landscape</strong>
            <small>A4 Mendatar</small>
          </button>
          <button type="button" class="orient-card" data-orient="portrait">
            <span class="orient-icon orient-port"><i class="fa-regular fa-file-lines"></i></span>
            <strong>Portrait</strong>
            <small>A4 Tegak</small>
          </button>
        </div>
        <div class="form-actions" style="justify-content:flex-end;margin-top:16px;">
          <button type="button" class="btn-secondary" data-close-modal="genericModal">Batal</button>
        </div>
      `,
      (body) => {
        body.querySelectorAll("[data-orient]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const orient = btn.dataset.orient;
            this.closeModal("genericModal");
            this.executePrint(Object.assign({}, opts, { orientation: orient }));
          });
        });
      }
    );
  }
};
