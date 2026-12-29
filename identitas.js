// Kategori: Identitas (Kepala Sekolah, Guru, Tenaga Kependidikan, Siswa)
// Dilengkapi fitur Tambah Massal & Import Excel otomatis
window.Views = window.Views || {};

window.Views.identitasState = {
  subTab: "kepala",
  siswaFilter: "SEMUA"
};

// ===== Helper Normalisasi untuk Tambah Massal & Import Excel =====
function normKey(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function pickField(row, aliases) {
  const map = {};
  Object.keys(row || {}).forEach((k) => {
    map[normKey(k)] = row[k];
  });
  for (const a of aliases) {
    const val = map[normKey(a)];
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      return String(val).trim();
    }
  }
  return "";
}

function normalizeKelas(raw, fallback = "VII.A") {
  const t = String(raw || "").toUpperCase().replace(/\s+/g, "").replace(/-/g, ".").replace(/,/g, ".");
  if (!t) return fallback;
  const direct = window.CLASSES.find((c) => c === t);
  if (direct) return direct;
  const m = t.match(/^(7|8|9|VII|VIII|IX)\.?([AB])$/);
  if (m) {
    const gMap = { "7": "VII", "8": "VIII", "9": "IX", VII: "VII", VIII: "VIII", IX: "IX" };
    return `${gMap[m[1]]}.${m[2]}`;
  }
  return fallback;
}


function normalizeJK(raw) {
  const t = String(raw || "").trim().toUpperCase();
  if (t.startsWith("P") || t.includes("PEREMPUAN") || t.includes("WANITA") || t === "F") return "P";
  if (t.startsWith("L") || t.includes("LAKI") || t.includes("PRIA") || t === "M") return "L";
  return "";
}

function normalizeJabatanGuru(raw) {
  const t = String(raw || "").toLowerCase();
  if (t.includes("kepala") || t.includes("kepsek")) return "Kepala Sekolah";
  return "Guru Mapel";
}

function normalizeStatusPegawai(raw) {
  const t = String(raw || "").toLowerCase();
  if (t.includes("pppk") || t.includes("p3k")) return "PPPK";
  if (t.includes("pns") || t.includes("asn")) return "PNS";
  return "Honor Sekolah";
}

function normalizeSertifikasi(raw) {
  const t = String(raw || "").toLowerCase();
  if (t.includes("sudah") || t === "ya" || t === "y" || t === "1" || t === "true") return "Sudah";
  return "Belum";
}

function normalizeJabatanTendik(raw) {
  const t = String(raw || "").toLowerCase();
  if (t.includes("penjaga") || t.includes("kebersihan")) return "Penjaga Sekolah";
  if (t.includes("perpus") || t.includes("pustaka")) return "Petugas Perpustakaan";
  return "Petugas TU";
}

function splitMassLine(line) {
  if (line.includes("\t")) return line.split("\t").map((x) => x.trim());
  if (line.includes(";")) return line.split(";").map((x) => x.trim());
  return line.split(",").map((x) => x.trim());
}

