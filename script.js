/* ============================================================
   AquaSense – script.js
   Bagian:
   1. Konfigurasi  (menu, profil peran, judul halaman)
   2. Data tiruan  (sensor, batas, riwayat grafik, notifikasi, log)
   3. Fungsi bantu & perhitungan
   4. Komponen kecil (potongan HTML yang dipakai berulang)
   5. Halaman (PAGES)
   6. Grafik (Chart.js)
   7. Aksi (toast, tambah sensor, simpan pengaturan, ekspor CSV)
   8. Render & navigasi
============================================================ */

/* ---------- 1. KONFIGURASI ---------- */
const MENU = {
  user: [
    { id: "dashboard", label: "Dashboard", icon: "bi-display" },
    { id: "notifikasi", label: "Notifikasi", icon: "bi-bell-fill" },
  ],
  admin: [
    { id: "dashboard", label: "Dashboard", icon: "bi-display" },
    { id: "sensor", label: "Sensor & Perangkat", icon: "bi-broadcast" },
    { id: "laporan", label: "Laporan Data", icon: "bi-bar-chart-fill" },
    { id: "notifikasi", label: "Notifikasi", icon: "bi-bell-fill" },
    { id: "pengaturan", label: "Pengaturan", icon: "bi-gear-fill" },
  ],
};

const PROFIL = {
  user: { nama: "Rizky Pratama", inisial: "RP", peran: "Pengguna Umum" },
  admin: { nama: "Admin Sistem", inisial: "AD", peran: "Administrator" },
};

const JUDUL = {
  user: {
    dashboard: ["Dashboard Kualitas Air", "Pantau kondisi air secara real-time dari lokasi Anda."],
    notifikasi: ["Notifikasi & Peringatan", "Riwayat aktivitas dan anomali sistem."],
  },
  admin: {
    dashboard: ["Dashboard Kontrol", "Pantau infrastruktur dan kelola sistem AquaSense."],
    sensor: ["Sensor & Perangkat", "Kelola dan pantau semua node perangkat."],
    laporan: ["Laporan Data", "Data historis dari seluruh node aktif."],
    notifikasi: ["Notifikasi & Peringatan", "Riwayat aktivitas dan anomali sistem."],
    pengaturan: ["Pengaturan Sistem", "Atur ambang batas kualitas air."],
  },
};

/* ---------- 2. DATA TIRUAN ---------- */

// Ambang batas. Dipakai untuk MENENTUKAN status sensor dan diubah lewat halaman Pengaturan.
const batas = { phMin: 6.5, phMax: 8.5, tuMax: 5.0, suMin: 20, suMax: 30 };

// ph = tingkat keasaman · tu = kekeruhan (NTU) · su = suhu (°C)
// Perhatikan: tidak ada kolom "status". Status DIHITUNG dari angka + batas.
const sensors = [
  { id: "AQ-NODE-001", nama: "Bendungan Utara",   lokasi: "Kab. Bandung", online: true,  ph: 7.2,  tu: 3.4,  su: 27.6, terakhir: "1 mnt lalu" },
  { id: "AQ-NODE-002", nama: "Sungai Jagir",      lokasi: "Kec. Jagir",   online: true,  ph: 5.8,  tu: 4.1,  su: 28.3, terakhir: "2 mnt lalu" },
  { id: "AQ-NODE-003", nama: "Sungai Citarum",    lokasi: "Karawang",     online: true,  ph: 5.9,  tu: 4.2,  su: 29.0, terakhir: "3 mnt lalu" },
  { id: "AQ-NODE-004", nama: "Waduk Jatiluhur",   lokasi: "Purwakarta",   online: true,  ph: 7.0,  tu: 5.0,  su: 26.8, terakhir: "2 mnt lalu" },
  { id: "AQ-NODE-005", nama: "Bendungan Selatan", lokasi: "Kab. Bandung", online: false, ph: null, tu: null, su: null, terakhir: "2 jam lalu" },
  { id: "AQ-NODE-006", nama: "Kali Surabaya",     lokasi: "Wonokromo",    online: true,  ph: 7.4,  tu: 3.9,  su: 28.1, terakhir: "1 mnt lalu" },
  { id: "AQ-NODE-007", nama: "Sungai Brantas",    lokasi: "Mojokerto",    online: true,  ph: 7.6,  tu: 4.4,  su: 27.2, terakhir: "4 mnt lalu" },
  { id: "AQ-NODE-008", nama: "Waduk Karangkates", lokasi: "Malang",       online: false, ph: null, tu: null, su: null, terakhir: "5 jam lalu" },
];

