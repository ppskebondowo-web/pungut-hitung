const CHART_CDN = ["https:/", "cdn.jsdelivr.net", "npm", "chart.js"].join("/");
const SCRIPT_ID = "AKfycbze81XGwSjPh_t9f_XKtmafs1m7Vw7r-0-x_cV--WS4uQ1iHEwnhdPWtmGGxTbxpAUtGA";
const HOST_GAS = "script" + "." + "google" + "." + "com";
const URL_WEB_APP = ["https:/", HOST_GAS, "macros", "s", SCRIPT_ID, "exec"].join("/");

const DATA_CALON = {
  c1: { nama: "ERANI WIDAYANTI, S.Pd.", foto: "calon1.jpg" },
  c2: { nama: "MUTAKIM", foto: "calon2.jpg" },
  c3: { nama: "SUPRIYONO, SE", foto: "calon3.jpg" }
};

let chartObj = null;
let dataSemuaTPS = [];

const chartScript = document.createElement("script");
chartScript.src = CHART_CDN;
document.head.appendChild(chartScript);

function muatData(manual = false) {
  if (manual) document.getElementById("icon-refresh").classList.add("spin");

  const callbackName = "cbPilkades_" + Date.now();
  const script = document.createElement("script");

  const timeout = setTimeout(() => {
    cleanup();
    tampilkanError("Waktu koneksi habis (timeout). Periksa jaringan internet Anda.");
  }, 12000);

  function cleanup() {
    clearTimeout(timeout);
    document.getElementById("icon-refresh").classList.remove("spin");
    delete window[callbackName];
    if (script.parentNode) script.parentNode.removeChild(script);
  }

  window[callbackName] = function(res) {
    cleanup();
    if (res && res.status === "success" && Array.isArray(res.rows)) {
      sembunyikanError();
      prosesDanRender(res.rows);
    } else {
      tampilkanError("Gagal membaca data: " + (res && res.message ? res.message : "Format tidak valid."));
    }
  };

  script.src = URL_WEB_APP + "?prefix=" + callbackName;
  script.onerror = () => {
    cleanup();
    tampilkanError("Gagal terhubung ke server Google Apps Script.");
  };
  document.body.appendChild(script);
}

function buatAvatarCadangan(nama, warna) {
  const inisial = nama.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase();
  const svg = '<svg xmlns="http://w3.org" width="120" height="160">' +
    '<rect width="120" height="160" fill="' + warna + '"/>' +
    '<text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="40" font-weight="bold">' + inisial + '</text>' +
  '</svg>';
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

function formatWaktu(raw) {
  if (raw === "" || raw === null || raw === undefined) return "-";
  const d = new Date(raw);
  if (!isNaN(d.getTime())) {
    return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) + ", " +
           d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB";
  }
  return String(raw);
}

