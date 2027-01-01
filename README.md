# Aplikasi Rekrutmen HR

Empat fitur: posting lowongan, pendaftaran kandidat, dashboard progress, dan analisa kandidat terbaik.

- `index.html`: halaman publik untuk kandidat
- `hr.html`: halaman tim HR

Buka `index.html` di browser untuk mencoba. Selama `js/config.js` kosong, aplikasi berjalan dalam **mode demo**: data contoh, tersimpan di browser sendiri, tanpa login. Jangan bagikan ke kandidat sungguhan dalam mode ini.

Datanya disimpan di Google Spreadsheet **Database JodohKerja**, file CV di Google Drive.

| Tab | Isi |
|---|---|
| Lowongan | satu baris per lowongan, termasuk bobot analisa |
| Kandidat | satu baris per pendaftar |
| Psikotes | undangan, status, dan nilai tes tiap kandidat |
| Soal Psikotes | soal, pilihan, dan kunci. Bisa diubah langsung |
| Pengguna HR | username, kata sandi, dan status akun HR |

Anda boleh mengubah isi langsung di spreadsheet. Jangan mengganti nama tab atau judul kolom.

## 1. Pasang penghubung di spreadsheet

Lakukan dengan akun yang akan menyimpan CV, sebaiknya akun HR pemilik spreadsheet.

1. Buka spreadsheet, pilih **Extensions > Apps Script** (Ekstensi > Apps Script).
2. Hapus isi yang ada, tempel seluruh isi `apps-script/Kode.gs`, lalu simpan.
3. Klik **Deploy > New deployment**, pilih jenis **Web app**.
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
4. Klik **Deploy**, lalu izinkan akses ke Spreadsheet dan Drive.
5. Salin **Web app URL** yang berakhiran `/exec`. Buka di browser: harus muncul "API rekrutmen aktif."

Bila pilihan *Anyone* tidak muncul, admin Google Workspace kantor membatasinya. Minta admin membukanya.

## 2. Isi konfigurasi

1. Tempel URL tadi ke `apiUrl` di `js/config.js`.
2. Di tab **Pengguna HR**, isi Username, Kata Sandi, dan Status `Aktif` untuk tiap anggota HR.

Untuk mengganti kata sandi, ubah langsung isinya. Untuk mencabut akses, ubah Status menjadi `Nonaktif`. Username hanya boleh huruf, angka, titik, garis bawah, dan strip (3-40 karakter).

## 3. Tayangkan di GitHub Pages

1. Buat repository baru di GitHub, lalu unggah **isi** folder ini (bukan foldernya).
2. Buka **Settings > Pages**. Di *Source* pilih **Deploy from a branch**, lalu branch `main` dan folder `/ (root)`.
3. Setelah beberapa menit situs tersedia di `https://NAMA-AKUN.github.io/NAMA-REPO/`.
4. Uji: buat lowongan di `hr.html`, kirim satu lamaran percobaan, buka CV-nya, lalu hapus.

GitHub Pages pada paket gratis memerlukan repository publik. Kode ini aman dipublikasikan karena tidak memuat data kandidat atau kata sandi.

Bila `Kode.gs` diubah kelak: **Deploy > Manage deployments > Edit > New version**, supaya URL tetap sama.

## Cara skor dihitung

| Kriteria | Bobot awal | Nilai 100 bila |
|---|---|---|
| Keahlian | 30 | semua keahlian yang diminta dikuasai |
| Pengalaman | 20 | memenuhi syarat minimal |
| Pendidikan | 15 | memenuhi syarat minimal (kurang satu tingkat: 50) |
| Gaji | 10 | harapan tidak melebihi anggaran (0 bila 50% di atasnya) |
| Wawancara | 25 | nilai diisi HR, 0–100 |
| Psikotes | 0 | rata-rata IQ, EQ, SQ, dan Attitude. Naikkan bobotnya bila ingin dipakai |

Kriteria tanpa data dilewati dan bobot sisanya disesuaikan. Bobot bisa diubah per lowongan. Usia, gender, nama, dan domisili tidak dipakai. Skor adalah alat bantu, keputusan tetap di tangan HR.

## Psikotes

1. Di halaman HR, buka kandidat, klik **Buat undangan psikotes**, lalu kirim linknya lewat WhatsApp atau email. Link berlaku 7 hari.
2. Kandidat mengerjakan empat bagian: IQ (20 menit), EQ (8), SQ (7), Attitude (12).
3. Nilai 0–100 muncul di menu **Psikotes** dan di rincian kandidat.

Untuk mengubah soal, edit tab **Soal Psikotes**. Isi `Aktif` dengan `Tidak` untuk menonaktifkan soal. Batas waktu ada di `BAGIAN` pada `Kode.gs`.

Soal ini dibuat khusus untuk aplikasi ini dan **belum distandardisasi**. Nilainya adalah persentase skor, bukan angka IQ, dan tidak menggantikan pemeriksaan psikolog. SQ mengukur nilai dan makna kerja, bukan agama. Tes dikerjakan tanpa pengawasan.

**Jangan menaruh soal atau kunci di repository GitHub**, karena repository ini publik.

## Keamanan

- HR masuk dengan username dan kata sandi. Lima kali salah mengunci akun itu 15 menit. Sesi berakhir paling lama 6 jam, atau saat kata sandi diganti.
- **Kata sandi tersimpan sebagai teks biasa.** Siapa pun yang bisa membuka spreadsheet bisa membacanya, jadi batasi akses dan jangan pakai kata sandi yang dipakai di tempat lain.
- Kandidat hanya bisa melihat lowongan tayang dan mengirim lamaran. Anggaran gaji dan bobot tidak ikut terkirim.
- **Semua orang yang punya akses ke spreadsheet bisa melihat data kandidat**, walau tidak terdaftar di Pengguna HR. Batasi lewat tombol Share.
- CV tersimpan di folder Drive privat "CV Kandidat - JodohKerja". CV yang dihapus masuk ke Sampah Drive.
- Formulir belum punya perlindungan spam (CAPTCHA).

## Batas

Cocok untuk ratusan sampai beberapa ribu kandidat. Setiap tindakan perlu sekitar 1–3 detik karena lewat Apps Script.