// jenis: "ok" (hijau) | "warn" (oranye) | "err" (merah) · baru: true = belum dibaca
const notifikasi = [
  { jenis: "warn", judul: "Kekeruhan mendekati ambang batas", detail: "Waduk Jatiluhur · 5.0 NTU",       waktu: "10 menit lalu", baru: true },
  { jenis: "err",  judul: "pH air di bawah batas aman",       detail: "Sungai Citarum · pH 5.9",         waktu: "42 menit lalu", baru: true },
  { jenis: "err",  judul: "pH air di bawah batas aman",       detail: "Sungai Jagir · pH 5.8",           waktu: "2 jam lalu",    baru: true },
  { jenis: "ok",   judul: "Sensor kembali online",            detail: "Kali Surabaya · Koneksi pulih",   waktu: "3 jam lalu" },
  { jenis: "warn", judul: "Suhu air meningkat",               detail: "Sungai Citarum · 29.0°C",         waktu: "Kemarin, 18:30" },
  { jenis: "ok",   judul: "Kalibrasi sensor berhasil",        detail: "Bendungan Utara · Semua parameter", waktu: "Kemarin, 09:12" },
];

const penerima = [
  { i: "A",  n: "admin@aquasense.id",            d: "Email · Semua peringatan" },
  { i: "T",  n: "teknisi.lapangan@aquasense.id", d: "Email · Semua peringatan" },
  { i: "WA", n: "+62 812 8890 1200",             d: "WhatsApp · Semua peringatan" },
];

// DATA GRAFIK: tiap rentang punya label sumbu-X dan tiga deret angka.
// Panjang label HARUS sama dengan panjang tiap deret (di sini semuanya 7 titik).
// Titik terakhir sengaja sama dengan pembacaan sensor sekarang (7.2 / 3.4 / 27.6).
const labelGrafik = {
  24: ["00:00", "04:00", "08:00", "12:00", "16:00", "20:00", "Sekarang"],
  7:  ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"],
  30: ["1", "5", "10", "15", "20", "25", "30"],
};

const riwayat = {
  24: {
    ph: [6.9, 7.0, 7.1, 7.4, 7.3, 7.0, 7.2],
    tu: [3.1, 2.9, 3.6, 4.2, 3.9, 3.3, 3.4],
    su: [26.2, 25.8, 26.5, 28.4, 29.1, 28.0, 27.6],
  },
  7: {
    ph: [6.8, 7.1, 6.9, 7.3, 7.0, 7.2, 7.2],
    tu: [3.1, 3.5, 3.9, 3.3, 3.6, 3.2, 3.4],
    su: [26.5, 27.0, 27.4, 27.1, 27.8, 27.5, 27.6],
  },
  30: {
    ph: [7.0, 7.1, 6.9, 7.2, 7.0, 7.3, 7.2],
    tu: [3.0, 3.4, 3.8, 3.2, 3.9, 3.5, 3.4],
    su: [26.0, 26.8, 27.2, 27.0, 27.5, 27.3, 27.6],
  },
};

const subGrafik = {
  24: "Perubahan parameter dalam 24 jam terakhir",
  7: "Perubahan parameter dalam 7 hari terakhir",
  30: "Perubahan parameter dalam 30 hari terakhir",
};

// Log pembacaan: [menit lalu, indeks sensor, pH, kekeruhan, suhu]
const logMentah = [
  [2,  0, 7.2, 3.4, 27.6],
  [7,  1, 5.8, 4.1, 28.3],
  [12, 2, 5.9, 4.2, 29.0],
  [17, 3, 7.0, 5.0, 26.8],
  [22, 5, 7.4, 3.9, 28.1],
  [27, 6, 7.6, 4.4, 27.2],
  [32, 0, 7.1, 3.3, 27.4],
  [37, 1, 5.9, 4.0, 28.0],
  [42, 2, 6.0, 4.3, 28.8],
  [47, 3, 7.1, 4.8, 26.7],
];

const LABEL_STATUS = { on: "Online", warn: "Peringatan", off: "Offline" };

/* ---------- 3. FUNGSI BANTU & PERHITUNGAN ---------- */
const $ = (s) => document.querySelector(s);
const f1 = (v) => Number(v).toFixed(1);
const rata = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;

