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

  _lastSigDay: "",
  _lastSigMonth: "",

  formatSignatureDate(sigDay, sigMonth, activeYear) {
    const dayStr = String(sigDay || "").trim();
    const hasMonth = sigMonth !== "" && sigMonth !== null && sigMonth !== undefined && window.MONTHS && window.MONTHS[Number(sigMonth)];
    const monthStr = hasMonth ? window.MONTHS[Number(sigMonth)] : "";

    if (dayStr && monthStr) return `${dayStr} ${monthStr} ${activeYear}`;
    if (!dayStr && monthStr) return `....... ${monthStr} ${activeYear}`;
    if (dayStr && !monthStr) return `${dayStr} .............. ${activeYear}`;
    return `........................ ${activeYear}`;
  },

  executePrint({ title, subtitle, tableHtml, orientation, sigDay, sigMonth }) {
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
    const sigDateText = this.formatSignatureDate(sigDay, sigMonth, activeYear);
    document.getElementById("printSignature").innerHTML = `
      <div>${this.esc(desa)}, ${this.esc(sigDateText)}</div>
      <div>Kepala Sekolah,</div>
      <div class="sig-space"></div>
      <div class="sig-name">${this.esc(ks.nama || "")}</div>
      <div>NIP. ${this.esc(ks.nip || "-")}</div>
    `;

    setTimeout(() => window.print(), 80);
  },

  // Menampilkan pilihan tanggal tanda tangan (opsional) & orientasi cetak A4: Landscape atau Portrait
  printPDF(opts) {
    const activeYear = (window.DataStore && window.DataStore.getActiveYear)
      ? window.DataStore.getActiveYear()
      : new Date().getFullYear();
    const months = window.MONTHS || [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const monthOpts = [
      `<option value="">— Kosong (manual) —</option>`,
      ...months.map((m, idx) =>
        `<option value="${idx}" ${String(this._lastSigMonth) === String(idx) ? "selected" : ""}>${this.esc(m)}</option>`
      )
    ].join("");

    this.openFormModal(
      "Pengaturan Cetak PDF (A4)",
      `
        <p class="modal-desc">Atur tanggal &amp; bulan tanda tangan (opsional) serta posisi kertas untuk <strong>${this.esc(opts.title || "Laporan")}</strong>:</p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:12px;margin-bottom:14px;">
          <div style="font-size:0.82rem;font-weight:700;margin-bottom:8px;color:#0f172a;">
            Tanggal Tanda Tangan Kepala Sekolah
          </div>
          <div style="display:grid;grid-template-columns:80px 1fr 78px;gap:8px;align-items:end;">
            <div>
              <label for="sigDayInput" style="display:block;font-size:0.72rem;font-weight:600;color:#475569;margin-bottom:4px;">Tanggal</label>
              <input type="number" id="sigDayInput" min="1" max="31" placeholder="1-31" value="${this.esc(this._lastSigDay)}" style="width:100%;padding:7px 8px;border:1px solid #cbd5e1;border-radius:8px;font:inherit;font-size:0.85rem;">
            </div>
            <div>
              <label for="sigMonthSelect" style="display:block;font-size:0.72rem;font-weight:600;color:#475569;margin-bottom:4px;">Bulan</label>
              <select id="sigMonthSelect" style="width:100%;padding:7px 8px;border:1px solid #cbd5e1;border-radius:8px;font:inherit;font-size:0.85rem;background:#fff;">
                ${monthOpts}
              </select>
            </div>
            <div>
              <label for="sigYearDisplay" style="display:block;font-size:0.72rem;font-weight:600;color:#475569;margin-bottom:4px;">Tahun</label>
              <input type="text" id="sigYearDisplay" value="${this.esc(activeYear)}" readonly style="width:100%;padding:7px 8px;border:1px solid #cbd5e1;border-radius:8px;font:inherit;font-size:0.85rem;background:#e2e8f0;color:#334155;text-align:center;font-weight:700;">
            </div>
          </div>
          <small style="display:block;margin-top:6px;font-size:0.72rem;color:#64748b;">
            Biarkan tanggal &amp; bulan kosong jika ingin ditulis manual setelah dicetak.
          </small>
        </div>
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
            const rawDay = body.querySelector("#sigDayInput")?.value.trim() || "";
            const dayNum = rawDay ? Number(rawDay) : NaN;
            const sigDay = !Number.isNaN(dayNum) && dayNum >= 1 && dayNum <= 31 ? String(dayNum) : "";
            const sigMonth = body.querySelector("#sigMonthSelect")?.value ?? "";
            this._lastSigDay = sigDay;
            this._lastSigMonth = sigMonth;
            this.closeModal("genericModal");
            this.executePrint(Object.assign({}, opts, { orientation: orient, sigDay, sigMonth }));
          });
        });
      }
    );
  }
};
