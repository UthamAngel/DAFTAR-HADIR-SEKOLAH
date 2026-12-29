// Konstanta & Penyimpanan Data Utama
window.MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

window.CLASSES = ["VII.A", "VII.B", "VIII.A", "VIII.B", "IX.A", "IX.B"];

window.NEXT_CLASS_MAP = {
  "VII.A": "VIII.A",
  "VII.B": "VIII.B",
  "VIII.A": "IX.A",
  "VIII.B": "IX.B"
};

window.STATUS_LABELS = {
  H: "Hadir",
  A: "Alpa",
  I: "Izin",
  S: "Sakit",
  L: "Libur"
};

window.STORAGE_KEY = "dhs_smp07_waesama_v1";

function getDefaultYear() {
  return new Date().getFullYear();
}

function createEmptyGeneral() {
  return {
    namaSekolah: "",
    nss: "",
    npsn: "",
    alamatJalan: "",
    desa: "",
    kecamatan: "",
    kabupaten: "",
    provinsi: "",
    statusSekolah: ""
  };
}

function createEmptyYearData() {
  return {
    kepalaSekolah: [], // { id, nama, nip }
    guru: [],          // { id, nama, nip, jabatan, status, sertifikasi, mutasi, mutasiBulan, masukBulan }
    tendik: [],        // { id, nama, nip, jabatan, status, mutasi, mutasiBulan, masukBulan }
    siswa: [],         // { id, nama, nis, kelas, mutasi, mutasiBulan, mutasiKelasAwal, masukBulan, statusAkhir }
    absenGuru: {},     // { "bulanIdx-id": { "tgl": "H"|"A"|"I"|"S"|"L" } }
    absenSiswa: {},    // { "bulanIdx-kelas-id": { "tgl": "H"|"A"|"I"|"S"|"L" } }
    sarpras: [],       // { id, nama, jumlah, kondisi, keterangan }
    perpustakaan: [],  // { id, judul, pengarang, tahunTerbit, jumlah, keterangan }
    monthSnapshots: {} // { "0": { guru, tendik, siswa }, ... } arsip daftar nama bulan sebelumnya
  };
}

function createInitialState() {
  const cy = getDefaultYear();
  const years = [cy - 1, cy, cy + 1];
  const byYear = {};
  years.forEach((y) => {
    byYear[String(y)] = createEmptyYearData();
  });
  return {
    currentSystemYear: cy,
    activeYear: cy,
    years,
    dataUmum: createEmptyGeneral(),
    byYear,
    lulusList: [] // { id, nama, nis, kelasAsal, tahunLulus, status: "Lulus" }
  };
}