function prosesDanRender(rows) {
  dataSemuaTPS = rows;
  let totDPT = 0, totHadir = 0, totSah = 0, totTidakSah = 0;
  let totC1 = 0, totC2 = 0, totC3 = 0;
  let tpsMasuk = 0;
  let htmlBadgeTPS = "";

  const menangTPS = { c1: [], c2: [], c3: [] };

  rows.forEach((r, idx) => {
    const namaTPS = r[1] ? r[1] : "TPS " + String(idx + 1).padStart(3, "0");
    const dpt = Number(r[4]) || 0;
    const hadir = Number(r[7]) || 0;
    const sah = Number(r[12]) || 0;
    const tidakSah = Number(r[13]) || 0;
    const c1 = Number(r[15]) || 0;
    const c2 = Number(r[16]) || 0;
    const c3 = Number(r[17]) || 0;

    totDPT += dpt;
    totHadir += hadir;
    totSah += sah;
    totTidakSah += tidakSah;
    totC1 += c1;
    totC2 += c2;
    totC3 += c3;

    const sudahInput = (sah > 0 || tidakSah > 0 || c1 > 0 || c2 > 0 || c3 > 0);
    if (sudahInput) {
      tpsMasuk++;
      const maxTPS = Math.max(c1, c2, c3);
      const jumlahPemenangTPS = [c1, c2, c3].filter(v => v === maxTPS).length;
      if (maxTPS > 0 && jumlahPemenangTPS === 1) {
        if (c1 === maxTPS) menangTPS.c1.push(namaTPS);
        else if (c2 === maxTPS) menangTPS.c2.push(namaTPS);
        else if (c3 === maxTPS) menangTPS.c3.push(namaTPS);
      }
    }

    const kelasBtn = sudahInput ? "tps-btn masuk" : "tps-btn";
    const labelStatus = sudahInput ? " (" + sah + " suara)" : " (Belum)";

    htmlBadgeTPS += '<button type="button" class="' + kelasBtn + '" onclick="bukaModalTPS(' + idx + ')">' +
      '<span class="tps-dot"></span>' +
      '<span>' + namaTPS + '<small style="font-weight:500; opacity:0.8;">' + labelStatus + '</small></span>' +
    '</button>';
  });

  document.getElementById("tps-badge-list").innerHTML = htmlBadgeTPS;
  document.getElementById("stat-sah").innerText = totSah.toLocaleString("id-ID");
  document.getElementById("stat-tidaksah").innerText = "Tidak Sah: " + totTidakSah.toLocaleString("id-ID");

  const persenHadir = totDPT > 0 ? ((totHadir / totDPT) * 100).toFixed(1) : 0;
  document.getElementById("stat-partisipasi").innerText = persenHadir + "%";
  document.getElementById("stat-hadir").innerText = totHadir.toLocaleString("id-ID") + " dari " + totDPT.toLocaleString("id-ID") + " DPT";
  document.getElementById("stat-tps").innerText = tpsMasuk + " / " + rows.length;

  const now = new Date();
  document.getElementById("status-update").innerText = "Update: " + now.toLocaleTimeString("id-ID") + " WIB";

  const kandidat = [
    { no: "01", nama: DATA_CALON.c1.nama, foto: DATA_CALON.c1.foto, suara: totC1, warna: "#059669", tpsMenang: menangTPS.c1 },
    { no: "02", nama: DATA_CALON.c2.nama, foto: DATA_CALON.c2.foto, suara: totC2, warna: "#0284c7", tpsMenang: menangTPS.c2 },
    { no: "03", nama: DATA_CALON.c3.nama, foto: DATA_CALON.c3.foto, suara: totC3, warna: "#d97706", tpsMenang: menangTPS.c3 }
  ];

  const maxSuara = Math.max(...kandidat.map(k => k.suara));
  const jumlahTertinggi = kandidat.filter(k => k.suara === maxSuara).length;
  let htmlKartu = "";
  let htmlSebaran = "";

  kandidat.forEach(c => {
    const persen = totSah > 0 ? ((c.suara / totSah) * 100).toFixed(1) : 0;
    const unggul = c.suara > 0 && c.suara === maxSuara && jumlahTertinggi === 1;
    const kelasUnggul = unggul ? "card kandidat-card unggul" : "card kandidat-card";
    const badge = unggul ? '<span class="badge-unggul">Unggul Sementara</span>' : "";
    const fallbackImg = buatAvatarCadangan(c.nama, c.warna);

    htmlKartu += '<div class="' + kelasUnggul + '">' +
      badge +
      '<div class="kandidat-head">' +
        '<div class="avatar-wrap">' +
          '<img src="' + c.foto + '" alt="' + c.nama + '" class="avatar-img" onerror="this.onerror=null;this.src=\'' + fallbackImg + '\'">' +
          '<span class="no-urut-badge" style="background:' + c.warna + '">' + c.no + '</span>' +
        '</div>' +
        '<div>' +
          '<div class="stat-label">Calon Kepala Desa</div>' +
          '<h3 style="font-size:18px; font-weight:800; line-height:1.3; margin-top:2px;">' + c.nama + '</h3>' +
        '</div>' +
      '</div>' +
      '<div>' +
        '<div class="kandidat-score">' +
          '<div>' +
            '<div style="font-size:28px; font-weight:800;">' + c.suara.toLocaleString("id-ID") + '</div>' +
            '<div class="stat-sub">Total Suara Sah</div>' +
          '</div>' +
          '<div style="font-size:22px; font-weight:800; color:' + c.warna + '">' + persen + '%</div>' +
        '</div>' +
        '<div class="progress-bg">' +
          '<div class="progress-fill" style="width:' + persen + '%; background:' + c.warna + '"></div>' +
        '</div>' +
      '</div>' +
    '</div>';

    const daftarTags = c.tpsMenang.length > 0
      ? c.tpsMenang.map(t => '<span class="tps-tag" style="background:' + c.warna + '">' + t + '</span>').join("")
      : '<span class="tps-empty">Belum unggul di TPS manapun</span>';

    htmlSebaran += '<div class="sebaran-box">' +
      '<div class="sebaran-head">' +
        '<span style="font-size:13px; font-weight:700; color:var(--text-main);">' + c.no + '. ' + c.nama + '</span>' +
        '<span style="font-size:13px; font-weight:800; color:' + c.warna + ';">Menang di ' + c.tpsMenang.length + ' TPS</span>' +
      '</div>' +
      '<div class="tps-tags">' + daftarTags + '</div>' +
    '</div>';
  });

  document.getElementById("kandidat-grid").innerHTML = htmlKartu;
  document.getElementById("sebaran-grid").innerHTML = htmlSebaran;
  updateGrafik(kandidat);
}
function buatBarisCalon(nomor, nama, suara, persen, warna) {
  const row = document.createElement("div");
  row.className = "calon-mini-row";
  row.style.borderLeft = "4px solid " + warna;

  const kiri = document.createElement("div");
  kiri.innerHTML = '<strong style="font-size:14px;">' + nomor + '. ' + nama + '</strong>';

  const kanan = document.createElement("div");
  kanan.style.textAlign = "right";
  kanan.innerHTML = '<strong style="font-size:16px; color:' + warna + ';">' + suara.toLocaleString("id-ID") + '</strong> ' +
                    '<small style="color:#64748b;">(' + persen + '%)</small>';

  row.appendChild(kiri);
  row.appendChild(kanan);
  return row;
}

