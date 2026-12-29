// Kategori: Daftar Absensi (Satu Tampilan Layar, Input Manual Huruf Kapital H/A/I/S/L)
// Hari Minggu & Hari Libur Nasional Indonesia terisi otomatis "L" dan terkunci.
window.Views = window.Views || {};

window.Views.absensiState = {
  subTab: "guru",
  monthIdx: new Date().getMonth(),
  kelas: "VII.A"
};

// Daftar Hari Libur Nasional Tetap (berlaku setiap tahun) & 2026 (SKB 3 Menteri)
window.NationalHolidays = {
  fixed: {
    "01-01": "Tahun Baru Masehi",
    "05-01": "Hari Buruh Internasional",
    "06-01": "Hari Lahir Pancasila",
    "08-17": "Proklamasi Kemerdekaan RI",
    "12-25": "Kelahiran Yesus Kristus (Natal)"
  },
  byDate: {
    "2026-01-01": "Tahun Baru 2026 Masehi",
    "2026-01-16": "Isra Mikraj Nabi Muhammad SAW",
    "2026-02-17": "Tahun Baru Imlek 2577 Kongzili",
    "2026-03-19": "Hari Suci Nyepi (Tahun Baru Saka 1948)",
    "2026-03-21": "Idulfitri 1447 H",
    "2026-03-22": "Idulfitri 1447 H",
    "2026-04-03": "Wafat Yesus Kristus",
    "2026-04-05": "Kebangkitan Yesus Kristus (Paskah)",
    "2026-05-01": "Hari Buruh Internasional",
    "2026-05-14": "Kenaikan Yesus Kristus",
    "2026-05-27": "Iduladha 1447 H",
    "2026-05-31": "Hari Raya Waisak 2570 BE",
    "2026-06-01": "Hari Lahir Pancasila",
    "2026-06-16": "1 Muharam Tahun Baru Islam 1448 H",
    "2026-08-17": "Proklamasi Kemerdekaan RI",
    "2026-08-25": "Maulid Nabi Muhammad SAW",
    "2026-12-25": "Kelahiran Yesus Kristus (Natal)"
  },
  getHolidayName(year, monthIdx, day) {
    const mm = String(Number(monthIdx) + 1).padStart(2, "0");
    const dd = String(Number(day)).padStart(2, "0");
    const fullKey = `${year}-${mm}-${dd}`;
    if (this.byDate[fullKey]) return this.byDate[fullKey];
    const fixedKey = `${mm}-${dd}`;
    if (this.fixed[fixedKey]) return this.fixed[fixedKey];
    return "";
  }
};