window.DataStore = {
  state: createInitialState(),

  uid(prefix = "id") {
    return prefix + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  },

  async init() {
    window.FirebaseDB.init();
    const localRaw = localStorage.getItem(window.STORAGE_KEY);
    if (localRaw) {
      try {
        this.state = this.normalize(JSON.parse(localRaw));
      } catch (e) {
        this.state = createInitialState();
      }
    }
    const cloud = await window.FirebaseDB.load();
    if (cloud && cloud.byYear) {
      this.state = this.normalize(cloud);
      localStorage.setItem(window.STORAGE_KEY, JSON.stringify(this.state));
    }
    return this.state;
  },

  normalize(raw) {
    const base = createInitialState();
    const st = Object.assign({}, base, raw || {});
    st.dataUmum = Object.assign(createEmptyGeneral(), raw && raw.dataUmum ? raw.dataUmum : {});
    st.years = Array.isArray(raw && raw.years) && raw.years.length ? Array.from(new Set(raw.years.map(Number))).sort((a, b) => a - b) : base.years;
    st.currentSystemYear = Number(raw && raw.currentSystemYear) || getDefaultYear();
    st.activeYear = st.years.includes(Number(raw && raw.activeYear)) ? Number(raw.activeYear) : st.currentSystemYear;
    st.byYear = {};
    st.years.forEach((y) => {
      const k = String(y);
      const src = raw && raw.byYear && raw.byYear[k] ? raw.byYear[k] : {};
      st.byYear[k] = Object.assign(createEmptyYearData(), src);
    });
    st.years.forEach((y) => {
      this.dedupeYearData(st.byYear[String(y)]);
    });
    st.lulusList = Array.isArray(raw && raw.lulusList) ? raw.lulusList : [];
    return st;
  },

  save() {
    this.dedupeYearData(this.getYearData());
    localStorage.setItem(window.STORAGE_KEY, JSON.stringify(this.state));
    window.FirebaseDB.save(this.state);
  },

  getActiveYear() {
    return Number(this.state.activeYear);
  },

  setActiveYear(year) {
    const y = Number(year);
    if (!this.state.years.includes(y)) return;
    this.state.activeYear = y;
    this.ensureYear(y);
    this.carryOverFromPrevYearIfEmpty(y);
    this.save();
  },

  ensureYear(year) {
    const k = String(year);
    if (!this.state.byYear[k]) {
      this.state.byYear[k] = createEmptyYearData();
    }
    return this.state.byYear[k];
  },

  getYearData(year = this.getActiveYear()) {
    return this.ensureYear(year);
  },

  isYearEditable(year = this.getActiveYear()) {
    // Tahun sebelumnya terkunci (tidak bisa diedit lagi)
    return Number(year) >= Number(this.state.currentSystemYear);
  },

  addNextYear() {
    const maxY = Math.max(...this.state.years);
    const nextY = maxY + 1;
    this.state.years.push(nextY);
    this.state.years.sort((a, b) => a - b);
    const prev = this.getYearData(maxY);
    const fresh = createEmptyYearData();

    // Otomatis menyalin identitas (nama guru, tendik, siswa) dengan absensi tetap 0/kosong
    fresh.kepalaSekolah = prev.kepalaSekolah.map((x) => Object.assign({}, x));
    fresh.guru = prev.guru
      .filter((g) => !g.mutasi)
      .map((g) => Object.assign({}, g, { masukBulan: 0 }));
    fresh.tendik = prev.tendik
      .filter((t) => !t.mutasi)
      .map((t) => Object.assign({}, t, { masukBulan: 0 }));
    fresh.siswa = prev.siswa
      .filter((s) => !s.mutasi && s.statusAkhir !== "Lulus")
      .map((s) => Object.assign({}, s, { masukBulan: 0 }));

    this.state.byYear[String(nextY)] = fresh;
    this.save();
    return nextY;
  },

  getCurrentMonthIdx() {
    if (window.Views && window.Views.absensiState && window.Views.absensiState.monthIdx !== undefined) {
      return Number(window.Views.absensiState.monthIdx);
    }
    const sel = document.getElementById("globalMonthSelect");
    if (sel && sel.value !== "") return Number(sel.value);
    return new Date().getMonth();
  },

  // Salin otomatis identitas dari tahun sebelumnya yang memiliki data jika tahun ini masih kosong
  carryOverFromPrevYearIfEmpty(year) {
    const y = Number(year);
    const cur = this.ensureYear(y);
    const hasAny = (cur.guru && cur.guru.length) || (cur.tendik && cur.tendik.length) || (cur.siswa && cur.siswa.length);
    if (hasAny) return false;

    const prevYears = this.state.years.filter((yr) => yr < y).sort((a, b) => b - a);
    for (const py of prevYears) {
      const prev = this.state.byYear[String(py)];
      if (!prev) continue;
      const pHas = (prev.guru && prev.guru.length) || (prev.tendik && prev.tendik.length) || (prev.siswa && prev.siswa.length);
      if (!pHas) continue;

      cur.kepalaSekolah = (prev.kepalaSekolah || []).map((x) => Object.assign({}, x));
      cur.guru = (prev.guru || []).filter((g) => !g.mutasi).map((g) => Object.assign({}, g, { masukBulan: 0 }));
      cur.tendik = (prev.tendik || []).filter((t) => !t.mutasi).map((t) => Object.assign({}, t, { masukBulan: 0 }));
      cur.siswa = (prev.siswa || []).filter((s) => !s.mutasi && s.statusAkhir !== "Lulus").map((s) => Object.assign({}, s, { masukBulan: 0 }));
      this.save();
      return true;
    }
    return false;
  },

  // Cek apakah bulan m sudah memiliki catatan absensi tersimpan
  monthHasAttendance(yd, monthIdx) {
    const prefix = `${monthIdx}-`;
    const hasG = Object.keys(yd.absenGuru || {}).some((k) => k.startsWith(prefix) && Object.keys(yd.absenGuru[k] || {}).length > 0);
    if (hasG) return true;
    const hasS = Object.keys(yd.absenSiswa || {}).some((k) => k.startsWith(prefix) && Object.keys(yd.absenSiswa[k] || {}).length > 0);
    return hasS;
  },

  // Bekukan daftar nama bulan-bulan sebelumnya sebelum terjadi perubahan/penambahan pada bulan berjalan
  freezePriorMonths(cutoffMonthIdx, year = this.getActiveYear()) {
    const yd = this.getYearData(year);
    if (!yd.monthSnapshots) yd.monthSnapshots = {};
    const limit = Math.max(0, Math.min(12, Number(cutoffMonthIdx)));
    let changed = false;

    for (let m = 0; m < limit; m++) {
      const mk = String(m);
      if (yd.monthSnapshots[mk]) continue;
      // Simpan snapshot daftar aktif bulan m sehingga perubahan di bulan berjalan tidak memengaruhi bulan m
      yd.monthSnapshots[mk] = {
        guru: (yd.guru || []).filter((g) => (g.masukBulan || 0) <= m && (!g.mutasi || (g.mutasiBulan !== undefined && g.mutasiBulan > m))).map((x) => Object.assign({}, x)),
        tendik: (yd.tendik || []).filter((t) => (t.masukBulan || 0) <= m && (!t.mutasi || (t.mutasiBulan !== undefined && t.mutasiBulan > m))).map((x) => Object.assign({}, x)),
        siswa: (yd.siswa || []).filter((s) => (s.masukBulan || 0) <= m && s.statusAkhir !== "Lulus" && (!s.mutasi || (s.mutasiBulan !== undefined && s.mutasiBulan > m))).map((x) => Object.assign({}, x))
      };
      changed = true;
    }
    return changed;
  },

  // Ambil daftar Guru, Tendik, dan Siswa sesuai kondisi bulan m (snapshot jika sudah dibekukan)
  getRosterForMonth(year, monthIdx) {
    const yd = this.getYearData(year);
    const mk = String(monthIdx);
    if (yd.monthSnapshots && yd.monthSnapshots[mk]) {
      return {
        guru: yd.monthSnapshots[mk].guru || [],
        tendik: yd.monthSnapshots[mk].tendik || [],
        siswa: yd.monthSnapshots[mk].siswa || []
      };
    }
    const m = Number(monthIdx);
    const y = Number(year);
    const allow = (x) => {
      if (x.createdYear !== undefined && Number(x.createdYear) > y) return false;
      if (x.masukBulan !== undefined && Number(x.masukBulan) > m) return false;
      return true;
    };
    return {
      guru: (yd.guru || []).filter((g) => !g.mutasi && allow(g)),
      tendik: (yd.tendik || []).filter((t) => !t.mutasi && allow(t)),
      siswa: (yd.siswa || []).filter((s) => !s.mutasi && s.statusAkhir !== "Lulus" && allow(s))
    };
  },

  // Pastikan perubahan (edit/tambah/hapus) di bulan aktif langsung menimpa snapshot bulan tersebut
  // tanpa menyentuh snapshot bulan-bulan sebelumnya.
  syncSnapshotRecord(listName, item, year = this.getActiveYear(), monthIdx = this.getCurrentMonthIdx()) {
    const yd = this.getYearData(year);
    const mk = String(monthIdx);
    if (!yd.monthSnapshots || !yd.monthSnapshots[mk]) return;
    const arr = yd.monthSnapshots[mk][listName];
    if (!Array.isArray(arr)) return;
    const idx = arr.findIndex((x) => x.id === item.id);
    if (idx !== -1) arr[idx] = Object.assign({}, arr[idx], item);
    else arr.push(Object.assign({}, item));
  },

  removeSnapshotRecord(listName, id, year = this.getActiveYear(), monthIdx = this.getCurrentMonthIdx()) {
    const yd = this.getYearData(year);
    const mk = String(monthIdx);
    if (!yd.monthSnapshots || !yd.monthSnapshots[mk]) return;
    const arr = yd.monthSnapshots[mk][listName];
    if (!Array.isArray(arr)) return;
    yd.monthSnapshots[mk][listName] = arr.filter((x) => x.id !== id);
  },

  // Hapus duplikat otomatis (jika ada ID, NIP/NIS, atau Nama yang sama, pertahankan yang paling baru)
  dedupeList(arr, type) {
    if (!Array.isArray(arr) || !arr.length) return [];
    const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
    const cleanCode = (s) => {
      const t = String(s || "").trim().toLowerCase().replace(/\s+/g, "");
      return t === "-" ? "" : t;
    };

    const byId = new Set();
    const byCode = new Set();
    const byName = new Set();
    const resultReversed = [];

    // Jalan dari belakang ke depan agar data terbaru selalu dipertahankan dan yang lama otomatis terhapus
    for (let i = arr.length - 1; i >= 0; i--) {
      const item = arr[i];
      if (!item) continue;
      const idKey = item.id ? String(item.id).trim() : "";
      const codeVal = type === "siswa" ? cleanCode(item.nis) : cleanCode(item.nip);
      const nameVal = norm(item.nama);

      if (idKey && byId.has(idKey)) continue;
      if (codeVal && byCode.has(codeVal)) continue;
      if (nameVal && byName.has(nameVal)) continue;

      if (idKey) byId.add(idKey);
      if (codeVal) byCode.add(codeVal);
      if (nameVal) byName.add(nameVal);
      resultReversed.push(item);
    }
    return resultReversed.reverse();
  },

  dedupeYearData(yd) {
    if (!yd) return yd;
    yd.kepalaSekolah = this.dedupeList(yd.kepalaSekolah || [], "guru");
    yd.guru = this.dedupeList(yd.guru || [], "guru");
    yd.tendik = this.dedupeList(yd.tendik || [], "tendik");
    yd.siswa = this.dedupeList(yd.siswa || [], "siswa");
    if (yd.monthSnapshots && typeof yd.monthSnapshots === "object") {
      Object.keys(yd.monthSnapshots).forEach((mk) => {
        const snap = yd.monthSnapshots[mk];
        if (!snap) return;
        snap.guru = this.dedupeList(snap.guru || [], "guru");
        snap.tendik = this.dedupeList(snap.tendik || [], "tendik");
        snap.siswa = this.dedupeList(snap.siswa || [], "siswa");
      });
    }
    return yd;
  },

  // Masukkan/timpa item berdasarkan ID, NIP/NIS, atau Nama (yang lama otomatis terganti,
  // namun ID lama dipertahankan agar data Daftar Absensi & Rekap Absen tetap tersambung otomatis)
  upsertList(arr, newItems, type, year, monthIdx) {
    const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
    const cleanCode = (s) => {
      const t = String(s || "").trim().toLowerCase().replace(/\s+/g, "");
      return t === "-" ? "" : t;
    };

    const existing = Array.isArray(arr) ? arr : [];
    const mappedNew = (newItems || []).map((it) => {
      const codeVal = type === "siswa" ? cleanCode(it.nis) : cleanCode(it.nip);
      const nameVal = norm(it.nama);
      const match = existing.find((ex) => {
        if (!ex) return false;
        if (it.id && ex.id && String(it.id) === String(ex.id)) return true;
        const exCode = type === "siswa" ? cleanCode(ex.nis) : cleanCode(ex.nip);
        if (codeVal && exCode && codeVal === exCode) return true;
        if (nameVal && norm(ex.nama) === nameVal) return true;
        return false;
      });
      if (match) {
        return Object.assign({}, it, {
          id: match.id,
          masukBulan: match.masukBulan !== undefined ? match.masukBulan : it.masukBulan,
          createdYear: match.createdYear !== undefined ? match.createdYear : it.createdYear
        });
      }
      return it;
    });

    const combined = [...existing, ...mappedNew];
    const cleaned = this.dedupeList(combined, type);
    const yd = this.getYearData(year);
    const mk = String(monthIdx);
    if (yd.monthSnapshots && yd.monthSnapshots[mk] && Array.isArray(yd.monthSnapshots[mk][type])) {
      yd.monthSnapshots[mk][type] = this.dedupeList(
        [...yd.monthSnapshots[mk][type], ...mappedNew],
        type
      );
    }
    return cleaned;
  },

  // Pengurutan Guru:
  // 1. Guru Mapel Jabatan Kepala Sekolah
  // 2. Guru Mapel PNS
  // 3. Guru Mapel PPPK
  // 4. Guru Mapel Honor Sekolah
  sortGuru(list) {
    const rank = (g) => {
      if (g.jabatan === "Kepala Sekolah") return 1;
      if (g.status === "PNS") return 2;
      if (g.status === "PPPK") return 3;
      return 4;
    };
    return [...list].sort((a, b) => {
      const r = rank(a) - rank(b);
      if (r !== 0) return r;
      return (a.nama || "").localeCompare(b.nama || "", "id");
    });
  },

  // Pengurutan Tendik: PNS, PPPK, Honor Sekolah
  sortTendik(list) {
    const rank = (t) => {
      if (t.status === "PNS") return 1;
      if (t.status === "PPPK") return 2;
      return 3;
    };
    return [...list].sort((a, b) => {
      const r = rank(a) - rank(b);
      if (r !== 0) return r;
      return (a.nama || "").localeCompare(b.nama || "", "id");
    });
  },

  // Pengurutan Siswa: Abjad
  sortSiswa(list) {
    return [...list].sort((a, b) => (a.nama || "").localeCompare(b.nama || "", "id"));
  },

  getDaysInMonth(year, monthIdx) {
    return new Date(Number(year), Number(monthIdx) + 1, 0).getDate();
  },

  isSunday(year, monthIdx, day) {
    return new Date(Number(year), Number(monthIdx), Number(day)).getDay() === 0;
  }
};