// Mengamankan teks buatan pengguna sebelum dimasukkan ke innerHTML
const esc = (t) =>
  String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Satu-satunya tempat yang menentukan status sensor.
function hitungStatus(s) {
  if (!s.online) return "off";
  const diLuar =
    s.ph < batas.phMin || s.ph > batas.phMax ||
    s.tu > batas.tuMax ||
    s.su < batas.suMin || s.su > batas.suMax;
  return diLuar ? "warn" : "on";
}

// Skor 0–100 (rumus sederhana untuk demo): makin jauh dari kondisi ideal, makin kecil.
function hitungSkor(s) {
  if (!s.online) return 0;
  const skor = 100 - Math.abs(s.ph - 7) * 6 - s.tu * 2 - Math.abs(s.su - 27);
  return Math.max(0, Math.round(skor));
}

// Ringkasan angka untuk dashboard admin
function ringkasan() {
  const total = sensors.length;
  const on = sensors.filter((s) => hitungStatus(s) === "on").length;
  const warn = sensors.filter((s) => hitungStatus(s) === "warn").length;
  const off = sensors.filter((s) => hitungStatus(s) === "off").length;
  const aktif = on + warn;
  const persen = total ? Math.round((aktif / total) * 100) : 0;
  const lokasi = new Set(sensors.map((s) => s.lokasi)).size;
  return { total, on, warn, off, aktif, persen, lokasi };
}

// Teks tren: membandingkan nilai sekarang dengan rata-rata 7 hari
function teksTren(nilai, deret) {
  const r = rata(deret);
  const p = ((nilai - r) / r) * 100;
  return `${p >= 0 ? "↗" : "↘"} ${Math.abs(p).toFixed(1)}% dari rata-rata`;
}

function formatWaktu(menitLalu) {
  const d = new Date(Date.now() - menitLalu * 60000);
  const tz = "Asia/Jakarta";   // kunci ke WIB agar label "WIB" selalu benar
  const tgl = d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: tz });
  const jam = d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz }).replace(".", ":");
  return { tgl, jam: jam + " WIB" };
}

const logs = logMentah.map(([menit, idx, ph, tu, su]) => ({
  ...formatWaktu(menit),
  sensor: sensors[idx],
  ph, tu, su,
}));

/* ---------- 4. KOMPONEN KECIL ---------- */
const badge = (s) => `<span class="lencana ${s}">${LABEL_STATUS[s]}</span>`;

const IKON_NOTIF = {
  warn: ["o", "bi-exclamation-triangle-fill"],
  err:  ["r", "bi-exclamation-triangle-fill"],
  ok:   ["g", "bi-check-circle-fill"],
};

const htmlNotif = (daftar) =>
  daftar.map((n) => `
    <div class="nt${n.baru ? " unread" : ""}">
      <div class="ic ${IKON_NOTIF[n.jenis][0]}"><i class="bi ${IKON_NOTIF[n.jenis][1]}"></i></div>
      <div class="t"><b>${n.judul}</b><small>${n.detail}</small></div>
      <time>${n.waktu}</time>
    </div>`).join("");

// Cincin/donat dari SVG. Panjang busur = keliling lingkaran × persen.
const cincin = (persen, warna, jalur, ukuran, tebal) => {
  const r = (ukuran - tebal) / 2;
  const keliling = 2 * Math.PI * r;
  const c = ukuran / 2;
  return `<svg width="${ukuran}" height="${ukuran}">
    <circle cx="${c}" cy="${c}" r="${r}" fill="none" style="stroke:${jalur}" stroke-width="${tebal}"/>
    <circle cx="${c}" cy="${c}" r="${r}" fill="none" style="stroke:${warna}" stroke-width="${tebal}"
            stroke-linecap="round" stroke-dasharray="${(keliling * persen) / 100} ${keliling}"/>
  </svg>`;
};

const kartuStat = (ikon, warna, judul, nilai, satuan, ketHtml) => `
  <div class="kartu stat">
    <div class="ic ${warna}"><i class="bi ${ikon}"></i></div>
    <div>
      <small>${judul}</small>
      <b>${nilai} <i>${satuan}</i></b>
      ${ketHtml}
    </div>
  </div>`;

const kartuGrafik = () => `
  <div class="kartu pad">
    <div class="hd">
      <div>
        <h3>Tren Kualitas Air</h3>
        <div class="sub" id="sub-grafik"></div>
      </div>
      <div class="tabs" id="tabs">
        <button data-r="24">24 Jam</button>
        <button data-r="7">7 Hari</button>
        <button data-r="30">30 Hari</button>
      </div>
    </div>
    <div class="chartbox"><canvas id="grafik"></canvas></div>
  </div>`;

