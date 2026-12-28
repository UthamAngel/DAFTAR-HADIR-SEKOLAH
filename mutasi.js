// Kategori: Mutasi Keluar (Guru, Tenaga Kependidikan, Siswa — dapat dibatalkan)
window.Views = window.Views || {};

window.Views.mutasiState = {
  subTab: "guru"
};

window.Views.mutasi = function (container) {
  const st = window.Views.mutasiState;
  const yd = window.DataStore.getYearData();
  const editable = window.UI.canEdit();

  container.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title"><i class="fa-solid fa-right-from-bracket"></i> Mutasi Keluar Tahun ${window.DataStore.getActiveYear()}</h2>
          <p class="panel-sub">Pembatalan mutasi akan mengembalikan nama ke daftar aktif (atau kelas awal bagi siswa) mulai bulan pembatalan.</p>
        </div>
      </div>

      <div class="sub-tabs" id="mutasiSubTabs">
        <button class="sub-tab ${st.subTab === "guru" ? "active" : ""}" data-sub="guru">
          <i class="fa-solid fa-chalkboard-user"></i> Guru Mutasi Keluar
        </button>
        <button class="sub-tab ${st.subTab === "tendik" ? "active" : ""}" data-sub="tendik">
          <i class="fa-solid fa-people-gear"></i> Tendik Mutasi Keluar
        </button>
        <button class="sub-tab ${st.subTab === "siswa" ? "active" : ""}" data-sub="siswa">
          <i class="fa-solid fa-user-graduate"></i> Siswa Mutasi Keluar
        </button>
      </div>

      <div id="mutasiContent"></div>
    </div>
  `;

  container.querySelectorAll("#mutasiSubTabs .sub-tab").forEach((b) =>
    b.addEventListener("click", () => {
      st.subTab = b.dataset.sub;
      window.Views.mutasi(container);
    })
  );

  const target = document.getElementById("mutasiContent");

  if (st.subTab === "guru") {
    const list = (yd.guru || []).filter((g) => g.mutasi);
    target.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th class="text-center">No</th><th>Nama Guru</th><th>NIP</th><th>Status</th><th>Bulan Mutasi</th><th class="text-center">Aksi</th></tr></thead>
          <tbody>
            ${
              list.length
                ? list.map((g, i) => `
                  <tr>
                    <td class="text-center">${i + 1}</td>
                    <td>${window.UI.esc(g.nama)}</td>
                    <td>${window.UI.esc(g.nip || "-")}</td>
                    <td>${window.UI.esc(g.status || "-")}</td>
                    <td>${window.MONTHS[g.mutasiBulan || 0]}</td>
                    <td class="text-center">
                      <button class="btn-success btn-sm" data-cancel-g="${g.id}" ${editable ? "" : "disabled"}>
                        <i class="fa-solid fa-rotate-left"></i> Batalkan Mutasi
                      </button>
                    </td>
                  </tr>`).join("")
                : `<tr><td colspan="6" class="empty-state">Tidak ada guru mutasi keluar.</td></tr>`
            }
          </tbody>
        </table>
      </div>`;
    target.querySelectorAll("[data-cancel-g]").forEach((b) =>
      b.addEventListener("click", () => {
        if (!window.UI.requireEdit()) return;
        const g = yd.guru.find((x) => x.id === b.dataset.cancelG);
        if (!g) return;
        g.mutasi = false;
        g.masukBulan = new Date().getMonth();
        window.DataStore.save();
        window.UI.toast(`${g.nama} dikembalikan pada bulan ${window.MONTHS[g.masukBulan]}.`, "success");
        window.Views.mutasi(container);
      })
    );
  }

  if (st.subTab === "tendik") {
    const list = (yd.tendik || []).filter((t) => t.mutasi);
    target.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th class="text-center">No</th><th>Nama Tendik</th><th>NIP</th><th>Jabatan</th><th>Bulan Mutasi</th><th class="text-center">Aksi</th></tr></thead>
          <tbody>
            ${
              list.length
                ? list.map((t, i) => `
                  <tr>
                    <td class="text-center">${i + 1}</td>
                    <td>${window.UI.esc(t.nama)}</td>
                    <td>${window.UI.esc(t.nip || "-")}</td>
                    <td>${window.UI.esc(t.jabatan || "-")}</td>
                    <td>${window.MONTHS[t.mutasiBulan || 0]}</td>
                    <td class="text-center">
                      <button class="btn-success btn-sm" data-cancel-t="${t.id}" ${editable ? "" : "disabled"}>
                        <i class="fa-solid fa-rotate-left"></i> Batalkan Mutasi
                      </button>
                    </td>
                  </tr>`).join("")
                : `<tr><td colspan="6" class="empty-state">Tidak ada tenaga kependidikan mutasi keluar.</td></tr>`
            }
          </tbody>
        </table>
      </div>`;
    target.querySelectorAll("[data-cancel-t]").forEach((b) =>
      b.addEventListener("click", () => {
        if (!window.UI.requireEdit()) return;
        const t = yd.tendik.find((x) => x.id === b.dataset.cancelT);
        if (!t) return;
        t.mutasi = false;
        t.masukBulan = new Date().getMonth();
        window.DataStore.save();
        window.UI.toast(`${t.nama} dikembalikan pada bulan ${window.MONTHS[t.masukBulan]}.`, "success");
        window.Views.mutasi(container);
      })
    );
  }

  if (st.subTab === "siswa") {
    const list = (yd.siswa || []).filter((s) => s.mutasi);
    target.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th class="text-center">No</th><th>Nama Siswa</th><th>NIS</th><th>Kelas Awal</th><th>Bulan Mutasi</th><th class="text-center">Aksi</th></tr></thead>
          <tbody>
            ${
              list.length
                ? list.map((s, i) => `
                  <tr>
                    <td class="text-center">${i + 1}</td>
                    <td>${window.UI.esc(s.nama)}</td>
                    <td>${window.UI.esc(s.nis || "-")}</td>
                    <td>${window.UI.esc(s.mutasiKelasAwal || s.kelas)}</td>
                    <td>${window.MONTHS[s.mutasiBulan || 0]}</td>
                    <td class="text-center">
                      <button class="btn-success btn-sm" data-cancel-s="${s.id}" ${editable ? "" : "disabled"}>
                        <i class="fa-solid fa-rotate-left"></i> Batalkan Mutasi
                      </button>
                    </td>
                  </tr>`).join("")
                : `<tr><td colspan="6" class="empty-state">Tidak ada siswa mutasi keluar.</td></tr>`
            }
          </tbody>
        </table>
      </div>`;
    target.querySelectorAll("[data-cancel-s]").forEach((b) =>
      b.addEventListener("click", () => {
        if (!window.UI.requireEdit()) return;
        const s = yd.siswa.find((x) => x.id === b.dataset.cancelS);
        if (!s) return;
        s.mutasi = false;
        s.kelas = s.mutasiKelasAwal || s.kelas;
        s.masukBulan = new Date().getMonth();
        window.DataStore.save();
        window.UI.toast(`${s.nama} dikembalikan ke kelas ${s.kelas} pada bulan ${window.MONTHS[s.masukBulan]}.`, "success");
        window.Views.mutasi(container);
      })
    );
  }
};
