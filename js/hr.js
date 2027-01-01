document.addEventListener("DOMContentLoaded", () => {
  const { el, svg, ikon, avatar, butirMenu, kolom, pilihan, tanggal, rupiah, terbuka, pecah, kabar } = UI;
  const isi = document.getElementById("isi"), menu = document.getElementById("menu");
  const TAHAP = [["baru", "Baru"], ["seleksi", "Seleksi berkas"], ["wawancara", "Wawancara"],
    ["penawaran", "Penawaran"], ["diterima", "Diterima"], ["ditolak", "Ditolak"]];
  const NAMA = Object.fromEntries(TAHAP);
  const HALAMAN = { dashboard: ["Dashboard", dashboard], lowongan: ["Lowongan", lowonganHal], kandidat: ["Kandidat", kandidatHal], psikotes: ["Psikotes", psikotesHal], analisa: ["Analisa", analisa] };
  const LAMA = 7; // hari tanpa perpindahan tahap sebelum masuk daftar tindak lanjut
  let L = [], K = [], P = [], adaPsikotes = true;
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

  async function muat() {
    [L, K, P] = await Data.semua();
    adaPsikotes = !!P; P = (P || []).filter((t) => t.status !== "Dibatalkan").sort((a, b) => b.created_at.localeCompare(a.created_at));
    K.forEach((k) => { k.psikotes = P.find((t) => t.kandidat_id === k.id); });
  }
  async function segarkan() { await muat(); tampil(); }
  function tampil() {
    const h = HALAMAN[location.hash.slice(1)] ? location.hash.slice(1) : "dashboard";
    menu.hidden = false;
    menu.replaceChildren(...Object.entries(HALAMAN).map(([k, [n]]) =>
      butirMenu(n, k, { href: "#" + k, "aria-current": k === h && "page" })),
      butirMenu("Halaman kandidat", "situs", { href: "index.html" + location.search }),
      ...(Data.demo ? [] : [butirMenu("Keluar", "keluar", { onclick: async () => { await Data.keluar(); location.reload(); } })]));
    isi.replaceChildren(el("div", { class: "lebar" }, HALAMAN[h][1]()));
    if (saring.fokus) { saring.fokus = false; isi.querySelector("[type=search]")?.focus(); }
  }

  /* ---------- Dashboard ---------- */
  function grafikMingguan(data) {
    const n = Array(8).fill(0);
    data.forEach((k) => { const m = Math.floor(umur(k.created_at) / 7); if (m < 8) n[7 - m]++; });
    const maks = Math.max(1, ...n), x = (i) => (i / 7) * 160, y = (v) => 66 - (v / maks) * 54;
    let garis = `M0 ${y(n[0])}`;
    for (let i = 1; i < 8; i++) { const t = (x(i - 1) + x(i)) / 2; garis += ` C${t} ${y(n[i - 1])} ${t} ${y(n[i])} ${x(i)} ${y(n[i])}`; }
    const judul = (i) => `${i === 7 ? "7 hari terakhir" : `${7 - i} minggu lalu`}: ${n[i]} pendaftar`;
    return svg("svg", { class: "area", viewBox: "0 0 160 72", preserveAspectRatio: "none", role: "img", "aria-label": "Pendaftar per minggu, 8 minggu terakhir: " + n.join(", ") },
      svg("path", { d: garis + " V72 H0 Z", fill: "#2b2f7e" }),
      svg("path", { d: garis, fill: "none", stroke: "#4457e6", "stroke-width": 2, "vector-effect": "non-scaling-stroke" }),
      n.map((_, i) => svg("rect", { x: x(i) - 11, y: 0, width: 22, height: 72, fill: "transparent" }, svg("title", {}, judul(i)))));
  }
  function donat(bagian) {
    const total = bagian.reduce((a, b) => a + b[1], 0), kel = 2 * Math.PI * 30;
    let mulai = 0;
    return el("div", { class: "donat" }, svg("svg", { viewBox: "0 0 84 84", "aria-hidden": "true" },
      svg("circle", { cx: 42, cy: 42, r: 30, fill: "none", stroke: "#f1f2fc", "stroke-width": 16 }),
      bagian.filter((b) => b[1]).map(([n, j, w]) => {
        const p = (j / total) * kel, sela = j === total ? 0 : 2;
        const c = svg("circle", { cx: 42, cy: 42, r: 30, fill: "none", stroke: w, "stroke-width": 16, "stroke-dasharray": `${Math.max(1, p - sela)} ${kel}`, "stroke-dashoffset": -mulai, transform: "rotate(-90 42 42)" }, svg("title", {}, `${n}: ${j}`));
        mulai += p; return c;
      })), el("ul", {}, bagian.map(([n, j, w]) => el("li", {}, el("i", { style: "background:" + w }), n, el("b", {}, j)))));
  }
  function dashboard() {
    const data = K.filter((k) => !saring.dash || k.lowongan_id === saring.dash);
    const hitung = (arr, t) => arr.filter((k) => k.tahap === t).length;
    const proses = data.filter(aktif), berjalan = TAHAP.slice(0, 4);
    const maks = Math.max(1, ...berjalan.map(([t]) => hitung(data, t)));
    const tertahan = proses.filter((k) => umur(k.tahap_sejak) >= LAMA).sort((a, b) => a.tahap_sejak.localeCompare(b.tahap_sejak));
    const buka = L.filter(terbuka).sort((a, b) => (a.batas || "9999").localeCompare(b.batas || "9999"));
    const maksSel = Math.max(1, ...L.flatMap((l) => TAHAP.map(([t]) => hitung(K.filter((k) => k.lowongan_id === l.id), t))));
    const ke = (lowonganId, tahap) => () => { Object.assign(saring, { lowongan: lowonganId, tahap, cari: "" }); location.hash = "kandidat"; };
    const nilai = data.map((k) => skor(k).total).filter((n) => n !== null), kotak = [0, 0, 0, 0, 0];
    nilai.forEach((n) => kotak[Math.min(4, Math.floor(n / 20))]++);
    const dekat = buka.find((l) => l.batas);
    const akhir = Math.max(0, Math.ceil(tertahan.length / 3) - 1), hal = Math.min(saring.hal || 0, akhir);
    const tampilTahan = tertahan.slice(hal * 3, hal * 3 + 3);
    const geser = (n, nama) => el("button", { type: "button", class: "bulat" + (n < 0 ? " kiri" : ""), "aria-label": nama, disabled: hal + n < 0 || hal + n > akhir, onclick: () => { saring.hal = hal + n; tampil(); } }, ikon("panah"));
    const tajuk = (t) => el("span", { class: "tajuk" }, t);
    const mingguIni = data.filter((k) => umur(k.created_at) < 7).length;
    return el("div", { class: "dash" },
      el("aside", { class: "samping" }, el("div", { class: "alat" },
        el("button", { type: "button", "aria-label": "Cari kandidat", title: "Cari kandidat", onclick: () => { saring.fokus = true; location.hash = "kandidat"; } }, ikon("cari")),
        el("button", { type: "button", "aria-label": `${tertahan.length} kandidat perlu ditindaklanjuti`, title: "Perlu ditindaklanjuti", onclick: () => document.getElementById("tindak").scrollIntoView({ block: "center" }) }, ikon("lonceng"), tertahan.length > 0 && el("i", {}, tertahan.length)),
        el("span", { class: "inisial", "aria-hidden": "true" }, "HR")),
        el("h2", {}, "Kandidat"), el("small", {}, data.length ? "Pendaftar terakhir " + (umur(data[0].created_at) ? umur(data[0].created_at) + " hari lalu" : "hari ini") : "Belum ada pendaftar"),
        data.length ? el("ul", { class: "orang" }, data.slice(0, 6).map((k) => el("li", {}, el("button", { type: "button", onclick: () => rincian(k.id) },
          avatar(k.nama), el("span", {}, k.nama, el("small", {}, posisi(k))))))) : el("p", { class: "kosong" }, "Pelamar baru akan muncul di sini."),
        el("div", { class: "ingat" }, el("div", {}, ikon("lonceng", "lonceng"), el("p", {}, dekat ? [dekat.judul, el("small", {}, UI.sisaHari(dekat) + ". Perpanjang?")]
          : ["Halaman kandidat", el("small", {}, "Lihat lowongan seperti yang dilihat pelamar")])),
          el("button", { type: "button", "aria-label": dekat ? "Ubah lowongan " + dekat.judul : "Buka halaman kandidat", onclick: () => (dekat ? formLowongan(dekat) : (location.href = "index.html" + location.search)) }, ikon("panah")))),
      el("div", { class: "isi-dash" },
        el("div", { class: "kepala" }, el("h1", {}, `${UI.salam()}, tim HR`),
          pilihan({ "aria-label": "Lowongan", onchange: (e) => { saring.dash = e.target.value; tampil(); } }, opsiL("Semua lowongan"), saring.dash)),
        el("div", { class: "atas-dash" },
          el("div", { id: "tindak" }, el("div", { class: "judul-baris" }, el("h2", {}, "Perlu ditindaklanjuti"), geser(-1, "Sebelumnya"), geser(1, "Berikutnya")),
            el("small", {}, `Minggu ini ${mingguIni} pendaftar baru`),
            el("div", { class: "angka-besar" }, el("span", {}, el("b", {}, proses.length), "kandidat diproses"),
            el("span", { class: "naik" }, ikon("naik"), `${hitung(data, "diterima")} diterima`),
            el("span", { class: "turun" }, ikon("turun"), `${hitung(data, "ditolak")} ditolak`)),
            tertahan.length ? el("div", {}, tampilTahan.map((k) => el("div", { class: "tunggu" }, avatar(k.nama),
              el("div", {}, namaTombol(k), el("small", {}, posisi(k))), el("span", { class: "label" }, NAMA[k.tahap]), el("b", {}, umur(k.tahap_sejak) + " hari"),
              el("button", { type: "button", class: "bulat", "aria-label": "Buka " + k.nama, onclick: () => rincian(k.id) }, ikon("panah")))))
              : el("p", { class: "kosong" }, `Tidak ada kandidat yang tertahan ${LAMA} hari atau lebih di satu tahap.`)),
          el("div", { class: "kartu-l" }, buka.slice(0, 2).map((l) => el("button", { type: "button", title: "Lihat pendaftar " + l.judul, onclick: ke(l.id, "") }, l.judul,
            el("span", {}, `${K.filter((k) => k.lowongan_id === l.id).length} pendaftar`, el("small", {}, l.batas ? "Ditutup " + tanggal(l.batas) : "Tanpa batas waktu")))),
            el("button", { type: "button", class: "tambah", onclick: () => formLowongan() }, ikon("tambah"), "Buat lowongan"))),
        el("section", {}, el("h2", {}, "Ringkasan cepat"), el("div", { class: "ringkas" },
          el("div", {}, tajuk("Pendaftar"), el("b", {}, data.length), el("small", {}, "per minggu, 8 minggu terakhir"), grafikMingguan(data)),
          el("div", {}, tajuk("Diproses"), el("b", {}, proses.length), el("div", { class: "alur" }, berjalan.map(([t, n]) => {
            const j = hitung(data, t);
            return el("button", { type: "button", class: "langkah", onclick: ke(saring.dash, t), title: `Lihat ${j} kandidat di tahap ${n}` },
              el("span", {}, n), el("b", {}, j), el("span", { class: "rel" }, el("i", { style: `width:${(j / maks) * 100}%` })));
          }))),
          el("div", {}, tajuk("Rata-rata skor"), el("b", {}, nilai.length ? Math.round(nilai.reduce((a, b) => a + b, 0) / nilai.length) : "–"), el("small", {}, "jumlah kandidat per rentang"),
            el("div", { class: "batang" }, kotak.map((j, i) => el("div", { title: `Skor ${i * 20}–${i === 4 ? 100 : i * 20 + 19}: ${j} kandidat` },
              el("span", {}, j || "", el("i", { style: `height:${(j / Math.max(1, ...kotak)) * 50}px` })), ["<20", "20+", "40+", "60+", "80+"][i])))),
          el("div", {}, tajuk("Hasil"), donat([["Diproses", proses.length, "#4457e6"], ["Diterima", hitung(data, "diterima"), "#1c1f6b"], ["Ditolak", hitung(data, "ditolak"), "#aab2cf"]])))),
        el("section", {}, el("h2", {}, "Progress per lowongan"),
          L.length ? tabel(["Lowongan", ...TAHAP.map((t) => t[1]), "Total"], L.filter((l) => !saring.dash || l.id === saring.dash).map((l) => {
            const milik = K.filter((k) => k.lowongan_id === l.id);
            return el("tr", {}, el("th", { scope: "row" }, l.judul, el("small", {}, statusL(l))),
              TAHAP.map(([t]) => { const j = hitung(milik, t); return el("td", { class: "sel" }, el("span", { style: j ? `background:rgba(68,87,230,${0.1 + 0.25 * (j / maksSel)})` : "" }, j || "–")); }),
              el("td", { class: "sel" }, el("b", {}, milik.length)));
          }), "matriks") : el("p", { class: "kosong" }, "Belum ada lowongan. Klik Buat lowongan untuk memulai."))));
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
        el("th", { scope: "row" }, el("div", { class: "orang-sel" }, avatar(k.nama), el("div", {}, namaTombol(k), el("small", {}, k.domisili)))), el("td", {}, posisi(k)), el("td", {}, tanggal(k.created_at)),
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
      bagianPsikotes(k), el("h3", {}, "Penilaian HR"), f, el("button", { type: "button", class: "bahaya", onclick: async () => {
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

  /* ---------- Psikotes ---------- */
  const BAGIAN = ["IQ", "EQ", "SQ", "Attitude"];
  const kedaluwarsa = (t) => t.status === "Diundang" && new Date(t.berlaku) < new Date();
  const statusTes = (t) => (kedaluwarsa(t) ? "Kedaluwarsa" : t.status);
  const perluPerbarui = () => el("p", { class: "kosong" }, "Psikotes belum aktif. Perbarui Kode.gs di Apps Script, lalu Deploy versi baru. Langkahnya ada di README.");
  function kotakLink(k, t) {
    const link = new URL("tes.html" + location.search + "#" + t.token, location.href).href;
    const pesan = `Halo ${k.nama}, terima kasih sudah melamar posisi ${posisi(k)} di ${KONFIGURASI.namaPerusahaan}. Silakan kerjakan psikotes daring paling lambat ${tanggal(t.berlaku)} lewat link ini: ${link}`;
    const input = el("input", { readonly: true, value: link, "aria-label": "Link psikotes", onfocus: (e) => e.target.select() });
    return el("div", { class: "kotak-link" }, input, el("div", { class: "aksi" },
      el("button", { type: "button", onclick: async () => { try { await navigator.clipboard.writeText(link); kabar("Link disalin."); } catch { input.focus(); kabar("Tekan Ctrl+C untuk menyalin."); } } }, "Salin link"),
      el("a", { class: "tombol", href: `https://wa.me/${k.telepon}?text=${encodeURIComponent(pesan)}`, target: "_blank", rel: "noopener" }, "Buka WhatsApp"),
      el("a", { class: "tombol", href: `mailto:${k.email}?subject=${encodeURIComponent("Undangan psikotes " + KONFIGURASI.namaPerusahaan)}&body=${encodeURIComponent(pesan)}` }, "Tulis email")));
  }
  function bagianPsikotes(k) {
    const wadah = el("div", { class: "psikotes" });
    const undang = async (e) => {
      const ulang = !!k.psikotes;
      if (ulang && !confirm("Buat link tes baru? Link lama yang belum selesai tidak berlaku lagi.")) return;
      e.target.disabled = true;
      try { await Data.undangPsikotes(k.id); await muat(); k.psikotes = K.find((x) => x.id === k.id).psikotes; isiUlang(); kabar("Link psikotes dibuat. Kirimkan ke kandidat."); }
      catch (err) { e.target.disabled = false; gagal(err); }
    };
    function isiUlang() {
      const t = k.psikotes;
      if (!adaPsikotes) return wadah.replaceChildren(el("h3", {}, "Psikotes"), perluPerbarui());
      wadah.replaceChildren(el("h3", {}, "Psikotes"),
        t && el("p", { class: "redup" }, `${statusTes(t)}${t.selesai ? " " + tanggal(t.selesai) : ", berlaku sampai " + tanggal(t.berlaku)}${t.catatan ? ". " + t.catatan : ""}`) || "",
        t && BAGIAN.some((b) => t.skor[b] !== null) ? el("div", { class: "nilai-tes" }, BAGIAN.map((b) => el("div", {}, b, el("b", {}, bulat(t.skor[b]))))) : "",
        t && ["Diundang", "Dikerjakan"].includes(t.status) && !kedaluwarsa(t) ? kotakLink(k, t) : "",
        el("button", { type: "button", onclick: undang }, t ? "Buat link baru" : "Buat undangan psikotes"));
    }
    isiUlang();
    return wadah;
  }
  function psikotesHal() {
    if (!adaPsikotes) return [el("h1", {}, "Psikotes"), perluPerbarui()];
    const belum = K.filter((k) => aktif(k) && !k.psikotes);
    const pilih = pilihan({ "aria-label": "Undang kandidat", onchange: (e) => { if (e.target.value) rincian(e.target.value); e.target.value = ""; } },
      [["", belum.length ? "Undang kandidat" : "Semua kandidat sudah diundang"], ...belum.map((k) => [k.id, `${k.nama}, ${posisi(k)}`])]);
    const baris = K.filter((k) => k.psikotes);
    return [el("div", { class: "kepala" }, el("h1", {}, "Psikotes"), pilih),
      baris.length ? tabel(["Kandidat", "Status", ...BAGIAN, "Rata-rata"], baris.map((k) => {
        const t = k.psikotes, n = BAGIAN.map((b) => t.skor[b]).filter((x) => x !== null);
        return el("tr", {}, el("th", { scope: "row" }, el("div", { class: "orang-sel" }, avatar(k.nama), el("div", {}, namaTombol(k), el("small", {}, posisi(k))))),
          el("td", { class: "sel" }, el("span", { class: "label" }, statusTes(t))),
          BAGIAN.map((b) => el("td", { class: "sel" }, bulat(t.skor[b]))),
          el("td", { class: "sel" }, el("b", {}, t.status === "Selesai" ? bulat(n.reduce((a, b) => a + b, 0) / n.length) : "–")));
      }), "matriks") : el("p", { class: "kosong" }, "Belum ada undangan. Pilih kandidat di kanan atas untuk membuat link tes."),
      el("p", { class: "redup" }, "Nilai 0–100 adalah persentase skor, bukan angka IQ. Soalnya belum distandardisasi psikolog, jadi pakai sebagai bahan wawancara, bukan penentu kelulusan.")];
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
          el("th", { scope: "row" }, el("div", { class: "orang-sel" }, avatar(k.nama), el("div", {}, namaTombol(k), el("small", {}, NAMA[k.tahap])))),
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
    menu.hidden = false;
    menu.replaceChildren(butirMenu("Lowongan", "lowongan", { href: "index.html" }), butirMenu("Masuk HR", "masuk", { href: "hr.html", "aria-current": "page" }));
    isi.replaceChildren(el("div", { class: "dash" },
      el("aside", { class: "samping" }, el("div", { class: "kartu-info" }, el("h2", {}, KONFIGURASI.namaPerusahaan), el("span", {}, "Aplikasi rekrutmen"), el("small", {}, "Khusus tim HR")),
        el("div", { class: "ingat" }, el("div", {}, ikon("lonceng", "lonceng"), el("p", {}, "Masuk tanpa kata sandi", el("small", {}, "Kode 6 angka dikirim ke email Anda setiap kali masuk."))))),
      el("div", { class: "isi-dash" }, el("form", { class: "formulir masuk", onsubmit: async (e) => {
      e.preventDefault(); b.disabled = true; galat.textContent = "";
      try {
        if (kotakKode.hidden) {
          await Data.mintaKode(email.value.trim());
          kotakKode.hidden = ganti.hidden = false; kode.required = true; email.readOnly = true; b.textContent = "Masuk"; kode.focus();
        } else { await Data.masuk(email.value.trim(), kode.value); await mulai(); return; }
      } catch (err) { galat.textContent = err.message; }
      b.disabled = false;
    } }, el("h1", {}, "Masuk HR"), kolom("Email", email), kotakKode, galat, b, ganti))));
  }
  async function mulai() { await segarkan(); addEventListener("hashchange", tampil); }
  Data.sesi().then((ok) => (ok ? mulai() : masuk()))
    .catch((e) => { console.error(e); isi.replaceChildren(el("p", { class: "lebar kosong" }, "Data gagal dimuat. Periksa koneksi internet dan isi config.js, lalu muat ulang halaman.")); });
});