// --- Tabel sensor (dengan pencarian + filter status) ---
let cariSensor = "";
let filterStatus = "all";

const nilaiAtau = (v, fmt) => (v == null ? "—" : fmt(v));

function barisSensor() {
  const q = cariSensor.toLowerCase();
  const baris = sensors
    .filter((s) =>
      (filterStatus === "all" || hitungStatus(s) === filterStatus) &&
      (s.nama + s.lokasi + s.id).toLowerCase().includes(q))
    .map((s) => `
      <tr>
        <td><b>${esc(s.nama)}</b><small>${esc(s.id)}</small></td>
        <td>${esc(s.lokasi)}</td>
        <td>${badge(hitungStatus(s))}</td>
        <td>${nilaiAtau(s.ph, f1)}</td>
        <td>${nilaiAtau(s.tu, (v) => f1(v) + " NTU")}</td>
        <td>${nilaiAtau(s.su, (v) => f1(v) + " °C")}</td>
        <td>${esc(s.terakhir)}</td>
      </tr>`)
    .join("");
  return baris || `<tr><td colspan="7" class="kosong">Tidak ada data yang cocok</td></tr>`;
}

const tabelSensor = (judul, denganTombol) => `
  <div class="kartu">
    <div class="pad pb0">
      <div class="hd">
        <div>
          <h3>${judul}</h3>
          <div class="sub">Kelola dan pantau semua node perangkat</div>
        </div>
        ${denganTombol ? `<button class="tombol" onclick="dialogTambah.showModal()"><i class="bi bi-plus-lg"></i> Tambah Sensor</button>` : ""}
      </div>
      <div class="tools">
        <input class="in s" placeholder="Cari sensor atau lokasi..." value="${esc(cariSensor)}"
               oninput="cariSensor = this.value; $('#tb').innerHTML = barisSensor()">
        <select class="in" onchange="filterStatus = this.value; $('#tb').innerHTML = barisSensor()">
          ${[["all", "Semua Status"], ["on", "Online"], ["warn", "Peringatan"], ["off", "Offline"]]
            .map(([v, l]) => `<option value="${v}"${v === filterStatus ? " selected" : ""}>${l}</option>`).join("")}
        </select>
      </div>
    </div>
    <div class="wrap">
      <table class="tabel">
        <thead><tr><th>NAMA SENSOR</th><th>LOKASI</th><th>STATUS</th><th>PH</th><th>KEKERUHAN</th><th>SUHU</th><th>TERAKHIR AKTIF</th></tr></thead>
        <tbody id="tb">${barisSensor()}</tbody>
      </table>
    </div>
  </div>`;

// --- Tabel log (halaman Laporan) ---
let cariLog = "";

function barisLog() {
  const q = cariLog.toLowerCase();
  const baris = logs
    .filter((l) => (l.sensor.nama + l.sensor.lokasi).toLowerCase().includes(q))
    .map((l) => `
      <tr>
        <td><b>${l.tgl}</b><small>${l.jam}</small></td>
        <td><b>${esc(l.sensor.nama)}</b><small>${esc(l.sensor.lokasi)}</small></td>
        <td>${badge(hitungStatus({ online: true, ph: l.ph, tu: l.tu, su: l.su }))}</td>
        <td>${f1(l.ph)}</td>
        <td>${f1(l.tu)} NTU</td>
        <td>${f1(l.su)} °C</td>
      </tr>`)
    .join("");
  return baris || `<tr><td colspan="6" class="kosong">Tidak ada data yang cocok</td></tr>`;
}

const htmlPenerima = () =>
  penerima.map((r) => `
    <div class="rc">
      <div class="av">${esc(r.i)}</div>
      <div class="t"><b>${esc(r.n)}</b><small>${esc(r.d)}</small></div>
      <input type="checkbox" checked>
    </div>`).join("");

const halamanNotifikasi = () => `
  <div class="kartu pad" style="max-width:760px">
    <h3>Riwayat Notifikasi</h3>
    <div class="sub">Semua aktivitas dan anomali sistem</div>
    ${htmlNotif(notifikasi)}
  </div>`;

/* ---------- 5. HALAMAN ---------- */
const WARNA_CINCIN = { on: "#6ff0bd", warn: "#ffd37a", off: "#cfd8e3" };
const TEKS_HERO = { on: "Normal", warn: "Perlu Perhatian", off: "Tidak Terpantau" };

