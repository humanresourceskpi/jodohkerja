// Lapisan data: Google Sheets bila config.js terisi, penyimpanan browser bila kosong (demo).
(() => {
  const c = window.KONFIGURASI;
  const hari = (n) => new Date(Date.now() + n * 864e5).toISOString();
  const tgl = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

  /* ---------- Demo ---------- */
  const KUNCI = "hr-rekrutmen-demo2";
  function contoh() {
    const L = (id, judul, departemen, lokasi, tipe, deskripsi, keahlian, min_pendidikan, min_pengalaman, gaji_maks, status, batas) =>
      ({ id, judul, departemen, lokasi, tipe, deskripsi, keahlian, min_pendidikan, min_pengalaman, gaji_maks, bobot: null, status, batas, created_at: hari(-30) });
    const lowongan = [
      L("l1", "Staf Akuntansi", "Keuangan", "Jakarta", "Karyawan tetap", "Mencatat transaksi harian, menyiapkan laporan keuangan bulanan, dan mengurus administrasi pajak.\n\nAnda akan bekerja bersama tim keuangan beranggotakan lima orang.", ["Accurate", "Excel", "Pajak PPh", "Rekonsiliasi bank"], 3, 2, 8000000, "tayang", tgl(18)),
      L("l2", "Web Developer", "Teknologi", "Bandung", "Karyawan tetap", "Mengembangkan dan merawat aplikasi internal perusahaan, dari perancangan sampai rilis.", ["JavaScript", "React", "PostgreSQL", "Git"], 2, 3, 14000000, "tayang", tgl(25)),
      L("l3", "Supervisor Gudang", "Operasional", "Surabaya", "Kontrak", "Memimpin tim gudang, memastikan stok akurat, dan menjaga pengiriman tepat waktu.", ["Manajemen stok", "K3", "Excel"], 1, 3, 7500000, "tayang", tgl(6)),
      L("l4", "Staf Rekrutmen", "SDM", "Jakarta", "Karyawan tetap", "Mengelola proses rekrutmen dari publikasi lowongan sampai orientasi karyawan baru.", ["Wawancara", "Excel"], 3, 1, 7000000, "draf", null),
    ];
    const baris = [
      ["l1", "Ratna Kusumadewi", "Jakarta", 3, "Akuntansi", 4, "Accurate,Excel,Pajak PPh,Rekonsiliasi bank", 7500000, "wawancara", 88, 3, 16],
      ["l1", "Bagas Permana", "Depok", 3, "Akuntansi", 2, "Accurate,Excel,Rekonsiliasi bank", 7000000, "wawancara", 74, 9, 18],
      ["l1", "Meilani Hartono", "Bekasi", 2, "Akuntansi", 5, "Excel,Pajak PPh", 8500000, "seleksi", null, 2, 8],
      ["l1", "Yusuf Alamsyah", "Jakarta", 3, "Manajemen", 1, "Excel", 6500000, "baru", null, 1, 1],
      ["l1", "Dian Prasetya", "Tangerang", 3, "Akuntansi", 0, "Excel", 9500000, "ditolak", null, 6, 12],
      ["l2", "Farhan Nugroho", "Bandung", 3, "Informatika", 5, "JavaScript,React,PostgreSQL,Git,Docker", 15000000, "penawaran", 91, 2, 21],
      ["l2", "Citra Maharani", "Cimahi", 3, "Sistem Informasi", 3, "JavaScript,React,Git", 12000000, "wawancara", 82, 4, 15],
      ["l2", "Andi Wirawan", "Jakarta", 2, "Informatika", 2, "JavaScript,Git", 10000000, "seleksi", null, 11, 14],
      ["l2", "Kevin Santoso", "Bandung", 3, "Informatika", 4, "JavaScript,React,PostgreSQL,Git", 13500000, "baru", null, 2, 2],
      ["l2", "Nabila Zahra", "Garut", 1, "RPL", 1, "JavaScript", 8000000, "baru", null, 3, 3],
      ["l3", "Hendra Gunawan", "Surabaya", 1, "", 6, "Manajemen stok,K3,Excel", 7000000, "diterima", 86, 1, 24],
      ["l3", "Siska Amalia", "Sidoarjo", 2, "Logistik", 3, "Manajemen stok,Excel", 7200000, "seleksi", null, 8, 10],
      ["l3", "Rudi Hermawan", "Gresik", 1, "", 2, "Manajemen stok", 6500000, "baru", null, 4, 4],
    ];
    const kandidat = baris.map((b, i) => ({
      id: "k" + (i + 1), lowongan_id: b[0], nama: b[1], email: b[1].toLowerCase().replace(/\s+/g, ".") + "@example.com",
      telepon: "62812000000" + String(i + 10), domisili: b[2], pendidikan: b[3], jurusan: b[4], pengalaman: b[5],
      keahlian: b[6].split(","), gaji_harapan: b[7], tautan: null, cv_path: "contoh.pdf", persetujuan: true,
      tahap: b[8], nilai_wawancara: b[9], catatan: null, tahap_sejak: hari(-b[10]), created_at: hari(-b[11]),
    }));
    const T = (i, IQ, EQ, SQ, Attitude) => ({ id: "t" + i, kandidat_id: "k" + i, status: "Selesai", token: "", created_at: hari(-8), berlaku: hari(-1), selesai: hari(-5), catatan: "", skor: { IQ, EQ, SQ, Attitude }, progres: {} });
    const psikotes = [T(1, 85, 78, 81, 92), T(6, 90, 70, 75, 83), T(7, 75, 85, 79, 89), T(11, 65, 82, 88, 94),
      { ...T(2, null, null, null, null), status: "Diundang", token: "demo", berlaku: hari(6), selesai: null, created_at: hari(-1) }];
    return { lowongan, kandidat, psikotes };
  }
  let memori = null;
  const baca = () => {
    if (memori) return memori;
    try { memori = JSON.parse(localStorage.getItem(KUNCI)); } catch {}
    return (memori = memori || contoh());
  };
  const tulis = () => { try { localStorage.setItem(KUNCI, JSON.stringify(memori)); } catch {} };
  const salin = (x) => JSON.parse(JSON.stringify(x));
  const terbaru = (a, b) => b.created_at.localeCompare(a.created_at);

  // Contoh soal untuk mode demo. Soal sebenarnya ada di spreadsheet.
  const SKALA = ["Sangat tidak sesuai", "Tidak sesuai", "Netral", "Sesuai", "Sangat sesuai"];
  const BAGIAN = {
    IQ: ["Penalaran (IQ)", 20, [["Lanjutkan deret: 2, 4, 6, 8, ...", ["9", "10", "11", "12"], [0, 1, 0, 0]], ["Kaki berhubungan dengan sepatu, seperti tangan berhubungan dengan ...", ["Topi", "Cincin", "Sarung tangan", "Jam"], [0, 0, 1, 0]]]],
    EQ: ["Kecerdasan emosional (EQ)", 8, [["Saya tetap tenang saat menghadapi masalah.", SKALA, [0, 1, 2, 3, 4]], ["Saya mendengarkan orang lain sampai selesai bicara.", SKALA, [0, 1, 2, 3, 4]]]],
    SQ: ["Nilai dan makna kerja (SQ)", 7, [["Pekerjaan saya berguna bagi orang lain.", SKALA, [0, 1, 2, 3, 4]], ["Saya bekerja sesuai prinsip yang saya pegang.", SKALA, [0, 1, 2, 3, 4]]]],
    Attitude: ["Sikap kerja (attitude)", 12, [["Anda melihat lantai kantor basah dan licin. Apa yang Anda lakukan?", ["Melewatinya saja", "Memberi tanda dan melapor", "Menunggu orang lain"], [0, 2, 1]]]],
  };
  const tesDemo = (token) => {
    const t = baca().psikotes.find((x) => x.token && x.token === token);
    if (!t) throw new Error("Link tes tidak berlaku. Hubungi tim HR untuk link baru.");
    return t;
  };
  const keadaan = (t) => {
    const k = baca().kandidat.find((x) => x.id === t.kandidat_id), l = baca().lowongan.find((x) => x.id === k.lowongan_id);
    return { nama: k.nama, posisi: l.judul, bagian: Object.entries(BAGIAN).map(([kunci, [nama, menit]]) => ({ kunci, nama, menit, mulai: !!t.progres[kunci]?.mulai, selesai: !!t.progres[kunci]?.selesai })) };
  };

  const Demo = {
    async bukaTes(token) { return keadaan(tesDemo(token)); },
    async mulaiBagian(token, b) {
      const t = tesDemo(token), g = (t.progres[b] ||= {});
      g.mulai ||= Date.now(); t.status = "Dikerjakan"; tulis();
      return { sisa: Math.max(0, BAGIAN[b][1] * 60 - Math.round((Date.now() - g.mulai) / 1000)), soal: BAGIAN[b][2].map(([tanya, pilihan], i) => ({ id: b + i, tanya, pilihan })) };
    },
    async kirimBagian(token, b, jawaban) {
      const t = tesDemo(token), s = BAGIAN[b][2];
      t.skor[b] = Math.round(s.reduce((a, x, i) => a + (x[2][jawaban[b + i]] || 0) / Math.max(...x[2]), 0) / s.length * 100);
      t.progres[b].selesai = Date.now();
      if (Object.keys(BAGIAN).every((k) => t.progres[k]?.selesai)) { t.status = "Selesai"; t.selesai = hari(0); }
      tulis(); return keadaan(t);
    },
    async undangPsikotes(id) {
      const token = crypto.randomUUID().replace(/-/g, "");
      baca().psikotes.forEach((t) => { if (t.kandidat_id === id && t.status !== "Selesai") t.status = "Dibatalkan"; });
      baca().psikotes.push({ id: token, kandidat_id: id, status: "Diundang", token, created_at: hari(0), berlaku: hari(7), selesai: null, catatan: "", skor: { IQ: null, EQ: null, SQ: null, Attitude: null }, progres: {} });
      tulis(); return token;
    },
    demo: true,
    ulangDemo() { memori = contoh(); tulis(); },
    async lowonganTayang() { return salin(baca().lowongan.filter(UI.terbuka)).sort(terbaru); },
    async kirimLamaran(isi, berkas) {
      baca().kandidat.push({ ...isi, id: crypto.randomUUID(), cv_path: berkas.name, tahap: "baru", nilai_wawancara: null,
        catatan: null, tahap_sejak: hari(0), created_at: hari(0) });
      tulis();
    },
    async sesi() { return true; },
    async semua() { return [salin(baca().lowongan).sort(terbaru), salin(baca().kandidat).sort(terbaru), salin(baca().psikotes)]; },
    async simpanLowongan({ id, ...isi }) {
      const l = baca().lowongan.find((x) => x.id === id);
      if (l) Object.assign(l, isi);
      else baca().lowongan.push({ bobot: null, ...isi, id: crypto.randomUUID(), created_at: hari(0) });
      tulis();
    },
    async ubahKandidat(id, isi) {
      const k = baca().kandidat.find((x) => x.id === id);
      if (isi.tahap && isi.tahap !== k.tahap) k.tahap_sejak = hari(0);
      Object.assign(k, isi); tulis();
    },
    async hapusKandidat(k) { baca().kandidat = baca().kandidat.filter((x) => x.id !== k.id); tulis(); },
    async tautanCv() { throw new Error("Berkas CV tidak disimpan di mode demo."); },
  };

  /* ---------- Google Sheets lewat Apps Script ---------- */
  const TOKEN = "hr-rekrutmen-sesi";
  let token = null;
  try { token = sessionStorage.getItem(TOKEN); } catch {}
  const simpanToken = (t) => {
    token = t;
    try { t ? sessionStorage.setItem(TOKEN, t) : sessionStorage.removeItem(TOKEN); } catch {}
  };
  async function panggil(aksi, isi = {}) {
    let j;
    try {
      // text/plain supaya browser tidak mengirim preflight, yang tidak didukung Apps Script.
      const r = await fetch(c.apiUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ aksi, isi, token }) });
      j = await r.json();
    } catch (e) { console.error(e); throw new Error("Server tidak bisa dihubungi. Periksa koneksi internet."); }
    if (j.ok) return j.data;
    if (j.masukLagi && token) { simpanToken(null); location.reload(); }
    throw new Error(j.pesan);
  }
  const keBase64 = (berkas) => new Promise((ok, gagal) => {
    const r = new FileReader();
    r.onload = () => ok(r.result.split(",")[1]); r.onerror = () => gagal(new Error("CV tidak bisa dibaca."));
    r.readAsDataURL(berkas);
  });
  const Sheets = {
    demo: false,
    lowonganTayang: async () => (await panggil("lowonganTayang")).sort(terbaru),
    async kirimLamaran(isi, berkas) { await panggil("kirimLamaran", { ...isi, cv: await keBase64(berkas) }); },
    bukaTes: (token) => panggil("bukaTes", { token }),
    mulaiBagian: (token, bagian) => panggil("mulaiBagian", { token, bagian }),
    kirimBagian: (token, bagian, jawaban) => panggil("kirimBagian", { token, bagian, jawaban }),
    undangPsikotes: (id) => panggil("undangPsikotes", { id }),
    sesi: async () => !!token,
    mintaKode: (email) => panggil("mintaKode", { email }),
    async masuk(email, kode) { simpanToken(await panggil("masuk", { email, kode })); },
    async keluar() { try { await panggil("keluar"); } finally { simpanToken(null); } },
    async semua() {
      const d = await panggil("muatHr");
      return [d.lowongan.sort(terbaru), d.kandidat.sort(terbaru), d.psikotes];
    },
    simpanLowongan: (isi) => panggil("simpanLowongan", isi),
    ubahKandidat: (id, isi) => panggil("ubahKandidat", { ...isi, id }),
    hapusKandidat: (k) => panggil("hapusKandidat", { id: k.id }),
    async tautanCv(k) {
      const b = Uint8Array.from(atob(await panggil("ambilCv", { id: k.id })), (x) => x.charCodeAt(0));
      return URL.createObjectURL(new Blob([b], { type: "application/pdf" }));
    },
  };
  // Tambahkan ?demo di alamat untuk melihat tampilan dengan data contoh.
  window.Data = c.apiUrl && !new URLSearchParams(location.search).has("demo") ? Sheets : Demo;
})();
