// Kategori: Cover Daftar (dapat dilihat, diedit, dan dicetak PDF A4)
window.Views = window.Views || {};

window.CoverHelper = {
  getDefaults() {
    const umum = (window.DataStore && window.DataStore.state && window.DataStore.state.dataUmum) || {};
    const activeYear = (window.DataStore && window.DataStore.getActiveYear)
      ? window.DataStore.getActiveYear()
      : new Date().getFullYear();

    const line1 = umum.kabupaten
      ? `PEMERINTAH KABUPATEN ${umum.kabupaten.toUpperCase()}`
      : "PEMERINTAH KABUPATEN BURU SELATAN";
    const line3 = umum.namaSekolah
      ? umum.namaSekolah.toUpperCase()
      : "SMP. NEGERI 07 WAESAMA";
    const line4 = umum.alamatJalan
      ? `Alamat : ${umum.alamatJalan}`
      : "Alamat : Jalan Pattimura - Lena";

    return {
      line1,
      line2: "DINAS PENDIDIKAN",
      line3,
      line4,
      judul1: "DAFTAR HADIR GURU DAN",
      judul2: "PEGAWAI",
      semLabel: "SEMESTER",
      semValue: "1 ( SATU )",
      tahunPelajaran: `TAHUN PELAJARAN ${activeYear} / ${activeYear + 1}`
    };
  },

  getData() {
    const defaults = this.getDefaults();
    const saved = (window.DataStore && window.DataStore.state && window.DataStore.state.coverDaftar) || {};
    return Object.assign({}, defaults, saved);
  },

  buildCoverSheetHtml(d) {
    const esc = window.UI.esc;
    return `
      <div class="cover-sheet">
        <div class="cover-frame-inner">
          <div class="cover-kop">
            <div class="cover-kop-1">${esc(d.line1)}</div>
            <div class="cover-kop-2">${esc(d.line2)}</div>
            <div class="cover-kop-3">${esc(d.line3)}</div>
            <div class="cover-kop-4">${esc(d.line4)}</div>
          </div>

          <div class="cover-ornament-bar" aria-hidden="true">
            <span class="cover-ornament-dots"></span>
          </div>

          <div class="cover-title-block">
            <div class="cover-title-1">${esc(d.judul1)}</div>
            ${d.judul2 ? `<div class="cover-title-2">${esc(d.judul2)}</div>` : ""}
          </div>

          <div class="cover-mid-row">
            <div class="cover-side-wrap">
              <div class="cover-diag cover-diag-left">
                <div>${esc(d.semLabel)}</div>
                <div>${esc(d.semValue)}</div>
              </div>
            </div>
            <div class="cover-logo-center">
              <img src="logo.jpg" alt="Logo Tut Wuri Handayani" class="cover-center-logo">
            </div>
            <div class="cover-side-wrap">
              <div class="cover-diag cover-diag-right">
                <div>${esc(d.semLabel)}</div>
                <div>${esc(d.semValue)}</div>
              </div>
            </div>
          </div>

          <div class="cover-bottom-tp">${esc(d.tahunPelajaran)}</div>
        </div>
      </div>
    `;
  },

  printCover(data) {
    const sheetHtml = this.buildCoverSheetHtml(data);
    window.UI.openFormModal(
      "Pilih Orientasi Cetak Cover Daftar (A4)",
      `
        <p class="modal-desc">Pilih posisi kertas sebelum mencetak <strong>Cover Daftar</strong>:</p>
        <div class="orientation-grid">
          <button type="button" class="orient-card" data-cover-orient="landscape">
            <span class="orient-icon orient-land"><i class="fa-regular fa-file-lines"></i></span>
            <strong>Landscape</strong>
            <small>A4 Mendatar (Disarankan)</small>
          </button>
          <button type="button" class="orient-card" data-cover-orient="portrait">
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
        body.querySelectorAll("[data-cover-orient]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const orient = btn.dataset.coverOrient;
            window.UI.closeModal("genericModal");

            let stEl = document.getElementById("dynamicPageStyle");
            if (!stEl) {
              stEl = document.createElement("style");
              stEl.id = "dynamicPageStyle";
              document.head.appendChild(stEl);
            }
            const mode = orient === "portrait" ? "portrait" : "landscape";
            stEl.textContent = `@media print { @page { size: A4 ${mode}; margin: 8mm; } }`;

            const printBody = document.getElementById("printBody");
            if (printBody) printBody.innerHTML = sheetHtml;

            document.body.classList.add("print-cover-mode");
            const cleanup = () => {
              document.body.classList.remove("print-cover-mode");
              window.removeEventListener("afterprint", cleanup);
            };
            window.addEventListener("afterprint", cleanup);

            setTimeout(() => {
              window.print();
              setTimeout(cleanup, 1200);
            }, 80);
          });
        });
      }
    );
  }
};

window.Views.cover = function (container) {
  const data = window.CoverHelper.getData();
  const canEdit = window.UI.canEdit();
  const activeYear = (window.DataStore && window.DataStore.getActiveYear)
    ? window.DataStore.getActiveYear()
    : new Date().getFullYear();

  const readDraft = () => ({
    line1: container.querySelector("#cvLine1")?.value ?? data.line1,
    line2: container.querySelector("#cvLine2")?.value ?? data.line2,
    line3: container.querySelector("#cvLine3")?.value ?? data.line3,
    line4: container.querySelector("#cvLine4")?.value ?? data.line4,
    judul1: container.querySelector("#cvJudul1")?.value ?? data.judul1,
    judul2: container.querySelector("#cvJudul2")?.value ?? data.judul2,
    semLabel: container.querySelector("#cvSemLabel")?.value ?? data.semLabel,
    semValue: container.querySelector("#cvSemValue")?.value ?? data.semValue,
    tahunPelajaran: container.querySelector("#cvTahunPelajaran")?.value ?? data.tahunPelajaran
  });

  container.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title"><i class="fa-solid fa-book-open"></i> Cover Daftar</h2>
          <p class="panel-sub">Pratinjau &amp; ubah tampilan halaman sampul Daftar Hadir, lalu cetak langsung dalam format PDF A4.</p>
        </div>
        <div class="form-actions" style="margin:0;">
          <button class="btn-primary" id="btnPrintCover">
            <i class="fa-solid fa-file-pdf"></i> Cetak PDF A4
          </button>
        </div>
      </div>

      <div class="cover-preview-stage" id="coverPreviewStage">
        ${window.CoverHelper.buildCoverSheetHtml(data)}
      </div>

      <div class="cover-editor-card">
        <div class="cover-editor-head">
          <h3><i class="fa-solid fa-pen-to-square"></i> Edit Teks Cover Daftar</h3>
          <div class="cover-presets">
            <button type="button" class="btn-secondary btn-sm" id="btnPresetGuru" ${canEdit ? "" : "disabled"}>Preset Guru &amp; Pegawai</button>
            <button type="button" class="btn-secondary btn-sm" id="btnPresetSiswa" ${canEdit ? "" : "disabled"}>Preset Daftar Hadir Siswa</button>
            <button type="button" class="btn-secondary btn-sm" id="btnPresetSem1" ${canEdit ? "" : "disabled"}>Sem 1 (Satu)</button>
            <button type="button" class="btn-secondary btn-sm" id="btnPresetSem2" ${canEdit ? "" : "disabled"}>Sem 2 (Dua)</button>
          </div>
        </div>

        <form id="coverForm" class="form-grid" style="margin-top:12px;">
          <div class="form-group">
            <label for="cvLine1">Baris Kop 1 (Pemerintah Daerah)</label>
            <input type="text" id="cvLine1" value="${window.UI.esc(data.line1)}" ${canEdit ? "" : "readonly"}>
          </div>
          <div class="form-group">
            <label for="cvLine2">Baris Kop 2 (Dinas)</label>
            <input type="text" id="cvLine2" value="${window.UI.esc(data.line2)}" ${canEdit ? "" : "readonly"}>
          </div>
          <div class="form-group">
            <label for="cvLine3">Baris Kop 3 (Nama Sekolah)</label>
            <input type="text" id="cvLine3" value="${window.UI.esc(data.line3)}" ${canEdit ? "" : "readonly"}>
          </div>
          <div class="form-group">
            <label for="cvLine4">Baris Kop 4 (Alamat)</label>
            <input type="text" id="cvLine4" value="${window.UI.esc(data.line4)}" ${canEdit ? "" : "readonly"}>
          </div>
          <div class="form-group">
            <label for="cvJudul1">Judul Utama Baris 1</label>
            <input type="text" id="cvJudul1" value="${window.UI.esc(data.judul1)}" ${canEdit ? "" : "readonly"}>
          </div>
          <div class="form-group">
            <label for="cvJudul2">Judul Utama Baris 2</label>
            <input type="text" id="cvJudul2" value="${window.UI.esc(data.judul2)}" ${canEdit ? "" : "readonly"}>
          </div>
          <div class="form-group">
            <label for="cvSemLabel">Label Miring Kiri/Kanan</label>
            <input type="text" id="cvSemLabel" value="${window.UI.esc(data.semLabel)}" ${canEdit ? "" : "readonly"}>
          </div>
          <div class="form-group">
            <label for="cvSemValue">Isi Semester Kiri/Kanan</label>
            <input type="text" id="cvSemValue" value="${window.UI.esc(data.semValue)}" ${canEdit ? "" : "readonly"}>
          </div>
          <div class="form-group" style="grid-column:1 / -1;">
            <label for="cvTahunPelajaran">Teks Tahun Pelajaran</label>
            <input type="text" id="cvTahunPelajaran" value="${window.UI.esc(data.tahunPelajaran)}" ${canEdit ? "" : "readonly"}>
          </div>

          <div class="form-actions" style="grid-column:1 / -1;justify-content:flex-end;margin-top:6px;">
            <button type="button" class="btn-secondary" id="btnResetCover" ${canEdit ? "" : "disabled"}>
              <i class="fa-solid fa-rotate-left"></i> Reset Default
            </button>
            <button type="submit" class="btn-primary" ${canEdit ? "" : "disabled"}>
              <i class="fa-solid fa-floppy-disk"></i> Simpan Cover
            </button>
          </div>
        </form>
        ${!canEdit ? `<p class="panel-sub" style="margin-top:8px;"><em>Login sebagai admin (pada tahun aktif) untuk mengedit dan menyimpan perubahan Cover Daftar.</em></p>` : ""}
      </div>
    </div>
  `;

  const updatePreview = () => {
    const stage = container.querySelector("#coverPreviewStage");
    if (stage) stage.innerHTML = window.CoverHelper.buildCoverSheetHtml(readDraft());
  };

  container.querySelectorAll("#coverForm input").forEach((inp) => {
    inp.addEventListener("input", updatePreview);
  });

  container.querySelector("#btnPresetGuru")?.addEventListener("click", () => {
    container.querySelector("#cvJudul1").value = "DAFTAR HADIR GURU DAN";
    container.querySelector("#cvJudul2").value = "PEGAWAI";
    updatePreview();
  });
  container.querySelector("#btnPresetSiswa")?.addEventListener("click", () => {
    container.querySelector("#cvJudul1").value = "DAFTAR HADIR SISWA";
    container.querySelector("#cvJudul2").value = "KELAS VII.A";
    updatePreview();
  });
  container.querySelector("#btnPresetSem1")?.addEventListener("click", () => {
    container.querySelector("#cvSemLabel").value = "SEMESTER";
    container.querySelector("#cvSemValue").value = "1 ( SATU )";
    updatePreview();
  });
  container.querySelector("#btnPresetSem2")?.addEventListener("click", () => {
    container.querySelector("#cvSemLabel").value = "SEMESTER";
    container.querySelector("#cvSemValue").value = "2 ( DUA )";
    updatePreview();
  });

  container.querySelector("#btnResetCover")?.addEventListener("click", () => {
    if (!window.UI.requireEdit()) return;
    const def = window.CoverHelper.getDefaults();
    def.tahunPelajaran = `TAHUN PELAJARAN ${activeYear} / ${activeYear + 1}`;
    window.DataStore.state.coverDaftar = def;
    window.DataStore.save();
    window.UI.toast("Cover Daftar dikembalikan ke default.", "info");
    window.Views.cover(container);
  });

  container.querySelector("#coverForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!window.UI.requireEdit()) return;
    window.DataStore.state.coverDaftar = readDraft();
    window.DataStore.save();
    window.UI.toast("Perubahan Cover Daftar berhasil disimpan.", "success");
    updatePreview();
  });

  container.querySelector("#btnPrintCover")?.addEventListener("click", () => {
    window.CoverHelper.printCover(readDraft());
  });
};