const PAGES = {
  "user.dashboard": () => {
    const s = sensors[0];                 // sensor terdekat dengan lokasi pengguna
    const st = hitungStatus(s);
    const skor = hitungSkor(s);
    const r = riwayat[7];
    const aman = st === "on";
    return `
      <div class="hero">
        <div>
          <small>KONDISI AIR SAAT INI · ${esc(s.nama).toUpperCase()}</small>
          <h2>Kualitas air dalam kondisi <span class="${aman ? "" : "waspada"}">${TEKS_HERO[st]}</span></h2>
          <p>${aman
            ? "Seluruh parameter berada dalam batas aman. Data diperbarui secara otomatis setiap 5 menit."
            : "Ada parameter di luar batas aman. Periksa halaman Notifikasi untuk detailnya."}</p>
        </div>
        <div class="ring">
          ${cincin(skor, WARNA_CINCIN[st], "rgba(255,255,255,.25)", 96, 7)}
          <div><b>${skor}</b><small>Skor Kualitas</small></div>
        </div>
      </div>

      <div class="stats">
        ${kartuStat("bi-droplet-half", "b", "pH Air", f1(s.ph), "pH", `<em>${teksTren(s.ph, r.ph)}</em>`)}
        ${kartuStat("bi-water", "c", "Kekeruhan", f1(s.tu), "NTU", `<em>${teksTren(s.tu, r.tu)}</em>`)}
        ${kartuStat("bi-thermometer-half", "o", "Suhu Air", f1(s.su), "°C", `<em>${teksTren(s.su, r.su)}</em>`)}
        <div class="kartu stat">
          <div class="ic ${aman ? "g" : "o"}"><i class="bi ${aman ? "bi-check-circle-fill" : "bi-exclamation-triangle-fill"}"></i></div>
          <div>
            <small>Status Keseluruhan</small>
            <b style="color:${aman ? "var(--green)" : "var(--orange)"};font-size:20px">${TEKS_HERO[st]}</b>
            <em class="${aman ? "" : "naik"}"><span class="dot ${aman ? "" : "warn"}"></span>${aman ? "Semua parameter aman" : "Ada parameter di luar batas"}</em>
          </div>
        </div>
      </div>

      <div class="dua">
        ${kartuGrafik()}
        <div class="kartu pad">
          <div class="hd">
            <div>
              <h3>Peringatan Terbaru</h3>
              <div class="sub">Anomali dan status sensor terkini</div>
            </div>
            <a class="link" href="#notifikasi">Lihat semua →</a>
          </div>
          ${htmlNotif(notifikasi.slice(0, 3))}
        </div>
      </div>`;
  },

  "admin.dashboard": () => {
    const h = ringkasan();
    return `
      <div class="stats">
        ${kartuStat("bi-broadcast", "b", "Total Perangkat", h.total, "unit", `<em class="muted">di ${h.lokasi} lokasi</em>`)}
        ${kartuStat("bi-check-circle-fill", "g", "Perangkat Online", h.aktif, "unit", `<em>${h.persen}% perangkat aktif</em>`)}
        ${kartuStat("bi-x-circle-fill", "r", "Perangkat Offline", h.off, "unit", `<em class="muted">Perlu pemeriksaan</em>`)}
        ${kartuStat("bi-exclamation-triangle-fill", "o", "Peringatan Aktif", h.warn, "unit", `<em class="naik">Parameter di luar batas</em>`)}
      </div>

      <div class="dua balik">
        <div class="kartu pad">
          <div class="hd">
            <div>
              <h3>Status Konektivitas</h3>
              <div class="sub">Kondisi perangkat di lapangan</div>
            </div>
            <button class="rf" onclick="sinkron()" aria-label="Sinkronkan data"><i class="bi bi-arrow-repeat"></i></button>
          </div>
          <div class="donutw">
            <div class="donut">
              ${cincin(h.persen, "#16a979", "var(--soft)", 140, 14)}
              <div><b>${h.persen}%</b><small>Online</small></div>
            </div>
            <div class="leg">
              <div><span class="dot"></span>Online<b>${h.on}</b></div>
              <div><span class="dot warn"></span>Peringatan<b>${h.warn}</b></div>
              <div><span class="dot off"></span>Offline<b>${h.off}</b></div>
            </div>
          </div>
        </div>
        ${kartuGrafik()}
      </div>

      ${tabelSensor("Daftar Sensor", true)}`;
  },

  "admin.sensor": () => tabelSensor("Daftar Sensor", true),

  "admin.laporan": () => `
    <div class="kartu">
      <div class="pad pb0">
        <h3>Log Pembacaan Sensor</h3>
        <div class="sub">Data historis dari seluruh node aktif</div>
        <div class="tools">
          <input class="in s" placeholder="Cari sensor atau lokasi..." value="${esc(cariLog)}"
                 oninput="cariLog = this.value; $('#lb').innerHTML = barisLog()">
          <span class="in"><i class="bi bi-calendar3"></i> ${formatWaktu(0).tgl}</span>
          <button class="tombol" onclick="eksporCSV()"><i class="bi bi-download"></i> Ekspor Data</button>
        </div>
      </div>
      <div class="wrap">
        <table class="tabel">
          <thead><tr><th>WAKTU</th><th>SENSOR</th><th>STATUS</th><th>PH</th><th>KEKERUHAN</th><th>SUHU</th></tr></thead>
          <tbody id="lb">${barisLog()}</tbody>
        </table>
      </div>
    </div>`,

  "admin.pengaturan": () => `
    <div class="dua pengaturan">
      <div class="kartu">
        <div class="pad" style="padding-bottom:14px">
          <h3>Ambang Batas Kualitas Air</h3>
          <div class="sub" style="margin-bottom:0">Atur batas toleransi untuk memicu peringatan otomatis</div>
        </div>

        <div class="set">
          <div class="ic b"><i class="bi bi-droplet-half"></i></div>
          <div class="t"><b>pH Air</b><small>Rentang tingkat keasaman yang aman</small></div>
          <div><label for="phmin">Batas minimum</label><input class="in" id="phmin" type="number" step="0.1" value="${batas.phMin}"></div>
          <small>hingga</small>
          <div><label for="phmax">Batas maksimum</label><input class="in" id="phmax" type="number" step="0.1" value="${batas.phMax}"></div>
        </div>

        <div class="set">
          <div class="ic c"><i class="bi bi-water"></i></div>
          <div class="t"><b>Kekeruhan</b><small>Batas maksimum partikel dalam air</small></div>
          <div><label for="tumax">Maksimum (NTU)</label><input class="in" id="tumax" type="number" step="0.1" value="${batas.tuMax}"></div>
        </div>

        <div class="set">
          <div class="ic o"><i class="bi bi-thermometer-half"></i></div>
          <div class="t"><b>Suhu Air</b><small>Rentang suhu operasional normal</small></div>
          <div><label for="tmin">Minimum (°C)</label><input class="in" id="tmin" type="number" step="0.5" value="${batas.suMin}"></div>
          <small>hingga</small>
          <div><label for="tmax">Maksimum (°C)</label><input class="in" id="tmax" type="number" step="0.5" value="${batas.suMax}"></div>
        </div>

        <div class="err" id="err"></div>
        <div class="foot"><button class="tombol" onclick="simpanPengaturan()">Simpan Perubahan</button></div>
      </div>

      <div class="kartu pad">
        <h3>Penerima Notifikasi</h3>
        <div class="sub">Kontak yang menerima peringatan darurat</div>
        <div id="rcs">${htmlPenerima()}</div>
        <button class="add" onclick="tambahPenerima()"><i class="bi bi-plus-lg"></i> Tambah Penerima</button>
      </div>
    </div>`,

  "user.notifikasi": halamanNotifikasi,
  "admin.notifikasi": halamanNotifikasi,
};

