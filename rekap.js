// Kategori: Rekap Absen (otomatis dari Daftar Absensi)
// - Semester 1: Juli - Desember | Semester 2: Januari - Juni
// - Menampilkan nama bulan & jumlah H, A, I, S, L per bulan pada Semester 1 & 2
// - Persentase Kehadiran = H / (H + A + I + S) * 100% (TIDAK menghitung hari Minggu & Libur)
window.Views = window.Views || {};

window.Views.rekapState = {
  subTab: "guru",
  mode: "bulanan", // bulanan | semester | tahunan
  monthIdx: new Date().getMonth(),
  semester: 1,     // 1 (Juli - Desember) atau 2 (Januari - Juni)
  kelas: "VII.A"
};

window.RekapHelper = {
  getMonthsRange(mode, monthIdx, semester) {
    if (mode === "bulanan") return [Number(monthIdx)];
    if (mode === "semester") return Number(semester) === 1 ? [6, 7, 8, 9, 10, 11] : [0, 1, 2, 3, 4, 5];
    return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  },

  // Hitung H, A, I, S, L untuk 1 bulan (mengecualikan Minggu & Libur dari hari efektif persentase)
  tallySingleMonth(storeMap, key, year, monthIdx) {
    const res = { H: 0, A: 0, I: 0, S: 0, L: 0 };
    const rec = storeMap[key] || {};
    const days = window.DataStore.getDaysInMonth(year, monthIdx);

    for (let d = 1; d <= days; d++) {
      const isSun = window.DataStore.isSunday(year, monthIdx, d);
      const isHol = Boolean(window.NationalHolidays && window.NationalHolidays.getHolidayName(year, monthIdx, d));
      if (isSun || isHol) {
        res.L += 1;
        continue;
      }
      const v = rec[String(d)];
      if (v && res[v] !== undefined) res[v] += 1;
    }
    return res;
  },

  tally(storeMap, monthsArr, keyBuilder) {
    const year = window.DataStore.getActiveYear();
    const res = { H: 0, A: 0, I: 0, S: 0, L: 0 };
    monthsArr.forEach((m) => {
      const mc = this.tallySingleMonth(storeMap, keyBuilder(m), year, m);
      res.H += mc.H;
      res.A += mc.A;
      res.I += mc.I;
      res.S += mc.S;
      res.L += mc.L;
    });
    return res;
  },

  // Persentase kehadiran TANPA hari Minggu dan Libur (H / (H+A+I+S))
  calcPersen(H, A, I, S) {
    const efektif = Number(H) + Number(A) + Number(I) + Number(S);
    if (efektif <= 0) return null;
    return Math.round((Number(H) / efektif) * 1000) / 10; // 1 desimal
  },

  fmtPersen(val) {
    if (val === null || val === undefined) return "-";
    return String(val).replace(".", ",") + "%";
  },

  computeGuruRows(yd, mode, monthIdx, semester) {
    const months = this.getMonthsRange(mode, monthIdx, semester);
    const year = window.DataStore.getActiveYear();
    const gMap = new Map();
    const tMap = new Map();
    months.forEach((m) => {
      const r = window.DataStore.getRosterForMonth(year, m);
      (r.guru || []).forEach((g) => { if (!gMap.has(g.id)) gMap.set(g.id, g); });
      (r.tendik || []).forEach((t) => { if (!tMap.has(t.id)) tMap.set(t.id, t); });
    });
    const guru = window.DataStore.sortGuru(window.DataStore.dedupeList(Array.from(gMap.values()), "guru"));
    const tendik = window.DataStore.sortTendik(window.DataStore.dedupeList(Array.from(tMap.values()), "tendik"));
    const people = [
      ...guru.map((g) => ({ id: g.id, nama: g.nama, nip: g.nip || "-", kategori: g.jabatan === "Kepala Sekolah" ? "Guru / Kepsek" : `Guru ${g.status}` })),
      ...tendik.map((t) => ({ id: t.id, nama: t.nama, nip: t.nip || "-", kategori: `Tendik ${t.jabatan}` }))
    ];
    return people.map((p) => {
      const byMonth = {};
      const total = { H: 0, A: 0, I: 0, S: 0, L: 0 };
      months.forEach((m) => {
        const mc = this.tallySingleMonth(yd.absenGuru, `${m}-${p.id}`, year, m);
        byMonth[m] = mc;
        total.H += mc.H; total.A += mc.A; total.I += mc.I; total.S += mc.S; total.L += mc.L;
      });
      const persen = this.calcPersen(total.H, total.A, total.I, total.S);
      return Object.assign({}, p, total, { byMonth, persen });
    });
  },

  computeSiswaRows(yd, kelas, mode, monthIdx, semester) {
    const months = this.getMonthsRange(mode, monthIdx, semester);
    const year = window.DataStore.getActiveYear();
    const sMap = new Map();
    months.forEach((m) => {
      const r = window.DataStore.getRosterForMonth(year, m);
      (r.siswa || []).filter((s) => s.kelas === kelas).forEach((s) => {
        if (!sMap.has(s.id)) sMap.set(s.id, s);
      });
    });
    const list = window.DataStore.sortSiswa(window.DataStore.dedupeList(Array.from(sMap.values()), "siswa"));
    return list.map((s) => {
      const byMonth = {};
      const total = { H: 0, A: 0, I: 0, S: 0, L: 0 };
      months.forEach((m) => {
        const mc = this.tallySingleMonth(yd.absenSiswa, `${m}-${kelas}-${s.id}`, year, m);
        byMonth[m] = mc;
        total.H += mc.H; total.A += mc.A; total.I += mc.I; total.S += mc.S; total.L += mc.L;
      });
      const persen = this.calcPersen(total.H, total.A, total.I, total.S);
      return { id: s.id, nama: s.nama, nis: s.nis || "-", kelas: s.kelas, ...total, byMonth, persen };
    });
  },

  periodLabel(mode, monthIdx, semester, year) {
    if (mode === "bulanan") return `Bulan ${window.MONTHS[monthIdx]} ${year}`;
    if (mode === "semester") return `Semester ${semester} (${semester === 1 ? "Juli \u2013 Desember" : "Januari \u2013 Juni"}) ${year}`;
    return `Tahun ${year}`;
  }
};

