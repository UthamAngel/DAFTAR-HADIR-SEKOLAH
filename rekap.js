// Kategori: Rekap Absen (otomatis terhitung dari Daftar Absensi + Cetak PDF A4 Landscape)
window.Views = window.Views || {};

window.Views.rekapState = {
  subTab: "guru",
  mode: "bulanan", // bulanan | semester | tahunan
  monthIdx: new Date().getMonth(),
  semester: 1,     // 1 (Jan-Jun) atau 2 (Jul-Des)
  kelas: "VII.A"
};

window.RekapHelper = {
  getMonthsRange(mode, monthIdx, semester) {
    if (mode === "bulanan") return [Number(monthIdx)];
    if (mode === "semester") return Number(semester) === 1 ? [6, 7, 8, 9, 10, 11] : [0, 1, 2, 3, 4, 5];
    return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  },

  tally(storeMap, monthsArr, keyBuilder) {
    const res = { H: 0, A: 0, I: 0, S: 0, L: 0 };
    monthsArr.forEach((m) => {
      const rec = storeMap[keyBuilder(m)] || {};
      Object.values(rec).forEach((v) => {
        if (res[v] !== undefined) res[v] += 1;
      });
    });
    return res;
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
      const counts = this.tally(yd.absenGuru, months, (m) => `${m}-${p.id}`);
      return Object.assign({}, p, counts);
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
      const counts = this.tally(yd.absenSiswa, months, (m) => `${m}-${kelas}-${s.id}`);
      return { id: s.id, nama: s.nama, nis: s.nis || "-", kelas: s.kelas, ...counts };
    });
  },

  periodLabel(mode, monthIdx, semester, year) {
    if (mode === "bulanan") return `Bulan ${window.MONTHS[monthIdx]} ${year}`;
    if (mode === "semester") return `Semester ${semester} (${semester === 1 ? "Juli \u2013 Desember" : "Januari \u2013 Juni"}) ${year}`;
    return `Tahun ${year}`;
  }
};

window.Views.rekap = function (container) {
  const st = window.Views.rekapState;
  const year = window.DataStore.getActiveYear();
  const yd = window.DataStore.getYearData(year);
  if (window.DataStore.getCurrentMonthIdx) {
    st.monthIdx = Number(window.DataStore.getCurrentMonthIdx());
  }
  window.DataStore.carryOverFromPrevYearIfEmpty(year);

  const periodText = window.RekapHelper.periodLabel(st.mode, st.monthIdx, st.semester, year);
  const rows =
    st.subTab === "guru"
      ? window.RekapHelper.computeGuruRows(yd, st.mode, st.monthIdx, st.semester)
      : window.RekapHelper.computeSiswaRows(yd, st.kelas, st.mode, st.monthIdx, st.semester);

  const showJumlah = st.mode === "semester" || st.mode === "tahunan";
  const sum = rows.reduce(
    (acc, r) => {
      acc.H += r.H;
      acc.A += r.A;
      acc.I += r.I;
      acc.S += r.S;
      acc.L += r.L;
      return acc;
    },
    { H: 0, A: 0, I: 0, S: 0, L: 0 }
  );
  const grandSum = sum.H + sum.A + sum.I + sum.S + sum.L;

  const tableHtml = `
    <table class="data-table">
      <thead>
        <tr>
          <th class="text-center">No</th>
          <th>${st.subTab === "guru" ? "Nama Guru / Tendik" : "Nama Siswa"}</th>
          <th>${st.subTab === "guru" ? "NIP" : "NIS"}</th>
          <th>${st.subTab === "guru" ? "Keterangan" : "Kelas"}</th>
          <th class="text-center">Hadir</th>
          <th class="text-center">Alpa</th>
          <th class="text-center">Izin</th>
          <th class="text-center">Sakit</th>
          <th class="text-center">Libur</th>
          ${showJumlah ? `<th class="text-center">Jumlah</th>` : ""}
        </tr>
      </thead>
      <tbody>
        ${
          rows.length
            ? rows
                .map((r, i) => {
                  const rowTot = r.H + r.A + r.I + r.S + r.L;
                  return `
              <tr>
                <td class="text-center">${i + 1}</td>
                <td>${window.UI.esc(r.nama)}</td>
                <td>${window.UI.esc(st.subTab === "guru" ? r.nip : r.nis)}</td>
                <td>${window.UI.esc(st.subTab === "guru" ? r.kategori : r.kelas)}</td>
                <td class="text-center" style="font-weight:700;color:var(--st-h);">${r.H}</td>
                <td class="text-center" style="font-weight:700;color:var(--st-a);">${r.A}</td>
                <td class="text-center" style="font-weight:700;color:var(--st-i);">${r.I}</td>
                <td class="text-center" style="font-weight:700;color:var(--st-s);">${r.S}</td>
                <td class="text-center" style="font-weight:700;color:var(--st-l);">${r.L}</td>
                ${showJumlah ? `<td class="text-center" style="font-weight:800;">${rowTot}</td>` : ""}
              </tr>`;
                })
                .join("") +
              (showJumlah
                ? `<tr style="background:rgba(22,24,44,0.06);font-weight:800;">
                    <td colspan="4" class="text-center"><strong>JUMLAH</strong></td>
                    <td class="text-center"><strong>${sum.H}</strong></td>
                    <td class="text-center"><strong>${sum.A}</strong></td>
                    <td class="text-center"><strong>${sum.I}</strong></td>
                    <td class="text-center"><strong>${sum.S}</strong></td>
                    <td class="text-center"><strong>${sum.L}</strong></td>
                    <td class="text-center"><strong>${grandSum}</strong></td>
                   </tr>`
                : "")
            : `<tr><td colspan="${showJumlah ? 10 : 9}" class="empty-state">Belum ada data rekap absensi.</td></tr>`
        }
      </tbody>
    </table>
  `;

  container.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title"><i class="fa-solid fa-chart-column"></i> Rekap Absen</h2>
          <p class="panel-sub">Terisi otomatis dari Daftar Absensi &mdash; ${periodText}.</p>
        </div>
        <button class="btn-primary" id="btnPrintRekap">
          <i class="fa-solid fa-file-pdf"></i> Cetak PDF (A4 Landscape)
        </button>
      </div>

      <div class="sub-tabs" id="rekapSubTabs">
        <button class="sub-tab ${st.subTab === "guru" ? "active" : ""}" data-sub="guru">
          <i class="fa-solid fa-chalkboard-user"></i> Rekap Guru & Tenaga Kependidikan
        </button>
        <button class="sub-tab ${st.subTab === "siswa" ? "active" : ""}" data-sub="siswa">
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
          st.subTab === "siswa"
            ? `<select id="rekapKelasSelect" style="padding:8px 12px;border-radius:999px;border:1px solid var(--border);font:inherit;font-weight:700;">
                ${window.CLASSES.map((c) => `<option value="${c}" ${c === st.kelas ? "selected" : ""}>Kelas ${c}</option>`).join("")}
               </select>`
            : ""
        }
      </div>

      <div class="table-wrap">${tableHtml}</div>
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
    const title =
      st.subTab === "guru"
        ? "REKAPITULASI ABSENSI GURU DAN TENAGA KEPENDIDIKAN"
        : `REKAPITULASI ABSENSI SISWA KELAS ${st.kelas}`;
    window.UI.printPDF({
      title,
      subtitle: `Periode : ${periodText}`,
      tableHtml
    });
  });
};
