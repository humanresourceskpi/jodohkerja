(() => {
  // Semua teks masuk sebagai text node, jadi isian kandidat tidak bisa menyisipkan HTML.
  function el(tag, attr = {}, ...anak) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attr || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k === "value") e.value = v;
      else if (k === "style") e.style.cssText = v;
      else e.setAttribute(k, v === true ? "" : v);
    }
    e.append(...anak.flat(Infinity).filter((a) => a !== null && a !== undefined && a !== false));
    return e;
  }
  /* Gambar SVG dibuat dari konstanta di kode, bukan dari isian pengguna. */
  function svg(tag, attr = {}, ...anak) {
    const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
    e.append(...anak.flat());
    return e;
  }
  const IKON = {
    dashboard: "M4 4h6v7H4zM14 4h6v4h-6zM14 12h6v8h-6zM4 15h6v5H4z",
    lowongan: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
    kandidat: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 0 1 0 6M18 14.5c2 .9 3 2.900 3 5.500",
    analisa: "M4 20h16M7 16v-4M12 16V5M17 16V9",
    situs: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
    keluar: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
    psikotes: "M9 4h6v3H9zM9 5H5v16h14V5h-4M8.500 13.500l2.500 2.500 4.500-5",
    cari: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5", lonceng: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
    masuk: "M14 4h5v16h-5M4 12h11M11 8l4 4-4 4", berkas: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6", kirim: "M4 12l16-8-5 16-3-6z",
    panah: "M5 12h14M13 6l6 6-6 6", naik: "M12 19V5M6 11l6-6 6 6", turun: "M12 5v14M6 13l6 6 6-6", tambah: "M12 5v14M5 12h14",
  };
  const ikon = (n, kelas = "") => svg("svg", { class: "ikon " + kelas, viewBox: "0 0 24 24", "aria-hidden": "true" }, svg("path", { d: IKON[n] }));
  const avatar = (nama) => {
    const k = nama.trim().split(/\s+/), jumlah = [...nama].reduce((a, c) => a + c.charCodeAt(0), 0);
    return el("span", { class: "avatar w" + (jumlah % 5), "aria-hidden": "true" }, ((k[0]?.[0] || "") + (k.length > 1 ? k.at(-1)[0] : "")).toUpperCase());
  };
  const kolom = (label, input, bantuan) =>
    el("label", { class: "kolom" }, el("span", {}, label), input, bantuan && el("small", {}, bantuan));
  const pilihan = (attr, opsi, nilai) => {
    const s = el("select", attr, opsi.map(([v, t]) => el("option", { value: v }, t)));
    if (nilai !== undefined && nilai !== null) s.value = String(nilai);
    return s;
  };
  const butirMenu = (nama, ik, attr) => el(attr.href ? "a" : "button", { ...(attr.href ? {} : { type: "button" }), "aria-label": nama, ...attr }, ikon(ik), el("span", { class: "nama", "aria-hidden": "true" }, nama));
  const salam = () => { const j = new Date().getHours(); return "Selamat " + (j < 11 ? "pagi" : j < 15 ? "siang" : j < 18 ? "sore" : "malam"); };
  const sisaHari = (l) => { const n = Math.round((new Date(l.batas) - new Date(hariIni())) / 864e5); return n ? `Ditutup ${n} hari lagi` : "Ditutup hari ini"; };
  const tanggal = (d) => new Date(d.length === 10 ? d + "T00:00:00+07:00" : d)
    .toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
  const rupiah = (n) => (n ? "Rp " + Number(n).toLocaleString("id-ID") : "Tidak diisi");
  const hariIni = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const terbuka = (l) => l.status === "tayang" && (!l.batas || l.batas >= hariIni());
  const pecah = (s) => [...new Map(String(s).split(",").map((x) => x.trim()).filter(Boolean)
    .map((x) => [x.toLowerCase(), x])).values()];
  function kabar(teks, galat) {
    document.querySelector(".kabar")?.remove();
    const k = el("div", { class: "kabar" + (galat ? " galat" : ""), role: galat ? "alert" : "status" }, teks);
    (document.querySelector("dialog[open]") || document.body).append(k);
    setTimeout(() => k.remove(), 5000);
  }
  document.addEventListener("DOMContentLoaded", () => {
    if (Data.demo) document.body.prepend(el("div", { class: "demo" },
      "Mode demo, data contoh. Lamaran tidak terkirim. ",
      el("button", { type: "button", onclick: () => { Data.ulangDemo(); location.reload(); } }, "Ulangi")));
  });
  window.UI = { el, svg, ikon, avatar, butirMenu, salam, sisaHari, kolom, pilihan, tanggal, rupiah, hariIni, terbuka, pecah, kabar };
})();
