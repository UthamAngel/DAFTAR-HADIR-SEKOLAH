// Kategori: Daftar Absensi (Guru & Tendik digabung; Siswa terpisah per kelas)
window.Views = window.Views || {};

window.Views.absensiState = {
  subTab: "guru",
  monthIdx: new Date().getMonth(),
  kelas: "VII.A",
  activeBrush: "H" // H, A, I, S, L, CLR
};

window.Views.absensi = function (container) {
  const st = window.Views.absensiState;
  const year = window.DataStore.getActiveYear();
  const yd = window.DataStore.getYearData(year);
  const editable = window.UI.canEdit();
  const days = window.DataStore.getDaysInMonth(year, st.monthIdx);

  const brushButtons = [
    ["H", "Hadir (H)", "chip-H"],
    ["A", "Alpa (A)", "chip-A"],
    ["I", "Izin (I)", "chip-I"],
    ["S", "Sakit (S)", "chip-S"],
    ["L", "Libur (L)", "chip-L"],
    ["CLR", "Kosongkan", "chip-CLR"]
  ];

  container.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title"><i class="fa-solid fa-clipboard-user"></i> Daftar Absensi ${window.MONTHS[st.monthIdx]} ${year}</h2>
          <p class="panel-sub">Pilih status lalu klik tanggal. Hari Minggu otomatis terkunci dan tidak dapat diisi.</p>
        </div>
        <div class="form-actions" style="margin:0;">
          <select id="absMonthSelect" aria-label="Pilih Bulan" style="padding:9px 12px;border-radius:12px;border:1px solid var(--border);font:inherit;font-weight:700;">
            ${window.MONTHS.map((m, i) => `<option value="${i}" ${i === st.monthIdx ? "selected" : ""}>${m}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="sub-tabs" id="absSubTabs">
        <button class="sub-tab ${st.subTab === "guru" ? "active" : ""}" data-sub="guru">
          <i class="fa-solid fa-chalkboard-user"></i> Absensi Guru & Tenaga Kependidikan
        </button>
        <button class="sub-tab ${st.subTab === "siswa" ? "active" : ""}" data-sub="siswa">
          <i class="fa-solid fa-user-graduate"></i> Absensi Siswa
        </button>
      </div>

      ${
        st.subTab === "siswa"
          ? `<div class="toggle-group" id="absKelasTabs" style="margin-bottom:14px;">
              ${window.CLASSES.map((c) => `<button class="toggle-btn ${st.kelas === c ? "active" : ""}" data-cls="${c}">Kelas ${c}</button>`).join("")}
             </div>`
          : ""
      }

      <div class="status-palette" id="statusPalette">
        <span style="font-size:0.8rem;font-weight:700;color:var(--muted);">Tombol Navigasi Status:</span>
        ${brushButtons
          .map(
            ([code, label, cls]) =>
              `<button class="status-chip ${cls} ${st.activeBrush === code ? "active" : ""}" data-brush="${code}">${label}</button>`
          )
          .join("")}
      </div>

      <div id="absGridWrap"></div>
    </div>
  `;

  container.querySelector("#absMonthSelect").addEventListener("change", (e) => {
    st.monthIdx = Number(e.target.value);
    window.Views.absensi(container);
  });

  container.querySelectorAll("#absSubTabs .sub-tab").forEach((b) =>
    b.addEventListener("click", () => {
      st.subTab = b.dataset.sub;
      window.Views.absensi(container);
    })
  );

  container.querySelectorAll("#absKelasTabs .toggle-btn").forEach((b) =>
    b.addEventListener("click", () => {
      st.kelas = b.dataset.cls;
      window.Views.absensi(container);
    })
  );

  container.querySelectorAll("#statusPalette .status-chip").forEach((b) =>
    b.addEventListener("click", () => {
      st.activeBrush = b.dataset.brush;
      container.querySelectorAll("#statusPalette .status-chip").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
    })
  );

  const wrap = document.getElementById("absGridWrap");
  let rows = [];
  let storeMap = null;
  let keyPrefix = "";

  if (st.subTab === "guru") {
    const guru = window.DataStore.sortGuru((yd.guru || []).filter((g) => !g.mutasi && (g.masukBulan || 0) <= st.monthIdx));
    const tendik = window.DataStore.sortTendik((yd.tendik || []).filter((t) => !t.mutasi && (t.masukBulan || 0) <= st.monthIdx));
    rows = [
      ...guru.map((g) => ({ id: g.id, nama: g.nama, info: g.jabatan === "Kepala Sekolah" ? "Kepsek" : `Guru ${g.status}` })),
      ...tendik.map((t) => ({ id: t.id, nama: t.nama, info: `Tendik ${t.jabatan}` }))
    ];
    storeMap = yd.absenGuru;
    keyPrefix = `${st.monthIdx}-`;
  } else {
    const siswa = window.DataStore.sortSiswa(
      (yd.siswa || []).filter((s) => !s.mutasi && s.statusAkhir !== "Lulus" && s.kelas === st.kelas && (s.masukBulan || 0) <= st.monthIdx)
    );
    rows = siswa.map((s) => ({ id: s.id, nama: s.nama, info: s.nis || "-" }));
    storeMap = yd.absenSiswa;
    keyPrefix = `${st.monthIdx}-${st.kelas}-`;
  }

  if (!rows.length) {
    wrap.innerHTML = `<div class="empty-state"><i class="fa-regular fa-calendar-xmark"></i>Belum ada nama pada daftar ini. Silakan isi terlebih dahulu di menu <strong>Identitas</strong>.</div>`;
    return;
  }

  const dayHeaders = [];
  for (let d = 1; d <= days; d++) {
    const isSun = window.DataStore.isSunday(year, st.monthIdx, d);
    dayHeaders.push(`<th class="text-center ${isSun ? "col-sunday" : ""}" title="${isSun ? "Hari Minggu (Terkunci)" : ""}">${d}${isSun ? "<br><small>M</small>" : ""}</th>`);
  }

  const bodyRows = rows
    .map((r, i) => {
      const recKey = keyPrefix + r.id;
      const rec = storeMap[recKey] || {};
      const cells = [];
      for (let d = 1; d <= days; d++) {
        const isSun = window.DataStore.isSunday(year, st.monthIdx, d);
        const val = rec[String(d)] || "";
        cells.push(`
          <td class="text-center ${isSun ? "col-sunday" : ""}">
            <button
              class="att-cell-btn ${val ? "st-" + val : ""}"
              data-key="${recKey}"
              data-day="${d}"
              ${isSun || !editable ? "disabled" : ""}
              title="${isSun ? "Minggu tidak dapat diisi" : `${r.nama} - Tgl ${d}`}"
            >${val || (isSun ? "×" : "")}</button>
          </td>
        `);
      }
      return `
        <tr>
          <td class="text-center">${i + 1}</td>
          <td style="font-weight:700;">${window.UI.esc(r.nama)}</td>
          <td style="color:var(--muted);font-size:0.78rem;">${window.UI.esc(r.info)}</td>
          ${cells.join("")}
        </tr>
      `;
    })
    .join("");

  wrap.innerHTML = `
    <div class="table-wrap">
      <table class="data-table att-table">
        <thead>
          <tr>
            <th class="text-center">No</th>
            <th>Nama</th>
            <th>${st.subTab === "guru" ? "Kategori" : "NIS"}</th>
            ${dayHeaders.join("")}
          </tr>
        </thead>
        <tbody>${bodyRows}</tbody>
      </table>
    </div>
  `;

  wrap.querySelectorAll(".att-cell-btn:not(:disabled)").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!window.UI.requireEdit()) return;
      const key = btn.dataset.key;
      const day = btn.dataset.day;
      if (!storeMap[key]) storeMap[key] = {};
      const brush = st.activeBrush;
      if (brush === "CLR") {
        delete storeMap[key][day];
        btn.className = "att-cell-btn";
        btn.textContent = "";
      } else {
        storeMap[key][day] = brush;
        btn.className = "att-cell-btn st-" + brush;
        btn.textContent = brush;
      }
      window.DataStore.save();
    });
  });
};
