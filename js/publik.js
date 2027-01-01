document.addEventListener("DOMContentLoaded", () => {
  const { el, ikon, avatar, butirMenu, sisaHari, kolom, pilihan, tanggal, pecah, kabar } = UI;
  const isi = document.getElementById("isi");
  let lowongan = [];

  const ringkas = (l) => [l.departemen, l.lokasi, l.tipe].filter(Boolean).join(", ");

  function menu(aktif) {
    document.getElementById("menu").replaceChildren(
      butirMenu("Lowongan", "lowongan", { href: "#", "aria-current": aktif && "page" }),
      butirMenu("Masuk HR", "masuk", { href: "hr.html" + location.search }));
  }
  function ingat() {
    const l = lowongan.filter((x) => x.batas).sort((a, b) => a.batas.localeCompare(b.batas))[0];
    return el("div", { class: "ingat" }, el("div", {}, ikon("lonceng", "lonceng"),
      el("p", {}, l ? l.judul : "Belum ada lowongan", el("small", {}, l ? sisaHari(l) : "Kunjungi lagi halaman ini nanti."))),
      l && el("a", { class: "bulat", href: "#lowongan/" + l.id, "aria-label": "Lihat " + l.judul }, ikon("panah")));
  }
  function daftar() {
    menu(true);
    const kotak = el("div", { class: "daftar-lowongan" }), dept = el("ul", { class: "orang" });
    const cari = el("input", { type: "search", class: "cari", placeholder: "Cari posisi atau lokasi", "aria-label": "Cari posisi atau lokasi", oninput: saring });
    const bagian = (l) => l.departemen || "Lainnya";
    let pilih = "";
    function saring() {
      const kata = cari.value.trim().toLowerCase();
      const hasil = lowongan.filter((l) => (!pilih || bagian(l) === pilih) && `${l.judul} ${ringkas(l)}`.toLowerCase().includes(kata));
      dept.replaceChildren(...["", ...new Set(lowongan.map(bagian))].map((d) => el("li", {}, el("button", { type: "button", "aria-pressed": String(pilih === d), onclick: () => { pilih = d; saring(); } },
        d ? avatar(d) : el("span", { class: "avatar" }, ikon("lowongan")), el("span", {}, d || "Semua departemen",
          el("small", {}, lowongan.filter((l) => !d || bagian(l) === d).length + " lowongan"))))));
      kotak.replaceChildren(...(hasil.length ? hasil.map((l) =>
        el("a", { class: "baris-lowongan", href: "#lowongan/" + l.id }, avatar(l.judul),
          el("span", {}, el("strong", {}, l.judul), el("small", {}, ringkas(l))),
          el("span", { class: "batas" }, l.batas ? "Ditutup " + tanggal(l.batas) : "Tanpa batas waktu"),
          el("span", { class: "bulat panah" }, ikon("panah"))))
        : [el("p", { class: "kosong" }, lowongan.length ? "Tidak ada lowongan yang cocok. Coba kata lain." : "Belum ada lowongan yang dibuka saat ini.")]));
    }
    const langkah = (ik, judul, teks) => el("li", {}, el("span", { class: "bulat" }, ikon(ik)), el("b", {}, judul), el("small", {}, teks));
    isi.replaceChildren(el("div", { class: "dash daftar-hal" },
      el("aside", { class: "samping" }, el("h2", {}, KONFIGURASI.namaPerusahaan), el("small", {}, "Lowongan kerja"), dept, ingat()),
      el("div", { class: "isi-dash" }, el("p", { class: "redup", style: "margin:0 0 6px" }, UI.salam()),
        el("div", { class: "kepala" }, el("h1", { class: "judul-besar" }, lowongan.length ? `${lowongan.length} posisi sedang dibuka` : "Lowongan kerja"), el("div", {}, cari)),
        kotak,
        el("section", {}, el("h2", {}, "Cara mendaftar"), el("ol", { class: "langkah-daftar" },
          langkah("cari", "Pilih posisi", "Baca deskripsi dan persyaratannya."),
          langkah("berkas", "Isi formulir", "Siapkan CV berformat PDF, maksimal 5 MB."),
          langkah("kirim", "Kirim lamaran", "Tidak perlu membuat akun."))))));
    saring();
  }

  // Ubah daftar ini untuk menambah atau mengurangi pilihan jurusan.
  const JURUSAN = {
    "SMA/SMK": ["IPA", "IPS", "Bahasa", "Akuntansi dan Keuangan", "Administrasi Perkantoran", "Bisnis dan Pemasaran", "Teknik Komputer dan Jaringan", "Rekayasa Perangkat Lunak", "Multimedia", "Teknik Kendaraan", "Teknik Mesin", "Teknik Listrik", "Perhotelan", "Tata Boga"],
    "Diploma dan sarjana": ["Administrasi Bisnis", "Agribisnis", "Akuntansi", "Desain Komunikasi Visual", "Ekonomi", "Farmasi", "Hukum", "Ilmu Komunikasi", "Informatika", "Keperawatan", "Logistik", "Manajemen", "Pendidikan", "Psikologi", "Sastra dan Bahasa", "Sistem Informasi", "Statistika", "Teknik Elektro", "Teknik Industri", "Teknik Mesin", "Teknik Sipil", "Teknologi Pangan"],
  };
  const LAIN = "__lainnya";

  function formulir(l) {
    const jurusan = el("select", { name: "jurusan" }, el("option", { value: "" }, "Pilih jurusan"),
      Object.entries(JURUSAN).map(([g, isi]) => el("optgroup", { label: g }, isi.map((j) => el("option", { value: j }, j)))),
      el("option", { value: LAIN }, "Lainnya (isi sendiri)"));
    const jurusanLain = el("input", { name: "jurusan_lain", maxlength: 120, placeholder: "Contoh: Teknik Lingkungan" });
    const kotakJurusan = kolom("Tulis jurusan Anda", jurusanLain);
    kotakJurusan.hidden = true;
    jurusan.addEventListener("change", () => {
      const lain = jurusan.value === LAIN;
      kotakJurusan.hidden = !lain; jurusanLain.required = lain;
      jurusanLain.setCustomValidity("");
      if (lain) jurusanLain.focus();
    });
    jurusanLain.addEventListener("input", () => jurusanLain.setCustomValidity(jurusanLain.value.trim() ? "" : "Jurusan belum diisi."));
    const berkas = el("input", { type: "file", name: "cv", accept: "application/pdf,.pdf", required: true });
    berkas.addEventListener("change", () => {
      const f = berkas.files[0];
      berkas.setCustomValidity(!f ? "" : !/\.pdf$/i.test(f.name) ? "CV harus berformat PDF." : f.size > 5242880 ? "Ukuran CV maksimal 5 MB." : "");
      berkas.reportValidity();
    });
    const hp = el("input", { name: "telepon", type: "tel", required: true, autocomplete: "tel", maxlength: 25, placeholder: "0812 3456 7890" });
    const nomor = () => { const d = hp.value.replace(/\D/g, ""); return d.startsWith("0") ? "62" + d.slice(1) : d.startsWith("8") ? "62" + d : d; };
    hp.addEventListener("input", () => hp.setCustomValidity(/^\d{9,15}$/.test(nomor()) ? "" : "Nomor WhatsApp belum lengkap."));
    const tombol = el("button", { class: "utama" }, "Kirim lamaran");
    const galat = el("p", { class: "pesan-galat", role: "alert" });
    const f = el("form", { class: "formulir" },
      el("h2", {}, "Formulir pendaftaran"),
      kolom("Nama lengkap", el("input", { name: "nama", required: true, maxlength: 120, autocomplete: "name" })),
      el("div", { class: "dua" },
        kolom("Email", el("input", { name: "email", type: "email", required: true, maxlength: 200, autocomplete: "email" })),
        kolom("Nomor WhatsApp", hp)),
      kolom("Kota domisili", el("input", { name: "domisili", required: true, maxlength: 80, autocomplete: "address-level2" })),
      el("div", { class: "dua" },
        kolom("Pendidikan terakhir", pilihan({ name: "pendidikan", required: true }, [["", "Pilih pendidikan"], ...Object.entries(Skor.PENDIDIKAN)])),
        kolom("Jurusan (opsional)", jurusan)),
      kotakJurusan,
      el("div", { class: "dua" },
        kolom("Pengalaman relevan (tahun)", el("input", { name: "pengalaman", type: "number", min: 0, max: 50, step: 0.5, required: true }), "Isi 0 jika belum ada."),
        kolom("Harapan gaji per bulan (opsional)", el("input", { name: "gaji_harapan", type: "number", min: 1, step: 1, placeholder: "7000000" }), "Dalam rupiah, tanpa titik.")),
      l.keahlian.length > 0 && el("fieldset", {}, el("legend", {}, "Keahlian yang Anda kuasai"),
        l.keahlian.map((k) => el("label", { class: "centang" }, el("input", { type: "checkbox", name: "keahlian", value: k }), k))),
      kolom("Keahlian lain (opsional)", el("input", { name: "lain", maxlength: 400 }), "Pisahkan dengan koma."),
      kolom("Tautan portofolio atau LinkedIn (opsional)", el("input", { name: "tautan", type: "url", maxlength: 500, pattern: "https?://.+", placeholder: "https://" })),
      kolom("CV", berkas, "PDF, maksimal 5 MB."),
      el("label", { class: "centang setuju" }, el("input", { type: "checkbox", required: true }),
        `Saya setuju ${KONFIGURASI.namaPerusahaan} menyimpan dan memproses data ini untuk keperluan rekrutmen.`),
      galat, tombol);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = new FormData(f), t = (n) => d.get(n).trim();
      tombol.disabled = true; tombol.textContent = "Mengirim lamaran"; galat.textContent = "";
      try {
        await Data.kirimLamaran({
          lowongan_id: l.id, nama: t("nama"), email: t("email"), telepon: nomor(), domisili: t("domisili"),
          pendidikan: Number(t("pendidikan")), jurusan: t("jurusan") === LAIN ? t("jurusan_lain") : t("jurusan"), pengalaman: Number(t("pengalaman")),
          keahlian: pecah([...d.getAll("keahlian"), t("lain")].join(",")),
          gaji_harapan: t("gaji_harapan") ? Number(t("gaji_harapan")) : null, tautan: t("tautan") || null, persetujuan: true,
        }, berkas.files[0]);
        isi.replaceChildren(el("div", { class: "lebar terkirim" }, el("h1", {}, "Lamaran terkirim"),
          el("p", {}, `Lamaran Anda untuk posisi ${l.judul} sudah kami terima. Tim HR akan menghubungi Anda lewat email atau WhatsApp jika lolos ke tahap berikutnya.`),
          el("a", { href: "#" }, "Lihat lowongan lain")));
        isi.focus(); scrollTo(0, 0);
      } catch (err) {
        console.error(err);
        galat.textContent = `Lamaran belum terkirim. ${err.message || "Periksa koneksi internet"} Isian Anda masih ada, silakan coba lagi.`;
        tombol.disabled = false; tombol.textContent = "Kirim lamaran";
      }
    });
    return f;
  }

  function rincian(l) {
    menu(false);
    isi.replaceChildren(el("div", { class: "dash" },
      el("aside", { class: "samping" }, el("a", { class: "kembali", href: "#" }, "Semua lowongan"),
        el("div", { class: "kartu-info" }, el("h1", {}, l.judul), el("span", {}, ringkas(l)), el("small", {}, l.batas ? "Ditutup " + tanggal(l.batas) : "Tanpa batas waktu")),
        el("div", { class: "info" }, el("p", { class: "deskripsi" }, l.deskripsi), el("h2", {}, "Persyaratan"),
          el("ul", {}, el("li", {}, `Pendidikan minimal ${Skor.PENDIDIKAN[l.min_pendidikan]}`),
            el("li", {}, Number(l.min_pengalaman) ? `Pengalaman minimal ${l.min_pengalaman} tahun` : "Terbuka untuk lulusan baru"),
            l.keahlian.length > 0 && el("li", {}, "Menguasai " + l.keahlian.join(", "))))),
      el("div", { class: "isi-dash" }, formulir(l))));
  }

  function rute() {
    const id = location.hash.match(/^#lowongan\/(.+)/)?.[1];
    const l = lowongan.find((x) => x.id === id);
    if (l) rincian(l); else { daftar(); if (id) kabar("Lowongan itu sudah ditutup.", true); }
    scrollTo(0, 0);
  }
  menu(true);
  isi.replaceChildren(el("p", { class: "lebar redup" }, "Memuat lowongan"));
  Data.lowonganTayang().then((d) => { lowongan = d; rute(); addEventListener("hashchange", rute); })
    .catch((e) => { console.error(e); isi.replaceChildren(el("p", { class: "lebar kosong" }, "Lowongan gagal dimuat. Periksa koneksi internet, lalu muat ulang halaman.")); });
});