function downloadTemplateExcel(type) {
  if (typeof XLSX === "undefined") {
    window.UI.toast("Library Excel belum termuat. Periksa koneksi internet Anda.", "error");
    return;
  }
  let rows = [];
  let fileName = "Template_Import.xlsx";
  if (type === "guru") {
    fileName = "Template_Import_Guru.xlsx";
    rows = [
      { "Nama Lengkap": "Contoh Nama Guru, S.Pd", NIP: "198501012010011001", Jabatan: "Guru Mapel", Status: "PNS", Sertifikasi: "Sudah" },
      { "Nama Lengkap": "Contoh Guru Honor", NIP: "", Jabatan: "Guru Mapel", Status: "Honor Sekolah", Sertifikasi: "Belum" }
    ];
  } else if (type === "tendik") {
    fileName = "Template_Import_Tendik.xlsx";
    rows = [
      { "Nama Lengkap": "Contoh Petugas TU", NIP: "", Jabatan: "Petugas TU", Status: "Honor Sekolah" },
      { "Nama Lengkap": "Contoh Penjaga Sekolah", NIP: "", Jabatan: "Penjaga Sekolah", Status: "PPPK" }
    ];
  } else {
    fileName = "Template_Import_Siswa.xlsx";
    rows = [
      { "Nama Lengkap": "Andi Saputra", NIS: "1001", Kelas: "VII.A", "Jenis Kelamin": "L" },
      { "Nama Lengkap": "Siti Aisyah", NIS: "1002", Kelas: "VII.B", "Jenis Kelamin": "P" }
    ];
  }
  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!pageSetup"] = { orientation: "landscape", paperSize: 9 };
  ws["!cols"] = Object.keys(rows[0]).map((k) => ({ wch: Math.max(18, k.length + 6) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Data");
  XLSX.writeFile(wb, fileName);
}

function openMassAddModal(type, yd, rootContainer, defaultKelas = "VII.A") {
  if (!window.UI.requireEdit()) return;
  const meta = {
    guru: {
      title: "Tambah Massal Data Guru",
      guide: "Tempel 1 guru per baris (pisahkan dengan koma, titik koma, atau Tab dari Excel).",
      format: "Nama Lengkap, NIP, Jabatan (Guru Mapel/Kepala Sekolah), Status (PNS/PPPK/Honor Sekolah), Sertifikasi (Sudah/Belum)",
      placeholder: "Budi Santoso, S.Pd, 198501012010011001, Guru Mapel, PNS, Sudah\nSiti Rahma, , Guru Mapel, Honor Sekolah, Belum"
    },
    tendik: {
      title: "Tambah Massal Tenaga Kependidikan",
      guide: "Tempel 1 tenaga kependidikan per baris (pisahkan dengan koma, titik koma, atau Tab dari Excel).",
      format: "Nama Lengkap, NIP, Jabatan (Penjaga Sekolah/Petugas Perpustakaan/Petugas TU), Status (PNS/PPPK/Honor Sekolah)",
      placeholder: "Hasan Ali, , Penjaga Sekolah, Honor Sekolah\nRina Wati, 199002022019032001, Petugas TU, PPPK"
    },
    siswa: {
      title: "Tambah Massal Data Siswa",
      guide: "Tempel 1 siswa per baris (pisahkan dengan koma, titik koma, atau Tab dari Excel).",
      format: "Nama Lengkap, NIS, Kelas (VII.A-IX.B), JK (L/P)",
      placeholder: `Ahmad Fauzi, 2401, ${defaultKelas}, L\nDewi Lestari, 2402, ${defaultKelas}, P`
    }
  }[type];

  window.UI.openFormModal(
    meta.title,
    `<form id="formMassAdd">
      <p class="modal-desc" style="margin-bottom:8px;">${meta.guide}</p>
      <div style="font-size:0.78rem;background:#f4f5ff;padding:8px 12px;border-radius:10px;margin-bottom:10px;color:#1f235a;">
        <strong>Urutan Kolom:</strong> ${meta.format}
      </div>
      <div class="form-group">
        <label>Daftar Data (1 baris = 1 orang)</label>
        <textarea name="bulkText" rows="8" required placeholder="${meta.placeholder}"></textarea>
      </div>
      <div class="form-actions">
        <button type="submit" class="btn-primary"><i class="fa-solid fa-layer-group"></i> Tambahkan Semua</button>
        <button type="button" class="btn-secondary" data-close-modal="genericModal">Batal</button>
      </div>
    </form>`,
    (body) => {
      body.querySelector("#formMassAdd").addEventListener("submit", (e) => {
        e.preventDefault();
        const raw = String(new FormData(e.target).get("bulkText") || "");
        const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        let added = 0;

        const activeM = window.DataStore.getCurrentMonthIdx();
        window.DataStore.freezePriorMonths(activeM);
        lines.forEach((line) => {
          const cols = splitMassLine(line);
          const nama = (cols[0] || "").trim();
          if (!nama) return;

          if (type === "guru") {
            yd.guru.push({
              id: window.DataStore.uid("gr"),
              nama,
              nip: (cols[1] || "").trim(),
              jabatan: normalizeJabatanGuru(cols[2]),
              status: normalizeStatusPegawai(cols[3]),
              sertifikasi: normalizeSertifikasi(cols[4]),
              mutasi: false,
              masukBulan: activeM,
              createdYear: window.DataStore.getActiveYear()
            });
          } else if (type === "tendik") {
            yd.tendik.push({
              id: window.DataStore.uid("td"),
              nama,
              nip: (cols[1] || "").trim(),
              jabatan: normalizeJabatanTendik(cols[2]),
              status: normalizeStatusPegawai(cols[3]),
              mutasi: false,
              masukBulan: activeM,
              createdYear: window.DataStore.getActiveYear()
            });
          } else {
            yd.siswa.push({
              id: window.DataStore.uid("sw"),
              nama,
              nis: (cols[1] || "").trim(),
              kelas: normalizeKelas(cols[2], defaultKelas),
              jk: normalizeJK(cols[3]),
              mutasi: false,
              masukBulan: activeM,
              createdYear: window.DataStore.getActiveYear(),
              statusAkhir: ""
            });
          }
          added += 1;
        });

        if (!added) {
          window.UI.toast("Tidak ada baris valid yang dapat ditambahkan.", "error");
          return;
        }

        if (added > 0) {
          const srcArr = type === "guru" ? yd.guru : type === "tendik" ? yd.tendik : yd.siswa;
          srcArr.slice(-added).forEach((rec) => window.DataStore.syncSnapshotRecord(type, rec, window.DataStore.getActiveYear(), activeM));
        }
        window.DataStore.save();
        window.UI.closeModal("genericModal");
        window.UI.toast(`${added} data berhasil diproses (nama/ID yang sama otomatis mengganti yang lama).`, "success");
        window.Views.identitas(rootContainer);
      });
    }
  );
}

function openImportExcelModal(type, yd, rootContainer, defaultKelas = "VII.A") {
  if (!window.UI.requireEdit()) return;
  const labelMap = { guru: "Guru", tendik: "Tenaga Kependidikan", siswa: "Siswa" };
  const label = labelMap[type];

  window.UI.openFormModal(
    `Import Excel Data ${label}`,
    `<div id="importWrap">
      <p class="modal-desc">Pilih file Excel (<strong>.xlsx / .xls / .csv</strong>). Nama kolom seperti <em>Nama / Nama Lengkap, NIP, NIS, Kelas, Jabatan, Status, Sertifikasi</em> akan disesuaikan otomatis.</p>
      <div class="form-actions" style="margin-bottom:12px;">
        <button type="button" class="btn-secondary btn-sm" id="btnDlTemplate">
          <i class="fa-solid fa-file-arrow-down"></i> Unduh Contoh Format Excel
        </button>
      </div>
      <div class="form-group">
        <label>Pilih File Excel</label>
        <input type="file" id="importFileInput" accept=".xlsx,.xls,.csv" />
      </div>
      <div id="importPreview" style="margin:10px 0;font-size:0.84rem;color:var(--muted);"></div>
      <div class="form-actions">
        <button type="button" class="btn-primary" id="btnConfirmImport" disabled>
          <i class="fa-solid fa-file-import"></i> Import ke Website
        </button>
        <button type="button" class="btn-secondary" data-close-modal="genericModal">Batal</button>
      </div>
    </div>`,
    (body) => {
      let parsedItems = [];
      const fileInput = body.querySelector("#importFileInput");
      const preview = body.querySelector("#importPreview");
      const btnConfirm = body.querySelector("#btnConfirmImport");

      body.querySelector("#btnDlTemplate").addEventListener("click", () => downloadTemplateExcel(type));

      fileInput.addEventListener("change", (e) => {
        parsedItems = [];
        btnConfirm.disabled = true;
        const file = e.target.files && e.target.files[0];
        if (!file) {
          preview.innerHTML = "";
          return;
        }
        if (typeof XLSX === "undefined") {
          window.UI.toast("Library Excel belum termuat. Periksa koneksi internet Anda.", "error");
          return;
        }

        const reader = new FileReader();
        reader.onload = (ev) => {
          try {
            const wb = XLSX.read(new Uint8Array(ev.target.result), { type: "array" });
            const sheet = wb.Sheets[wb.SheetNames[0]];
            const jsonRows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

            jsonRows.forEach((row) => {
              const nama = pickField(row, [
                "Nama Lengkap", "Nama", "Nama Guru", "Nama Siswa", "Nama Tendik",
                "Nama Pegawai", "Nama Lengkap dengan Gelar", "NAMA LENGKAP", "NAMA"
              ]);
              if (!nama) return;

              if (type === "guru") {
                parsedItems.push({
                  id: window.DataStore.uid("gr"),
                  nama,
                  nip: pickField(row, ["NIP", "NIP/NUPTK", "NUPTK"]),
                  jabatan: normalizeJabatanGuru(pickField(row, ["Jabatan", "Tugas", "Posisi"])),
                  status: normalizeStatusPegawai(pickField(row, ["Status", "Status Kepegawaian", "Kepegawaian", "Golongan"])),
                  sertifikasi: normalizeSertifikasi(pickField(row, ["Sertifikasi", "Sertifikat", "PPG"])),
                  mutasi: false,
                  masukBulan: 0
                });
              } else if (type === "tendik") {
                parsedItems.push({
                  id: window.DataStore.uid("td"),
                  nama,
                  nip: pickField(row, ["NIP", "NUPTK"]),
                  jabatan: normalizeJabatanTendik(pickField(row, ["Jabatan", "Tugas", "Posisi"])),
                  status: normalizeStatusPegawai(pickField(row, ["Status", "Status Kepegawaian", "Kepegawaian"])),
                  mutasi: false,
                  masukBulan: 0
                });
              } else {
                parsedItems.push({
                  id: window.DataStore.uid("sw"),
                  nama,
                  nis: pickField(row, ["NIS", "NISN", "Nomor Induk", "No Induk"]),
                  kelas: normalizeKelas(pickField(row, ["Kelas", "Rombel", "Kelas Saat Ini"]), defaultKelas),
                  jk: normalizeJK(pickField(row, ["Jenis Kelamin", "JK", "L/P", "Gender", "Kelamin"])),
                  mutasi: false,
                  masukBulan: 0,
                  statusAkhir: ""
                });
              }
            });

            if (!parsedItems.length) {
              preview.innerHTML = `<div class="form-error">Tidak ditemukan baris valid. Pastikan ada kolom <strong>Nama</strong> / <strong>Nama Lengkap</strong>.</div>`;
              return;
            }

            const sample = parsedItems.slice(0, 3).map((x) => window.UI.esc(x.nama)).join(", ");
            preview.innerHTML = `
              <div style="background:#dcfce7;color:#166534;padding:10px 12px;border-radius:10px;font-weight:700;">
                Ditemukan ${parsedItems.length} data ${label} siap diimport.<br>
                <span style="font-weight:500;font-size:0.8rem;">Contoh: ${sample}${parsedItems.length > 3 ? ", ..." : ""}</span>
              </div>`;
            btnConfirm.disabled = false;
          } catch (err) {
            preview.innerHTML = `<div class="form-error">Gagal membaca file Excel: ${window.UI.esc(err.message)}</div>`;
          }
        };
        reader.readAsArrayBuffer(file);
      });

      btnConfirm.addEventListener("click", () => {
        if (!parsedItems.length) return;
        const activeM = window.DataStore.getCurrentMonthIdx();
        window.DataStore.freezePriorMonths(activeM);
        const activeY = window.DataStore.getActiveYear();
        parsedItems.forEach((x) => { x.masukBulan = activeM; x.createdYear = activeY; });
        if (type === "guru") yd.guru = window.DataStore.upsertList(yd.guru, parsedItems, "guru", activeY, activeM);
        else if (type === "tendik") yd.tendik = window.DataStore.upsertList(yd.tendik, parsedItems, "tendik", activeY, activeM);
        else yd.siswa = window.DataStore.upsertList(yd.siswa, parsedItems, "siswa", activeY, activeM);

        window.DataStore.save();
        window.UI.closeModal("genericModal");
        window.UI.toast(`${parsedItems.length} data ${label} berhasil diimport (data yang sama otomatis mengganti yang lama).`, "success");
        window.Views.identitas(rootContainer);
      });
    }
  );
}

window.Views.identitas = function (container) {
  const st = window.Views.identitasState;
  const yd = window.DataStore.getYearData();
  const editable = window.UI.canEdit();

  container.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title"><i class="fa-solid fa-id-card-clip"></i> Identitas ${window.MONTHS[window.DataStore.getCurrentMonthIdx()]} ${window.DataStore.getActiveYear()}</h2>
          <p class="panel-sub">Kelola identitas Kepala Sekolah, Guru, Tenaga Kependidikan, dan Siswa (mendukung tambah massal & import Excel).</p>
        </div>
      </div>

      <div class="sub-tabs" id="identitasSubTabs">
        <button class="sub-tab ${st.subTab === "kepala" ? "active" : ""}" data-sub="kepala">
          <i class="fa-solid fa-user-tie"></i> Kepala Sekolah
        </button>
        <button class="sub-tab ${st.subTab === "guru" ? "active" : ""}" data-sub="guru">
          <i class="fa-solid fa-chalkboard-user"></i> Guru
        </button>
        <button class="sub-tab ${st.subTab === "tendik" ? "active" : ""}" data-sub="tendik">
          <i class="fa-solid fa-people-gear"></i> Tenaga Kependidikan
        </button>
        <button class="sub-tab ${st.subTab === "siswa" ? "active" : ""}" data-sub="siswa">
          <i class="fa-solid fa-user-graduate"></i> Siswa
        </button>
      </div>

      <div id="identitasContent"></div>
    </div>
  `;

  container.querySelectorAll("#identitasSubTabs .sub-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      st.subTab = btn.dataset.sub;
      window.Views.identitas(container);
    });
  });

  const target = document.getElementById("identitasContent");
  if (st.subTab === "kepala") renderKepala(target, yd, editable, container);
  if (st.subTab === "guru") renderGuru(target, yd, editable, container);
  if (st.subTab === "tendik") renderTendik(target, yd, editable, container);
  if (st.subTab === "siswa") renderSiswa(target, yd, editable, container);
};

function renderKepala(target, yd, editable, rootContainer) {
  const list = yd.kepalaSekolah || [];
  target.innerHTML = `
    <div class="panel-head">
      <div><strong>Identitas Kepala Sekolah</strong> <span class="panel-sub">(Nama Lengkap dengan gelar dan NIP)</span></div>
      <button class="btn-primary btn-sm" id="btnAddKepala" ${editable ? "" : "disabled"}>
        <i class="fa-solid fa-plus"></i> Tambah Kepala Sekolah
      </button>
    </div>
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th class="text-center">No</th>
            <th>Nama Lengkap dengan Gelar</th>
            <th>NIP</th>
            <th class="text-center">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${
            list.length
              ? list
                  .map(
                    (x, i) => `
                <tr>
                  <td class="text-center">${i + 1}</td>
                  <td>${window.UI.esc(x.nama)}</td>
                  <td>${window.UI.esc(x.nip || "-")}</td>
                  <td class="text-center">
                    <button class="btn-secondary btn-sm" data-edit-ks="${x.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-danger btn-sm" data-del-ks="${x.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-trash"></i></button>
                  </td>
                </tr>`
                  )
                  .join("")
              : `<tr><td colspan="4" class="empty-state"><i class="fa-regular fa-folder-open"></i>Belum ada data kepala sekolah.</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;

  const openKsForm = (item = null) => {
    if (!window.UI.requireEdit()) return;
    window.UI.openFormModal(
      item ? "Edit Kepala Sekolah" : "Tambah Kepala Sekolah",
      `<form id="formKs">
        <div class="form-group">
          <label>Nama Lengkap dengan Gelar</label>
          <input type="text" name="nama" required value="${window.UI.esc(item ? item.nama : "")}" placeholder="Contoh: Drs. Ahmad, S.Pd">
        </div>
        <div class="form-group">
          <label>NIP</label>
          <input type="text" name="nip" value="${window.UI.esc(item ? item.nip : "")}" placeholder="Masukkan NIP">
        </div>
        <div class="form-actions">
          <button type="submit" class="btn-primary"><i class="fa-solid fa-floppy-disk"></i> Simpan</button>
          <button type="button" class="btn-secondary" data-close-modal="genericModal">Batal</button>
        </div>
      </form>`,
      (body) => {
        body.querySelector("#formKs").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const payload = { nama: String(fd.get("nama")).trim(), nip: String(fd.get("nip")).trim() };
          if (item) {
            Object.assign(item, payload);
          } else {
            yd.kepalaSekolah.push(Object.assign({ id: window.DataStore.uid("ks") }, payload));
          }
          window.DataStore.save();
          window.UI.closeModal("genericModal");
          window.UI.toast("Data kepala sekolah tersimpan.", "success");
          window.Views.identitas(rootContainer);
        });
      }
    );
  };

  target.querySelector("#btnAddKepala")?.addEventListener("click", () => openKsForm());
  target.querySelectorAll("[data-edit-ks]").forEach((b) =>
    b.addEventListener("click", () => openKsForm(list.find((x) => x.id === b.dataset.editKs)))
  );
  target.querySelectorAll("[data-del-ks]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!window.UI.requireEdit()) return;
      if (!confirm("Hapus data kepala sekolah ini?")) return;
      yd.kepalaSekolah = yd.kepalaSekolah.filter((x) => x.id !== b.dataset.delKs);
      window.DataStore.save();
      window.UI.toast("Data kepala sekolah dihapus.", "info");
      window.Views.identitas(rootContainer);
    })
  );
}

function renderGuru(target, yd, editable, rootContainer) {
  const activeY = window.DataStore.getActiveYear();
  const activeM = window.DataStore.getCurrentMonthIdx();
  const activeGuru = window.DataStore.sortGuru((window.DataStore.getRosterForMonth(activeY, activeM).guru) || []);
  target.innerHTML = `
    <div class="panel-head">
      <div>
        <strong>Identitas Guru</strong>
        <div class="panel-sub">Otomatis urut: Kepala Sekolah &rarr; Guru Mapel PNS &rarr; PPPK &rarr; Honor Sekolah.</div>
      </div>
      <div class="form-actions" style="margin:0;">
        <button class="btn-secondary btn-sm" id="btnImportGuru" ${editable ? "" : "disabled"}>
          <i class="fa-solid fa-file-excel"></i> Import Excel
        </button>
        <button class="btn-secondary btn-sm" id="btnMassGuru" ${editable ? "" : "disabled"}>
          <i class="fa-solid fa-layer-group"></i> Tambah Massal
        </button>
        <button class="btn-primary btn-sm" id="btnAddGuru" ${editable ? "" : "disabled"}>
          <i class="fa-solid fa-plus"></i> Tambah Guru
        </button>
      </div>
    </div>
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th class="text-center">No</th>
            <th>Nama Lengkap</th>
            <th>NIP</th>
            <th>Jabatan</th>
            <th>Status</th>
            <th>Sertifikasi</th>
            <th class="text-center">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${
            activeGuru.length
              ? activeGuru
                  .map(
                    (g, i) => `
                <tr>
                  <td class="text-center">${i + 1}</td>
                  <td>${window.UI.esc(g.nama)}</td>
                  <td>${window.UI.esc(g.nip || "-")}</td>
                  <td>${window.UI.esc(g.jabatan || "Guru Mapel")}</td>
                  <td><span class="badge badge-${(g.status || "Honor Sekolah") === "PNS" ? "pns" : g.status === "PPPK" ? "pppk" : "honor"}">${window.UI.esc(g.status || "Honor Sekolah")}</span></td>
                  <td><span class="badge ${g.sertifikasi === "Sudah" ? "badge-ok" : "badge-no"}">${window.UI.esc(g.sertifikasi || "Belum")}</span></td>
                  <td class="text-center">
                    <button class="btn-secondary btn-sm" title="Edit" data-edit-g="${g.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-warning btn-sm" title="Mutasi Keluar" data-mutasi-g="${g.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-right-from-bracket"></i></button>
                    <button class="btn-danger btn-sm" title="Hapus" data-del-g="${g.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-trash"></i></button>
                  </td>
                </tr>`
                  )
                  .join("")
              : `<tr><td colspan="7" class="empty-state"><i class="fa-solid fa-chalkboard"></i>Belum ada data guru.</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;

  target.querySelector("#btnImportGuru")?.addEventListener("click", () => openImportExcelModal("guru", yd, rootContainer));
  target.querySelector("#btnMassGuru")?.addEventListener("click", () => openMassAddModal("guru", yd, rootContainer));

  const openGuruForm = (item = null) => {
    if (!window.UI.requireEdit()) return;
    let jabatan = item ? item.jabatan || "Guru Mapel" : "Guru Mapel";
    let status = item ? item.status || "PNS" : "PNS";
    let sertifikasi = item ? item.sertifikasi || "Belum" : "Belum";

    window.UI.openFormModal(
      item ? "Edit Data Guru" : "Tambah Data Guru",
      `<form id="formGuru">
        <div class="form-group">
          <label>Nama Lengkap</label>
          <input type="text" name="nama" required value="${window.UI.esc(item ? item.nama : "")}" placeholder="Nama lengkap guru">
        </div>
        <div class="form-group">
          <label>NIP</label>
          <input type="text" name="nip" value="${window.UI.esc(item ? item.nip : "")}" placeholder="NIP (kosongkan jika tidak ada)">
        </div>
        <div class="form-group">
          <label>Jabatan</label>
          <div class="toggle-group" id="tgJabatanGuru">
            <button type="button" class="toggle-btn ${jabatan === "Guru Mapel" ? "active" : ""}" data-val="Guru Mapel">Guru Mapel</button>
            <button type="button" class="toggle-btn ${jabatan === "Kepala Sekolah" ? "active" : ""}" data-val="Kepala Sekolah">Kepala Sekolah</button>
          </div>
        </div>
        <div class="form-group">
          <label>Status Kepegawaian</label>
          <div class="toggle-group" id="tgStatusGuru">
            <button type="button" class="toggle-btn ${status === "PNS" ? "active" : ""}" data-val="PNS">PNS</button>
            <button type="button" class="toggle-btn ${status === "PPPK" ? "active" : ""}" data-val="PPPK">PPPK</button>
            <button type="button" class="toggle-btn ${status === "Honor Sekolah" ? "active" : ""}" data-val="Honor Sekolah">Honor Sekolah</button>
          </div>
        </div>
        <div class="form-group">
          <label>Sertifikasi</label>
          <div class="toggle-group" id="tgSertifGuru">
            <button type="button" class="toggle-btn ${sertifikasi === "Sudah" ? "active" : ""}" data-val="Sudah">Sudah</button>
            <button type="button" class="toggle-btn ${sertifikasi === "Belum" ? "active" : ""}" data-val="Belum">Belum</button>
          </div>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn-primary"><i class="fa-solid fa-floppy-disk"></i> Simpan</button>
          <button type="button" class="btn-secondary" data-close-modal="genericModal">Batal</button>
        </div>
      </form>`,
      (body) => {
        const bindToggle = (sel, setter) => {
          body.querySelectorAll(sel + " .toggle-btn").forEach((b) => {
            b.addEventListener("click", () => {
              body.querySelectorAll(sel + " .toggle-btn").forEach((x) => x.classList.remove("active"));
              b.classList.add("active");
              setter(b.dataset.val);
            });
          });
        };
        bindToggle("#tgJabatanGuru", (v) => (jabatan = v));
        bindToggle("#tgStatusGuru", (v) => (status = v));
        bindToggle("#tgSertifGuru", (v) => (sertifikasi = v));

        body.querySelector("#formGuru").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const payload = {
            nama: String(fd.get("nama")).trim(),
            nip: String(fd.get("nip")).trim(),
            jabatan,
            status,
            sertifikasi
          };
          const activeM = window.DataStore.getCurrentMonthIdx();
          window.DataStore.freezePriorMonths(activeM);
          if (item) {
            Object.assign(item, payload);
            window.DataStore.syncSnapshotRecord("guru", item, window.DataStore.getActiveYear(), activeM);
          } else {
            const rec = Object.assign({ id: window.DataStore.uid("gr"), mutasi: false, masukBulan: activeM, createdYear: window.DataStore.getActiveYear() }, payload);
            yd.guru.push(rec);
            window.DataStore.syncSnapshotRecord("guru", rec, window.DataStore.getActiveYear(), activeM);
          }
          window.DataStore.save();
          window.UI.closeModal("genericModal");
          window.UI.toast("Data guru berhasil disimpan.", "success");
          window.Views.identitas(rootContainer);
        });
      }
    );
  };

  target.querySelector("#btnAddGuru")?.addEventListener("click", () => openGuruForm());
  target.querySelectorAll("[data-edit-g]").forEach((b) =>
    b.addEventListener("click", () => openGuruForm(yd.guru.find((x) => x.id === b.dataset.editG)))
  );
  target.querySelectorAll("[data-mutasi-g]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!window.UI.requireEdit()) return;
      const g = yd.guru.find((x) => x.id === b.dataset.mutasiG);
      if (!g || !confirm(`Mutasi keluar guru "${g.nama}"?`)) return;
      const activeM = window.DataStore.getCurrentMonthIdx();
      window.DataStore.freezePriorMonths(activeM);
      g.mutasi = true;
      g.mutasiBulan = activeM;
      window.DataStore.removeSnapshotRecord("guru", g.id, window.DataStore.getActiveYear(), activeM);
      window.DataStore.save();
      window.UI.toast(`${g.nama} dipindahkan ke Mutasi Keluar.`, "info");
      window.Views.identitas(rootContainer);
    })
  );
  target.querySelectorAll("[data-del-g]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!window.UI.requireEdit()) return;
      if (!confirm("Hapus data guru ini?")) return;
      window.DataStore.freezePriorMonths(window.DataStore.getCurrentMonthIdx());
      yd.guru = yd.guru.filter((x) => x.id !== b.dataset.delG);
      window.DataStore.removeSnapshotRecord("guru", b.dataset.delG);
      window.DataStore.save();
      window.UI.toast("Data guru dihapus.", "info");
      window.Views.identitas(rootContainer);
    })
  );
}

function renderTendik(target, yd, editable, rootContainer) {
  const activeY = window.DataStore.getActiveYear();
  const activeM = window.DataStore.getCurrentMonthIdx();
  const list = window.DataStore.sortTendik((window.DataStore.getRosterForMonth(activeY, activeM).tendik) || []);
  target.innerHTML = `
    <div class="panel-head">
      <div>
        <strong>Identitas Tenaga Kependidikan</strong>
        <div class="panel-sub">Otomatis urut: PNS &rarr; PPPK &rarr; Honor Sekolah.</div>
      </div>
      <div class="form-actions" style="margin:0;">
        <button class="btn-secondary btn-sm" id="btnImportTendik" ${editable ? "" : "disabled"}>
          <i class="fa-solid fa-file-excel"></i> Import Excel
        </button>
        <button class="btn-secondary btn-sm" id="btnMassTendik" ${editable ? "" : "disabled"}>
          <i class="fa-solid fa-layer-group"></i> Tambah Massal
        </button>
        <button class="btn-primary btn-sm" id="btnAddTendik" ${editable ? "" : "disabled"}>
          <i class="fa-solid fa-plus"></i> Tambah Tenaga Kependidikan
        </button>
      </div>
    </div>
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th class="text-center">No</th>
            <th>Nama Lengkap</th>
            <th>NIP</th>
            <th>Jabatan</th>
            <th>Status</th>
            <th class="text-center">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${
            list.length
              ? list
                  .map(
                    (t, i) => `
                <tr>
                  <td class="text-center">${i + 1}</td>
                  <td>${window.UI.esc(t.nama)}</td>
                  <td>${window.UI.esc(t.nip || "-")}</td>
                  <td>${window.UI.esc(t.jabatan || "Petugas TU")}</td>
                  <td><span class="badge badge-${t.status === "PNS" ? "pns" : t.status === "PPPK" ? "pppk" : "honor"}">${window.UI.esc(t.status || "Honor Sekolah")}</span></td>
                  <td class="text-center">
                    <button class="btn-secondary btn-sm" title="Edit" data-edit-t="${t.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-warning btn-sm" title="Mutasi Keluar" data-mutasi-t="${t.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-right-from-bracket"></i></button>
                    <button class="btn-danger btn-sm" title="Hapus" data-del-t="${t.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-trash"></i></button>
                  </td>
                </tr>`
                  )
                  .join("")
              : `<tr><td colspan="6" class="empty-state"><i class="fa-solid fa-users"></i>Belum ada data tenaga kependidikan.</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;

  target.querySelector("#btnImportTendik")?.addEventListener("click", () => openImportExcelModal("tendik", yd, rootContainer));
  target.querySelector("#btnMassTendik")?.addEventListener("click", () => openMassAddModal("tendik", yd, rootContainer));

  const openTendikForm = (item = null) => {
    if (!window.UI.requireEdit()) return;
    let jabatan = item ? item.jabatan || "Petugas TU" : "Petugas TU";
    let status = item ? item.status || "Honor Sekolah" : "Honor Sekolah";

    window.UI.openFormModal(
      item ? "Edit Tenaga Kependidikan" : "Tambah Tenaga Kependidikan",
      `<form id="formTendik">
        <div class="form-group">
          <label>Nama Lengkap</label>
          <input type="text" name="nama" required value="${window.UI.esc(item ? item.nama : "")}" placeholder="Nama lengkap">
        </div>
        <div class="form-group">
          <label>NIP</label>
          <input type="text" name="nip" value="${window.UI.esc(item ? item.nip : "")}" placeholder="NIP (opsional)">
        </div>
        <div class="form-group">
          <label>Jabatan</label>
          <div class="toggle-group" id="tgJabatanTendik">
            <button type="button" class="toggle-btn ${jabatan === "Penjaga Sekolah" ? "active" : ""}" data-val="Penjaga Sekolah">Penjaga Sekolah</button>
            <button type="button" class="toggle-btn ${jabatan === "Petugas Perpustakaan" ? "active" : ""}" data-val="Petugas Perpustakaan">Petugas Perpustakaan</button>
            <button type="button" class="toggle-btn ${jabatan === "Petugas TU" ? "active" : ""}" data-val="Petugas TU">Petugas TU</button>
          </div>
        </div>
        <div class="form-group">
          <label>Status Kepegawaian</label>
          <div class="toggle-group" id="tgStatusTendik">
            <button type="button" class="toggle-btn ${status === "PNS" ? "active" : ""}" data-val="PNS">PNS</button>
            <button type="button" class="toggle-btn ${status === "PPPK" ? "active" : ""}" data-val="PPPK">PPPK</button>
            <button type="button" class="toggle-btn ${status === "Honor Sekolah" ? "active" : ""}" data-val="Honor Sekolah">Honor Sekolah</button>
          </div>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn-primary"><i class="fa-solid fa-floppy-disk"></i> Simpan</button>
          <button type="button" class="btn-secondary" data-close-modal="genericModal">Batal</button>
        </div>
      </form>`,
      (body) => {
        const bindToggle = (sel, setter) => {
          body.querySelectorAll(sel + " .toggle-btn").forEach((b) => {
            b.addEventListener("click", () => {
              body.querySelectorAll(sel + " .toggle-btn").forEach((x) => x.classList.remove("active"));
              b.classList.add("active");
              setter(b.dataset.val);
            });
          });
        };
        bindToggle("#tgJabatanTendik", (v) => (jabatan = v));
        bindToggle("#tgStatusTendik", (v) => (status = v));

        body.querySelector("#formTendik").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const payload = {
            nama: String(fd.get("nama")).trim(),
            nip: String(fd.get("nip")).trim(),
            jabatan,
            status
          };
          const activeM = window.DataStore.getCurrentMonthIdx();
          window.DataStore.freezePriorMonths(activeM);
          if (item) {
            Object.assign(item, payload);
            window.DataStore.syncSnapshotRecord("tendik", item, window.DataStore.getActiveYear(), activeM);
          } else {
            const rec = Object.assign({ id: window.DataStore.uid("td"), mutasi: false, masukBulan: activeM, createdYear: window.DataStore.getActiveYear() }, payload);
            yd.tendik.push(rec);
            window.DataStore.syncSnapshotRecord("tendik", rec, window.DataStore.getActiveYear(), activeM);
          }
          window.DataStore.save();
          window.UI.closeModal("genericModal");
          window.UI.toast("Data tenaga kependidikan tersimpan.", "success");
          window.Views.identitas(rootContainer);
        });
      }
    );
  };

  target.querySelector("#btnAddTendik")?.addEventListener("click", () => openTendikForm());
  target.querySelectorAll("[data-edit-t]").forEach((b) =>
    b.addEventListener("click", () => openTendikForm(yd.tendik.find((x) => x.id === b.dataset.editT)))
  );
  target.querySelectorAll("[data-mutasi-t]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!window.UI.requireEdit()) return;
      const t = yd.tendik.find((x) => x.id === b.dataset.mutasiT);
      if (!t || !confirm(`Mutasi keluar "${t.nama}"?`)) return;
      const activeM = window.DataStore.getCurrentMonthIdx();
      window.DataStore.freezePriorMonths(activeM);
      t.mutasi = true;
      t.mutasiBulan = activeM;
      window.DataStore.removeSnapshotRecord("tendik", t.id, window.DataStore.getActiveYear(), activeM);
      window.DataStore.save();
      window.UI.toast(`${t.nama} dipindahkan ke Mutasi Keluar.`, "info");
      window.Views.identitas(rootContainer);
    })
  );
  target.querySelectorAll("[data-del-t]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!window.UI.requireEdit()) return;
      if (!confirm("Hapus data tenaga kependidikan ini?")) return;
      window.DataStore.freezePriorMonths(window.DataStore.getCurrentMonthIdx());
      yd.tendik = yd.tendik.filter((x) => x.id !== b.dataset.delT);
      window.DataStore.removeSnapshotRecord("tendik", b.dataset.delT);
      window.DataStore.save();
      window.UI.toast("Data tenaga kependidikan dihapus.", "info");
      window.Views.identitas(rootContainer);
    })
  );
}

function renderSiswa(target, yd, editable, rootContainer) {
  const st = window.Views.identitasState;
  const activeY = window.DataStore.getActiveYear();
  const activeM = window.DataStore.getCurrentMonthIdx();
  const activeAll = window.DataStore.sortSiswa((window.DataStore.getRosterForMonth(activeY, activeM).siswa) || []);
  const filtered = st.siswaFilter === "SEMUA" ? activeAll : activeAll.filter((s) => s.kelas === st.siswaFilter);
  const defaultCls = st.siswaFilter === "SEMUA" ? "VII.A" : st.siswaFilter;

  target.innerHTML = `
    <div class="panel-head">
      <div>
        <strong>Identitas Siswa</strong>
        <div class="panel-sub">Tersusun berdasarkan abjad per kelas (VII.A &ndash; IX.B).</div>
      </div>
      <div class="form-actions" style="margin:0;">
        <button class="btn-secondary btn-sm" id="btnImportSiswa" ${editable ? "" : "disabled"}>
          <i class="fa-solid fa-file-excel"></i> Import Excel
        </button>
        <button class="btn-secondary btn-sm" id="btnMassSiswa" ${editable ? "" : "disabled"}>
          <i class="fa-solid fa-layer-group"></i> Tambah Massal
        </button>
        <button class="btn-primary btn-sm" id="btnAddSiswa" ${editable ? "" : "disabled"}>
          <i class="fa-solid fa-plus"></i> Tambah Siswa
        </button>
      </div>
    </div>

    <div class="toggle-group" style="margin-bottom:14px;" id="siswaFilterGroup">
      <button class="toggle-btn ${st.siswaFilter === "SEMUA" ? "active" : ""}" data-cls="SEMUA">Semua Kelas</button>
      ${window.CLASSES.map((c) => `<button class="toggle-btn ${st.siswaFilter === c ? "active" : ""}" data-cls="${c}">${c}</button>`).join("")}
    </div>

    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th class="text-center">No</th>
            <th>Nama Siswa</th>
            <th>NIS</th>
            <th class="text-center">JK</th>
            <th class="text-center">Kelas</th>
            <th class="text-center">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${
            filtered.length
              ? filtered
                  .map(
                    (s, i) => `
                <tr>
                  <td class="text-center">${i + 1}</td>
                  <td>${window.UI.esc(s.nama)}</td>
                  <td>${window.UI.esc(s.nis || "-")}</td>
                  <td class="text-center"><span class="badge ${s.jk === "P" ? "badge-jk-p" : s.jk === "L" ? "badge-jk-l" : ""}">${window.UI.esc(s.jk || "-")}</span></td>
                  <td class="text-center"><span class="badge badge-pns">${window.UI.esc(s.kelas)}</span></td>
                  <td class="text-center">
                    <button class="btn-secondary btn-sm" title="Edit" data-edit-s="${s.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-warning btn-sm" title="Mutasi Keluar" data-mutasi-s="${s.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-right-from-bracket"></i></button>
                    <button class="btn-danger btn-sm" title="Hapus" data-del-s="${s.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-trash"></i></button>
                  </td>
                </tr>`
                  )
                  .join("")
              : `<tr><td colspan="6" class="empty-state"><i class="fa-solid fa-user-graduate"></i>Belum ada data siswa pada kelas ini.</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;

  target.querySelector("#btnImportSiswa")?.addEventListener("click", () => openImportExcelModal("siswa", yd, rootContainer, defaultCls));
  target.querySelector("#btnMassSiswa")?.addEventListener("click", () => openMassAddModal("siswa", yd, rootContainer, defaultCls));

  target.querySelectorAll("#siswaFilterGroup .toggle-btn").forEach((b) =>
    b.addEventListener("click", () => {
      st.siswaFilter = b.dataset.cls;
      window.Views.identitas(rootContainer);
    })
  );

  const openSiswaForm = (item = null) => {
    if (!window.UI.requireEdit()) return;
    let kelas = item ? item.kelas : defaultCls;
    let jk = item ? (item.jk || "L") : "L";

    window.UI.openFormModal(
      item ? "Edit Data Siswa" : "Tambah Data Siswa",
      `<form id="formSiswa">
        <div class="form-group">
          <label>Nama Lengkap Siswa</label>
          <input type="text" name="nama" required value="${window.UI.esc(item ? item.nama : "")}" placeholder="Nama lengkap siswa">
        </div>
        <div class="form-group">
          <label>NIS</label>
          <input type="text" name="nis" value="${window.UI.esc(item ? item.nis : "")}" placeholder="Nomor Induk Siswa">
        </div>
        <div class="form-group">
          <label>Jenis Kelamin</label>
          <div class="toggle-group" id="tgJkSiswa">
            <button type="button" class="toggle-btn ${jk === "L" ? "active" : ""}" data-val="L">Laki-laki (L)</button>
            <button type="button" class="toggle-btn ${jk === "P" ? "active" : ""}" data-val="P">Perempuan (P)</button>
          </div>
        </div>
        <div class="form-group">
          <label>Kelas</label>
          <div class="toggle-group" id="tgKelasSiswa">
            ${window.CLASSES.map((c) => `<button type="button" class="toggle-btn ${kelas === c ? "active" : ""}" data-val="${c}">${c}</button>`).join("")}
          </div>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn-primary"><i class="fa-solid fa-floppy-disk"></i> Simpan</button>
          <button type="button" class="btn-secondary" data-close-modal="genericModal">Batal</button>
        </div>
      </form>`,
      (body) => {
        body.querySelectorAll("#tgJkSiswa .toggle-btn").forEach((b) =>
          b.addEventListener("click", () => {
            body.querySelectorAll("#tgJkSiswa .toggle-btn").forEach((x) => x.classList.remove("active"));
            b.classList.add("active");
            jk = b.dataset.val;
          })
        );
        body.querySelectorAll("#tgKelasSiswa .toggle-btn").forEach((b) =>
          b.addEventListener("click", () => {
            body.querySelectorAll("#tgKelasSiswa .toggle-btn").forEach((x) => x.classList.remove("active"));
            b.classList.add("active");
            kelas = b.dataset.val;
          })
        );
        body.querySelector("#formSiswa").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const payload = {
            nama: String(fd.get("nama")).trim(),
            nis: String(fd.get("nis")).trim(),
            kelas,
            jk
          };
          const activeM = window.DataStore.getCurrentMonthIdx();
          window.DataStore.freezePriorMonths(activeM);
          if (item) {
            Object.assign(item, payload);
            window.DataStore.syncSnapshotRecord("siswa", item, window.DataStore.getActiveYear(), activeM);
          } else {
            const rec = Object.assign({ id: window.DataStore.uid("sw"), mutasi: false, masukBulan: activeM, createdYear: window.DataStore.getActiveYear(), statusAkhir: "" }, payload);
            yd.siswa.push(rec);
            window.DataStore.syncSnapshotRecord("siswa", rec, window.DataStore.getActiveYear(), activeM);
          }
          window.DataStore.save();
          window.UI.closeModal("genericModal");
          window.UI.toast("Data siswa berhasil disimpan.", "success");
          window.Views.identitas(rootContainer);
        });
      }
    );
  };

  target.querySelector("#btnAddSiswa")?.addEventListener("click", () => openSiswaForm());
  target.querySelectorAll("[data-edit-s]").forEach((b) =>
    b.addEventListener("click", () => openSiswaForm(yd.siswa.find((x) => x.id === b.dataset.editS)))
  );
  target.querySelectorAll("[data-mutasi-s]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!window.UI.requireEdit()) return;
      const s = yd.siswa.find((x) => x.id === b.dataset.mutasiS);
      if (!s || !confirm(`Mutasi keluar siswa "${s.nama}" dari kelas ${s.kelas}?`)) return;
      const activeM = window.DataStore.getCurrentMonthIdx();
      window.DataStore.freezePriorMonths(activeM);
      s.mutasi = true;
      s.mutasiKelasAwal = s.kelas;
      s.mutasiBulan = activeM;
      window.DataStore.removeSnapshotRecord("siswa", s.id, window.DataStore.getActiveYear(), activeM);
      window.DataStore.save();
      window.UI.toast(`${s.nama} dipindahkan ke Mutasi Keluar.`, "info");
      window.Views.identitas(rootContainer);
    })
  );
  target.querySelectorAll("[data-del-s]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!window.UI.requireEdit()) return;
      if (!confirm("Hapus data siswa ini?")) return;
      window.DataStore.freezePriorMonths(window.DataStore.getCurrentMonthIdx());
      yd.siswa = yd.siswa.filter((x) => x.id !== b.dataset.delS);
      window.DataStore.removeSnapshotRecord("siswa", b.dataset.delS);
      window.DataStore.save();
      window.UI.toast("Data siswa dihapus.", "info");
      window.Views.identitas(rootContainer);
    })
  );
};
