// Utilitas UI: Escape HTML, Toast, Modal, Skeleton, Akses Edit, dan Cetak PDF A4 Landscape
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

  // Cetak PDF A4 Landscape dengan Cover resmi, garis tebal, judul tengah, subjudul kiri,
  // dan tanda tangan Kepala Sekolah otomatis di kanan bawah (Desa, Tanggal, Nama+Gelar, NIP)
  printPDF({ title, subtitle, tableHtml }) {
    const umum = window.DataStore.state.dataUmum || {};
    const yd = window.DataStore.getYearData();
    const ks = (yd.kepalaSekolah && yd.kepalaSekolah[0]) || { nama: "................................", nip: "................................" };

    const kab = umum.kabupaten ? `PEMERINTAH KABUPATEN ${umum.kabupaten.toUpperCase()}` : "PEMERINTAH KABUPATEN BURU SELATAN";
    const school = umum.namaSekolah ? umum.namaSekolah.toUpperCase() : "SMP. NEGERI 07 WAESAMA";
    const addr = umum.alamatJalan ? `Alamat : ${umum.alamatJalan}` : "Alamat : Jalan Pattimura \u2013 Lena";
    const desa = umum.desa || "Lena";

    document.getElementById("printCover").innerHTML = `
      <div class="cover-line-1">${this.esc(kab)}</div>
      <div class="cover-line-2">DINAS PENDIDIKAN</div>
      <div class="cover-line-3">${this.esc(school)}</div>
      <div class="cover-line-4">${this.esc(addr)}</div>
    `;
    document.getElementById("printMainTitle").textContent = title || "LAPORAN SEKOLAH";
    document.getElementById("printSubTitle").textContent = subtitle || "";
    document.getElementById("printBody").innerHTML = tableHtml || "";
    document.getElementById("printSignature").innerHTML = `
      <div>${this.esc(desa)}, ${this.getTodayIndonesian()}</div>
      <div>Kepala Sekolah,</div>
      <div class="sig-space"></div>
      <div class="sig-name">${this.esc(ks.nama || "")}</div>
      <div>NIP. ${this.esc(ks.nip || "-")}</div>
    `;

    window.print();
  }
};
