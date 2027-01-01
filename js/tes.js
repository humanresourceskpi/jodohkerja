document.addEventListener("DOMContentLoaded", () => {
  const { el, ikon } = UI;
  const isi = document.getElementById("isi"), token = location.hash.slice(1);
  let tes, detik;

  const kunciLokal = (b) => `tes-${token}-${b}`;
  const bacaLokal = (b) => { try { return JSON.parse(localStorage.getItem(kunciLokal(b))) || {}; } catch { return {}; } };
  const simpanLokal = (b, j) => { try { j ? localStorage.setItem(kunciLokal(b), JSON.stringify(j)) : localStorage.removeItem(kunciLokal(b)); } catch {} };

  function kerangka(kini, ...anak) {
    clearInterval(detik);
    isi.replaceChildren(el("div", { class: "dash daftar-hal" },
      el("aside", { class: "samping" }, el("div", { class: "kartu-info" }, el("h2", {}, tes.nama), el("span", {}, tes.posisi), el("small", {}, "Psikotes " + KONFIGURASI.namaPerusahaan)),
        el("ol", { class: "tahap-tes" }, tes.bagian.map((b) => el("li", { "aria-current": b.kunci === kini && "step" },
          el("span", { class: "avatar" + (b.selesai ? " w3" : "") }, b.kunci === "Attitude" ? "AT" : b.kunci),
          el("span", {}, b.nama, el("small", {}, b.selesai ? "Selesai" : b.menit + " menit")))))),
      el("div", { class: "isi-dash" }, el("div", { class: "tes" }, anak))));
    scrollTo(0, 0);
  }

  function lanjut() {
    const b = tes.bagian.find((x) => !x.selesai);
    if (!b) return kerangka(null, el("h1", {}, "Psikotes selesai"), el("p", {}, "Terima kasih, semua jawaban Anda sudah tersimpan. Tim HR akan menghubungi Anda untuk tahap berikutnya. Halaman ini boleh ditutup."));
    const awal = !tes.bagian.some((x) => x.selesai || x.mulai);
    const galat = el("p", { class: "pesan-galat", role: "alert" });
    const tombol = el("button", { type: "button", class: "utama", onclick: async () => {
      tombol.disabled = true; galat.textContent = "";
      try { const d = await Data.mulaiBagian(token, b.kunci); b.mulai = true; kerjakan(b, d); }
      catch (e) { galat.textContent = e.message; tombol.disabled = false; }
    } }, b.mulai ? "Lanjutkan" : "Mulai bagian ini");
    kerangka(b.kunci,
      awal && el("div", {}, el("h1", {}, "Selamat datang, " + tes.nama), el("p", {}, `Ada ${tes.bagian.length} bagian dengan total waktu sekitar ${tes.bagian.reduce((a, x) => a + x.menit, 0)} menit. Anda boleh beristirahat di antara bagian.`),
        el("ul", {}, el("li", {}, "Kerjakan sendiri di tempat yang tenang dengan koneksi internet stabil."), el("li", {}, "Waktu tiap bagian terus berjalan setelah dimulai, walau halaman ditutup."),
          el("li", {}, "Selain bagian penalaran, tidak perlu mencari jawaban sempurna. Jawab sesuai diri Anda."), el("li", {}, "Jawaban dan hasil tes hanya dipakai tim HR untuk proses rekrutmen ini."))),
      el("h2", { style: awal ? "margin-top:28px" : "font-size:1.6rem" }, b.nama), el("p", {}, b.mulai ? "Bagian ini sudah dimulai dan waktunya masih berjalan." : `Waktu ${b.menit} menit.`), galat, tombol);
  }

  function kerjakan(b, d) {
    const jawaban = bacaLokal(b.kunci), batas = Date.now() + d.sisa * 1000;
    let i = Math.max(0, d.soal.findIndex((s) => jawaban[s.id] === undefined)), sedangKirim = false, otomatis = false;
    const waktu = el("span", { class: "waktu", role: "timer" }), nomor = el("div", { class: "nomor" }), kotak = el("div"), galat = el("p", { class: "pesan-galat", role: "alert" });
    async function kirim(paksa) {
      if (sedangKirim) return;
      const kosong = d.soal.filter((s) => jawaban[s.id] === undefined).length;
      if (!paksa && kosong && !confirm(`Masih ada ${kosong} soal yang belum dijawab. Kirim sekarang?`)) return;
      sedangKirim = true; galat.textContent = ""; gambar();
      try { tes = await Data.kirimBagian(token, b.kunci, jawaban); simpanLokal(b.kunci, null); lanjut(); }
      catch (e) { sedangKirim = false; gambar(); galat.textContent = `Jawaban belum terkirim. ${e.message} Jawaban Anda masih ada, silakan coba lagi.`; }
    }
    function gambar() {
      const s = d.soal[i], akhir = i === d.soal.length - 1, habis = Date.now() >= batas;
      nomor.replaceChildren(...d.soal.map((x, n) => el("button", { type: "button", class: jawaban[x.id] !== undefined && "terisi", "aria-current": n === i && "step", "aria-label": `Soal ${n + 1}${jawaban[x.id] !== undefined ? ", sudah dijawab" : ""}`, onclick: () => { i = n; gambar(); } }, n + 1)));
      kotak.replaceChildren(el("fieldset", { disabled: sedangKirim || habis }, el("legend", { class: "tanya" }, s.tanya),
        s.pilihan.map((p, n) => {
          const r = el("input", { type: "radio", name: "opsi", onchange: () => { jawaban[s.id] = n; simpanLokal(b.kunci, jawaban); nomor.children[i].classList.add("terisi"); } });
          r.checked = jawaban[s.id] === n;
          return el("label", { class: "opsi" }, r, p);
        })),
        el("div", { class: "navigasi" }, el("button", { type: "button", disabled: i === 0, onclick: () => { i--; gambar(); } }, "Sebelumnya"),
          akhir || habis ? el("button", { type: "button", class: "utama", disabled: sedangKirim, onclick: () => kirim(habis) }, sedangKirim ? "Mengirim" : "Kirim bagian ini")
            : el("button", { type: "button", class: "utama", onclick: () => { i++; gambar(); } }, "Berikutnya")));
    }
    kerangka(b.kunci, el("div", { class: "kepala" }, el("h1", {}, b.nama), waktu), nomor, kotak, galat);
    const detak = () => {
      const s = Math.max(0, Math.ceil((batas - Date.now()) / 1000));
      waktu.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
      waktu.classList.toggle("mepet", s <= 60);
      if (!s && !otomatis) { otomatis = true; kirim(true); }
    };
    gambar(); detak(); detik = setInterval(detak, 500);
  }

  const gagal = (pesan) => isi.replaceChildren(el("div", { class: "lebar" }, el("h1", {}, "Tes tidak bisa dibuka"), el("p", {}, pesan)));
  isi.replaceChildren(el("p", { class: "lebar redup" }, "Memuat tes"));
  addEventListener("hashchange", () => location.reload());
  if (!token) return gagal("Buka link lengkap yang dikirim tim HR.");
  Data.bukaTes(token).then((d) => { tes = d; lanjut(); }).catch((e) => gagal(e.message));
});
