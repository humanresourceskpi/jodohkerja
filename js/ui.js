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
  const kolom = (label, input, bantuan) =>
    el("label", { class: "kolom" }, el("span", {}, label), input, bantuan && el("small", {}, bantuan));
  const pilihan = (attr, opsi, nilai) => {
    const s = el("select", attr, opsi.map(([v, t]) => el("option", { value: v }, t)));
    if (nilai !== undefined && nilai !== null) s.value = String(nilai);
    return s;
  };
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
    document.querySelectorAll("[data-perusahaan]").forEach((e) => (e.textContent = KONFIGURASI.namaPerusahaan));
    if (Data.demo) document.body.prepend(el("div", { class: "demo" },
      "Mode demo. Data di sini contoh dan hanya tersimpan di browser ini, lamaran tidak benar-benar terkirim. ",
      el("button", { type: "button", onclick: () => { Data.ulangDemo(); location.reload(); } }, "Kembalikan data contoh")));
  });
  window.UI = { el, kolom, pilihan, tanggal, rupiah, hariIni, terbuka, pecah, kabar };
})();
