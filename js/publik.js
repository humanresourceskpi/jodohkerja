document.addEventListener("DOMContentLoaded", () => {
  const { el, ikon, kolom, pilihan, tanggal, pecah, kabar } = UI;
  const isi = document.getElementById("isi");
  let lowongan = [];

  const ringkas = (l) => [l.departemen, l.lokasi, l.tipe].filter(Boolean).join(", ");

  function daftar() {
    const kotak = el("div", { class: "daftar-lowongan" });
    const cari = el("input", { type: "search", placeholder: "Cari posisi atau lokasi", "aria-label": "Cari posisi atau lokasi", oninput: saring });
    function saring() {
      const q = cari.value.trim().toLowerCase();
      const hasil = lowongan.filter((l) => `${l.judul} ${ringkas(l)}`.toLowerCase().includes(q));
      kotak.replaceChildren(...(hasil.length ? hasil.map((l) =>
        el("a", { class: "baris-lowongan", href: "#lowongan/" + l.id },
          el("span", { class: "bulat" }, ikon("lowongan")),
          el("span", {}, el("strong", {}, l.judul), el("small", {}, ringkas(l))),
          el("span", { class: "batas" }, l.batas ? "Ditutup " + tanggal(l.batas) : "Tanpa batas waktu"),
          el("span", { class: "bulat panah" }, ikon("panah"))))
        : [el("p", { class: "kosong" }, lowongan.length ? "Tidak ada lowongan yang cocok. Coba kata lain." : "Belum ada lowongan yang dibuka saat ini.")]));
    }
    isi.replaceChildren(
      el("section", { class: "sampul" }, el("div", { class: "lebar" },
        el("h1", {}, lowongan.length ? `${lowongan.length} posisi sedang dibuka` : "Lowongan kerja"),
        el("p", {}, "Pilih posisi, isi formulir, dan unggah CV Anda. Tidak perlu membuat akun."), cari)),
      el("div", { class: "lebar" }, kotak));
    saring();
  }

  function formulir(l) {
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
        kolom("Jurusan (opsional)", el("input", { name: "jurusan", maxlength: 120 }))),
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
          pendidikan: Number(t("pendidikan")), jurusan: t("jurusan"), pengalaman: Number(t("pengalaman")),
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
    isi.replaceChildren(el("div", { class: "lebar rincian" },
      el("article", {}, el("a", { href: "#" }, "Semua lowongan"), el("h1", {}, l.judul), el("p", { class: "redup" }, ringkas(l)),
        el("p", { class: "deskripsi" }, l.deskripsi),
        el("h2", {}, "Persyaratan"),
        el("ul", {}, el("li", {}, `Pendidikan minimal ${Skor.PENDIDIKAN[l.min_pendidikan]}`),
          el("li", {}, Number(l.min_pengalaman) ? `Pengalaman minimal ${l.min_pengalaman} tahun` : "Terbuka untuk lulusan baru"),
          l.keahlian.length > 0 && el("li", {}, "Menguasai " + l.keahlian.join(", "))),
        l.batas && el("p", {}, "Pendaftaran ditutup " + tanggal(l.batas) + ".")),
      formulir(l)));
  }

  function rute() {
    const id = location.hash.match(/^#lowongan\/(.+)/)?.[1];
    const l = lowongan.find((x) => x.id === id);
    if (l) rincian(l); else { daftar(); if (id) kabar("Lowongan itu sudah ditutup.", true); }
    scrollTo(0, 0);
  }
  Data.lowonganTayang().then((d) => { lowongan = d; rute(); addEventListener("hashchange", rute); })
    .catch((e) => { console.error(e); isi.replaceChildren(el("p", { class: "lebar kosong" }, "Lowongan gagal dimuat. Periksa koneksi internet, lalu muat ulang halaman.")); });
});