/* ---------- 6. GRAFIK (Chart.js) ---------- */
let grafik = null;     // menyimpan objek Chart yang sedang tampil
let rentang = "24";    // "24" | "7" | "30"

function gambarGrafik() {
  const kanvas = $("#grafik");
  if (!kanvas) return;                       // halaman ini tidak punya grafik

  if (typeof Chart === "undefined") {        // CDN gagal dimuat (mis. tidak ada internet)
    kanvas.parentElement.innerHTML = '<p class="kosong">Grafik tidak bisa ditampilkan: Chart.js gagal dimuat.</p>';
    return;
  }

  // Hapus grafik lama dulu. render() menulis ulang HTML sehingga kanvasnya baru,
  // sedangkan objek Chart lama masih menempel di kanvas yang sudah hilang.
  if (grafik) grafik.destroy();

  // Ambil warna dari variabel CSS supaya ikut mode terang/gelap
  const gaya = getComputedStyle(document.documentElement);
  const warnaGrid = gaya.getPropertyValue("--border").trim();
  const warnaTeks = gaya.getPropertyValue("--muted").trim();
  const d = riwayat[rentang];

  // Pembuat "resep" satu garis
  const garis = (label, data, warna, sumbu, isi) => ({
    label,
    data,
    borderColor: warna,
    backgroundColor: warna + "22",           // warna sama + transparansi untuk area isian
    yAxisID: sumbu,
    tension: 0.4,                            // 0 = patah-patah, 0.4 = melengkung halus
    fill: !!isi,
    pointRadius: 0,
    pointHoverRadius: 5,
    borderWidth: 2,
  });

  grafik = new Chart(kanvas, {
    type: "line",
    data: {
      labels: labelGrafik[rentang],
      datasets: [
        garis("pH Air", d.ph, "#1a7fd4", "y", true),
        garis("Kekeruhan (NTU)", d.tu, "#14b8b0", "y"),
        garis("Suhu (°C)", d.su, "#f5a524", "y1"),     // pakai sumbu kanan
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,            // ikuti tinggi .chartbox
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          position: "top",
          align: "start",
          labels: { usePointStyle: true, pointStyle: "rect", boxWidth: 7, font: { size: 10 }, color: warnaTeks },
        },
      },
      scales: {
        // Sumbu kiri untuk pH dan kekeruhan (skala sama-sama kecil)
        y: {
          min: 0, max: 10, position: "left",
          ticks: { stepSize: 2, font: { size: 10 }, color: warnaTeks },
          grid: { color: warnaGrid },
        },
        // Sumbu kanan khusus suhu (skalanya jauh berbeda: 20–35)
        y1: {
          min: 20, max: 35, position: "right",
          ticks: { stepSize: 5, font: { size: 10 }, color: warnaTeks },
          grid: { drawOnChartArea: false },
        },
        x: { ticks: { font: { size: 10 }, color: warnaTeks }, grid: { display: false } },
      },
    },
  });

  $("#sub-grafik").textContent = subGrafik[rentang];

  // Tab 24 Jam / 7 Hari / 30 Hari
  document.querySelectorAll("#tabs button").forEach((b) => {
    b.classList.toggle("active", b.dataset.r === rentang);
    b.onclick = () => {
      rentang = b.dataset.r;
      gambarGrafik();
    };
  });
}