function buatKotakDetail(label, nilai, warnaTeks, warnaBg, warnaBorder) {
  const item = document.createElement("div");
  item.className = "detail-item";
  if (warnaBg) item.style.background = warnaBg;
  if (warnaBorder) item.style.borderColor = warnaBorder;

  const span = document.createElement("span");
  span.textContent = label;

  const strong = document.createElement("strong");
  strong.textContent = nilai.toLocaleString("id-ID");
  if (warnaTeks) strong.style.color = warnaTeks;

  item.appendChild(span);
  item.appendChild(strong);
  return item;
}

function bukaModalTPS(idx) {
  const r = dataSemuaTPS[idx];
  if (!r) return;

  const namaTPS = r[1] ? r[1] : "TPS " + String(idx + 1).padStart(3, "0");
  const dptL = Number(r[2]) || 0;
  const dptP = Number(r[3]) || 0;
  const dptJml = Number(r[4]) || 0;
  const phpL = Number(r[5]) || 0;
  const phpP = Number(r[6]) || 0;
  const phpJml = Number(r[7]) || 0;
  const ssTerima = Number(r[8]) || 0;
  const ssRusak = Number(r[9]) || 0;
  const ssSisa = Number(r[10]) || 0;
  const ssPakai = Number(r[11]) || 0;
  const sah = Number(r[12]) || 0;
  const tidakSah = Number(r[13]) || 0;
  const totalSuara = Number(r[14]) || 0;
  const c1 = Number(r[15]) || 0;
  const c2 = Number(r[16]) || 0;
  const c3 = Number(r[17]) || 0;

  document.getElementById("modal-judul").textContent = "Rincian Data " + namaTPS;
  document.getElementById("modal-waktu").textContent = "Waktu Input: " + formatWaktu(r[18]);

  const persenC1 = sah > 0 ? ((c1 / sah) * 100).toFixed(1) : 0;
  const persenC2 = sah > 0 ? ((c2 / sah) * 100).toFixed(1) : 0;
  const persenC3 = sah > 0 ? ((c3 / sah) * 100).toFixed(1) : 0;

  const box = document.getElementById("modal-konten");
  box.innerHTML = "";

  // 1. Bagian Perolehan Suara Calon
  const secCalon = document.createElement("div");
  const titleCalon = document.createElement("div");
  titleCalon.className = "modal-section-title";
  titleCalon.textContent = "Perolehan Suara Calon";
  secCalon.appendChild(titleCalon);
  secCalon.appendChild(buatBarisCalon("01", DATA_CALON.c1.nama, c1, persenC1, "#059669"));
  secCalon.appendChild(buatBarisCalon("02", DATA_CALON.c2.nama, c2, persenC2, "#0284c7"));
  secCalon.appendChild(buatBarisCalon("03", DATA_CALON.c3.nama, c3, persenC3, "#d97706"));

  // 2. Bagian Data Pemilih
  const secPemilih = document.createElement("div");
  const titlePemilih = document.createElement("div");
  titlePemilih.className = "modal-section-title";
  titlePemilih.textContent = "Data Pemilih (DPT & Pengguna Hak Pilih)";
  const gridPemilih = document.createElement("div");
  gridPemilih.className = "detail-grid";
  gridPemilih.appendChild(buatKotakDetail("DPT Laki-laki", dptL));
  gridPemilih.appendChild(buatKotakDetail("DPT Perempuan", dptP));
  gridPemilih.appendChild(buatKotakDetail("Jumlah DPT", dptJml, null, "#f1f5f9"));
  gridPemilih.appendChild(buatKotakDetail("Pengguna Hak Pilih (L)", phpL));
  gridPemilih.appendChild(buatKotakDetail("Pengguna Hak Pilih (P)", phpP));
  gridPemilih.appendChild(buatKotakDetail("Jumlah Pengguna Hak Pilih", phpJml, null, "#f1f5f9"));
  secPemilih.appendChild(titlePemilih);
  secPemilih.appendChild(gridPemilih);

  // 3. Bagian Surat Suara & Klasifikasi
  const secSurat = document.createElement("div");
  const titleSurat = document.createElement("div");
  titleSurat.className = "modal-section-title";
  titleSurat.textContent = "Penggunaan Surat Suara & Klasifikasi Suara";
  const gridSurat = document.createElement("div");
  gridSurat.className = "detail-grid";
  gridSurat.appendChild(buatKotakDetail("Surat Suara Diterima", ssTerima));
  gridSurat.appendChild(buatKotakDetail("Surat Suara Rusak", ssRusak));
  gridSurat.appendChild(buatKotakDetail("Tidak Terpakai", ssSisa));
  gridSurat.appendChild(buatKotakDetail("Surat Suara Digunakan", ssPakai));
  gridSurat.appendChild(buatKotakDetail("Suara Sah", sah, "#059669", "#ecfdf5", "#a7f3d0"));
  gridSurat.appendChild(buatKotakDetail("Suara Tidak Sah", tidakSah, "#be123c", "#fff1f2", "#fecdd3"));
  gridSurat.appendChild(buatKotakDetail("Suara Sah & Tidak Sah", totalSuara, null, "#f1f5f9"));
  secSurat.appendChild(titleSurat);
  secSurat.appendChild(gridSurat);

  box.appendChild(secCalon);
  box.appendChild(secPemilih);
  box.appendChild(secSurat);
  document.getElementById("modal-tps").classList.add("open");
}