function buildSemesterTableHtml(rows, months, isGuru) {
  const sumByMonth = {};
  months.forEach((m) => { sumByMonth[m] = { H: 0, A: 0, I: 0, S: 0, L: 0 }; });
  const grand = { H: 0, A: 0, I: 0, S: 0, L: 0 };

  rows.forEach((r) => {
    months.forEach((m) => {
      const mc = (r.byMonth && r.byMonth[m]) || { H: 0, A: 0, I: 0, S: 0, L: 0 };
      sumByMonth[m].H += mc.H;
      sumByMonth[m].A += mc.A;
      sumByMonth[m].I += mc.I;
      sumByMonth[m].S += mc.S;
      sumByMonth[m].L += mc.L;
    });
    grand.H += r.H; grand.A += r.A; grand.I += r.I; grand.S += r.S; grand.L += r.L;
  });

  const grandPersen = window.RekapHelper.calcPersen(grand.H, grand.A, grand.I, grand.S);
  const totalCols = 3 + months.length * 5 + 6;

  const monthHeaders = months
    .map((m) => `<th colspan="5" class="text-center">${window.MONTHS[m]}</th>`)
    .join("");
  const subHeaders = months
    .map(() => `
      <th class="text-center sub-h">H</th>
      <th class="text-center sub-a">A</th>
      <th class="text-center sub-i">I</th>
      <th class="text-center sub-s">S</th>
      <th class="text-center sub-l">L</th>`)
    .join("");

  const bodyRows = rows.length
    ? rows
        .map((r, i) => {
          const mCells = months
            .map((m) => {
              const mc = (r.byMonth && r.byMonth[m]) || { H: 0, A: 0, I: 0, S: 0, L: 0 };
              return `
                <td class="text-center">${mc.H}</td>
                <td class="text-center">${mc.A}</td>
                <td class="text-center">${mc.I}</td>
                <td class="text-center">${mc.S}</td>
                <td class="text-center">${mc.L}</td>`;
            })
            .join("");
          return `
            <tr>
              <td class="text-center">${i + 1}</td>
              <td class="print-att-name">${window.UI.esc(r.nama)}</td>
              <td class="text-center">${window.UI.esc(isGuru ? r.nip : r.nis)}</td>
              ${mCells}
              <td class="text-center tot-col"><strong>${r.H}</strong></td>
              <td class="text-center tot-col"><strong>${r.A}</strong></td>
              <td class="text-center tot-col"><strong>${r.I}</strong></td>
              <td class="text-center tot-col"><strong>${r.S}</strong></td>
              <td class="text-center tot-col"><strong>${r.L}</strong></td>
              <td class="text-center pct-col"><strong>${window.RekapHelper.fmtPersen(r.persen)}</strong></td>
            </tr>`;
        })
        .join("") +
      `<tr class="rekap-sum-row">
        <td colspan="3" class="text-center"><strong>JUMLAH</strong></td>
        ${months
          .map((m) => {
            const sm = sumByMonth[m];
            return `
              <td class="text-center"><strong>${sm.H}</strong></td>
              <td class="text-center"><strong>${sm.A}</strong></td>
              <td class="text-center"><strong>${sm.I}</strong></td>
              <td class="text-center"><strong>${sm.S}</strong></td>
              <td class="text-center"><strong>${sm.L}</strong></td>`;
          })
          .join("")}
        <td class="text-center"><strong>${grand.H}</strong></td>
        <td class="text-center"><strong>${grand.A}</strong></td>
        <td class="text-center"><strong>${grand.I}</strong></td>
        <td class="text-center"><strong>${grand.S}</strong></td>
        <td class="text-center"><strong>${grand.L}</strong></td>
        <td class="text-center"><strong>${window.RekapHelper.fmtPersen(grandPersen)}</strong></td>
      </tr>`
    : `<tr><td colspan="${totalCols}" class="empty-state">Belum ada data rekap absensi.</td></tr>`;

  return `
    <table class="data-table rekap-sem-table">
      <thead>
        <tr>
          <th rowspan="2" class="text-center">No</th>
          <th rowspan="2" class="print-att-name-th">${isGuru ? "Nama Guru / Tendik" : "Nama Siswa"}</th>
          <th rowspan="2" class="text-center">${isGuru ? "NIP" : "NIS"}</th>
          ${monthHeaders}
          <th colspan="5" class="text-center">Jumlah</th>
          <th rowspan="2" class="text-center">% Hadir</th>
        </tr>
        <tr>
          ${subHeaders}
          <th class="text-center">H</th>
          <th class="text-center">A</th>
          <th class="text-center">I</th>
          <th class="text-center">S</th>
          <th class="text-center">L</th>
        </tr>
      </thead>
      <tbody>${bodyRows}</tbody>
    </table>
  `;
}

