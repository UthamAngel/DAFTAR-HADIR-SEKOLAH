// Kategori: Data Umum (Identitas Sekolah) + Grafik Batang Rekap Absen & Cetak PDF A4
window.Views = window.Views || {};

window.Views.dataUmumState = {
  chartTab: "guru", // guru | siswa
  monthIdx: new Date().getMonth()
};

function computeSummaryTotals(yd, chartTab, monthIdx) {
  const totals = { H: 0, A: 0, I: 0, S: 0, L: 0 };
  if (!window.RekapHelper) return totals;

  if (chartTab === "guru") {
    const rows = window.RekapHelper.computeGuruRows(yd, "bulanan", monthIdx, 1);
    rows.forEach((r) => {
      totals.H += r.H;
      totals.A += r.A;
      totals.I += r.I;
      totals.S += r.S;
      totals.L += r.L;
    });
  } else {
    window.CLASSES.forEach((cls) => {
      const rows = window.RekapHelper.computeSiswaRows(yd, cls, "bulanan", monthIdx, 1);
      rows.forEach((r) => {
        totals.H += r.H;
        totals.A += r.A;
        totals.I += r.I;
        totals.S += r.S;
        totals.L += r.L;
      });
    });
  }
  return totals;
}

function buildRekapVBarHtml(chartItems, grandTotal, maxVal) {
  return `
    <div class="rekap-vbar-wrap">
      <div class="rekap-vbar-stage">
        ${chartItems
          .map((it) => {
            const pct = grandTotal ? Math.round((it.val / grandTotal) * 100) : 0;
            const hPct = it.val > 0 ? Math.max(8, Math.round((it.val / maxVal) * 100)) : 2;
            return `
              <div class="rekap-vbar-col">
                <div class="rekap-vbar-val">${it.val}<br><small>(${pct}%)</small></div>
                <div class="rekap-vbar-bar" style="height:${hPct}%;background:${it.color};"></div>
                <div class="rekap-vbar-lbl">${it.label}</div>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>
  `;
}

window.Views.dataUmum = function (container) {
  const u = window.DataStore.state.dataUmum;
  const st = window.Views.dataUmumState;
  const year = window.DataStore.getActiveYear();
  const yd = window.DataStore.getYearData(year);
  const editable = window.UI.canEdit();

  // Sinkronkan bulan dari header global jika ada
  if (window.Views.absensiState) {
    st.monthIdx = Number(window.Views.absensiState.monthIdx);
  }

  const fields = [
    ["namaSekolah", "Nama Sekolah"],
    ["nss", "NSS"],
    ["npsn", "NPSN"],
    ["alamatJalan", "Alamat Jalan"],
    ["desa", "Desa"],
    ["kecamatan", "Kecamatan"],
    ["kabupaten", "Kabupaten"],
    ["provinsi", "Provinsi"],
    ["statusSekolah", "Status Sekolah"]
  ];

  const totals = computeSummaryTotals(yd, st.chartTab, st.monthIdx);
  const grandTotal = totals.H + totals.A + totals.I + totals.S + totals.L;
  const maxVal = Math.max(1, totals.H, totals.A, totals.I, totals.S, totals.L);

  const chartItems = [
    { key: "H", label: "Hadir", val: totals.H, color: "var(--st-h)" },
    { key: "A", label: "Alpa", val: totals.A, color: "var(--st-a)" },
    { key: "I", label: "Izin", val: totals.I, color: "var(--st-i)" },
    { key: "S", label: "Sakit", val: totals.S, color: "var(--st-s)" },
    { key: "L", label: "Libur", val: totals.L, color: "var(--st-l)" }
  ];

  const vbarHtml = buildRekapVBarHtml(chartItems, grandTotal, maxVal);

  container.innerHTML = `
    <div class="umum-layout">
      <div class="panel" style="margin-bottom:0;">
        <div class="panel-head">
          <div>
            <h2 class="panel-title"><i class="fa-solid fa-building-columns"></i> Data Umum Sekolah</h2>
            <p class="panel-sub">Identitas sekolah digunakan otomatis pada kop surat, tanggal cetak PDF, dan laporan Excel.</p>
          </div>
          <div class="form-actions" style="margin:0;">
            <button class="btn-primary btn-sm" id="btnEditUmum" ${editable ? "" : "disabled"}>
              <i class="fa-solid fa-pen-to-square"></i> Edit
            </button>
            <button class="btn-danger btn-sm" id="btnClearUmum" ${editable ? "" : "disabled"}>
              <i class="fa-solid fa-trash"></i> Hapus
            </button>
          </div>
        </div>

        <div class="info-grid">
          ${fields
            .map(
              ([k, label]) => `
            <div class="info-item">
              <div class="info-label">${label}</div>
              <div class="info-value">${window.UI.esc(u[k] || "-")}</div>
            </div>`
            )
            .join("")}
        </div>
      </div>

      <div class="panel chart-card" style="margin-bottom:0;">
        <div class="panel-head" style="margin-bottom:12px;">
          <div>
            <h2 class="panel-title" style="font-size:1.08rem;"><i class="fa-solid fa-chart-column"></i> Grafik Rekap Absen</h2>
            <p class="panel-sub">${window.MONTHS[st.monthIdx]} ${year} &bull; Total tercatat: <strong>${grandTotal}</strong></p>
          </div>
          <button class="btn-primary btn-sm" id="btnPrintGrafikRekap">
            <i class="fa-solid fa-file-pdf"></i> Cetak PDF A4
          </button>
        </div>

        <div class="toggle-group" id="umumChartToggle" style="margin-bottom:14px;">
          <button type="button" class="toggle-btn ${st.chartTab === "guru" ? "active" : ""}" data-tab="guru">Guru & Tendik</button>
          <button type="button" class="toggle-btn ${st.chartTab === "siswa" ? "active" : ""}" data-tab="siswa">Siswa</button>
        </div>

        ${vbarHtml}
      </div>
    </div>
  `;

  container.querySelectorAll("#umumChartToggle .toggle-btn").forEach((b) => {
    b.addEventListener("click", () => {
      st.chartTab = b.dataset.tab;
      window.Views.dataUmum(container);
    });
  });

  container.querySelector("#btnPrintGrafikRekap")?.addEventListener("click", () => {
    const grpLabel = st.chartTab === "guru" ? "GURU DAN TENAGA KEPENDIDIKAN" : "SISWA";
    const summaryTable = `
      <table style="margin-top:14px;">
        <thead>
          <tr>
            <th>Kategori</th>
            <th class="text-center">Jumlah</th>
            <th class="text-center">Persentase</th>
          </tr>
        </thead>
        <tbody>
          ${chartItems
            .map((it) => {
              const pct = grandTotal ? Math.round((it.val / grandTotal) * 100) : 0;
              return `<tr><td><strong>${it.label}</strong></td><td class="text-center">${it.val}</td><td class="text-center">${pct}%</td></tr>`;
            })
            .join("")}
          <tr>
            <td><strong>Total Tercatat</strong></td>
            <td class="text-center"><strong>${grandTotal}</strong></td>
            <td class="text-center"><strong>${grandTotal ? "100%" : "-"}</strong></td>
          </tr>
        </tbody>
      </table>
    `;

    window.UI.printPDF({
      title: `GRAFIK REKAPITULASI ABSENSI ${grpLabel}`,
      subtitle: `Periode : ${window.MONTHS[st.monthIdx]} ${year}`,
      tableHtml: vbarHtml + summaryTable
    });
  });

  document.getElementById("btnEditUmum")?.addEventListener("click", () => {
    if (!window.UI.requireEdit()) return;
    const formHtml = `
      <form id="formUmum">
        <div class="form-grid">
          ${fields
            .map(([k, label]) => {
              if (k === "statusSekolah") {
                return `
                  <div class="form-group">
                    <label>${label}</label>
                    <select name="${k}">
                      <option value="">-- Pilih Status --</option>
                      <option value="Negeri" ${u[k] === "Negeri" ? "selected" : ""}>Negeri</option>
                      <option value="Swasta" ${u[k] === "Swasta" ? "selected" : ""}>Swasta</option>
                    </select>
                  </div>`;
              }
              return `
                <div class="form-group">
                  <label>${label}</label>
                  <input type="text" name="${k}" value="${window.UI.esc(u[k] || "")}" placeholder="Isi ${label}">
                </div>`;
            })
            .join("")}
        </div>
        <div class="form-actions">
          <button type="submit" class="btn-primary"><i class="fa-solid fa-floppy-disk"></i> Simpan Data Umum</button>
          <button type="button" class="btn-secondary" data-close-modal="genericModal">Batal</button>
        </div>
      </form>
    `;
    window.UI.openFormModal("Edit Identitas Sekolah", formHtml, (body) => {
      body.querySelector("#formUmum").addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        fields.forEach(([k]) => {
          window.DataStore.state.dataUmum[k] = String(fd.get(k) || "").trim();
        });
        window.DataStore.save();
        window.App.syncHeaderBrand();
        window.UI.closeModal("genericModal");
        window.UI.toast("Data umum sekolah berhasil disimpan.", "success");
        window.Views.dataUmum(container);
      });
    });
  });

  document.getElementById("btnClearUmum")?.addEventListener("click", () => {
    if (!window.UI.requireEdit()) return;
    if (!confirm("Kosongkan semua data identitas sekolah?")) return;
    fields.forEach(([k]) => {
      window.DataStore.state.dataUmum[k] = "";
    });
    window.DataStore.save();
    window.App.syncHeaderBrand();
    window.UI.toast("Data umum sekolah berhasil dikosongkan.", "info");
    window.Views.dataUmum(container);
  });
};
