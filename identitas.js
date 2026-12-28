// Kategori: Identitas (Kepala Sekolah, Guru, Tenaga Kependidikan, Siswa)
window.Views = window.Views || {};

window.Views.identitasState = {
  subTab: "kepala",
  siswaFilter: "SEMUA"
};

window.Views.identitas = function (container) {
  const st = window.Views.identitasState;
  const yd = window.DataStore.getYearData();
  const editable = window.UI.canEdit();

  container.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title"><i class="fa-solid fa-id-card-clip"></i> Identitas Tahun ${window.DataStore.getActiveYear()}</h2>
          <p class="panel-sub">Kelola identitas Kepala Sekolah, Guru, Tenaga Kependidikan, dan Siswa secara terpisah.</p>
        </div>
      </div>

      <div class="sub-tabs" id="identitasSubTabs">
        <button class="sub-tab ${st.subTab === "kepala" ? "active" : ""}" data-sub="kepala">
          <i class="fa-solid fa-user-tie"></i> Kepala Sekolah
        </button>
        <button class="sub-tab ${st.subTab === "guru" ? "active" : ""}" data-sub="guru">
          <i class="fa-solid fa-chalkboard-user"></i> Guru
        </button>
        <button class="sub-tab ${st.subTab === "tendik" ? "active" : ""}" data-sub="tendik">
          <i class="fa-solid fa-people-gear"></i> Tenaga Kependidikan
        </button>
        <button class="sub-tab ${st.subTab === "siswa" ? "active" : ""}" data-sub="siswa">
          <i class="fa-solid fa-user-graduate"></i> Siswa
        </button>
      </div>

      <div id="identitasContent"></div>
    </div>
  `;

  container.querySelectorAll("#identitasSubTabs .sub-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      st.subTab = btn.dataset.sub;
      window.Views.identitas(container);
    });
  });

  const target = document.getElementById("identitasContent");
  if (st.subTab === "kepala") renderKepala(target, yd, editable, container);
  if (st.subTab === "guru") renderGuru(target, yd, editable, container);
  if (st.subTab === "tendik") renderTendik(target, yd, editable, container);
  if (st.subTab === "siswa") renderSiswa(target, yd, editable, container);
};

function renderKepala(target, yd, editable, rootContainer) {
  const list = yd.kepalaSekolah || [];
  target.innerHTML = `
    <div class="panel-head">
      <div><strong>Identitas Kepala Sekolah</strong> <span class="panel-sub">(Nama Lengkap dengan gelar dan NIP)</span></div>
      <button class="btn-primary btn-sm" id="btnAddKepala" ${editable ? "" : "disabled"}>
        <i class="fa-solid fa-plus"></i> Tambah Kepala Sekolah
      </button>
    </div>
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th class="text-center">No</th>
            <th>Nama Lengkap dengan Gelar</th>
            <th>NIP</th>
            <th class="text-center">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${
            list.length
              ? list
                  .map(
                    (x, i) => `
                <tr>
                  <td class="text-center">${i + 1}</td>
                  <td>${window.UI.esc(x.nama)}</td>
                  <td>${window.UI.esc(x.nip || "-")}</td>
                  <td class="text-center">
                    <button class="btn-secondary btn-sm" data-edit-ks="${x.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-danger btn-sm" data-del-ks="${x.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-trash"></i></button>
                  </td>
                </tr>`
                  )
                  .join("")
              : `<tr><td colspan="4" class="empty-state"><i class="fa-regular fa-folder-open"></i>Belum ada data kepala sekolah.</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;

  const openKsForm = (item = null) => {
    if (!window.UI.requireEdit()) return;
    window.UI.openFormModal(
      item ? "Edit Kepala Sekolah" : "Tambah Kepala Sekolah",
      `<form id="formKs">
        <div class="form-group">
          <label>Nama Lengkap dengan Gelar</label>
          <input type="text" name="nama" required value="${window.UI.esc(item ? item.nama : "")}" placeholder="Contoh: Drs. Ahmad, S.Pd">
        </div>
        <div class="form-group">
          <label>NIP</label>
          <input type="text" name="nip" value="${window.UI.esc(item ? item.nip : "")}" placeholder="Masukkan NIP">
        </div>
        <div class="form-actions">
          <button type="submit" class="btn-primary"><i class="fa-solid fa-floppy-disk"></i> Simpan</button>
          <button type="button" class="btn-secondary" data-close-modal="genericModal">Batal</button>
        </div>
      </form>`,
      (body) => {
        body.querySelector("#formKs").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const payload = { nama: String(fd.get("nama")).trim(), nip: String(fd.get("nip")).trim() };
          if (item) {
            Object.assign(item, payload);
          } else {
            yd.kepalaSekolah.push(Object.assign({ id: window.DataStore.uid("ks") }, payload));
          }
          window.DataStore.save();
          window.UI.closeModal("genericModal");
          window.UI.toast("Data kepala sekolah tersimpan.", "success");
          window.Views.identitas(rootContainer);
        });
      }
    );
  };

  target.querySelector("#btnAddKepala")?.addEventListener("click", () => openKsForm());
  target.querySelectorAll("[data-edit-ks]").forEach((b) =>
    b.addEventListener("click", () => openKsForm(list.find((x) => x.id === b.dataset.editKs)))
  );
  target.querySelectorAll("[data-del-ks]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!window.UI.requireEdit()) return;
      if (!confirm("Hapus data kepala sekolah ini?")) return;
      yd.kepalaSekolah = yd.kepalaSekolah.filter((x) => x.id !== b.dataset.delKs);
      window.DataStore.save();
      window.UI.toast("Data kepala sekolah dihapus.", "info");
      window.Views.identitas(rootContainer);
    })
  );
}

function renderGuru(target, yd, editable, rootContainer) {
  const activeGuru = window.DataStore.sortGuru((yd.guru || []).filter((g) => !g.mutasi));
  target.innerHTML = `
    <div class="panel-head">
      <div>
        <strong>Identitas Guru</strong>
        <div class="panel-sub">Otomatis urut: Kepala Sekolah &rarr; Guru Mapel PNS &rarr; PPPK &rarr; Honor Sekolah.</div>
      </div>
      <button class="btn-primary btn-sm" id="btnAddGuru" ${editable ? "" : "disabled"}>
        <i class="fa-solid fa-plus"></i> Tambah Guru
      </button>
    </div>
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th class="text-center">No</th>
            <th>Nama Lengkap</th>
            <th>NIP</th>
            <th>Jabatan</th>
            <th>Status</th>
            <th>Sertifikasi</th>
            <th class="text-center">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${
            activeGuru.length
              ? activeGuru
                  .map(
                    (g, i) => `
                <tr>
                  <td class="text-center">${i + 1}</td>
                  <td>${window.UI.esc(g.nama)}</td>
                  <td>${window.UI.esc(g.nip || "-")}</td>
                  <td>${window.UI.esc(g.jabatan || "Guru Mapel")}</td>
                  <td><span class="badge badge-${(g.status || "Honor Sekolah") === "PNS" ? "pns" : g.status === "PPPK" ? "pppk" : "honor"}">${window.UI.esc(g.status || "Honor Sekolah")}</span></td>
                  <td><span class="badge ${g.sertifikasi === "Sudah" ? "badge-ok" : "badge-no"}">${window.UI.esc(g.sertifikasi || "Belum")}</span></td>
                  <td class="text-center">
                    <button class="btn-secondary btn-sm" title="Edit" data-edit-g="${g.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-warning btn-sm" title="Mutasi Keluar" data-mutasi-g="${g.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-right-from-bracket"></i></button>
                    <button class="btn-danger btn-sm" title="Hapus" data-del-g="${g.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-trash"></i></button>
                  </td>
                </tr>`
                  )
                  .join("")
              : `<tr><td colspan="7" class="empty-state"><i class="fa-solid fa-chalkboard"></i>Belum ada data guru.</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;

  const openGuruForm = (item = null) => {
    if (!window.UI.requireEdit()) return;
    let jabatan = item ? item.jabatan || "Guru Mapel" : "Guru Mapel";
    let status = item ? item.status || "PNS" : "PNS";
    let sertifikasi = item ? item.sertifikasi || "Belum" : "Belum";

    window.UI.openFormModal(
      item ? "Edit Data Guru" : "Tambah Data Guru",
      `<form id="formGuru">
        <div class="form-group">
          <label>Nama Lengkap</label>
          <input type="text" name="nama" required value="${window.UI.esc(item ? item.nama : "")}" placeholder="Nama lengkap guru">
        </div>
        <div class="form-group">
          <label>NIP</label>
          <input type="text" name="nip" value="${window.UI.esc(item ? item.nip : "")}" placeholder="NIP (kosongkan jika tidak ada)">
        </div>
        <div class="form-group">
          <label>Jabatan</label>
          <div class="toggle-group" id="tgJabatanGuru">
            <button type="button" class="toggle-btn ${jabatan === "Guru Mapel" ? "active" : ""}" data-val="Guru Mapel">Guru Mapel</button>
            <button type="button" class="toggle-btn ${jabatan === "Kepala Sekolah" ? "active" : ""}" data-val="Kepala Sekolah">Kepala Sekolah</button>
          </div>
        </div>
        <div class="form-group">
          <label>Status Kepegawaian</label>
          <div class="toggle-group" id="tgStatusGuru">
            <button type="button" class="toggle-btn ${status === "PNS" ? "active" : ""}" data-val="PNS">PNS</button>
            <button type="button" class="toggle-btn ${status === "PPPK" ? "active" : ""}" data-val="PPPK">PPPK</button>
            <button type="button" class="toggle-btn ${status === "Honor Sekolah" ? "active" : ""}" data-val="Honor Sekolah">Honor Sekolah</button>
          </div>
        </div>
        <div class="form-group">
          <label>Sertifikasi</label>
          <div class="toggle-group" id="tgSertifGuru">
            <button type="button" class="toggle-btn ${sertifikasi === "Sudah" ? "active" : ""}" data-val="Sudah">Sudah</button>
            <button type="button" class="toggle-btn ${sertifikasi === "Belum" ? "active" : ""}" data-val="Belum">Belum</button>
          </div>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn-primary"><i class="fa-solid fa-floppy-disk"></i> Simpan</button>
          <button type="button" class="btn-secondary" data-close-modal="genericModal">Batal</button>
        </div>
      </form>`,
      (body) => {
        const bindToggle = (sel, setter) => {
          body.querySelectorAll(sel + " .toggle-btn").forEach((b) => {
            b.addEventListener("click", () => {
              body.querySelectorAll(sel + " .toggle-btn").forEach((x) => x.classList.remove("active"));
              b.classList.add("active");
              setter(b.dataset.val);
            });
          });
        };
        bindToggle("#tgJabatanGuru", (v) => (jabatan = v));
        bindToggle("#tgStatusGuru", (v) => (status = v));
        bindToggle("#tgSertifGuru", (v) => (sertifikasi = v));

        body.querySelector("#formGuru").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const payload = {
            nama: String(fd.get("nama")).trim(),
            nip: String(fd.get("nip")).trim(),
            jabatan,
            status,
            sertifikasi
          };
          if (item) {
            Object.assign(item, payload);
          } else {
            yd.guru.push(Object.assign({ id: window.DataStore.uid("gr"), mutasi: false, masukBulan: 0 }, payload));
          }
          window.DataStore.save();
          window.UI.closeModal("genericModal");
          window.UI.toast("Data guru berhasil disimpan.", "success");
          window.Views.identitas(rootContainer);
        });
      }
    );
  };

  target.querySelector("#btnAddGuru")?.addEventListener("click", () => openGuruForm());
  target.querySelectorAll("[data-edit-g]").forEach((b) =>
    b.addEventListener("click", () => openGuruForm(yd.guru.find((x) => x.id === b.dataset.editG)))
  );
  target.querySelectorAll("[data-mutasi-g]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!window.UI.requireEdit()) return;
      const g = yd.guru.find((x) => x.id === b.dataset.mutasiG);
      if (!g || !confirm(`Mutasi keluar guru "${g.nama}"?`)) return;
      g.mutasi = true;
      g.mutasiBulan = new Date().getMonth();
      window.DataStore.save();
      window.UI.toast(`${g.nama} dipindahkan ke Mutasi Keluar.`, "info");
      window.Views.identitas(rootContainer);
    })
  );
  target.querySelectorAll("[data-del-g]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!window.UI.requireEdit()) return;
      if (!confirm("Hapus data guru ini?")) return;
      yd.guru = yd.guru.filter((x) => x.id !== b.dataset.delG);
      window.DataStore.save();
      window.UI.toast("Data guru dihapus.", "info");
      window.Views.identitas(rootContainer);
    })
  );
}

function renderTendik(target, yd, editable, rootContainer) {
  const list = window.DataStore.sortTendik((yd.tendik || []).filter((t) => !t.mutasi));
  target.innerHTML = `
    <div class="panel-head">
      <div>
        <strong>Identitas Tenaga Kependidikan</strong>
        <div class="panel-sub">Otomatis urut: PNS &rarr; PPPK &rarr; Honor Sekolah.</div>
      </div>
      <button class="btn-primary btn-sm" id="btnAddTendik" ${editable ? "" : "disabled"}>
        <i class="fa-solid fa-plus"></i> Tambah Tenaga Kependidikan
      </button>
    </div>
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th class="text-center">No</th>
            <th>Nama Lengkap</th>
            <th>NIP</th>
            <th>Jabatan</th>
            <th>Status</th>
            <th class="text-center">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${
            list.length
              ? list
                  .map(
                    (t, i) => `
                <tr>
                  <td class="text-center">${i + 1}</td>
                  <td>${window.UI.esc(t.nama)}</td>
                  <td>${window.UI.esc(t.nip || "-")}</td>
                  <td>${window.UI.esc(t.jabatan || "Petugas TU")}</td>
                  <td><span class="badge badge-${t.status === "PNS" ? "pns" : t.status === "PPPK" ? "pppk" : "honor"}">${window.UI.esc(t.status || "Honor Sekolah")}</span></td>
                  <td class="text-center">
                    <button class="btn-secondary btn-sm" title="Edit" data-edit-t="${t.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-warning btn-sm" title="Mutasi Keluar" data-mutasi-t="${t.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-right-from-bracket"></i></button>
                    <button class="btn-danger btn-sm" title="Hapus" data-del-t="${t.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-trash"></i></button>
                  </td>
                </tr>`
                  )
                  .join("")
              : `<tr><td colspan="6" class="empty-state"><i class="fa-solid fa-users"></i>Belum ada data tenaga kependidikan.</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;

  const openTendikForm = (item = null) => {
    if (!window.UI.requireEdit()) return;
    let jabatan = item ? item.jabatan || "Petugas TU" : "Petugas TU";
    let status = item ? item.status || "Honor Sekolah" : "Honor Sekolah";

    window.UI.openFormModal(
      item ? "Edit Tenaga Kependidikan" : "Tambah Tenaga Kependidikan",
      `<form id="formTendik">
        <div class="form-group">
          <label>Nama Lengkap</label>
          <input type="text" name="nama" required value="${window.UI.esc(item ? item.nama : "")}" placeholder="Nama lengkap">
        </div>
        <div class="form-group">
          <label>NIP</label>
          <input type="text" name="nip" value="${window.UI.esc(item ? item.nip : "")}" placeholder="NIP (opsional)">
        </div>
        <div class="form-group">
          <label>Jabatan</label>
          <div class="toggle-group" id="tgJabatanTendik">
            <button type="button" class="toggle-btn ${jabatan === "Penjaga Sekolah" ? "active" : ""}" data-val="Penjaga Sekolah">Penjaga Sekolah</button>
            <button type="button" class="toggle-btn ${jabatan === "Petugas Perpustakaan" ? "active" : ""}" data-val="Petugas Perpustakaan">Petugas Perpustakaan</button>
            <button type="button" class="toggle-btn ${jabatan === "Petugas TU" ? "active" : ""}" data-val="Petugas TU">Petugas TU</button>
          </div>
        </div>
        <div class="form-group">
          <label>Status Kepegawaian</label>
          <div class="toggle-group" id="tgStatusTendik">
            <button type="button" class="toggle-btn ${status === "PNS" ? "active" : ""}" data-val="PNS">PNS</button>
            <button type="button" class="toggle-btn ${status === "PPPK" ? "active" : ""}" data-val="PPPK">PPPK</button>
            <button type="button" class="toggle-btn ${status === "Honor Sekolah" ? "active" : ""}" data-val="Honor Sekolah">Honor Sekolah</button>
          </div>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn-primary"><i class="fa-solid fa-floppy-disk"></i> Simpan</button>
          <button type="button" class="btn-secondary" data-close-modal="genericModal">Batal</button>
        </div>
      </form>`,
      (body) => {
        const bindToggle = (sel, setter) => {
          body.querySelectorAll(sel + " .toggle-btn").forEach((b) => {
            b.addEventListener("click", () => {
              body.querySelectorAll(sel + " .toggle-btn").forEach((x) => x.classList.remove("active"));
              b.classList.add("active");
              setter(b.dataset.val);
            });
          });
        };
        bindToggle("#tgJabatanTendik", (v) => (jabatan = v));
        bindToggle("#tgStatusTendik", (v) => (status = v));

        body.querySelector("#formTendik").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const payload = {
            nama: String(fd.get("nama")).trim(),
            nip: String(fd.get("nip")).trim(),
            jabatan,
            status
          };
          if (item) {
            Object.assign(item, payload);
          } else {
            yd.tendik.push(Object.assign({ id: window.DataStore.uid("td"), mutasi: false, masukBulan: 0 }, payload));
          }
          window.DataStore.save();
          window.UI.closeModal("genericModal");
          window.UI.toast("Data tenaga kependidikan tersimpan.", "success");
          window.Views.identitas(rootContainer);
        });
      }
    );
  };

  target.querySelector("#btnAddTendik")?.addEventListener("click", () => openTendikForm());
  target.querySelectorAll("[data-edit-t]").forEach((b) =>
    b.addEventListener("click", () => openTendikForm(yd.tendik.find((x) => x.id === b.dataset.editT)))
  );
  target.querySelectorAll("[data-mutasi-t]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!window.UI.requireEdit()) return;
      const t = yd.tendik.find((x) => x.id === b.dataset.mutasiT);
      if (!t || !confirm(`Mutasi keluar "${t.nama}"?`)) return;
      t.mutasi = true;
      t.mutasiBulan = new Date().getMonth();
      window.DataStore.save();
      window.UI.toast(`${t.nama} dipindahkan ke Mutasi Keluar.`, "info");
      window.Views.identitas(rootContainer);
    })
  );
  target.querySelectorAll("[data-del-t]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!window.UI.requireEdit()) return;
      if (!confirm("Hapus data tenaga kependidikan ini?")) return;
      yd.tendik = yd.tendik.filter((x) => x.id !== b.dataset.delT);
      window.DataStore.save();
      window.UI.toast("Data tenaga kependidikan dihapus.", "info");
      window.Views.identitas(rootContainer);
    })
  );
}

function renderSiswa(target, yd, editable, rootContainer) {
  const st = window.Views.identitasState;
  const activeAll = window.DataStore.sortSiswa((yd.siswa || []).filter((s) => !s.mutasi && s.statusAkhir !== "Lulus"));
  const filtered = st.siswaFilter === "SEMUA" ? activeAll : activeAll.filter((s) => s.kelas === st.siswaFilter);

  target.innerHTML = `
    <div class="panel-head">
      <div>
        <strong>Identitas Siswa</strong>
        <div class="panel-sub">Tersusun berdasarkan abjad per kelas (VII.A &ndash; IX.B).</div>
      </div>
      <button class="btn-primary btn-sm" id="btnAddSiswa" ${editable ? "" : "disabled"}>
        <i class="fa-solid fa-plus"></i> Tambah Siswa
      </button>
    </div>

    <div class="toggle-group" style="margin-bottom:14px;" id="siswaFilterGroup">
      <button class="toggle-btn ${st.siswaFilter === "SEMUA" ? "active" : ""}" data-cls="SEMUA">Semua Kelas</button>
      ${window.CLASSES.map((c) => `<button class="toggle-btn ${st.siswaFilter === c ? "active" : ""}" data-cls="${c}">${c}</button>`).join("")}
    </div>

    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th class="text-center">No</th>
            <th>Nama Siswa</th>
            <th>NIS</th>
            <th class="text-center">Kelas</th>
            <th class="text-center">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${
            filtered.length
              ? filtered
                  .map(
                    (s, i) => `
                <tr>
                  <td class="text-center">${i + 1}</td>
                  <td>${window.UI.esc(s.nama)}</td>
                  <td>${window.UI.esc(s.nis || "-")}</td>
                  <td class="text-center"><span class="badge badge-pns">${window.UI.esc(s.kelas)}</span></td>
                  <td class="text-center">
                    <button class="btn-secondary btn-sm" title="Edit" data-edit-s="${s.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-warning btn-sm" title="Mutasi Keluar" data-mutasi-s="${s.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-right-from-bracket"></i></button>
                    <button class="btn-danger btn-sm" title="Hapus" data-del-s="${s.id}" ${editable ? "" : "disabled"}><i class="fa-solid fa-trash"></i></button>
                  </td>
                </tr>`
                  )
                  .join("")
              : `<tr><td colspan="5" class="empty-state"><i class="fa-solid fa-user-graduate"></i>Belum ada data siswa pada kelas ini.</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;

  target.querySelectorAll("#siswaFilterGroup .toggle-btn").forEach((b) =>
    b.addEventListener("click", () => {
      st.siswaFilter = b.dataset.cls;
      window.Views.identitas(rootContainer);
    })
  );

  const openSiswaForm = (item = null) => {
    if (!window.UI.requireEdit()) return;
    let kelas = item ? item.kelas : st.siswaFilter === "SEMUA" ? "VII.A" : st.siswaFilter;

    window.UI.openFormModal(
      item ? "Edit Data Siswa" : "Tambah Data Siswa",
      `<form id="formSiswa">
        <div class="form-group">
          <label>Nama Lengkap Siswa</label>
          <input type="text" name="nama" required value="${window.UI.esc(item ? item.nama : "")}" placeholder="Nama lengkap siswa">
        </div>
        <div class="form-group">
          <label>NIS</label>
          <input type="text" name="nis" value="${window.UI.esc(item ? item.nis : "")}" placeholder="Nomor Induk Siswa">
        </div>
        <div class="form-group">
          <label>Kelas</label>
          <div class="toggle-group" id="tgKelasSiswa">
            ${window.CLASSES.map((c) => `<button type="button" class="toggle-btn ${kelas === c ? "active" : ""}" data-val="${c}">${c}</button>`).join("")}
          </div>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn-primary"><i class="fa-solid fa-floppy-disk"></i> Simpan</button>
          <button type="button" class="btn-secondary" data-close-modal="genericModal">Batal</button>
        </div>
      </form>`,
      (body) => {
        body.querySelectorAll("#tgKelasSiswa .toggle-btn").forEach((b) =>
          b.addEventListener("click", () => {
            body.querySelectorAll("#tgKelasSiswa .toggle-btn").forEach((x) => x.classList.remove("active"));
            b.classList.add("active");
            kelas = b.dataset.val;
          })
        );
        body.querySelector("#formSiswa").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const payload = {
            nama: String(fd.get("nama")).trim(),
            nis: String(fd.get("nis")).trim(),
            kelas
          };
          if (item) {
            Object.assign(item, payload);
          } else {
            yd.siswa.push(Object.assign({ id: window.DataStore.uid("sw"), mutasi: false, masukBulan: 0, statusAkhir: "" }, payload));
          }
          window.DataStore.save();
          window.UI.closeModal("genericModal");
          window.UI.toast("Data siswa berhasil disimpan.", "success");
          window.Views.identitas(rootContainer);
        });
      }
    );
  };

  target.querySelector("#btnAddSiswa")?.addEventListener("click", () => openSiswaForm());
  target.querySelectorAll("[data-edit-s]").forEach((b) =>
    b.addEventListener("click", () => openSiswaForm(yd.siswa.find((x) => x.id === b.dataset.editS)))
  );
  target.querySelectorAll("[data-mutasi-s]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!window.UI.requireEdit()) return;
      const s = yd.siswa.find((x) => x.id === b.dataset.mutasiS);
      if (!s || !confirm(`Mutasi keluar siswa "${s.nama}" dari kelas ${s.kelas}?`)) return;
      s.mutasi = true;
      s.mutasiKelasAwal = s.kelas;
      s.mutasiBulan = new Date().getMonth();
      window.DataStore.save();
      window.UI.toast(`${s.nama} dipindahkan ke Mutasi Keluar.`, "info");
      window.Views.identitas(rootContainer);
    })
  );
  target.querySelectorAll("[data-del-s]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!window.UI.requireEdit()) return;
      if (!confirm("Hapus data siswa ini?")) return;
      yd.siswa = yd.siswa.filter((x) => x.id !== b.dataset.delS);
      window.DataStore.save();
      window.UI.toast("Data siswa dihapus.", "info");
      window.Views.identitas(rootContainer);
    })
  );
}