function buildStandardTableHtml(rows, isGuru) {
  const sum = rows.reduce(
    (acc, r) => {
      acc.H += r.H; acc.A += r.A; acc.I += r.I; acc.S += r.S; acc.L += r.L;
      return acc;
    },
    { H: 0, A: 0, I: 0, S: 0, L: 0 }
  );
  const sumPersen = window.RekapHelper.calcPersen(sum.H, sum.A, sum.I, sum.S);
  const sumEfektif = sum.H + sum.A + sum.I + sum.S;

  return `
    <table class="data-table">
      <thead>
        <tr>
          <th class="text-center">No</th>
          <th class="print-att-name-th">${isGuru ? "Nama Guru / Tendik" : "Nama Siswa"}</th>
          <th>${isGuru ? "NIP" : "NIS"}</th>
          <th>${isGuru ? "Keterangan" : "Kelas"}</th>
          <th class="text-center">Hadir</th>
          <th class="text-center">Alpa</th>
          <th class="text-center">Izin</th>
          <th class="text-center">Sakit</th>
          <th class="text-center">Libur</th>
          <th class="text-center">Efektif</th>
          <th class="text-center">% Hadir</th>
        </tr>
      </thead>
      <tbody>
        ${
          rows.length
            ? rows
                .map((r, i) => {
                  const efektif = r.H + r.A + r.I + r.S;
                  return `
              <tr>
                <td class="text-center">${i + 1}</td>
                <td class="print-att-name">${window.UI.esc(r.nama)}</td>
                <td>${window.UI.esc(isGuru ? r.nip : r.nis)}</td>
                <td>${window.UI.esc(isGuru ? r.kategori : r.kelas)}</td>
                <td class="text-center" style="font-weight:700;color:var(--st-h);">${r.H}</td>
                <td class="text-center" style="font-weight:700;color:var(--st-a);">${r.A}</td>
                <td class="text-center" style="font-weight:700;color:var(--st-i);">${r.I}</td>
                <td class="text-center" style="font-weight:700;color:var(--st-s);">${r.S}</td>
                <td class="text-center" style="font-weight:700;color:var(--st-l);">${r.L}</td>
                <td class="text-center" style="font-weight:700;">${efektif}</td>
                <td class="text-center" style="font-weight:800;">${window.RekapHelper.fmtPersen(r.persen)}</td>
              </tr>`;
                })
                .join("") +
              `<tr class="rekap-sum-row">
                <td colspan="4" class="text-center"><strong>JUMLAH</strong></td>
                <td class="text-center"><strong>${sum.H}</strong></td>
                <td class="text-center"><strong>${sum.A}</strong></td>
                <td class="text-center"><strong>${sum.I}</strong></td>
                <td class="text-center"><strong>${sum.S}</strong></td>
                <td class="text-center"><strong>${sum.L}</strong></td>
                <td class="text-center"><strong>${sumEfektif}</strong></td>
                <td class="text-center"><strong>${window.RekapHelper.fmtPersen(sumPersen)}</strong></td>
              </tr>`
            : `<tr><td colspan="11" class="empty-state">Belum ada data rekap absensi.</td></tr>`
        }
      </tbody>
    </table>
  `;
}

