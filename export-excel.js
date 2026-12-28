// Kategori: Unduh Excel (A4 Landscape)
// Hanya memuat Rekap Absen Guru & Tendik dan Rekap Absen Siswa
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

  container.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title"><i class="fa-solid fa-file-excel"></i> Unduh Excel (A4 Landscape)</h2>
          <p class="panel-sub">File Excel disusun rapi dari data web tahun ${year} dengan orientasi kertas A4 landscape.</p>
        </div>
      </div>

      <div class="export-grid">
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
};
