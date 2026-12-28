// Kategori: Unduh Excel (A4 Landscape)
// Kartu yang dipertahankan: Sarana dan Prasarana, Rekap Absen Guru & Tendik, Rekap Absen Siswa
window.Views = window.Views || {};

function downloadXlsx(filename, sheetName, rows) {
  if (typeof XLSX === "undefined") {
    window.UI.toast("Library Excel belum termuat. Periksa koneksi internet Anda.", "error");
    return;
  }
  const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Keterangan: "Belum ada data" }]);
  // Pengaturan kertas A4 Landscape
  ws["!pageSetup"] = { orientation: "landscape", paperSize: 9 };
  // Lebar kolom otomatis
  const keys = Object.keys(rows[0] || { Keterangan: "" });
  ws["!cols"] = keys.map((k) => ({ wch: Math.max(14, k.length + 4) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename);
  window.UI.toast(`File ${filename} berhasil diunduh.`, "success");
}

window.Views.excel = function (container) {
  const year = window.DataStore.getActiveYear();
  const yd = window.DataStore.getYearData(year);
  const editable = window.UI.canEdit();

  container.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title"><i class="fa-solid fa-file-excel"></i> Unduh Excel (A4 Landscape)</h2>
          <p class="panel-sub">Semua file Excel disusun rapi dari data web tahun ${year} dengan orientasi kertas A4 landscape.</p>
        </div>
      </div>

      <div class="export-grid">
        <div class="export-card">
          <div>
            <div class="export-card-icon ic-umum"><i class="fa-solid fa-boxes-stacked"></i></div>
            <h3 style="margin:10px 0 4px;">Sarana dan Prasarana</h3>
            <p class="panel-sub">${(yd.sarpras || []).length} item tercatat.</p>
          </div>
          <div class="form-actions" style="margin:0;">
            <button class="btn-secondary btn-sm" id="manageSarpras" ${editable ? "" : "disabled"}><i class="fa-solid fa-plus"></i> Kelola</button>
            <button class="btn-primary btn-sm" id="expSarpras"><i class="fa-solid fa-download"></i> Unduh</button>
          </div>
        </div>

        <div class="export-card">
          <div>
            <div class="export-card-icon ic-rekap"><i class="fa-solid fa-clipboard-check"></i></div>
            <h3 style="margin:10px 0 4px;">Rekap Absen Guru & Tendik</h3>
            <p class="panel-sub">Rekapitulasi tahunan otomatis tahun ${year}.</p>
          </div>
          <button class="btn-primary btn-sm" id="expRekapGuru"><i class="fa-solid fa-download"></i> Unduh Excel</button>
        </div>

        <div class="export-card">
          <div>
            <div class="export-card-icon ic-excel"><i class="fa-solid fa-chart-simple"></i></div>
            <h3 style="margin:10px 0 4px;">Rekap Absen Siswa</h3>
            <p class="panel-sub">Rekapitulasi tahunan seluruh kelas tahun ${year}.</p>
          </div>
          <button class="btn-primary btn-sm" id="expRekapSiswa"><i class="fa-solid fa-download"></i> Unduh Excel</button>
        </div>
      </div>
    </div>
  `;

  container.querySelector("#expSarpras").addEventListener("click", () => {
    const rows = (yd.sarpras || []).map((x, i) => ({
      No: i + 1,
      "Nama Barang / Ruang": x.nama,
      Jumlah: x.jumlah,
      Kondisi: x.kondisi,
      Keterangan: x.keterangan || "-"
    }));
    downloadXlsx(`Sarana_Prasarana_${year}.xlsx`, "Sarpras", rows);
  });

  container.querySelector("#expRekapGuru").addEventListener("click", () => {
    const rows = window.RekapHelper.computeGuruRows(yd, "tahunan", 0, 1).map((r, i) => ({
      No: i + 1,
      Nama: r.nama,
      NIP: r.nip,
      Kategori: r.kategori,
      Hadir: r.H,
      Alpa: r.A,
      Izin: r.I,
      Sakit: r.S,
      Libur: r.L
    }));
    downloadXlsx(`Rekap_Absen_Guru_Tendik_${year}.xlsx`, "Rekap Guru Tendik", rows);
  });

  container.querySelector("#expRekapSiswa").addEventListener("click", () => {
    const rows = [];
    window.CLASSES.forEach((cls) => {
      window.RekapHelper.computeSiswaRows(yd, cls, "tahunan", 0, 1).forEach((r) => {
        rows.push({
          No: rows.length + 1,
          Kelas: cls,
          "Nama Siswa": r.nama,
          NIS: r.nis,
          Hadir: r.H,
          Alpa: r.A,
          Izin: r.I,
          Sakit: r.S,
          Libur: r.L
        });
      });
    });
    downloadXlsx(`Rekap_Absen_Siswa_${year}.xlsx`, "Rekap Siswa", rows);
  });

  // Modal Tambah Sarpras
  container.querySelector("#manageSarpras")?.addEventListener("click", () => {
    if (!window.UI.requireEdit()) return;
    window.UI.openFormModal(
      "Tambah Data Sarana & Prasarana",
      `<form id="formSarpras">
        <div class="form-group"><label>Nama Barang / Ruangan</label><input type="text" name="nama" required></div>
        <div class="form-grid">
          <div class="form-group"><label>Jumlah</label><input type="number" name="jumlah" min="0" value="1" required></div>
          <div class="form-group"><label>Kondisi</label>
            <select name="kondisi"><option>Baik</option><option>Rusak Ringan</option><option>Rusak Berat</option></select>
          </div>
        </div>
        <div class="form-group"><label>Keterangan</label><input type="text" name="keterangan"></div>
        <div class="form-actions">
          <button type="submit" class="btn-primary"><i class="fa-solid fa-plus"></i> Tambah</button>
          <button type="button" class="btn-secondary" data-close-modal="genericModal">Tutup</button>
        </div>
      </form>`,
      (body) => {
        body.querySelector("#formSarpras").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          yd.sarpras.push({
            id: window.DataStore.uid("sp"),
            nama: String(fd.get("nama")).trim(),
            jumlah: Number(fd.get("jumlah")) || 0,
            kondisi: String(fd.get("kondisi")),
            keterangan: String(fd.get("keterangan") || "").trim()
          });
          window.DataStore.save();
          window.UI.closeModal("genericModal");
          window.UI.toast("Data sarana prasarana ditambahkan.", "success");
          window.Views.excel(container);
        });
      }
    );
  });
};