// Gambar ulang kalau pengguna mengganti mode terang/gelap di perangkatnya
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", gambarGrafik);

/* ---------- 7. AKSI ---------- */
const dialogTambah = $("#dialog-tambah");

function toast(pesan) {
  const t = $("#toast");
  t.textContent = pesan;
  t.classList.add("show");
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("show"), 2200);
}

// Penanda "terakhir diperbarui"
let sinkronTerakhir = Date.now();

function perbaruiSinkron() {
  const menit = Math.floor((Date.now() - sinkronTerakhir) / 60000);
  $("#live").textContent = menit < 1 ? "baru saja diperbarui" : `diperbarui ${menit} mnt lalu`;
  $("#sinkron-side").textContent = menit < 1 ? "Terakhir sinkron baru saja" : `Terakhir sinkron ${menit} mnt lalu`;
}

function sinkron() {
  sinkronTerakhir = Date.now();
  perbaruiSinkron();
  toast("Data disinkronkan");
}

setInterval(perbaruiSinkron, 15000);

function tambahSensor() {
  const nama = $("#d-nama").value.trim();
  const lokasi = $("#d-lokasi").value.trim();
  if (!nama || !lokasi) {
    toast("Nama dan lokasi wajib diisi");
    return;
  }
  sensors.push({
    id: "AQ-NODE-" + String(sensors.length + 1).padStart(3, "0"),
    nama, lokasi,
    online: true,
    ph: 7.0, tu: 3.0, su: 27.0,              // nilai awal sebelum ada pembacaan nyata
    terakhir: "baru saja",
  });
  $("#d-nama").value = "";
  $("#d-lokasi").value = "";
  dialogTambah.close();
  render(true);                              // gambar ulang agar angka ringkasan ikut berubah
  toast("Sensor ditambahkan");
}