function tutupModal() {
  document.getElementById("modal-tps").classList.remove("open");
}

function tutupModalLuar(e) {
  if (e.target.id === "modal-tps") tutupModal();
}

function updateGrafik(kandidat) {
  if (typeof Chart === "undefined") return;
  const ctx = document.getElementById("chartSuara").getContext("2d");
  const labels = kandidat.map(k => k.no + " - " + k.nama);
  const values = kandidat.map(k => k.suara);
  const colors = kandidat.map(k => k.warna);

  if (chartObj) {
    chartObj.data.labels = labels;
    chartObj.data.datasets[0].data = values;
    chartObj.update();
  } else {
    chartObj = new Chart(ctx, {
      type: "bar",
      data: {
        labels: labels,
        datasets: [{ data: values, backgroundColor: colors, borderRadius: 8, barThickness: 48 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, grid: { color: "#f1f5f9" } },
          x: { grid: { display: false } }
        }
      }
    });
  }
}

function tampilkanError(pesan) {
  const box = document.getElementById("alert-box");
  box.innerText = pesan;
  box.style.display = "block";
  document.getElementById("status-update").innerText = "Terputus";
}

function sembunyikanError() {
  document.getElementById("alert-box").style.display = "none";
}

window.onload = () => {
  muatData();
  setInterval(() => muatData(), 15000);
};
// =========================================================================
// DAFTAR PUTAR MUSIK (SESUAIKAN JUDUL & NAMA FILE MP3 DI GITHUB ANDA)
// =========================================================================
const BASE_AUDIO_URL = ["https:/", "ppskebondowo-web.github.io", "pungut-hitung"].join("/") + "/";

