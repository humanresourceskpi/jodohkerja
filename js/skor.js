// Perhitungan skor kecocokan. Tidak memakai usia, gender, domisili, atau nama.
(() => {
  const KRITERIA = [
    { kunci: "keahlian", label: "Keahlian", bobot: 30 },
    { kunci: "pengalaman", label: "Pengalaman", bobot: 20 },
    { kunci: "pendidikan", label: "Pendidikan", bobot: 15 },
    { kunci: "gaji", label: "Gaji", bobot: 10 },
    { kunci: "wawancara", label: "Wawancara", bobot: 25 },
    // Bobot awal 0 karena soal belum distandardisasi. HR bisa menaikkannya di menu Analisa.
    { kunci: "psikotes", label: "Psikotes", bobot: 0 },
  ];
  const PENDIDIKAN = { 1: "SMA/SMK", 2: "D3", 3: "D4/S1", 4: "Profesi", 5: "S2", 6: "S3" };
  const rapikan = (s) => s.trim().toLowerCase();
  const ada = (v) => v !== null && v !== undefined && v !== "";

  function nilaiKriteria(k, l) {
    const h = {};
    const syarat = l.keahlian || [];
    if (syarat.length) {
      const punya = new Set((k.keahlian || []).map(rapikan));
      const cocok = syarat.filter((s) => punya.has(rapikan(s)));
      const kurang = syarat.filter((s) => !punya.has(rapikan(s)));
      h.keahlian = [(cocok.length / syarat.length) * 100,
        `${cocok.length} dari ${syarat.length} keahlian` + (kurang.length ? `, belum ada: ${kurang.join(", ")}` : "")];
    } else h.keahlian = [null, "Lowongan tidak mencantumkan keahlian"];

    const min = Number(l.min_pengalaman) || 0, th = Number(k.pengalaman) || 0;
    h.pengalaman = [min ? Math.min(1, th / min) * 100 : 100, `${th} tahun, syarat ${min} tahun`];

    const selisih = l.min_pendidikan - k.pendidikan;
    h.pendidikan = [selisih <= 0 ? 100 : selisih === 1 ? 50 : 0,
      `${PENDIDIKAN[k.pendidikan]}, syarat ${PENDIDIKAN[l.min_pendidikan]}`];

    if (ada(k.gaji_harapan) && ada(l.gaji_maks)) {
      const r = k.gaji_harapan / l.gaji_maks;
      h.gaji = [r <= 1 ? 100 : Math.max(0, 1 - (r - 1) / 0.5) * 100,
        r <= 1 ? "Sesuai anggaran" : `${Math.round((r - 1) * 100)}% di atas anggaran`];
    } else h.gaji = [null, "Harapan gaji atau anggaran belum diisi"];

    h.wawancara = ada(k.nilai_wawancara)
      ? [Number(k.nilai_wawancara), `Nilai wawancara ${k.nilai_wawancara}`] : [null, "Belum ada nilai wawancara"];
    const t = k.psikotes?.status === "Selesai" ? Object.entries(k.psikotes.skor).filter((x) => x[1] !== null) : [];
    h.psikotes = t.length ? [t.reduce((a, b) => a + b[1], 0) / t.length, t.map(([n, v]) => `${n} ${v}`).join(", ")] : [null, "Belum ada hasil psikotes"];
    return h;
  }

  // Kriteria tanpa data dilewati, bobot sisanya dihitung ulang secara proporsional.
  function hitung(k, l) {
    const h = nilaiKriteria(k, l);
    const bagian = KRITERIA.map(({ kunci, label, bobot }) => ({
      kunci, label, bobot: Number(l.bobot?.[kunci] ?? bobot), nilai: h[kunci][0], alasan: h[kunci][1],
    }));
    const pakai = bagian.filter((b) => b.nilai !== null && b.bobot > 0);
    const jumlah = pakai.reduce((a, b) => a + b.bobot, 0);
    return {
      total: jumlah ? pakai.reduce((a, b) => a + b.nilai * b.bobot, 0) / jumlah : null,
      bagian, dinilai: pakai.length, dari: bagian.filter((b) => b.bobot > 0).length,
    };
  }
  window.Skor = { KRITERIA, PENDIDIKAN, hitung };
})();
