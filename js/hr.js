document.addEventListener("DOMContentLoaded", () => {
  const { el, kolom, pilihan, tanggal, rupiah, terbuka, pecah, kabar } = UI;
  const isi = document.getElementById("isi"), menu = document.getElementById("menu");
  const TAHAP = [["baru", "Baru"], ["seleksi", "Seleksi berkas"], ["wawancara", "Wawancara"],
    ["penawaran", "Penawaran"], ["diterima", "Diterima"], ["ditolak", "Ditolak"]];
  const NAMA = Object.fromEntries(TAHAP);
  const HALAMAN = { dashboard: ["Dashboard", dashboard], lowongan: ["Lowongan", lowonganHal], kandidat: ["Kandidat", kandidatHal], analisa: ["Analisa", analisa] };
  const LAMA = 7; // hari tanpa perpindahan tahap sebelum masuk daftar tindak lanjut
  let L = [], K = [];
  const saring = { lowongan: "", tahap: "", cari: "", dash: "", analisa: "" };

  const aktif = (k) => !["diterima", "ditolak"].includes(k.tahap);
  const umur = (t) => Math.floor((Date.now() - new Date(t)) / 864e5);
  const low = (id) => L.find((l) => l.id === id);
  // Lowongan bisa saja dihapus langsung dari spreadsheet.
  const posisi = (k) => low(k.lowongan_id)?.judul || k.posisi || "Lowongan dihapus";
  const skor = (k) => low(k.lowongan_id) ? Skor.hitung(k, low(k.lowongan_id)) : { total: null, bagian: [] };
  const bulat = (n) => (n === null ? "–" : Math.round(n));
  const opsiL = (awal) => [["", awal], ...L.map((l) => [l.id, l.judul])];
  const gagal = (e) => { console.error(e); kabar("Gagal: " + (e.message || "periksa koneksi internet"), true); };
  const namaTombol = (k) => el("button", { type: "button", class: "tautan", onclick: () => rincian(k.id) }, k.nama);
  const tabel = (kepala, baris, kelas = "") => el("div", { class: "gulir" }, el("table", { class: kelas },
    el("thead", {}, el("tr", {}, kepala.map((h) => el("th", { scope: "col" }, h)))), el("tbody", {}, baris)));

  async function muat() { [L, K] = await Data.semua(); }
  async function segarkan() { await muat(); tampil(); }
  function tampil() {
    const h = HALAMAN[location.hash.slice(1)] ? location.hash.slice(1) : "dashboard";
    menu.hidden = false;
    menu.replaceChildren(...Object.entries(HALAMAN).map(([k, [n]]) =>
      el("a", { href: "#" + k, "aria-current": k === h && "page" }, n)),
      el("a", { href: "index.html" }, "Halaman kandidat"),
      ...(Data.demo ? [] : [el("button", { type: "button", onclick: async () => { await Data.keluar(); location.reload(); } }, "Keluar")]));
    isi.replaceChildren(el("div", { class: "lebar" }, HALAMAN[h][1]()));
  }

  /* ---------- Dashboard ---------- */
  function dashboard() {
    const data = K.filter((k) => !saring.dash || k.lowongan_id === saring.dash);
    const hitung = (arr, t) => arr.filter((k) => k.tahap === t).length;
    const maks = Math.max(1, ...TAHAP.map(([t]) => hitung(data, t)));
    const tertahan = data.filter((k) => aktif(k) && umur(k.tahap_sejak) >= LAMA).sort((a, b) => a.tahap_sejak.localeCompare(b.tahap_sejak));
    const buka = L.filter(terbuka).length;
    const maksSel = Math.max(1, ...L.flatMap((l) => TAHAP.map(([t]) => hitung(K.filter((k) => k.lowongan_id === l.id), t))));
    const ke = (lowonganId, tahap) => () => { Object.assign(saring, { lowongan: lowonganId, tahap, cari: "" }); location.hash = "kandidat"; };
    return [
      el("div", { class: "kepala" }, el("h1", {}, `${data.filter(aktif).length} kandidat sedang diproses`),
        pilihan({ "aria-label": "Lowongan", onchange: (e) => { saring.dash = e.target.value; tampil(); } }, opsiL("Semua lowongan"), saring.dash)),
      el("p", { class: "redup" }, `${buka} lowongan terbuka, ${hitung(data, "diterima")} kandidat diterima, ${tertahan.length} perlu ditindaklanjuti.`),
      el("section", {}, el("h2", {}, "Posisi kandidat per tahap"),
        el("div", { class: "alur" }, TAHAP.map(([t, n]) => {
          const j = hitung(data, t);
          return el("button", { type: "button", class: "langkah " + t, onclick: ke(saring.dash, t), title: `${n}: ${j} kandidat. Klik untuk melihat daftarnya.` },
            el("span", {}, n), el("span", { class: "rel" }, el("i", { style: `width:${(j / maks) * 100}%` })), el("b", {}, j));
        }))),
      el("section", {}, el("h2", {}, "Perlu ditindaklanjuti"),
        tertahan.length ? tabel(["Kandidat", "Posisi", "Tahap", "Menunggu"], tertahan.map((k) => el("tr", {},
          el("td", {}, namaTombol(k)), el("td", {}, posisi(k)), el("td", {}, NAMA[k.tahap]), el("td", {}, umur(k.tahap_sejak) + " hari"))))
          : el("p", { class: "kosong" }, `Tidak ada kandidat yang tertahan ${LAMA} hari atau lebih di satu tahap.`)),
      el("section", {}, el("h2", {}, "Progress per lowongan"),
        L.length ? tabel(["Lowongan", ...TAHAP.map((t) => t[1]), "Total"], L.filter((l) => !saring.dash || l.id === saring.dash).map((l) => {
          const milik = K.filter((k) => k.lowongan_id === l.id);
          return el("tr", {}, el("th", { scope: "row" }, l.judul, el("small", {}, statusL(l))),
            TAHAP.map(([t]) => { const j = hitung(milik, t); return el("td", { class: "sel", style: j ? `background:rgba(20,104,88,${0.08 + 0.27 * (j / maksSel)})` : "" }, j || "–"); }),
            el("td", { class: "sel" }, el("b", {}, milik.length)));
        }), "matriks") : el("p", { class: "kosong" }, "Belum ada lowongan. Buat yang pertama di menu Lowongan.")),
    ];
  }

  /* ---------- Lowongan ---------- */
  const statusL = (l) => l.status === "draf" ? "Draf" : l.status === "tutup" ? "Ditutup"
    : !terbuka(l) ? "Lewat batas waktu" : l.batas ? "Tayang sampai " + tanggal(l.batas) : "Tayang";
  function lowonganHal() {
    const ubah = (l, status, pesan) => async () => { try { await Data.simpanLowongan({ id: l.id, status }); await segarkan(); kabar(pesan); } catch (e) { gagal(e); } };
    return [
      el("div", { class: "kepala" }, el("h1", {}, "Lowongan"), el("button", { type: "button", class: "utama", onclick: () => formLowongan() }, "Buat lowongan")),
      L.length ? tabel(["Posisi", "Status", "Pendaftar", "Tindakan"], L.map((l) => el("tr", {},
        el("th", { scope: "row" }, l.judul, el("small", {}, [l.departemen, l.lokasi, l.tipe].filter(Boolean).join(", "))),
        el("td", {}, statusL(l)), el("td", {}, K.filter((k) => k.lowongan_id === l.id).length),
        el("td", { class: "aksi" }, el("button", { type: "button", onclick: () => formLowongan(l) }, "Ubah"),
          l.status === "tayang" ? el("button", { type: "button", onclick: ubah(l, "tutup", "Lowongan ditutup.") }, "Tutup")
            : el("button", { type: "button", onclick: ubah(l, "tayang", "Lowongan ditayangkan.") }, "Tayangkan")))))
        : el("p", { class: "kosong" }, "Belum ada lowongan. Buat lowongan pertama untuk mulai menerima kandidat."),
    ];
  }
  function dialog(judul, ...anak) {
    const d = el("dialog", { "aria-label": judul }, el("div", { class: "kepala" }, el("h2", {}, judul),
      el("button", { type: "button", onclick: () => d.close() }, "Tutup")), anak);
    d.addEventListener("close", () => d.remove());
    document.body.append(d); d.showModal();
    return d;
  }
  function formLowongan(l = {}) {
    const i = (n, a = {}) => el("input", { name: n, value: l[n] ?? "", ...a });
    const f = el("form", { class: "formulir" },
      kolom("Nama posisi", i("judul", { required: true, maxlength: 120 })),
      el("div", { class: "dua" }, kolom("Departemen", i("departemen", { maxlength: 80 })), kolom("Lokasi", i("lokasi", { maxlength: 80 }))),
      el("div", { class: "dua" },
        kolom("Jenis pekerjaan", pilihan({ name: "tipe" }, ["Karyawan tetap", "Kontrak", "Paruh waktu", "Magang"].map((x) => [x, x]), l.tipe || "Karyawan tetap")),
        kolom("Batas pendaftaran (opsional)", i("batas", { type: "date" }))),
      kolom("Deskripsi pekerjaan", el("textarea", { name: "deskripsi", rows: 6, required: true, maxlength: 8000, value: l.deskripsi || "" })),
      kolom("Keahlian yang dibutuhkan", i("keahlian", { value: (l.keahlian || []).join(", "), maxlength: 600 }), "Pisahkan dengan koma. Dipakai di formulir dan analisa."),
      el("div", { class: "dua" },
        kolom("Pendidikan minimal", pilihan({ name: "min_pendidikan" }, Object.entries(Skor.PENDIDIKAN), l.min_pendidikan || 1)),
        kolom("Pengalaman minimal (tahun)", i("min_pengalaman", { type: "number", min: 0, max: 50, step: 0.5, required: true, value: l.min_pengalaman ?? 0 }))),
      kolom("Anggaran gaji maksimal per bulan (opsional)", i("gaji_maks", { type: "number", min: 1, step: 1 }), "Hanya terlihat oleh HR."),
      kolom("Status", pilihan({ name: "status" }, [["draf", "Draf"], ["tayang", "Tayang"], ["tutup", "Ditutup"]], l.status || "draf")),
      el("button", { class: "utama" }, "Simpan lowongan"));
    const d = dialog(l.id ? "Ubah lowongan" : "Buat lowongan", f);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(f));
      const b = f.querySelector(".utama"); b.disabled = true;
      try {
        await Data.simpanLowongan({ ...(l.id && { id: l.id }), judul: v.judul.trim(), departemen: v.departemen.trim(), lokasi: v.lokasi.trim(),
          tipe: v.tipe, deskripsi: v.deskripsi.trim(), keahlian: pecah(v.keahlian), min_pendidikan: Number(v.min_pendidikan),
          min_pengalaman: Number(v.min_pengalaman), gaji_maks: v.gaji_maks ? Number(v.gaji_maks) : null, status: v.status, batas: v.batas || null });
        d.close(); await segarkan(); kabar("Lowongan disimpan.");
      } catch (err) { b.disabled = false; gagal(err); }
    });
  }

  /* ---------- Kandidat ---------- */
  function kandidatHal() {
    const wadah = el("div");
    const isiTabel = () => {
      const q = saring.cari.trim().toLowerCase();
      const d = K.filter((k) => (!saring.lowongan || k.lowongan_id === saring.lowongan) && (!saring.tahap || k.tahap === saring.tahap)
        && `${k.nama} ${k.email} ${k.domisili} ${k.keahlian.join(" ")}`.toLowerCase().includes(q));
      wadah.replaceChildren(el("p", { class: "redup" }, `${d.length} kandidat`), d.length ? tabel(["Kandidat", "Posisi", "Mendaftar", "Skor", "Tahap"], d.map((k) => el("tr", {},
        el("th", { scope: "row" }, namaTombol(k), el("small", {}, k.domisili)), el("td", {}, posisi(k)), el("td", {}, tanggal(k.created_at)),
        el("td", {}, bulat(skor(k).total)),
        el("td", {}, pilihan({ "aria-label": "Tahap " + k.nama, onchange: async (e) => {
          try { await Data.ubahKandidat(k.id, { tahap: e.target.value }); await muat(); isiTabel(); kabar(`${k.nama} dipindah ke ${NAMA[e.target.value]}.`); }
          catch (err) { e.target.value = k.tahap; gagal(err); } } }, TAHAP, k.tahap))))) : el("p", { class: "kosong" }, "Tidak ada kandidat yang cocok dengan filter ini."));
    };
    const ganti = (n) => (e) => { saring[n] = e.target.value; isiTabel(); };
    isiTabel();
    return [el("h1", {}, "Kandidat"), el("div", { class: "filter" },
      el("input", { type: "search", placeholder: "Cari nama, kota, atau keahlian", "aria-label": "Cari kandidat", value: saring.cari, oninput: ganti("cari") }),
      pilihan({ "aria-label": "Lowongan", onchange: ganti("lowongan") }, opsiL("Semua lowongan"), saring.lowongan),
      pilihan({ "aria-label": "Tahap", onchange: ganti("tahap") }, [["", "Semua tahap"], ...TAHAP], saring.tahap)), wadah];
  }
  function rincian(id) {
    const k = K.find((x) => x.id === id), s = skor(k);
    const baris = (n, v) => [el("dt", {}, n), el("dd", {}, v)];
    const nilai = el("input", { type: "number", min: 0, max: 100, step: 1, value: k.nilai_wawancara ?? "" });
    const catatan = el("textarea", { rows: 4, maxlength: 4000, value: k.catatan || "" });
    const tahap = pilihan({}, TAHAP, k.tahap);
    const f = el("form", { class: "formulir" }, el("div", { class: "dua" }, kolom("Tahap", tahap), kolom("Nilai wawancara (0–100)", nilai)),
      kolom("Catatan HR", catatan), el("button", { class: "utama" }, "Simpan penilaian"));
    const d = dialog(k.nama,
      el("p", { class: "redup" }, `${posisi(k)}, mendaftar ${tanggal(k.created_at)}`),
      el("dl", {}, baris("Email", el("a", { href: "mailto:" + k.email }, k.email)),
        baris("WhatsApp", el("a", { href: "https://wa.me/" + k.telepon, target: "_blank", rel: "noopener" }, "+" + k.telepon)),
        baris("Domisili", k.domisili), baris("Pendidikan", Skor.PENDIDIKAN[k.pendidikan] + (k.jurusan ? ", " + k.jurusan : "")),
        baris("Pengalaman", k.pengalaman + " tahun"), baris("Keahlian", k.keahlian.join(", ") || "Tidak diisi"), baris("Harapan gaji", rupiah(k.gaji_harapan)),
        k.tautan && /^https?:\/\//i.test(k.tautan) && baris("Tautan", el("a", { href: k.tautan, target: "_blank", rel: "noopener noreferrer" }, k.tautan)),
        baris("CV", el("button", { type: "button", class: "tautan", onclick: async () => {
          const w = Data.demo ? null : open("", "_blank");
          try { const u = await Data.tautanCv(k); if (w) { w.opener = null; w.location = u; } else location.href = u; } catch (e) { w?.close(); gagal(e); } } }, "Buka CV"))),
      el("h3", {}, `Skor kecocokan ${bulat(s.total)}`),
      el("table", {}, el("tbody", {}, s.bagian.map((b) => el("tr", {}, el("th", { scope: "row" }, b.label), el("td", {}, bulat(b.nilai)), el("td", {}, b.alasan))))),
      f, el("button", { type: "button", class: "bahaya", onclick: async () => {
        if (!confirm(`Hapus data dan CV ${k.nama} ? Barisnya dihapus dari database.`)) return;
        try { await Data.hapusKandidat(k); d.close(); await segarkan(); kabar("Data kandidat dihapus."); } catch (e) { gagal(e); } } }, "Hapus data kandidat"));
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await Data.ubahKandidat(k.id, { tahap: tahap.value, nilai_wawancara: nilai.value === "" ? null : Number(nilai.value), catatan: catatan.value.trim() || null });
        d.close(); await segarkan(); kabar("Penilaian disimpan.");
      } catch (err) { gagal(err); }
    });
  }

  /* ---------- Analisa ---------- */
  function analisa() {
    if (!L.length) return [el("h1", {}, "Analisa kandidat terbaik"), el("p", { class: "kosong" }, "Buat lowongan dulu untuk mulai membandingkan kandidat.")];
    const l = low(saring.analisa) || L.find((x) => K.some((k) => k.lowongan_id === x.id)) || L[0];
    const bobot = Object.fromEntries(Skor.KRITERIA.map((c) => [c.kunci, Number(l.bobot?.[c.kunci] ?? c.bobot)]));
    const wadah = el("div");
    const gambar = () => {
      const urut = K.filter((k) => k.lowongan_id === l.id && k.tahap !== "ditolak").map((k) => ({ k, s: Skor.hitung(k, { ...l, bobot }) }))
        .sort((a, b) => (b.s.total ?? -1) - (a.s.total ?? -1) || b.s.dinilai - a.s.dinilai);
      if (!urut.length) return wadah.replaceChildren(el("p", { class: "kosong" }, "Belum ada kandidat yang bisa dibandingkan untuk posisi ini."));
      wadah.replaceChildren(
        el("section", {}, el("h2", {}, urut.length > 1 ? "Kandidat teratas" : "Kandidat"), el("ol", { class: "teratas" }, urut.slice(0, 3).map(({ k, s }) => {
          const pakai = s.bagian.filter((b) => b.bobot > 0 && b.nilai !== null);
          const kuat = pakai.filter((b) => b.nilai >= 80), lemah = pakai.filter((b) => b.nilai < 60);
          return el("li", {}, el("b", { class: "angka" }, bulat(s.total)), el("div", {}, namaTombol(k), el("small", {}, NAMA[k.tahap]),
            kuat.length > 0 && el("p", {}, "Unggul: " + kuat.map((b) => `${b.label.toLowerCase()} (${b.alasan})`).join("; ") + "."),
            lemah.length > 0 && el("p", {}, "Perlu diperhatikan: " + lemah.map((b) => `${b.label.toLowerCase()} (${b.alasan})`).join("; ") + "."),
            s.dinilai < s.dari && el("p", { class: "redup" }, `Skor sementara, baru ${s.dinilai} dari ${s.dari} kriteria yang punya data.`)));
        }))),
        el("section", {}, el("h2", {}, "Perbandingan lengkap"), tabel(["Kandidat", "Skor", ...Skor.KRITERIA.map((c) => c.label)], urut.map(({ k, s }) => el("tr", {},
          el("th", { scope: "row" }, namaTombol(k), el("small", {}, NAMA[k.tahap])),
          el("td", { class: "skor" }, el("b", {}, bulat(s.total)), el("span", { class: "rel" }, el("i", { style: `width:${s.total ?? 0}%` }))),
          s.bagian.map((b) => el("td", { class: "sel", title: b.alasan }, bulat(b.nilai))))), "matriks")));
    };
    gambar();
    const f = el("form", { class: "bobot" }, el("h2", {}, "Bobot penilaian"),
      el("p", { class: "redup" }, "Angka lebih besar berarti lebih menentukan. Isi 0 untuk mengabaikan."),
      el("div", {}, Skor.KRITERIA.map((c) => kolom(c.label, el("input", { type: "number", min: 0, max: 100, step: 1, required: true, value: bobot[c.kunci],
        oninput: (e) => { bobot[c.kunci] = Math.min(100, Math.max(0, Number(e.target.value) || 0)); gambar(); } }))), el("button", {}, "Simpan bobot")));
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      try { await Data.simpanLowongan({ id: l.id, bobot }); saring.analisa = l.id; await segarkan(); kabar("Bobot disimpan."); } catch (err) { gagal(err); }
    });
    return [el("div", { class: "kepala" }, el("h1", {}, "Analisa kandidat terbaik"),
      pilihan({ "aria-label": "Lowongan", onchange: (e) => { saring.analisa = e.target.value; tampil(); } }, L.map((x) => [x.id, x.judul]), l.id)),
      wadah, f,
      el("p", { class: "redup" }, "Skor dihitung dari isian kandidat dan nilai wawancara HR. Keahlian adalah pengakuan kandidat sendiri, jadi cocokkan dengan CV sebelum memutuskan.")];
  }

  /* ---------- Masuk ---------- */
  function masuk() {
    const email = el("input", { type: "email", required: true, autocomplete: "email" });
    const kode = el("input", { inputmode: "numeric", pattern: "[0-9]{6}", maxlength: 6, autocomplete: "one-time-code" });
    const galat = el("p", { class: "pesan-galat", role: "alert" }), b = el("button", { class: "utama" }, "Kirim kode");
    const kotakKode = kolom("Kode 6 angka", kode, "Jika email Anda terdaftar, kode sudah dikirim. Berlaku 10 menit.");
    const ganti = el("button", { type: "button", onclick: masuk }, "Minta kode baru");
    kotakKode.hidden = ganti.hidden = true;
    isi.replaceChildren(el("form", { class: "formulir masuk", onsubmit: async (e) => {
      e.preventDefault(); b.disabled = true; galat.textContent = "";
      try {
        if (kotakKode.hidden) {
          await Data.mintaKode(email.value.trim());
          kotakKode.hidden = ganti.hidden = false; kode.required = true; email.readOnly = true; b.textContent = "Masuk"; kode.focus();
        } else { await Data.masuk(email.value.trim(), kode.value); await mulai(); return; }
      } catch (err) { galat.textContent = err.message; }
      b.disabled = false;
    } }, el("h1", {}, "Masuk HR"), kolom("Email", email), kotakKode, galat, b, ganti));
  }
  async function mulai() { await segarkan(); addEventListener("hashchange", tampil); }
  Data.sesi().then((ok) => (ok ? mulai() : masuk()))
    .catch((e) => { console.error(e); isi.replaceChildren(el("p", { class: "lebar kosong" }, "Data gagal dimuat. Periksa koneksi internet dan isi config.js, lalu muat ulang halaman.")); });
});