window.Views.absensi = function (container) {
  const st = window.Views.absensiState;
  const year = window.DataStore.getActiveYear();
  const yd = window.DataStore.getYearData(year);
  const editable = window.UI.canEdit();
  const days = window.DataStore.getDaysInMonth(year, st.monthIdx);

  container.innerHTML = `
    <div class="panel panel-compact">
      <div class="panel-head" style="margin-bottom:10px;">
        <div>
          <h2 class="panel-title" style="font-size:1.1rem;"><i class="fa-solid fa-clipboard-user"></i> Daftar Absensi ${window.MONTHS[st.monthIdx]} ${year}</h2>
          <p class="panel-sub">Ketik manual huruf <strong>H, A, I, S, L</strong> (otomatis kapital). Hari Minggu &amp; Libur Nasional otomatis terisi <strong>L</strong>.</p>
        </div>
        <div class="form-actions" style="margin:0;align-items:center;">
          <select id="absMonthSelect" aria-label="Pilih Bulan" style="padding:7px 10px;border-radius:10px;border:1px solid var(--border);font:inherit;font-size:0.84rem;font-weight:700;">
            ${window.MONTHS.map((m, i) => `<option value="${i}" ${i === st.monthIdx ? "selected" : ""}>${m}</option>`).join("")}
          </select>
          <button class="btn-primary btn-sm" id="btnPrintAbsensi">
            <i class="fa-solid fa-file-pdf"></i> Cetak PDF A4
          </button>
        </div>
      </div>

      <div class="att-toolbar">
        <div class="sub-tabs" id="absSubTabs" style="margin-bottom:0;">
          <button class="sub-tab ${st.subTab === "guru" ? "active" : ""}" data-sub="guru">
            <i class="fa-solid fa-chalkboard-user"></i> Absensi Guru &amp; Tendik
          </button>
          <button class="sub-tab ${st.subTab === "siswa" ? "active" : ""}" data-sub="siswa">
            <i class="fa-solid fa-user-graduate"></i> Absensi Siswa
          </button>
        </div>

        <div class="att-legend-mini">
          <span class="leg-pill st-H">H = Hadir</span>
          <span class="leg-pill st-A">A = Alpa</span>
          <span class="leg-pill st-I">I = Izin</span>
          <span class="leg-pill st-S">S = Sakit</span>
          <span class="leg-pill st-L">L = Libur</span>
        </div>
      </div>

      ${
        st.subTab === "siswa"
          ? `<div class="toggle-group" id="absKelasTabs" style="margin:10px 0;">
              ${window.CLASSES.map((c) => `<button class="toggle-btn ${st.kelas === c ? "active" : ""}" data-cls="${c}" style="padding:6px 12px;font-size:0.78rem;">Kelas ${c}</button>`).join("")}
             </div>`
          : ""
      }

      <div id="absGridWrap" style="margin-top:10px;"></div>
    </div>
  `;

  container.querySelector("#absMonthSelect").addEventListener("change", (e) => {
    st.monthIdx = Number(e.target.value);
    if (window.App && typeof window.App.syncMonthSelect === "function") {
      window.App.syncMonthSelect();
    }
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

  const wrap = document.getElementById("absGridWrap");
  let rows = [];
  let storeMap = null;
  let keyPrefix = "";

  window.DataStore.carryOverFromPrevYearIfEmpty(year);
  const roster = window.DataStore.getRosterForMonth(year, st.monthIdx);

  if (st.subTab === "guru") {
    const guru = window.DataStore.sortGuru(roster.guru || []);
    const tendik = window.DataStore.sortTendik(roster.tendik || []);
    rows = [
      ...guru.map((g) => ({ id: g.id, nama: g.nama })),
      ...tendik.map((t) => ({ id: t.id, nama: t.nama }))
    ];
    storeMap = yd.absenGuru;
    keyPrefix = `${st.monthIdx}-`;
  } else {
    const siswa = window.DataStore.sortSiswa(
      (roster.siswa || []).filter((s) => s.kelas === st.kelas)
    );
    rows = siswa.map((s) => ({ id: s.id, nama: s.nama }));
    storeMap = yd.absenSiswa;
    keyPrefix = `${st.monthIdx}-${st.kelas}-`;
  }

  if (!rows.length) {
    wrap.innerHTML = `<div class="empty-state"><i class="fa-regular fa-calendar-xmark"></i>Belum ada nama pada daftar ini. Silakan isi terlebih dahulu di menu <strong>Identitas</strong>.</div>`;
    container.querySelector("#btnPrintAbsensi")?.addEventListener("click", () => window.UI.toast("Belum ada data untuk dicetak pada bulan ini.", "info"));
    return;
  }

  // Deteksi hari Minggu & libur nasional satu kali untuk bulan ini
  const dayMeta = [];
  const holidayNotes = [];
  for (let d = 1; d <= days; d++) {
    const isSun = window.DataStore.isSunday(year, st.monthIdx, d);
    const holName = window.NationalHolidays.getHolidayName(year, st.monthIdx, d);
    const isAutoLibur = isSun || Boolean(holName);
    const title = holName ? `${d} ${window.MONTHS[st.monthIdx]}: ${holName}` : (isSun ? "Hari Minggu (Libur Otomatis)" : `Tgl ${d}`);
    if (holName) holidayNotes.push(`${d} ${window.MONTHS[st.monthIdx]}: ${holName}`);
    dayMeta.push({ d, isSun, holName, isAutoLibur, title });
  }

  // Pastikan setiap hari Minggu & libur nasional terisi "L" otomatis pada data bulan ini
  let autoChanged = false;
  rows.forEach((r) => {
    const recKey = keyPrefix + r.id;
    if (!storeMap[recKey]) storeMap[recKey] = {};
    dayMeta.forEach((dm) => {
      if (dm.isAutoLibur && storeMap[recKey][String(dm.d)] !== "L") {
        storeMap[recKey][String(dm.d)] = "L";
        autoChanged = true;
      }
    });
  });
  if (autoChanged && editable) {
    window.DataStore.save();
  }

  const dayHeaders = dayMeta
    .map(
      (dm) =>
        `<th class="text-center att-th-day ${dm.isAutoLibur ? "col-sunday" : ""}" title="${window.UI.esc(dm.title)}">${dm.d}${dm.isSun ? "<span class='th-sun'>M</span>" : dm.holName ? "<span class='th-sun'>*</span>" : ""}</th>`
    )
    .join("");

  const bodyRows = rows
    .map((r, rowIdx) => {
      const recKey = keyPrefix + r.id;
      const rec = storeMap[recKey] || {};
      const cells = dayMeta
        .map((dm) => {
          const val = dm.isAutoLibur ? "L" : (rec[String(dm.d)] || "");
          const locked = dm.isAutoLibur || !editable;
          return `
            <td class="text-center att-td-day ${dm.isAutoLibur ? "col-sunday" : ""}">
              <input
                type="text"
                maxlength="1"
                class="att-input ${val ? "st-" + val : ""} ${dm.isAutoLibur ? "is-auto-libur" : ""}"
                value="${val}"
                data-key="${recKey}"
                data-day="${dm.d}"
                data-row="${rowIdx}"
                data-col="${dm.d}"
                title="${window.UI.esc(r.nama + " - " + dm.title)}"
                autocomplete="off"
                spellcheck="false"
                ${locked ? "disabled readonly" : ""}
              />
            </td>`;
        })
        .join("");

      return `
        <tr>
          <td class="text-center att-td-no">${rowIdx + 1}</td>
          <td class="att-td-name" title="${window.UI.esc(r.nama)}">${window.UI.esc(r.nama)}</td>
          ${cells}
        </tr>
      `;
    })
    .join("");

  wrap.innerHTML = `
    <div class="table-wrap att-fit-wrap">
      <table class="data-table att-table att-table-fit">
        <thead>
          <tr>
            <th class="text-center att-th-no">No</th>
            <th class="att-th-name">Nama</th>
            ${dayHeaders}
          </tr>
        </thead>
        <tbody>${bodyRows}</tbody>
      </table>
    </div>
    ${
      holidayNotes.length
        ? `<div class="holiday-note"><i class="fa-solid fa-calendar-check"></i> <strong>Libur Nasional Bulan Ini (terisi L otomatis):</strong> ${holidayNotes.map((n) => window.UI.esc(n)).join(" &bull; ")}</div>`
        : ""
    }
  `;

  const allInputs = Array.from(wrap.querySelectorAll(".att-input:not(:disabled)"));
  const validCodes = new Set(["H", "A", "I", "S", "L"]);

  const moveFocus = (row, col, dir) => {
    let r = row, c = col;
    for (let step = 0; step < 40; step++) {
      if (dir === "right") c += 1;
      else if (dir === "left") c -= 1;
      else if (dir === "down") r += 1;
      else if (dir === "up") r -= 1;
      const next = wrap.querySelector(`.att-input[data-row="${r}"][data-col="${c}"]:not(:disabled)`);
      if (next) {
        next.focus();
        next.select();
        return;
      }
      if (c < 1 || c > days || r < 0 || r >= rows.length) return;
    }
  };

  allInputs.forEach((inp) => {
    inp.addEventListener("focus", () => inp.select());

    inp.addEventListener("input", () => {
      if (!window.UI.requireEdit()) {
        inp.value = "";
        return;
      }
      const key = inp.dataset.key;
      const day = inp.dataset.day;
      const ch = String(inp.value || "").trim().toUpperCase().slice(-1);

      if (!storeMap[key]) storeMap[key] = {};
      inp.className = "att-input";

      if (ch === "") {
        delete storeMap[key][day];
        inp.value = "";
        window.DataStore.save();
        return;
      }

      if (validCodes.has(ch)) {
        inp.value = ch;
        inp.classList.add("st-" + ch);
        storeMap[key][day] = ch;
        window.DataStore.save();
        moveFocus(Number(inp.dataset.row), Number(inp.dataset.col), "right");
      } else {
        // Tolak huruf selain H, A, I, S, L
        const prev = storeMap[key][day] || "";
        inp.value = prev;
        if (prev) inp.classList.add("st-" + prev);
        window.UI.toast("Gunakan huruf H, A, I, S, atau L saja.", "error");
      }
    });

    inp.addEventListener("keydown", (e) => {
      const r = Number(inp.dataset.row);
      const c = Number(inp.dataset.col);
      if (e.key === "ArrowRight" || e.key === "Enter") {
        e.preventDefault();
        moveFocus(r, c, "right");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        moveFocus(r, c, "left");
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        moveFocus(r, c, "down");
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        moveFocus(r, c, "up");
      }
    });
  });

  // Tombol Cetak PDF A4 Daftar Absensi sesuai format tabel + jumlah H, A, I, S, L
  container.querySelector("#btnPrintAbsensi")?.addEventListener("click", () => {
    const pDays = dayMeta
      .map((dm) => `<th class="text-center ${dm.isAutoLibur ? "print-col-libur" : ""}">${dm.d}</th>`)
      .join("");

    const pRows = rows
      .map((r, idx) => {
        const recKey = keyPrefix + r.id;
        const rec = storeMap[recKey] || {};
        const cnt = { H: 0, A: 0, I: 0, S: 0, L: 0 };
        const pCells = dayMeta
          .map((dm) => {
            const val = dm.isAutoLibur ? "L" : (rec[String(dm.d)] || "");
            if (cnt[val] !== undefined) cnt[val] += 1;
            return `<td class="text-center ${dm.isAutoLibur ? "print-col-libur" : ""}">${val}</td>`;
          })
          .join("");
        return `
          <tr>
            <td class="text-center">${idx + 1}</td>
            <td class="print-att-name">${window.UI.esc(r.nama)}</td>
            ${pCells}
            <td class="text-center print-cnt-col">${cnt.H}</td>
            <td class="text-center print-cnt-col">${cnt.A}</td>
            <td class="text-center print-cnt-col">${cnt.I}</td>
            <td class="text-center print-cnt-col">${cnt.S}</td>
            <td class="text-center print-cnt-col">${cnt.L}</td>
          </tr>`;
      })
      .join("");

    const holFooter = holidayNotes.length
      ? `<div style="margin-top:6px;font-size:7.5pt;"><strong>Keterangan Libur Nasional:</strong> ${holidayNotes.map((n) => window.UI.esc(n)).join(" • ")}</div>`
      : "";

    const printTable = `
      <table class="print-att-table">
        <thead>
          <tr>
            <th rowspan="2" class="text-center" style="width:20px;">No</th>
            <th rowspan="2" class="print-att-name-th">${st.subTab === "guru" ? "Nama Guru / Tendik" : "Nama Siswa"}</th>
            <th colspan="${days}" class="text-center">Tanggal (${window.MONTHS[st.monthIdx]} ${year})</th>
            <th colspan="5" class="text-center">Jumlah</th>
          </tr>
          <tr>
            ${pDays}
            <th class="text-center print-cnt-col">H</th>
            <th class="text-center print-cnt-col">A</th>
            <th class="text-center print-cnt-col">I</th>
            <th class="text-center print-cnt-col">S</th>
            <th class="text-center print-cnt-col">L</th>
          </tr>
        </thead>
        <tbody>${pRows}</tbody>
      </table>
      ${holFooter}
    `;

    const title = st.subTab === "guru"
      ? "DAFTAR ABSENSI GURU DAN TENAGA KEPENDIDIKAN"
      : `DAFTAR ABSENSI SISWA KELAS ${st.kelas}`;

    window.UI.printPDF({
      title,
      subtitle: `Bulan : ${window.MONTHS[st.monthIdx]} ${year}`,
      tableHtml: printTable
    });
  });
};