function buildTahunanTableHtml(rows, isGuru) {
  const sem1Months = [6, 7, 8, 9, 10, 11]; // Juli - Desember
  const sem2Months = [0, 1, 2, 3, 4, 5];   // Januari - Juni

  const sumMonths = (byMonth, monthsArr) => {
    const t = { H: 0, A: 0, I: 0, S: 0, L: 0 };
    monthsArr.forEach((m) => {
      const mc = (byMonth && byMonth[m]) || { H: 0, A: 0, I: 0, S: 0, L: 0 };
      t.H += mc.H; t.A += mc.A; t.I += mc.I; t.S += mc.S; t.L += mc.L;
    });
    return t;
  };

  const sumS1 = { H: 0, A: 0, I: 0, S: 0, L: 0 };
  const sumS2 = { H: 0, A: 0, I: 0, S: 0, L: 0 };
  const grand = { H: 0, A: 0, I: 0, S: 0, L: 0 };

  const mapped = rows.map((r) => {
    const s1 = sumMonths(r.byMonth, sem1Months);
    const s2 = sumMonths(r.byMonth, sem2Months);
    const s1Pct = window.RekapHelper.calcPersen(s1.H, s1.A, s1.I, s1.S);
    const s2Pct = window.RekapHelper.calcPersen(s2.H, s2.A, s2.I, s2.S);

    sumS1.H += s1.H; sumS1.A += s1.A; sumS1.I += s1.I; sumS1.S += s1.S; sumS1.L += s1.L;
    sumS2.H += s2.H; sumS2.A += s2.A; sumS2.I += s2.I; sumS2.S += s2.S; sumS2.L += s2.L;
    grand.H += r.H;  grand.A += r.A;  grand.I += r.I;  grand.S += r.S;  grand.L += r.L;

    return { r, s1, s2, s1Pct, s2Pct };
  });

  const sumS1Pct = window.RekapHelper.calcPersen(sumS1.H, sumS1.A, sumS1.I, sumS1.S);
  const sumS2Pct = window.RekapHelper.calcPersen(sumS2.H, sumS2.A, sumS2.I, sumS2.S);
  const grandPct = window.RekapHelper.calcPersen(grand.H, grand.A, grand.I, grand.S);
  const totalCols = 21;

  const bodyRows = mapped.length
    ? mapped
        .map(({ r, s1, s2, s1Pct, s2Pct }, i) => `
          <tr>
            <td class="text-center">${i + 1}</td>
            <td class="print-att-name">${window.UI.esc(r.nama)}</td>
            <td class="text-center">${window.UI.esc(isGuru ? r.nip : r.nis)}</td>
            <td class="text-center">${s1.H}</td>
            <td class="text-center">${s1.A}</td>
            <td class="text-center">${s1.I}</td>
            <td class="text-center">${s1.S}</td>
            <td class="text-center">${s1.L}</td>
            <td class="text-center pct-col"><strong>${window.RekapHelper.fmtPersen(s1Pct)}</strong></td>
            <td class="text-center">${s2.H}</td>
            <td class="text-center">${s2.A}</td>
            <td class="text-center">${s2.I}</td>
            <td class="text-center">${s2.S}</td>
            <td class="text-center">${s2.L}</td>
            <td class="text-center pct-col"><strong>${window.RekapHelper.fmtPersen(s2Pct)}</strong></td>
            <td class="text-center tot-col"><strong>${r.H}</strong></td>
            <td class="text-center tot-col"><strong>${r.A}</strong></td>
            <td class="text-center tot-col"><strong>${r.I}</strong></td>
            <td class="text-center tot-col"><strong>${r.S}</strong></td>
            <td class="text-center tot-col"><strong>${r.L}</strong></td>
            <td class="text-center pct-col"><strong>${window.RekapHelper.fmtPersen(r.persen)}</strong></td>
          </tr>`)
        .join("") +
      `<tr class="rekap-sum-row">
        <td colspan="3" class="text-center"><strong>JUMLAH</strong></td>
        <td class="text-center"><strong>${sumS1.H}</strong></td>
        <td class="text-center"><strong>${sumS1.A}</strong></td>
        <td class="text-center"><strong>${sumS1.I}</strong></td>
        <td class="text-center"><strong>${sumS1.S}</strong></td>
        <td class="text-center"><strong>${sumS1.L}</strong></td>
        <td class="text-center"><strong>${window.RekapHelper.fmtPersen(sumS1Pct)}</strong></td>
        <td class="text-center"><strong>${sumS2.H}</strong></td>
        <td class="text-center"><strong>${sumS2.A}</strong></td>
        <td class="text-center"><strong>${sumS2.I}</strong></td>
        <td class="text-center"><strong>${sumS2.S}</strong></td>
        <td class="text-center"><strong>${sumS2.L}</strong></td>
        <td class="text-center"><strong>${window.RekapHelper.fmtPersen(sumS2Pct)}</strong></td>
        <td class="text-center"><strong>${grand.H}</strong></td>
        <td class="text-center"><strong>${grand.A}</strong></td>
        <td class="text-center"><strong>${grand.I}</strong></td>
        <td class="text-center"><strong>${grand.S}</strong></td>
        <td class="text-center"><strong>${grand.L}</strong></td>
        <td class="text-center"><strong>${window.RekapHelper.fmtPersen(grandPct)}</strong></td>
      </tr>`
    : `<tr><td colspan="${totalCols}" class="empty-state">Belum ada data rekap absensi.</td></tr>`;

  return `
    <table class="data-table rekap-sem-table rekap-thn-table">
      <thead>
        <tr>
          <th rowspan="2" class="text-center">No</th>
          <th rowspan="2" class="print-att-name-th">${isGuru ? "Nama Guru / Tendik" : "Nama Siswa"}</th>
          <th rowspan="2" class="text-center">${isGuru ? "NIP" : "NIS"}</th>
          <th colspan="6" class="text-center">Semester 1 (Juli &ndash; Desember)</th>
          <th colspan="6" class="text-center">Semester 2 (Januari &ndash; Juni)</th>
          <th colspan="5" class="text-center">Jumlah Tahunan</th>
          <th rowspan="2" class="text-center">% Hadir</th>
        </tr>
        <tr>
          <th class="text-center">H</th>
          <th class="text-center">A</th>
          <th class="text-center">I</th>
          <th class="text-center">S</th>
          <th class="text-center">L</th>
          <th class="text-center">%</th>
          <th class="text-center">H</th>
          <th class="text-center">A</th>
          <th class="text-center">I</th>
          <th class="text-center">S</th>
          <th class="text-center">L</th>
          <th class="text-center">%</th>
          <th class="text-center">H</th>
          <th class="text-center">A</th>
          <th class="text-center">I</th>
          <th class="text-center">S</th>
          <th class="text-center">L</th>
        </tr>
      </thead>
      <tbody>${bodyRows}</tbody>
    </table>
  `;
}

