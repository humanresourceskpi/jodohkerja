/**
 * Penghubung aplikasi rekrutmen dengan spreadsheet "Database JodohKerja".
 * Cara memasang ada di README.md. Jangan mengganti judul kolom di baris pertama tiap tab.
 */
const PENDIDIKAN = { 'SMA/SMK': 1, 'D3': 2, 'D4/S1': 3, 'Profesi': 4, 'S2': 5, 'S3': 6 };
const STATUS = { 'Draf': 'draf', 'Tayang': 'tayang', 'Ditutup': 'tutup' };
const TAHAP = { 'Baru': 'baru', 'Seleksi berkas': 'seleksi', 'Wawancara': 'wawancara', 'Penawaran': 'penawaran', 'Diterima': 'diterima', 'Ditolak': 'ditolak' };
const TIPE = ['Karyawan tetap', 'Kontrak', 'Paruh waktu', 'Magang'];
const BOBOT = { keahlian: 'Bobot Keahlian', pengalaman: 'Bobot Pengalaman', pendidikan: 'Bobot Pendidikan', gaji: 'Bobot Gaji', wawancara: 'Bobot Wawancara', psikotes: 'Bobot Psikotes' };
// Bagian psikotes dan batas waktunya (menit). Soal dan kunci ada di tab "Soal Psikotes".
const BAGIAN = {
  IQ: { nama: 'Penalaran (IQ)', menit: 20 },
  EQ: { nama: 'Kecerdasan emosional (EQ)', menit: 8 },
  SQ: { nama: 'Nilai dan makna kerja (SQ)', menit: 7 },
  Attitude: { nama: 'Sikap kerja (attitude)', menit: 12 },
};
const SKALA = ['Sangat tidak sesuai', 'Tidak sesuai', 'Netral', 'Sesuai', 'Sangat sesuai'];
const MASA_TES = 7; // hari link berlaku
const MAKS_CV = 5 * 1024 * 1024;
const LAMA_SESI = 21600; // detik (6 jam)

function doGet() { return balas({ ok: true, pesan: 'API rekrutmen aktif.' }); }

function doPost(e) {
  try {
    const p = JSON.parse(e.postData.contents);
    const publik = { lowonganTayang, kirimLamaran, masuk, bukaTes, mulaiBagian, kirimBagian };
    const hr = { sesi: () => true, keluar, muatHr, simpanLowongan, ubahKandidat, hapusKandidat, ambilCv, undangPsikotes };
    if (Object.prototype.hasOwnProperty.call(publik, p.aksi)) return balas({ ok: true, data: publik[p.aksi](p.isi || {}) });
    if (!Object.prototype.hasOwnProperty.call(hr, p.aksi)) throw new Pesan('Permintaan tidak dikenal.');
    wajibHr(p.token);
    return balas({ ok: true, data: hr[p.aksi](p.isi || {}, p.token) });
  } catch (err) {
    if (err instanceof Pesan) return balas({ ok: false, pesan: err.message, masukLagi: err.masukLagi });
    console.error(err && err.stack);
    return balas({ ok: false, pesan: 'Terjadi gangguan di server. Coba lagi beberapa saat.' });
  }
}

class Pesan extends Error { constructor(m, masukLagi) { super(m); this.masukLagi = !!masukLagi; } }
const balas = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

/** Bila HR mengubah Tahap langsung di spreadsheet, catat waktunya. */
function onEdit(e) {
  const s = e.range.getSheet();
  if (s.getName() !== 'Kandidat') return;
  const judul = s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0];
  const t = judul.indexOf('Tahap') + 1, sejak = judul.indexOf('Tahap Sejak') + 1;
  if (!t || !sejak || t < e.range.getColumn() || t > e.range.getLastColumn()) return;
  for (let b = Math.max(2, e.range.getRow()); b <= e.range.getLastRow(); b++) s.getRange(b, sejak).setValue(new Date());
}

/* ---------- Spreadsheet ---------- */
const buku = () => SpreadsheetApp.getActiveSpreadsheet();