function simpanPengaturan() {
  const ambil = (id) => parseFloat($("#" + id).value);
  const [phMin, phMax, tuMax, suMin, suMax] = ["phmin", "phmax", "tumax", "tmin", "tmax"].map(ambil);

  let pesan = "";
  if ([phMin, phMax, tuMax, suMin, suMax].some(isNaN)) pesan = "Semua kolom harus berisi angka.";
  else if (phMin >= phMax) pesan = "Batas minimum pH harus lebih kecil dari maksimum.";
  else if (suMin >= suMax) pesan = "Suhu minimum harus lebih kecil dari maksimum.";
  else if (tuMax <= 0) pesan = "Batas kekeruhan harus lebih dari 0.";

  $("#err").textContent = pesan;
  if (pesan) return;

  Object.assign(batas, { phMin, phMax, tuMax, suMin, suMax });
  toast("Pengaturan berhasil disimpan");
  render(true);
}

function tambahPenerima() {
  const v = prompt("Masukkan email atau nomor WhatsApp:");
  if (!v || !v.trim()) return;
  const teks = v.trim();
  const wa = /^\+?\d[\d\s]+$/.test(teks);
  penerima.push({
    i: wa ? "WA" : teks[0].toUpperCase(),
    n: teks,
    d: (wa ? "WhatsApp" : "Email") + " · Semua peringatan",
  });
  $("#rcs").innerHTML = htmlPenerima();
}

function eksporCSV() {
  const sel = (v) => '"' + String(v).replace(/"/g, '""') + '"';
  const baris = [
    ["Waktu", "Sensor", "Lokasi", "Status", "pH", "Kekeruhan (NTU)", "Suhu (°C)"],
    ...logs.map((l) => [
      `${l.tgl} ${l.jam}`,
      l.sensor.nama,
      l.sensor.lokasi,
      LABEL_STATUS[hitungStatus({ online: true, ph: l.ph, tu: l.tu, su: l.su })],
      f1(l.ph), f1(l.tu), f1(l.su),
    ]),
  ];
  const isi = "\ufeff" + baris.map((b) => b.map(sel).join(",")).join("\n");   // \ufeff = agar Excel membaca UTF-8
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([isi], { type: "text/csv;charset=utf-8" }));
  a.download = "log-sensor.csv";
  a.click();
  toast("Mengekspor data…");
}

/* ---------- 8. RENDER & NAVIGASI ---------- */
let role = "user";
let page = "dashboard";

const menuEl = $("#menu");
const contentEl = $("#content");

function render(jagaScroll = false) {
  // Pengaman: kalau peran ini tidak punya halaman tsb, kembali ke dashboard
  if (!PAGES[role + "." + page]) page = "dashboard";

  const jumlahBaru = notifikasi.filter((n) => n.baru).length;

  // a. Tandai tombol peran yang aktif
  document.querySelectorAll(".role button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.role === role);
  });

  // b. Gambar menu sesuai peran
  menuEl.innerHTML = MENU[role].map((m) => `
    <li class="mb-1">
      <a href="#${m.id}" class="nav-link ${m.id === page ? "active" : ""}">
        <i class="bi ${m.icon} me-2"></i>${m.label}
        ${m.id === "notifikasi" && jumlahBaru ? `<span class="n">${jumlahBaru}</span>` : ""}
      </a>
    </li>`).join("");

  // c. Header atas
  const [judul, sub] = JUDUL[role][page];
  const p = PROFIL[role];
  $("#judul").textContent = judul;
  $("#sub").textContent = sub;
  $("#nama").textContent = p.nama;
  $("#peran").textContent = p.peran;
  $("#av").textContent = p.inisial;
  $("#badge-notif").textContent = jumlahBaru;
  $("#badge-notif").style.display = jumlahBaru ? "" : "none";

  // d. Isi halaman, lalu gambar grafik (kanvasnya baru ada setelah baris ini)
  contentEl.innerHTML = PAGES[role + "." + page]();
  gambarGrafik();

  if (!jagaScroll) $("main").scrollTop = 0;
}

// Ganti peran
document.querySelectorAll(".role button").forEach((btn) => {
  btn.addEventListener("click", () => {
    role = btn.dataset.role;
    page = "dashboard";
    history.replaceState(null, "", "#dashboard");   // ubah alamat tanpa memicu hashchange
    render();
  });
});

// Ganti halaman: link menu hanya mengubah "#alamat"; kita membaca perubahannya di sini.
window.addEventListener("hashchange", () => {
  page = location.hash.slice(1) || "dashboard";
  render();
});

// Tampilan pertama kali
page = location.hash.slice(1) || "dashboard";
render();
perbaruiSinkron();
