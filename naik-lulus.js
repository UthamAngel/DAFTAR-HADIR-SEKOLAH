// Kategori: Naik dan Lulus (dengan tombol Cetak PDF Landscape/Portrait di semua sub-tab)
window.Views = window.Views || {};

window.Views.naikState = {
  subTab: "naik"
};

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
          <i class="fa-solid fa-file-pdf"></i> Cetak PDF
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
  let printTableHtml = "";

  if (st.subTab === "naik") {
    const eligible = window.DataStore.sortSiswa(
      (yd.siswa || []).filter((s) => !s.mutasi && s.statusAkhir !== "Lulus" && window.NEXT_CLASS_MAP[s.kelas])
    );
    printTitle = `DAFTAR KENAIKAN KELAS TAHUN ${year}`;
    printTableHtml = `
      <table>
        <thead><tr><th class="text-center">No</th><th>Nama Siswa</th><th>NIS</th><th class="text-center">Kelas Saat Ini</th><th class="text-center">Tujuan Jika Naik</th><th class="text-center">Status</th></tr></thead>
        <tbody>
          ${
            eligible.length
              ? eligible.map((s, i) => `<tr><td class="text-center">${i + 1}</td><td>${window.UI.esc(s.nama)}</td><td>${window.UI.esc(s.nis || "-")}</td><td class="text-center">${s.kelas}</td><td class="text-center">${window.NEXT_CLASS_MAP[s.kelas]}</td><td class="text-center">${window.UI.esc(s.statusAkhir || "Aktif")}</td></tr>`).join("")
              : `<tr><td colspan="6" class="text-center">Belum ada data siswa.</td></tr>`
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
                : `<tr><td colspan="6" class="empty-state">Tidak ada siswa kelas VII.A, VII.B, VIII.A, atau VIII.B.</td></tr>`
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
        <thead><tr><th class="text-center">No</th><th>Nama Siswa</th><th>NIS</th><th class="text-center">Kelas</th><th class="text-center">Status</th></tr></thead>
        <tbody>
          ${
            eligible.length
              ? eligible.map((s, i) => `<tr><td class="text-center">${i + 1}</td><td>${window.UI.esc(s.nama)}</td><td>${window.UI.esc(s.nis || "-")}</td><td class="text-center">${s.kelas}</td><td class="text-center">${window.UI.esc(s.statusAkhir || "Aktif")}</td></tr>`).join("")
              : `<tr><td colspan="5" class="text-center">Belum ada data siswa kelas IX.</td></tr>`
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
                : `<tr><td colspan="6" class="empty-state">Tidak ada siswa kelas IX.A atau IX.B yang aktif.</td></tr>`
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
        <thead><tr><th class="text-center">No</th><th>Nama Siswa</th><th>NIS</th><th class="text-center">Kelas Asal</th><th class="text-center">Tahun Lulus</th><th class="text-center">Status</th></tr></thead>
        <tbody>
          ${
            list.length
              ? list.map((x, i) => `<tr><td class="text-center">${i + 1}</td><td>${window.UI.esc(x.nama)}</td><td>${window.UI.esc(x.nis)}</td><td class="text-center">${window.UI.esc(x.kelasAsal)}</td><td class="text-center">${x.tahunLulus}</td><td class="text-center">${x.status}</td></tr>`).join("")
              : `<tr><td colspan="6" class="text-center">Belum ada daftar siswa lulus.</td></tr>`
          }
        </tbody>
      </table>`;

    target.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th class="text-center">No</th><th>Nama Siswa</th><th>NIS</th><th class="text-center">Kelas Asal</th><th class="text-center">Tahun Lulus</th><th class="text-center">Status</th></tr></thead>
          <tbody>
            ${
              list.length
                ? list.map((x, i) => `
                  <tr>
                    <td class="text-center">${i + 1}</td>
                    <td>${window.UI.esc(x.nama)}</td>
                    <td>${window.UI.esc(x.nis)}</td>
                    <td class="text-center">${window.UI.esc(x.kelasAsal)}</td>
                    <td class="text-center">${x.tahunLulus}</td>
                    <td class="text-center"><span class="badge badge-ok">${x.status}</span></td>
                  </tr>`).join("")
                : `<tr><td colspan="6" class="empty-state">Belum ada daftar siswa lulus.</td></tr>`
            }
          </tbody>
        </table>
      </div>
    `;
  }

  container.querySelector("#btnPrintNaikLulus")?.addEventListener("click", () => {
    window.UI.printPDF({
      title: printTitle,
      subtitle: `Tahun : ${year} | Dicetak pada : ${window.UI.getTodayIndonesian()}`,
      tableHtml: printTableHtml
    });
  });
};