function tabel(nama) {
  const s = buku().getSheetByName(nama);
  if (!s) throw new Error('Tab "' + nama + '" tidak ada.');
  const isi = s.getDataRange().getValues();
  const judul = isi[0].map(String);
  const baris = isi.slice(1).map((v, i) => {
    const o = { _baris: i + 2 };
    judul.forEach((j, n) => { o[j] = v[n]; });
    return o;
  });
  return { s, judul, baris };
}
/** Apostrof di depan membuat isian selalu disimpan sebagai teks, bukan rumus. */
const teks = (v) => (v ? "'" + v : '');

function tulisSel(t, baris, data) {
  Object.keys(data).forEach((j) => {
    const k = t.judul.indexOf(j);
    if (k < 0) throw new Error('Kolom "' + j + '" tidak ada di tab ' + t.s.getName() + '.');
    const sel = t.s.getRange(baris, k + 1);
    if (data[j] && data[j].rumus) sel.setFormula(data[j].rumus);
    else sel.setValue(data[j]);
  });
}
function tambahBaris(t, data) {
  const baris = t.s.getLastRow() + 1;
  if (baris > t.s.getMaxRows()) t.s.insertRowsAfter(t.s.getMaxRows(), 200);
  tulisSel(t, baris, data);
  SpreadsheetApp.flush();
}
function dikunci(kerja) {
  const k = LockService.getScriptLock();
  if (!k.tryLock(20000)) throw new Pesan('Server sedang sibuk. Coba lagi sebentar.');
  try { return kerja(); } finally { k.releaseLock(); }
}
const idBaru = (awalan) => awalan + Utilities.getUuid().replace(/-/g, '').slice(0, 10).toUpperCase();
const adalahTanggal = (v) => Object.prototype.toString.call(v) === '[object Date]';
const tanggalIso = (v) => (adalahTanggal(v) ? Utilities.formatDate(v, buku().getSpreadsheetTimeZone(), 'yyyy-MM-dd') : /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const waktuIso = (v) => (adalahTanggal(v) ? v : new Date()).toISOString();
const angka = (v) => (v === '' || v === null || isNaN(Number(v)) ? null : Number(v));
const daftar = (v) => String(v).split(',').map((x) => x.trim()).filter(String);
const label = (peta, nilai) => Object.keys(peta).find((k) => peta[k] === nilai);

function bacaLowongan() {
  const t = tabel('Lowongan');
  return t.baris.filter((b) => String(b['Posisi']).trim()).map((b) => {
    if (!b['ID Lowongan']) { // baris diketik langsung di spreadsheet
      dikunci(() => {
        const sel = t.s.getRange(b._baris, t.judul.indexOf('ID Lowongan') + 1);
        if (!sel.getValue()) { sel.setValue(idBaru('LOW-')); SpreadsheetApp.flush(); }
        b['ID Lowongan'] = sel.getValue();
      });
    }
    const bobot = {};
    Object.keys(BOBOT).forEach((k) => { const n = angka(b[BOBOT[k]]); if (n !== null) bobot[k] = n; });
    return {
      id: String(b['ID Lowongan']), judul: String(b['Posisi']), departemen: String(b['Departemen']), lokasi: String(b['Lokasi']),
      tipe: String(b['Jenis Pekerjaan']), deskripsi: String(b['Deskripsi']), keahlian: daftar(b['Keahlian']),
      min_pendidikan: PENDIDIKAN[b['Pendidikan Minimal']] || 1, min_pengalaman: angka(b['Pengalaman Minimal (tahun)']) || 0,
      gaji_maks: angka(b['Anggaran Gaji Maksimal (Rp)']), status: STATUS[b['Status']] || 'draf',
      batas: tanggalIso(b['Batas Pendaftaran']), created_at: waktuIso(b['Tanggal Dibuat']), bobot,
    };
  });
}
function bacaKandidat() {
  return tabel('Kandidat').baris.filter((b) => b['ID Kandidat']).map((b) => ({
    id: String(b['ID Kandidat']), lowongan_id: String(b['ID Lowongan']), posisi: String(b['Posisi']), nama: String(b['Nama Lengkap']),
    email: String(b['Email']), telepon: String(b['WhatsApp']), domisili: String(b['Domisili']), pendidikan: PENDIDIKAN[b['Pendidikan']] || 1,
    jurusan: String(b['Jurusan']), pengalaman: angka(b['Pengalaman (tahun)']) || 0, keahlian: daftar(b['Keahlian']),
    gaji_harapan: angka(b['Harapan Gaji (Rp)']), tautan: String(b['Tautan']) || null, ada_cv: !!b['ID File CV'],
    tahap: TAHAP[b['Tahap']] || 'baru', tahap_sejak: waktuIso(b['Tahap Sejak']), nilai_wawancara: angka(b['Nilai Wawancara']),
    catatan: String(b['Catatan HR']) || null, created_at: waktuIso(b['Tanggal Daftar']),
  }));
}
function cari(nama, kolom, id) {
  const t = tabel(nama), b = t.baris.find((x) => String(x[kolom]) === String(id));
  if (!id || !b) throw new Pesan('Data tidak ditemukan. Muat ulang halaman.');
  return { t, b };
}

/* ---------- Pemeriksaan isian ---------- */
function isiTeks(v, nama, maks, wajib) {
  const s = (v === null || v === undefined ? '' : String(v)).trim();
  if (wajib && !s) throw new Pesan(nama + ' belum diisi.');
  if (s.length > maks) throw new Pesan(nama + ' terlalu panjang (maksimal ' + maks + ' karakter).');
  return s;
}
function isiAngka(v, nama, min, maks, wajib) {
  if (v === null || v === undefined || v === '') { if (wajib) throw new Pesan(nama + ' belum diisi.'); return ''; }
  const n = Number(v);
  if (!isFinite(n) || n < min || n > maks) throw new Pesan(nama + ' tidak valid.');
  return n;
}
function isiPilihan(peta, v, nama) {
  const l = label(peta, v);
  if (!l) throw new Pesan(nama + ' tidak valid.');
  return l;
}
const isiKeahlian = (v) => isiTeks((Array.isArray(v) ? v : []).join(', '), 'Keahlian', 2000);

/* ---------- Publik ---------- */
function lowonganTayang() {
  const hariIni = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
  return bacaLowongan().filter((l) => l.status === 'tayang' && (!l.batas || l.batas >= hariIni)).map((l) => {
    delete l.gaji_maks; delete l.bobot; // hanya untuk HR
    return l;
  });
}

function kirimLamaran(p) {
  const d = {
    'Nama Lengkap': teks(isiTeks(p.nama, 'Nama lengkap', 120, true)),
    'Domisili': teks(isiTeks(p.domisili, 'Kota domisili', 80, true)),
    'Pendidikan': isiPilihan(PENDIDIKAN, p.pendidikan, 'Pendidikan'),
    'Jurusan': teks(isiTeks(p.jurusan, 'Jurusan', 120)),
    'Pengalaman (tahun)': isiAngka(p.pengalaman, 'Pengalaman', 0, 50, true),
    'Keahlian': teks(isiKeahlian(p.keahlian)),
    'Harapan Gaji (Rp)': isiAngka(p.gaji_harapan, 'Harapan gaji', 1, 1e12),
  };
  const email = isiTeks(p.email, 'Email', 200, true).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Pesan('Email tidak valid.');
  const telepon = isiTeks(p.telepon, 'Nomor WhatsApp', 15, true);
  if (!/^\d{9,15}$/.test(telepon)) throw new Pesan('Nomor WhatsApp tidak valid.');
  const tautan = isiTeks(p.tautan, 'Tautan', 500);
  if (tautan && !/^https?:\/\/\S+$/i.test(tautan)) throw new Pesan('Tautan harus diawali https://');
  if (p.persetujuan !== true) throw new Pesan('Persetujuan penggunaan data belum dicentang.');
  if (typeof p.cv !== 'string' || p.cv.length > MAKS_CV * 1.4) throw new Pesan('CV wajib berupa PDF, maksimal 5 MB.');
  let byte;
  try { byte = Utilities.base64Decode(p.cv); } catch (err) { throw new Pesan('CV tidak bisa dibaca.'); }
  if (byte.length > MAKS_CV || String.fromCharCode.apply(null, byte.slice(0, 5)) !== '%PDF-') throw new Pesan('CV wajib berupa PDF, maksimal 5 MB.');

  const periksa = () => {
    if (!lowonganTayang().some((l) => l.id === p.lowongan_id)) throw new Pesan('Lowongan ini sudah ditutup.');
    if (tabel('Kandidat').baris.some((b) => String(b['Email']).toLowerCase() === email && String(b['ID Lowongan']) === p.lowongan_id))
      throw new Pesan('Email ini sudah terdaftar untuk posisi ini. Anda tidak perlu mengirim ulang.');
  };
  periksa();
  const id = idBaru('KDT-');
  const berkas = folderCv().createFile(Utilities.newBlob(byte, 'application/pdf', id + '.pdf'));
  try {
    dikunci(() => {
      periksa();
      const t = tabel('Kandidat'), n = t.s.getLastRow() + 1, kini = new Date();
      const huruf = (k) => t.s.getRange(n, t.judul.indexOf(k) + 1).getA1Notation();
      tambahBaris(t, Object.assign({
        'ID Kandidat': id, 'Tanggal Daftar': kini, 'ID Lowongan': p.lowongan_id,
        'Posisi': { rumus: '=IFERROR(INDEX(Lowongan!B:B,MATCH(' + huruf('ID Lowongan') + ',Lowongan!A:A,0)),"")' },
        'Email': teks(email), 'WhatsApp': teks(telepon), 'Tautan': teks(tautan), 'ID File CV': teks(berkas.getId()),
        'Persetujuan Data': 'Ya', 'Tahap': 'Baru', 'Tahap Sejak': kini,
      }, d));
    });
  } catch (err) { berkas.setTrashed(true); throw err; }
  return true;
}

/** Folder CV privat milik akun yang memasang skrip. */
function folderCv() {
  const s = PropertiesService.getScriptProperties();
  const id = s.getProperty('FOLDER_CV');
  if (id) return DriveApp.getFolderById(id);
  return dikunci(() => {
    const ada = s.getProperty('FOLDER_CV');
    if (ada) return DriveApp.getFolderById(ada);
    const f = DriveApp.createFolder('CV Kandidat - JodohKerja');
    s.setProperty('FOLDER_CV', f.getId());
    return f;
  });
}

/* ---------- Masuk HR: username dan kata sandi ---------- */
const PUTARAN = 300;
const SALAH_MAKS = 5, KUNCI_MENIT = 15;
const rapiUsername = (v) => String(v || '').trim().toLowerCase();
const usernameSah = (u) => /^[a-z0-9._-]{3,40}$/.test(u);
const cariHr = (u) => tabel('Pengguna HR').baris.find((b) => rapiUsername(b['Username']) === u);

/** Rahasia tambahan di Script Properties, tidak terlihat di spreadsheet. */
function rahasia() {
  const s = PropertiesService.getScriptProperties();
  return s.getProperty('RAHASIA') || dikunci(() => {
    if (!s.getProperty('RAHASIA')) s.setProperty('RAHASIA', Utilities.getUuid() + Utilities.getUuid());
    return s.getProperty('RAHASIA');
  });
}
function acakSandi(sandi, garam, putaran) {
  const byte = (x) => Utilities.newBlob(x).getBytes(), kunci = byte(rahasia() + garam);
  let h = byte(sandi);
  for (let i = 0; i < putaran; i++) h = Utilities.computeHmacSha256Signature(h, kunci);
  return Utilities.base64Encode(h);
}
function sandiCocok(sandi, simpan) {
  const [versi, putaran, garam, hash] = String(simpan || '').split('$');
  const hasil = acakSandi(sandi, garam || '-', Number(putaran) || PUTARAN); // tetap dihitung agar waktunya serupa
  return versi === 'v1' && !!hash && hasil === hash;
}

function masuk(p) {
  const u = rapiUsername(p.username), sandi = String(p.sandi || '');
  const salah = new Pesan('Username atau kata sandi salah.');
  if (!usernameSah(u) || !sandi || sandi.length > 200) throw salah;
  const c = CacheService.getScriptCache();
  dikunci(() => {
    const n = Number(c.get('gagal:' + u) || 0);
    if (n >= SALAH_MAKS) throw new Pesan('Terlalu banyak percobaan. Coba lagi ' + KUNCI_MENIT + ' menit lagi.');
    c.put('gagal:' + u, String(n + 1), KUNCI_MENIT * 60);
  });
  const b = cariHr(u);
  if (!sandiCocok(sandi, b && b['Hash Kata Sandi']) || b['Status'] !== 'Aktif') throw salah;
  c.remove('gagal:' + u);
  const token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  c.put('sesi:' + token, JSON.stringify({ u, h: String(b['Hash Kata Sandi']).slice(-12) }), LAMA_SESI);
  return token;
}
/** Sesi gugur bila akun dinonaktifkan atau kata sandinya diganti. */
function wajibHr(token) {
  const sesi = typeof token === 'string' && /^[0-9a-f]{64}$/.test(token) && JSON.parse(CacheService.getScriptCache().get('sesi:' + token) || 'null');
  const b = sesi && sesi.u && cariHr(sesi.u);
  if (!b || b['Status'] !== 'Aktif' || String(b['Hash Kata Sandi']).slice(-12) !== sesi.h) throw new Pesan('Sesi berakhir. Silakan masuk lagi.', true);
}
function keluar(p, token) { CacheService.getScriptCache().remove('sesi:' + token); return true; }

/* ---------- Menu di spreadsheet: Rekrutmen > Atur akun HR ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Rekrutmen').addItem('Atur akun HR', 'aturAkun').addToUi();
}
function aturAkun() {
  const html = '<style>body{font:14px Arial}label{display:block;margin:0 0 12px}input{width:100%;box-sizing:border-box;padding:8px;margin-top:4px}button{padding:9px 16px}#p{min-height:20px;margin-top:12px}</style>'
    + '<form id="f"><label>Username<input name="username" required pattern="[A-Za-z0-9._\\-]{3,40}" title="3-40 huruf, angka, titik, garis bawah, atau strip"></label>'
    + '<label>Nama<input name="nama" maxlength="80"></label>'
    + '<label>Kata sandi (minimal 10 karakter)<input name="sandi" type="password" minlength="10" maxlength="200" required autocomplete="new-password"></label>'
    + '<label>Ulangi kata sandi<input name="ulang" type="password" required autocomplete="new-password"></label>'
    + '<button>Simpan akun</button><div id="p" role="status"></div></form>'
    + '<script>const f=document.getElementById("f"),p=document.getElementById("p");f.onsubmit=function(e){e.preventDefault();'
    + 'if(f.sandi.value!==f.ulang.value){p.textContent="Kedua kata sandi tidak sama.";return}p.textContent="Menyimpan...";'
    + 'google.script.run.withSuccessHandler(function(m){p.textContent=m;f.reset()}).withFailureHandler(function(x){p.textContent=x.message})'
    + '.simpanAkun({username:f.username.value,nama:f.nama.value,sandi:f.sandi.value})}</script>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(380).setHeight(390), 'Atur akun HR');
}
/** Membuat akun baru, atau mengganti kata sandi bila username sudah ada. */
function simpanAkun(p) {
  const u = rapiUsername(p.username), sandi = String(p.sandi || '');
  if (!usernameSah(u)) throw new Error('Username harus 3-40 huruf, angka, titik, garis bawah, atau strip.');
  if (sandi.length < 10 || sandi.length > 200) throw new Error('Kata sandi minimal 10 karakter.');
  const garam = Utilities.getUuid().replace(/-/g, '');
  const d = { 'Username': teks(u), 'Hash Kata Sandi': teks(['v1', PUTARAN, garam, acakSandi(sandi, garam, PUTARAN)].join('$')), 'Status': 'Aktif' };
  const nama = String(p.nama || '').trim().slice(0, 80);
  if (nama) d['Nama'] = teks(nama);
  return dikunci(() => {
    const b = cariHr(u), t = tabel('Pengguna HR');
    if (b) tulisSel(t, b._baris, d); else tambahBaris(t, d);
    CacheService.getScriptCache().remove('gagal:' + u);
    return b ? 'Kata sandi ' + u + ' sudah diganti.' : 'Akun ' + u + ' sudah dibuat.';
  });
}

/* ---------- HR ---------- */
const muatHr = () => ({ lowongan: bacaLowongan(), kandidat: bacaKandidat(), psikotes: bacaPsikotes() });

function simpanLowongan(p) {
  const d = {}, ada = (k) => p[k] !== undefined;
  if (ada('judul')) d['Posisi'] = teks(isiTeks(p.judul, 'Nama posisi', 120, true));
  if (ada('departemen')) d['Departemen'] = teks(isiTeks(p.departemen, 'Departemen', 80));
  if (ada('lokasi')) d['Lokasi'] = teks(isiTeks(p.lokasi, 'Lokasi', 80));
  if (ada('tipe')) { if (TIPE.indexOf(p.tipe) < 0) throw new Pesan('Jenis pekerjaan tidak valid.'); d['Jenis Pekerjaan'] = p.tipe; }
  if (ada('deskripsi')) d['Deskripsi'] = teks(isiTeks(p.deskripsi, 'Deskripsi', 8000));
  if (ada('keahlian')) d['Keahlian'] = teks(isiKeahlian(p.keahlian));
  if (ada('min_pendidikan')) d['Pendidikan Minimal'] = isiPilihan(PENDIDIKAN, p.min_pendidikan, 'Pendidikan minimal');
  if (ada('min_pengalaman')) d['Pengalaman Minimal (tahun)'] = isiAngka(p.min_pengalaman, 'Pengalaman minimal', 0, 50, true);
  if (ada('gaji_maks')) d['Anggaran Gaji Maksimal (Rp)'] = isiAngka(p.gaji_maks, 'Anggaran gaji', 1, 1e12);
  if (ada('status')) d['Status'] = isiPilihan(STATUS, p.status, 'Status');
  if (ada('batas')) { if (p.batas && !/^\d{4}-\d{2}-\d{2}$/.test(p.batas)) throw new Pesan('Batas pendaftaran tidak valid.'); d['Batas Pendaftaran'] = p.batas || ''; }
  if (p.bobot) Object.keys(BOBOT).forEach((k) => { if (p.bobot[k] !== undefined) d[BOBOT[k]] = isiAngka(p.bobot[k], BOBOT[k], 0, 100, true); });
  return dikunci(() => {
    if (p.id) { const r = cari('Lowongan', 'ID Lowongan', p.id); tulisSel(r.t, r.b._baris, d); }
    else {
      if (!d['Posisi']) throw new Pesan('Nama posisi belum diisi.');
      tambahBaris(tabel('Lowongan'), Object.assign({ 'ID Lowongan': idBaru('LOW-'), 'Tanggal Dibuat': new Date() }, d));
    }
    return true;
  });
}
function ubahKandidat(p) {
  const d = {};
  if (p.tahap !== undefined) d['Tahap'] = isiPilihan(TAHAP, p.tahap, 'Tahap');
  if (p.nilai_wawancara !== undefined) d['Nilai Wawancara'] = isiAngka(p.nilai_wawancara, 'Nilai wawancara', 0, 100);
  if (p.catatan !== undefined) d['Catatan HR'] = teks(isiTeks(p.catatan, 'Catatan', 4000));
  return dikunci(() => {
    const r = cari('Kandidat', 'ID Kandidat', p.id);
    if (d['Tahap'] && d['Tahap'] !== r.b['Tahap']) d['Tahap Sejak'] = new Date();
    tulisSel(r.t, r.b._baris, d);
    return true;
  });
}
function hapusKandidat(p) {
  return dikunci(() => {
    const r = cari('Kandidat', 'ID Kandidat', p.id);
    if (r.b['ID File CV']) DriveApp.getFileById(String(r.b['ID File CV'])).setTrashed(true);
    r.t.s.deleteRow(r.b._baris);
    const t = tabel('Psikotes');
    t.baris.filter((b) => String(b['ID Kandidat']) === String(p.id)).reverse().forEach((b) => t.s.deleteRow(b._baris));
    return true;
  });
}
function ambilCv(p) {
  const r = cari('Kandidat', 'ID Kandidat', p.id);
  if (!r.b['ID File CV']) throw new Pesan('Kandidat ini tidak punya file CV.');
  return Utilities.base64Encode(DriveApp.getFileById(String(r.b['ID File CV'])).getBlob().getBytes());
}

/* ---------- Psikotes ---------- */
const jsonAtau = (v, lain) => { try { return JSON.parse(v) || lain; } catch (err) { return lain; } };

function bacaPsikotes() {
  return tabel('Psikotes').baris.filter((b) => b['ID Tes']).map((b) => {
    const skor = {};
    Object.keys(BAGIAN).forEach((k) => { skor[k] = angka(b['Skor ' + k]); });
    return {
      id: String(b['ID Tes']), kandidat_id: String(b['ID Kandidat']), status: String(b['Status']), token: String(b['Token']),
      created_at: waktuIso(b['Tanggal Undang']), berlaku: waktuIso(b['Berlaku Sampai']),
      selesai: adalahTanggal(b['Selesai Pada']) ? waktuIso(b['Selesai Pada']) : null, catatan: String(b['Catatan Waktu']), skor,
    };
  });
}

/** Membuat link tes. Undangan lama yang belum selesai dibatalkan. */
function undangPsikotes(p) {
  return dikunci(() => {
    cari('Kandidat', 'ID Kandidat', p.id);
    const t = tabel('Psikotes'), kini = new Date();
    t.baris.filter((b) => String(b['ID Kandidat']) === String(p.id) && b['Status'] !== 'Selesai')
      .forEach((b) => tulisSel(t, b._baris, { 'Status': 'Dibatalkan' }));
    const n = t.s.getLastRow() + 1, token = Utilities.getUuid().replace(/-/g, '');
    const sel = t.s.getRange(n, t.judul.indexOf('ID Kandidat') + 1).getA1Notation();
    tambahBaris(t, {
      'ID Tes': idBaru('TES-'), 'ID Kandidat': String(p.id),
      'Nama Kandidat': { rumus: '=IFERROR(INDEX(Kandidat!E:E,MATCH(' + sel + ',Kandidat!A:A,0)),"")' },
      'Status': 'Diundang', 'Tanggal Undang': kini, 'Berlaku Sampai': new Date(kini.getTime() + MASA_TES * 864e5), 'Token': teks(token),
    });
    return token;
  });
}

function barisTes(token) {
  const t = tabel('Psikotes');
  const b = typeof token === 'string' && /^[0-9a-f]{32}$/.test(token) && t.baris.find((x) => String(x['Token']) === token);
  if (!b || b['Status'] === 'Dibatalkan') throw new Pesan('Link tes tidak berlaku. Hubungi tim HR untuk link baru.');
  if (b['Status'] === 'Diundang' && new Date(b['Berlaku Sampai']).getTime() < Date.now()) throw new Pesan('Link tes sudah kedaluwarsa. Hubungi tim HR untuk link baru.');
  return { t, b, progres: jsonAtau(b['Progres'], {}) };
}
function soalBagian(k) {
  return tabel('Soal Psikotes').baris.filter((b) => b['Bagian'] === k && b['Aktif'] !== 'Tidak' && String(b['Pertanyaan']).trim()).map((b) => {
    const skala = String(b['Jenis']).indexOf('Skala') === 0;
    const pilihan = skala ? SKALA : ['A', 'B', 'C', 'D', 'E'].map((h) => String(b['Pilihan ' + h])).filter((x) => x.trim());
    const kunci = String(b['Kunci atau Skor']).trim();
    const skor = skala ? (b['Jenis'] === 'Skala -' ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4])
      : /^[A-E]$/i.test(kunci) ? pilihan.map((x, i) => (i === 'ABCDE'.indexOf(kunci.toUpperCase()) ? 1 : 0))
        : kunci.split('/').map(Number);
    if (skor.length !== pilihan.length || skor.some(isNaN)) throw new Error('Kunci soal ' + b['ID Soal'] + ' tidak sesuai jumlah pilihannya.');
    return { id: String(b['ID Soal']), tanya: String(b['Pertanyaan']), pilihan, skor };
  });
}
function keadaanTes(r) {
  const k = tabel('Kandidat').baris.find((x) => String(x['ID Kandidat']) === String(r.b['ID Kandidat']));
  if (!k) throw new Pesan('Link tes tidak berlaku. Hubungi tim HR.');
  return {
    nama: String(k['Nama Lengkap']), posisi: String(k['Posisi']),
    bagian: Object.keys(BAGIAN).map((x) => ({ kunci: x, nama: BAGIAN[x].nama, menit: BAGIAN[x].menit,
      mulai: !!(r.progres[x] && r.progres[x].mulai), selesai: !!(r.progres[x] && r.progres[x].selesai) })),
  };
}
const bukaTes = (p) => keadaanTes(barisTes(p.token));