window.Views.rekap = function (container) {
  const st = window.Views.rekapState;
  const year = window.DataStore.getActiveYear();
  const yd = window.DataStore.getYearData(year);
  if (window.DataStore.getCurrentMonthIdx) {
    st.monthIdx = Number(window.DataStore.getCurrentMonthIdx());
  }
  window.DataStore.carryOverFromPrevYearIfEmpty(year);

  const months = window.RekapHelper.getMonthsRange(st.mode, st.monthIdx, st.semester);
  const periodText = window.RekapHelper.periodLabel(st.mode, st.monthIdx, st.semester, year);
  const isGuru = st.subTab === "guru";
  const rows = isGuru
    ? window.RekapHelper.computeGuruRows(yd, st.mode, st.monthIdx, st.semester)
    : window.RekapHelper.computeSiswaRows(yd, st.kelas, st.mode, st.monthIdx, st.semester);

  const tableHtml =
    st.mode === "semester"
      ? buildSemesterTableHtml(rows, months, isGuru)
      : st.mode === "tahunan"
        ? buildTahunanTableHtml(rows, isGuru)
        : buildStandardTableHtml(rows, isGuru);

  const noteHtml = `<p class="panel-sub" style="margin-top:10px;"><em>Catatan: Persentase kehadiran dihitung dari hari efektif (H &divide; (H+A+I+S) &times; 100%) tanpa memasukkan hari Minggu dan libur nasional.</em></p>`;

  container.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title"><i class="fa-solid fa-chart-column"></i> Rekap Absen</h2>
          <p class="panel-sub">Terisi otomatis dari Daftar Absensi &mdash; ${periodText}.</p>
        </div>
        <button class="btn-primary" id="btnPrintRekap">
          <i class="fa-solid fa-file-pdf"></i> Cetak PDF A4
        </button>
      </div>

      <div class="sub-tabs" id="rekapSubTabs">
        <button class="sub-tab ${isGuru ? "active" : ""}" data-sub="guru">
          <i class="fa-solid fa-chalkboard-user"></i> Rekap Guru &amp; Tenaga Kependidikan
        </button>
        <button class="sub-tab ${!isGuru ? "active" : ""}" data-sub="siswa">
          <i class="fa-solid fa-user-graduate"></i> Rekap Siswa
        </button>
      </div>

      <div class="form-actions" style="margin-bottom:14px;align-items:center;">
        <div class="toggle-group" id="rekapModeGroup">
          <button class="toggle-btn ${st.mode === "bulanan" ? "active" : ""}" data-mode="bulanan">Bulanan</button>
          <button class="toggle-btn ${st.mode === "semester" ? "active" : ""}" data-mode="semester">Semester</button>
          <button class="toggle-btn ${st.mode === "tahunan" ? "active" : ""}" data-mode="tahunan">Tahunan</button>
        </div>

        ${
          st.mode === "bulanan"
            ? `<select id="rekapMonthSelect" style="padding:8px 12px;border-radius:999px;border:1px solid var(--border);font:inherit;font-weight:700;">
                ${window.MONTHS.map((m, i) => `<option value="${i}" ${i === st.monthIdx ? "selected" : ""}>${m}</option>`).join("")}
               </select>`
            : ""
        }

        ${
          st.mode === "semester"
            ? `<select id="rekapSemSelect" style="padding:8px 12px;border-radius:999px;border:1px solid var(--border);font:inherit;font-weight:700;">
                <option value="1" ${st.semester === 1 ? "selected" : ""}>Semester 1 (Juli - Desember)</option>
                <option value="2" ${st.semester === 2 ? "selected" : ""}>Semester 2 (Januari - Juni)</option>
               </select>`
            : ""
        }

        ${
          !isGuru
            ? `<select id="rekapKelasSelect" style="padding:8px 12px;border-radius:999px;border:1px solid var(--border);font:inherit;font-weight:700;">
                ${window.CLASSES.map((c) => `<option value="${c}" ${c === st.kelas ? "selected" : ""}>Kelas ${c}</option>`).join("")}
               </select>`
            : ""
        }
      </div>

      <div class="table-wrap">${tableHtml}</div>
      ${noteHtml}
    </div>
  `;

  container.querySelectorAll("#rekapSubTabs .sub-tab").forEach((b) =>
    b.addEventListener("click", () => {
      st.subTab = b.dataset.sub;
      window.Views.rekap(container);
    })
  );
  container.querySelectorAll("#rekapModeGroup .toggle-btn").forEach((b) =>
    b.addEventListener("click", () => {
      st.mode = b.dataset.mode;
      window.Views.rekap(container);
    })
  );
  container.querySelector("#rekapMonthSelect")?.addEventListener("change", (e) => {
    st.monthIdx = Number(e.target.value);
    if (window.Views.absensiState) window.Views.absensiState.monthIdx = st.monthIdx;
    if (window.App && typeof window.App.syncMonthSelect === "function") window.App.syncMonthSelect();
    window.Views.rekap(container);
  });
  container.querySelector("#rekapSemSelect")?.addEventListener("change", (e) => {
    st.semester = Number(e.target.value);
    window.Views.rekap(container);
  });
  container.querySelector("#rekapKelasSelect")?.addEventListener("change", (e) => {
    st.kelas = e.target.value;
    window.Views.rekap(container);
  });
  container.querySelector("#btnPrintRekap")?.addEventListener("click", () => {
    const title = isGuru
      ? "REKAPITULASI ABSENSI GURU DAN TENAGA KEPENDIDIKAN"
      : `REKAPITULASI ABSENSI SISWA KELAS ${st.kelas}`;
    const printNote = `<div style="margin-top:6px;font-size:7.5pt;"><em>Catatan: Persentase kehadiran = Hadir &divide; (Hadir + Alpa + Izin + Sakit) &times; 100%, tidak menghitung hari Minggu dan libur nasional.</em></div>`;
    window.UI.printPDF({
      title,
      subtitle: `Periode : ${periodText}`,
      tableHtml: tableHtml + printNote
    });
  });
};
