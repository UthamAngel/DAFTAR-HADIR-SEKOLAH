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
    perpustakaan: []   // { id, judul, pengarang, tahunTerbit, jumlah, keterangan }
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
    st.lulusList = Array.isArray(raw && raw.lulusList) ? raw.lulusList : [];
    return st;
  },

  save() {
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