const DAFTAR_LAGU = [
  { judul: "1. Aku, Kamu dan Samudra", file: "Aku_Kamu_dan_Samudra.mp3" },
  { judul: "2. Aku Lupa Aku Luka", file: "Aku_Lupa_Aku_Luka.mp3" },
  { judul: "3. Jadilah Legenda", file: "Jadilah_Legenda.mp3" },
  { judul: "4. Kenyataan Dalam Dunia Fantasi", file: "Kenyataan_Dalam_Dunia_Fantasi.mp3" },
  { judul: "5. Kesepian Kita", file: "Kesepian_Kita.mp3" },
  { judul: "6. Sunset Di Tanah Anarki", file: "Sunset_Di_Tanah_Anarki.mp3" },
  { judul: "7. Berita Cuaca", file: "Berita_Cuaca.mp3" }
];

let indexLaguAktif = 0;

function inisialisasiPlaylist() {
  const select = document.getElementById("playlist-select");
  const audio = document.getElementById("bg-music");
  if (!select || !audio || DAFTAR_LAGU.length === 0) return;

  select.innerHTML = "";
  DAFTAR_LAGU.forEach((lagu, idx) => {
    const opt = document.createElement("option");
    opt.value = idx;
    opt.textContent = lagu.judul;
    select.appendChild(opt);
  });

  audio.src = BASE_AUDIO_URL + DAFTAR_LAGU[0].file;
  audio.volume = 0.6;

  audio.addEventListener("ended", () => {
    laguBerikutnya();
  });
}

function toggleMusik() {
  const audio = document.getElementById("bg-music");
  const box = document.querySelector(".music-player-box");
  const ikon = document.getElementById("icon-musik");
  if (!audio) return;

  if (audio.paused) {
    if (!audio.src || !audio.src.includes(".mp3")) {
      audio.src = BASE_AUDIO_URL + DAFTAR_LAGU[indexLaguAktif].file;
    }
    audio.play().then(() => {
      box.classList.add("playing");
      ikon.textContent = "⏸️";
    }).catch(err => {
      alert("Browser tidak dapat memutar file: " + DAFTAR_LAGU[indexLaguAktif].file + "\n\nPenyebab: " + err.message);
    });
  } else {
    audio.pause();
    box.classList.remove("playing");
    ikon.textContent = "▶️";
  }
}

function pilihLagu(idx) {
  const audio = document.getElementById("bg-music");
  const box = document.querySelector(".music-player-box");
  const ikon = document.getElementById("icon-musik");
  indexLaguAktif = Number(idx);

  audio.src = BASE_AUDIO_URL + DAFTAR_LAGU[indexLaguAktif].file;
  audio.load();
  audio.play().then(() => {
    box.classList.add("playing");
    ikon.textContent = "⏸️";
  }).catch(err => {
    box.classList.remove("playing");
    ikon.textContent = "▶️";
    alert("Gagal memutar: " + DAFTAR_LAGU[indexLaguAktif].file + "\n\nDetail: " + err.message);
  });
}

function laguBerikutnya() {
  const nextIdx = (indexLaguAktif + 1) % DAFTAR_LAGU.length;
  document.getElementById("playlist-select").value = nextIdx;
  pilihLagu(nextIdx);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", inisialisasiPlaylist);
} else {
  inisialisasiPlaylist();
}


// Jalankan inisialisasi playlist saat halaman dibuka
document.addEventListener("DOMContentLoaded", inisialisasiPlaylist);
