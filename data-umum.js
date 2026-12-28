// Kategori: Data Umum (Identitas Sekolah)
window.Views = window.Views || {};

window.Views.dataUmum = function (container) {
  const u = window.DataStore.state.dataUmum;
  const editable = window.UI.canEdit();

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

  container.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title"><i class="fa-solid fa-building-columns"></i> Data Umum Sekolah</h2>
          <p class="panel-sub">Identitas sekolah digunakan otomatis pada kop surat, tanggal cetak PDF, dan laporan Excel.</p>
        </div>
        <div class="form-actions" style="margin:0;">
          <button class="btn-primary" id="btnEditUmum" ${editable ? "" : "disabled"}>
            <i class="fa-solid fa-pen-to-square"></i> Edit Identitas
          </button>
          <button class="btn-danger" id="btnClearUmum" ${editable ? "" : "disabled"}>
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
  `;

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