function mulaiBagian(p) {
  if (!Object.prototype.hasOwnProperty.call(BAGIAN, p.bagian)) throw new Pesan('Bagian tes tidak dikenal.');
  const soal = soalBagian(p.bagian);
  if (!soal.length) throw new Pesan('Soal bagian ini belum tersedia. Hubungi tim HR.');
  return dikunci(() => {
    const r = barisTes(p.token), g = r.progres[p.bagian] || {};
    if (g.selesai) throw new Pesan('Bagian ini sudah selesai dikerjakan.');
    if (!g.mulai) {
      g.mulai = Date.now(); r.progres[p.bagian] = g;
      tulisSel(r.t, r.b._baris, { 'Status': 'Dikerjakan', 'Progres': JSON.stringify(r.progres) });
    }
    return { sisa: Math.max(0, Math.round(BAGIAN[p.bagian].menit * 60 - (Date.now() - g.mulai) / 1000)),
      soal: soal.map((s) => ({ id: s.id, tanya: s.tanya, pilihan: s.pilihan })) }; // kunci tidak ikut dikirim
  });
}
function kirimBagian(p) {
  if (!Object.prototype.hasOwnProperty.call(BAGIAN, p.bagian)) throw new Pesan('Bagian tes tidak dikenal.');
  const soal = soalBagian(p.bagian), isi = p.jawaban && typeof p.jawaban === 'object' ? p.jawaban : {};
  return dikunci(() => {
    const r = barisTes(p.token), g = r.progres[p.bagian];
    if (!g || !g.mulai) throw new Pesan('Bagian ini belum dimulai.');
    if (g.selesai) return keadaanTes(r);
    let dapat = 0, min = 0, maks = 0;
    const simpan = {};
    soal.forEach((s) => {
      const rendah = Math.min.apply(null, s.skor), j = isi[s.id];
      const sah = Number.isInteger(j) && j >= 0 && j < s.skor.length;
      min += rendah; maks += Math.max.apply(null, s.skor);
      dapat += sah ? s.skor[j] : rendah;
      simpan[s.id] = sah ? 'ABCDE'.charAt(j) : '-';
    });
    g.selesai = Date.now();
    const telat = Math.round((g.selesai - g.mulai) / 60000 - BAGIAN[p.bagian].menit);
    const jawaban = jsonAtau(r.b['Jawaban'], {});
    Object.assign(jawaban, simpan);
    const d = { 'Progres': JSON.stringify(r.progres), 'Jawaban': JSON.stringify(jawaban) };
    d['Skor ' + p.bagian] = maks > min ? Math.round((dapat - min) / (maks - min) * 100) : 0;
    if (telat >= 1) d['Catatan Waktu'] = (r.b['Catatan Waktu'] ? r.b['Catatan Waktu'] + '; ' : '') + p.bagian + ' lewat ' + telat + ' menit';
    if (Object.keys(BAGIAN).every((k) => r.progres[k] && r.progres[k].selesai)) { d['Status'] = 'Selesai'; d['Selesai Pada'] = new Date(); }
    tulisSel(r.t, r.b._baris, d);
    return keadaanTes(r);
  });
}
