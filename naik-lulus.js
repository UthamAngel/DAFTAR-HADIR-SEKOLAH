// Kategori: Naik dan Lulus (dengan Grafik Batang Siswa Baru Kelas VII A+B & Siswa Lulus IX A+B per JK + Cetak PDF A4)
window.Views = window.Views || {};

window.Views.naikState = {
  subTab: "naik"
};

function computeGenderCounts(list) {
  let L = 0, P = 0;
  list.forEach((x) => {
    const jk = String(x.jk || "").toUpperCase();
    if (jk === "P") P += 1;
    else if (jk === "L") L += 1;
  });
  return { L, P, total: list.length };
}

function buildBarChartHtml(baru, lulus, year) {
  const maxVal = Math.max(1, baru.L, baru.P, lulus.L, lulus.P);
  const hPct = (v) => (v > 0 ? Math.max(8, Math.round((v / maxVal) * 100)) : 2);
  const fmt = (v) => (v === 0 ? "0" : String(v));

  return `
    <div class="vbar-card">
      <div class="vbar-legend">
        <span><i class="vbar-dot dot-l"></i> Laki-laki (L)</span>
        <span><i class="vbar-dot dot-p"></i> Perempuan (P)</span>
      </div>

      <div class="vbar-stage">
        <div class="vbar-group">
          <div class="vbar-cols">
            <div class="vbar-col">
              <span class="vbar-num">${fmt(baru.L)}</span>
              <div class="vbar-bar bar-l" style="height:${hPct(baru.L)}%;"></div>
            </div>
            <div class="vbar-col">
              <span class="vbar-num">${fmt(baru.P)}</span>
              <div class="vbar-bar bar-p" style="height:${hPct(baru.P)}%;"></div>
            </div>
          </div>
          <div class="vbar-label">Siswa Baru Kelas VII<br><small>(VII.A + VII.B &bull; Total: ${baru.total})</small></div>
        </div>

        <div class="vbar-group">
          <div class="vbar-cols">
            <div class="vbar-col">
              <span class="vbar-num">${fmt(lulus.L)}</span>
              <div class="vbar-bar bar-l" style="height:${hPct(lulus.L)}%;"></div>
            </div>
            <div class="vbar-col">
              <span class="vbar-num">${fmt(lulus.P)}</span>
              <div class="vbar-bar bar-p" style="height:${hPct(lulus.P)}%;"></div>
            </div>
          </div>
          <div class="vbar-label">Siswa Lulus Kelas IX<br><small>(IX.A + IX.B &bull; Total: ${lulus.total})</small></div>
        </div>
      </div>

      <table class="data-table vbar-summary-table" style="margin-top:16px;">
        <thead>
          <tr>
            <th>Kategori (Juli ${year})</th>
            <th class="text-center">Laki-laki (L)</th>
            <th class="text-center">Perempuan (P)</th>
            <th class="text-center">Jumlah Total</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Siswa Baru Kelas VII (A + B)</strong></td>
            <td class="text-center">${baru.L}</td>
            <td class="text-center">${baru.P}</td>
            <td class="text-center"><strong>${baru.total}</strong></td>
          </tr>
          <tr>
            <td><strong>Siswa Lulus Kelas IX (A + B)</strong></td>
            <td class="text-center">${lulus.L}</td>
            <td class="text-center">${lulus.P}</td>
            <td class="text-center"><strong>${lulus.total}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
}

window.Views.naikLulus = function (container) {
  const st = window.Views.naikState;
  const year = window.DataStore.getActiveYear();
  const yd = window.DataStore.getYearData(year);
  const editable = window.UI.canEdit();

  container.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title"><i class="fa-solid fa-graduation-cap"></i> Naik dan Lulus Tahun ${year}</h2>
          <p class="panel-sub">Proses kenaikan kelas (VII.A&ndash;VIII.B) dan kelulusan (IX.A&ndash;IX.B) berlaku mulai Juli tahun berjalan.</p>
        </div>
        <button class="btn-primary btn-sm" id="btnPrintNaikLulus">
          <i class="fa-solid fa-file-pdf"></i> Cetak PDF A4
        </button>
      </div>

      <div class="sub-tabs" id="naikSubTabs">
        <button class="sub-tab ${st.subTab === "naik" ? "active" : ""}" data-sub="naik">
          <i class="fa-solid fa-arrow-up-right-dots"></i> Siswa Naik / Tidak Naik
        </button>
        <button class="sub-tab ${st.subTab === "lulus" ? "active" : ""}" data-sub="lulus">
          <i class="fa-solid fa-user-check"></i> Siswa Lulus / Tidak Lulus
        </button>
        <button class="sub-tab ${st.subTab === "arsip" ? "active" : ""}" data-sub="arsip">
          <i class="fa-solid fa-award"></i> Daftar Siswa Lulus
        </button>
        <button class="sub-tab ${st.subTab === "grafik" ? "active" : ""}" data-sub="grafik">
          <i class="fa-solid fa-chart-column"></i> Grafik Baru &amp; Lulus
        </button>
      </div>

      <div id="naikContent"></div>
    </div>
  `;

  container.querySelectorAll("#naikSubTabs .sub-tab").forEach((b) =>
    b.addEventListener("click", () => {
      st.subTab = b.dataset.sub;
      window.Views.naikLulus(container);
    })
  );

  const target = document.getElementById("naikContent");
  let printTitle = "DAFTAR KENAIKAN KELAS";
  let printSub = `Tahun : ${year} | Dicetak pada : ${window.UI.getTodayIndonesian()}`;
  let printTableHtml = "";

  if (st.subTab === "naik") {
    const eligible = window.DataStore.sortSiswa(
      (yd.siswa || []).filter((s) => !s.mutasi && s.statusAkhir !== "Lulus" && window.NEXT_CLASS_MAP[s.kelas])
    );
    printTitle = `DAFTAR KENAIKAN KELAS TAHUN ${year}`;
    printTableHtml = `
      <table>
        <thead><tr><th class="text-center">No</th><th>Nama Siswa</th><th>NIS</th><th class="text-center">JK</th><th class="text-center">Kelas Saat Ini</th><th class="text-center">Tujuan Jika Naik</th><th class="text-center">Status</th></tr></thead>
        <tbody>
          ${
            eligible.length
              ? eligible.map((s, i) => `<tr><td class="text-center">${i + 1}</td><td>${window.UI.esc(s.nama)}</td><td>${window.UI.esc(s.nis || "-")}</td><td class="text-center">${window.UI.esc(s.jk || "-")}</td><td class="text-center">${s.kelas}</td><td class="text-center">${window.NEXT_CLASS_MAP[s.kelas]}</td><td class="text-center">${window.UI.esc(s.statusAkhir || "Aktif")}</td></tr>`).join("")
              : `<tr><td colspan="7" class="text-center">Belum ada data siswa.</td></tr>`
          }
        </tbody>
      </table>`;

    target.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th class="text-center">No</th>
              <th>Nama Siswa</th>
              <th>NIS</th>
              <th class="text-center">JK</th>
              <th class="text-center">Kelas Saat Ini</th>
              <th class="text-center">Tujuan Jika Naik</th>
              <th class="text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${
              eligible.length
                ? eligible.map((s, i) => `
                  <tr>
                    <td class="text-center">${i + 1}</td>
                    <td>${window.UI.esc(s.nama)}</td>
                    <td>${window.UI.esc(s.nis || "-")}</td>
                    <td class="text-center">${window.UI.esc(s.jk || "-")}</td>
                    <td class="text-center"><span class="badge badge-pns">${s.kelas}</span></td>
                    <td class="text-center">${window.NEXT_CLASS_MAP[s.kelas]}</td>
                    <td class="text-center">
                      <button class="btn-success btn-sm" data-naik-id="${s.id}" ${editable ? "" : "disabled"}>
                        <i class="fa-solid fa-arrow-up"></i> Naik Kelas
                      </button>
                      <button class="btn-warning btn-sm" data-stay-id="${s.id}" ${editable ? "" : "disabled"}>
                        <i class="fa-solid fa-pause"></i> Tidak Naik
                      </button>
                    </td>
                  </tr>`).join("")
                : `<tr><td colspan="7" class="empty-state">Tidak ada siswa kelas VII.A, VII.B, VIII.A, atau VIII.B.</td></tr>`
            }
          </tbody>
        </table>
      </div>
    `;

    target.querySelectorAll("[data-naik-id]").forEach((b) =>
      b.addEventListener("click", () => {
        if (!window.UI.requireEdit()) return;
        const s = yd.siswa.find((x) => x.id === b.dataset.naikId);
        if (!s || !window.NEXT_CLASS_MAP[s.kelas]) return;
        const nextCls = window.NEXT_CLASS_MAP[s.kelas];
        if (!confirm(`Naikkan "${s.nama}" dari ${s.kelas} ke ${nextCls}?`)) return;
        s.kelas = nextCls;
        s.masukBulan = 6; // Juli
        s.statusAkhir = "Naik";
        window.DataStore.save();
        window.UI.toast(`${s.nama} naik ke kelas ${nextCls}.`, "success");
        window.Views.naikLulus(container);
      })
    );

    target.querySelectorAll("[data-stay-id]").forEach((b) =>
      b.addEventListener("click", () => {
        if (!window.UI.requireEdit()) return;
        const s = yd.siswa.find((x) => x.id === b.dataset.stayId);
        if (!s) return;
        s.statusAkhir = "Tidak Naik";
        window.DataStore.save();
        window.UI.toast(`${s.nama} ditetapkan tetap di kelas ${s.kelas}.`, "info");
        window.Views.naikLulus(container);
      })
    );
  }

  if (st.subTab === "lulus") {
    const eligible = window.DataStore.sortSiswa(
      (yd.siswa || []).filter((s) => !s.mutasi && s.statusAkhir !== "Lulus" && (s.kelas === "IX.A" || s.kelas === "IX.B"))
    );
    printTitle = `DAFTAR KELULUSAN SISWA KELAS IX TAHUN ${year}`;
    printTableHtml = `
      <table>
        <thead><tr><th class="text-center">No</th><th>Nama Siswa</th><th>NIS</th><th class="text-center">JK</th><th class="text-center">Kelas</th><th class="text-center">Status</th></tr></thead>
        <tbody>
          ${
            eligible.length
              ? eligible.map((s, i) => `<tr><td class="text-center">${i + 1}</td><td>${window.UI.esc(s.nama)}</td><td>${window.UI.esc(s.nis || "-")}</td><td class="text-center">${window.UI.esc(s.jk || "-")}</td><td class="text-center">${s.kelas}</td><td class="text-center">${window.UI.esc(s.statusAkhir || "Aktif")}</td></tr>`).join("")
              : `<tr><td colspan="6" class="text-center">Belum ada data siswa kelas IX.</td></tr>`
          }
        </tbody>
      </table>`;

    target.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th class="text-center">No</th>
              <th>Nama Siswa</th>
              <th>NIS</th>
              <th class="text-center">JK</th>
              <th class="text-center">Kelas</th>
              <th class="text-center">Status</th>
              <th class="text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${
              eligible.length
                ? eligible.map((s, i) => `
                  <tr>
                    <td class="text-center">${i + 1}</td>
                    <td>${window.UI.esc(s.nama)}</td>
                    <td>${window.UI.esc(s.nis || "-")}</td>
                    <td class="text-center">${window.UI.esc(s.jk || "-")}</td>
                    <td class="text-center"><span class="badge badge-pppk">${s.kelas}</span></td>
                    <td class="text-center">${window.UI.esc(s.statusAkhir || "Aktif")}</td>
                    <td class="text-center">
                      <button class="btn-success btn-sm" data-lulus-id="${s.id}" ${editable ? "" : "disabled"}>
                        <i class="fa-solid fa-award"></i> Lulus
                      </button>
                      <button class="btn-danger btn-sm" data-tlulus-id="${s.id}" ${editable ? "" : "disabled"}>
                        <i class="fa-solid fa-xmark"></i> Tidak Lulus
                      </button>
                    </td>
                  </tr>`).join("")
                : `<tr><td colspan="7" class="empty-state">Tidak ada siswa kelas IX.A atau IX.B yang aktif.</td></tr>`
            }
          </tbody>
        </table>
      </div>
    `;

    target.querySelectorAll("[data-lulus-id]").forEach((b) =>
      b.addEventListener("click", () => {
        if (!window.UI.requireEdit()) return;
        const s = yd.siswa.find((x) => x.id === b.dataset.lulusId);
        if (!s || !confirm(`Luluskan "${s.nama}" pada tahun ${year}?`)) return;
        s.statusAkhir = "Lulus";
        window.DataStore.state.lulusList.push({
          id: window.DataStore.uid("ll"),
          nama: s.nama,
          nis: s.nis || "-",
          jk: s.jk || "",
          kelasAsal: s.kelas,
          tahunLulus: year,
          status: "Lulus"
        });
        window.DataStore.save();
        window.UI.toast(`${s.nama} disimpan di Daftar Siswa Lulus (${year}).`, "success");
        window.Views.naikLulus(container);
      })
    );

    target.querySelectorAll("[data-tlulus-id]").forEach((b) =>
      b.addEventListener("click", () => {
        if (!window.UI.requireEdit()) return;
        const s = yd.siswa.find((x) => x.id === b.dataset.tlulusId);
        if (!s) return;
        s.statusAkhir = "Tidak Lulus";
        window.DataStore.save();
        window.UI.toast(`${s.nama} tetap terdaftar di kelas ${s.kelas}.`, "info");
        window.Views.naikLulus(container);
      })
    );
  }

  if (st.subTab === "arsip") {
    const list = window.DataStore.state.lulusList || [];
    printTitle = "DAFTAR SISWA LULUS";
    printTableHtml = `
      <table>
        <thead><tr><th class="text-center">No</th><th>Nama Siswa</th><th>NIS</th><th class="text-center">JK</th><th class="text-center">Kelas Asal</th><th class="text-center">Tahun Lulus</th><th class="text-center">Status</th></tr></thead>
        <tbody>
          ${
            list.length
              ? list.map((x, i) => `<tr><td class="text-center">${i + 1}</td><td>${window.UI.esc(x.nama)}</td><td>${window.UI.esc(x.nis)}</td><td class="text-center">${window.UI.esc(x.jk || "-")}</td><td class="text-center">${window.UI.esc(x.kelasAsal)}</td><td class="text-center">${x.tahunLulus}</td><td class="text-center">${x.status}</td></tr>`).join("")
              : `<tr><td colspan="7" class="text-center">Belum ada daftar siswa lulus.</td></tr>`
          }
        </tbody>
      </table>`;

    target.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th class="text-center">No</th><th>Nama Siswa</th><th>NIS</th><th class="text-center">JK</th><th class="text-center">Kelas Asal</th><th class="text-center">Tahun Lulus</th><th class="text-center">Status</th></tr></thead>
          <tbody>
            ${
              list.length
                ? list.map((x, i) => `
                  <tr>
                    <td class="text-center">${i + 1}</td>
                    <td>${window.UI.esc(x.nama)}</td>
                    <td>${window.UI.esc(x.nis)}</td>
                    <td class="text-center">${window.UI.esc(x.jk || "-")}</td>
                    <td class="text-center">${window.UI.esc(x.kelasAsal)}</td>
                    <td class="text-center">${x.tahunLulus}</td>
                    <td class="text-center"><span class="badge badge-ok">${x.status}</span></td>
                  </tr>`).join("")
                : `<tr><td colspan="7" class="empty-state">Belum ada daftar siswa lulus.</td></tr>`
            }
          </tbody>
        </table>
      </div>
    `;
  }

  if (st.subTab === "grafik") {
    // Siswa Baru = Kelas VII.A + VII.B digabung (yang aktif dan bukan "Tidak Naik")
    const siswaBaruList = (yd.siswa || []).filter(
      (s) => !s.mutasi && s.statusAkhir !== "Lulus" && s.statusAkhir !== "Tidak Naik" && (s.kelas === "VII.A" || s.kelas === "VII.B")
    );
    // Siswa Lulus = IX.A + IX.B digabung untuk tahun berjalan
    const siswaLulusList = (window.DataStore.state.lulusList || []).filter(
      (x) => Number(x.tahunLulus) === Number(year)
    );

    const baru = computeGenderCounts(siswaBaruList);
    const lulus = computeGenderCounts(siswaLulusList);

    const chartHtml = buildBarChartHtml(baru, lulus, year);
    printTitle = `GRAFIK SISWA BARU (KELAS VII) DAN SISWA LULUS (KELAS IX)`;
    printSub = `Periode : Juli ${year} | Gabungan Kelas A dan B Berdasarkan Jenis Kelamin`;
    printTableHtml = chartHtml;

    const missingJk = siswaBaruList.filter((s) => !s.jk).length + siswaLulusList.filter((x) => !x.jk).length;
    target.innerHTML = `
      ${
        missingJk > 0
          ? `<div style="background:#fef3c7;color:#92400e;padding:10px 14px;border-radius:12px;font-size:0.84rem;font-weight:600;margin-bottom:14px;">
               Ada ${missingJk} siswa yang belum diisi Jenis Kelamin (L/P). Edit di menu <strong>Identitas &rarr; Siswa</strong> agar grafik terhitung tepat.
             </div>`
          : ""
      }
      ${chartHtml}
    `;
  }

  container.querySelector("#btnPrintNaikLulus")?.addEventListener("click", () => {
    window.UI.printPDF({
      title: printTitle,
      subtitle: printSub,
      tableHtml: printTableHtml
    });
  });
};
