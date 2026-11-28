
/* =========================================================
   MAHARATI EXAM - FRONTEND APPLICATION
   SMK MAHARATI
   ========================================================= */

(function () {
  "use strict";

  const API = window.MaharatiAPI || window.API;

  if (!API) {
    console.error("MaharatiAPI tidak ditemukan. Periksa api.js.");
    return;
  }

  // ---------------------------------------------------------
  // STATE APLIKASI
  // ---------------------------------------------------------

  const state = {
    data: {
      guru: [],
      siswa: [],
      pengampu: [],
      ujian: [],
      waktu: []
    },
    jadwal: [],
    currentTable: "",
    editingId: null,
    loading: false
  };

  const $ = (id) => document.getElementById(id);

  const TABLES = {
    guru: {
      title: "Data Guru",
      idField: "idGuru",
      fields: [
        { name: "idGuru", label: "ID Guru", type: "text", readonly: true, placeholder: "Otomatis jika dikosongkan" },
        { name: "namaGuru", label: "Nama Guru", type: "text", required: true },
        { name: "aktif", label: "Status Aktif", type: "select", options: [["TRUE", "Aktif"], ["FALSE", "Tidak Aktif"]] }
      ]
    },

    siswa: {
      title: "Data Siswa",
      idField: "nis",
      fields: [
        { name: "nis", label: "NIS", type: "text", required: true },
        { name: "namaSiswa", label: "Nama Siswa", type: "text", required: true },
        { name: "kelas", label: "Kelas", type: "text", required: true, placeholder: "Contoh: X TAB 1" },
        { name: "aktif", label: "Status Aktif", type: "select", options: [["TRUE", "Aktif"], ["FALSE", "Tidak Aktif"]] }
      ]
    },

    pengampu: {
      title: "Data Pengampu",
      idField: "idPengampu",
      fields: [
        { name: "idPengampu", label: "ID Pengampu", type: "text", readonly: true, placeholder: "Otomatis jika dikosongkan" },
        { name: "idGuru", label: "Guru Penguji", type: "selectGuru", required: true },
        { name: "mapel", label: "Mata Pelajaran", type: "text", required: true },
        { name: "kelas", label: "Kelas", type: "text", required: true },
        { name: "aktif", label: "Status Aktif", type: "select", options: [["TRUE", "Aktif"], ["FALSE", "Tidak Aktif"]] }
      ]
    },

    ujian: {
      title: "Pengaturan Ujian",
      idField: "idUjian",
      fields: [
        { name: "idUjian", label: "ID Ujian", type: "text", readonly: true, placeholder: "Otomatis jika dikosongkan" },
        { name: "jenis", label: "Jenis Ujian", type: "select", required: true, options: [["INDIVIDU", "Individu"], ["KELOMPOK", "Kelompok"], ["KELAS", "Kelas"]] },
        { name: "mapel", label: "Mata Pelajaran", type: "text", required: true },
        { name: "kelas", label: "Kelas", type: "text", required: true },
        { name: "durasi", label: "Durasi (menit)", type: "number", required: true, min: 5, max: 480 },
        { name: "aktif", label: "Status Aktif", type: "select", options: [["TRUE", "Aktif"], ["FALSE", "Tidak Aktif"]] }
      ]
    },

    waktu: {
      title: "Pengaturan Waktu",
      idField: "idWaktu",
      fields: [
        { name: "idWaktu", label: "ID Waktu", type: "text", readonly: true, placeholder: "Otomatis jika dikosongkan" },
        { name: "tanggal", label: "Tanggal", type: "date", required: true },
        { name: "mulai", label: "Jam Mulai", type: "time", required: true },
        { name: "selesai", label: "Jam Selesai", type: "time", required: true },
        { name: "istirahatMulai", label: "Istirahat 1 Mulai", type: "time" },
        { name: "istirahatSelesai", label: "Istirahat 1 Selesai", type: "time" },
        { name: "istirahat2Mulai", label: "Istirahat 2 Mulai", type: "time" },
        { name: "istirahat2Selesai", label: "Istirahat 2 Selesai", type: "time" }
      ]
    }
  };

  const PAGE_TITLES = {
    dashboard: "Dashboard",
    guru: "Data Guru",
    siswa: "Data Siswa",
    pengampu: "Data Pengampu",
    ujian: "Pengaturan Ujian",
    waktu: "Pengaturan Waktu",
    jadwal: "Jadwal Ujian",
    cetak: "Cetak Jadwal"
  };

  // ---------------------------------------------------------
  // UTILITAS
  // ---------------------------------------------------------

  function escapeHTML(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function normalizeArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function isActive(value) {
    if (value === true || value === 1) return true;
    const text = String(value ?? "").trim().toLowerCase();
    return ["true", "1", "aktif", "ya", "yes"].includes(text);
  }

  function formatDate(value) {
    if (!value) return "-";

    const text = String(value);
    const match = text.match(/^(\d{4})-(\d{2})-(\d{2})/);

    if (match) {
      return `${match[3]}-${match[2]}-${match[1]}`;
    }

    return text;
  }

  function showAlert(message, type = "success") {
    const area = $("alertArea");
    if (!area) return;

    const color = type === "error" ? "#b42318" :
      type === "warning" ? "#9a6700" : "#137333";

    const background = type === "error" ? "#fef3f2" :
      type === "warning" ? "#fff8e6" : "#ecfdf3";

    area.innerHTML = `
      <div style="
        padding:12px 16px;
        margin-bottom:12px;
        border-radius:8px;
        color:${color};
        background:${background};
        border:1px solid ${color}33;
      ">
        ${escapeHTML(message)}
      </div>
    `;

    window.setTimeout(() => {
      if (area) area.innerHTML = "";
    }, 5000);
  }

  function showLoginMessage(message, type = "error") {
    const element = $("loginMessage");
    if (!element) return;

    element.textContent = message;
    element.style.color = type === "success" ? "#137333" : "#b42318";
  }

  function setButtonLoading(button, loading, text) {
    if (!button) return;

    if (loading) {
      button.dataset.originalText = button.textContent;
      button.disabled = true;
      button.textContent = text || "Memproses...";
    } else {
      button.disabled = false;
      button.textContent = button.dataset.originalText || text || "Simpan";
    }
  }

  function getRecordId(table, record) {
    const field = TABLES[table]?.idField;
    return field ? String(record[field] ?? "") : "";
  }

  function makeId(prefix) {
    return prefix + Date.now().toString().slice(-8);
  }

  // ---------------------------------------------------------
  // NAVIGASI HALAMAN
  // ---------------------------------------------------------

  function openPage(page) {
    if (!PAGE_TITLES[page]) return;

    document.querySelectorAll(".page").forEach((element) => {
      element.classList.remove("active");
    });

    const target = $("page-" + page);
    if (target) target.classList.add("active");

    document.querySelectorAll(".nav-item").forEach((button) => {
      button.classList.toggle(
        "active",
        button.dataset.page === page
      );
    });

    if ($("pageTitle")) {
      $("pageTitle").textContent = PAGE_TITLES[page];
    }

    if (page === "jadwal") loadSchedule();
  }

  // ---------------------------------------------------------
  // MEMUAT DATA DARI SERVER
  // ---------------------------------------------------------

  async function loadAllData() {
    try {
      const result = await API.getData();

      state.data.guru = normalizeArray(result?.guru);
      state.data.siswa = normalizeArray(result?.siswa);
      state.data.pengampu = normalizeArray(result?.pengampu);
      state.data.ujian = normalizeArray(result?.ujian);
      state.data.waktu = normalizeArray(result?.waktu);

      renderAllTables();
      updateDashboard();

      return result;
    } catch (error) {
      showAlert("Gagal memuat data: " + error.message, "error");
      throw error;
    }
  }

  async function loadSchedule() {
    try {
      const result = await API.getSchedule();
      state.jadwal = normalizeArray(result);
      renderScheduleTable();
      updateDashboard();
    } catch (error) {
      showAlert("Gagal memuat jadwal: " + error.message, "error");
    }
  }

  async function refreshApplication() {
    await loadAllData();
    await loadSchedule();
  }

  // ---------------------------------------------------------
  // DASHBOARD
  // ---------------------------------------------------------

  function updateDashboard() {
    const totalGuru = state.data.guru.length;
    const totalSiswa = state.data.siswa.length;

    const terjadwal = state.jadwal.filter(
      item => String(item.status).toUpperCase() === "TERJADWAL"
    ).length;

    const belum = state.jadwal.filter(
      item => String(item.status).toUpperCase() !== "TERJADWAL"
    ).length;

    if ($("statGuru")) $("statGuru").textContent = totalGuru;
    if ($("statSiswa")) $("statSiswa").textContent = totalSiswa;
    if ($("statBerhasil")) $("statBerhasil").textContent = terjadwal;
    if ($("statGagal")) $("statGagal").textContent = belum;
  }

  // ---------------------------------------------------------
  // RENDER TABEL MASTER
  // ---------------------------------------------------------

  function renderAllTables() {
    renderGuruTable();
    renderSiswaTable();
    renderPengampuTable();
    renderUjianTable();
    renderWaktuTable();
  }

  function emptyRow(columns, message) {
    return `
      <tr>
        <td colspan="${columns}" class="empty">
          ${escapeHTML(message)}
        </td>
      </tr>
    `;
  }

  function actionButtons(table, record) {
    const id = getRecordId(table, record);

    return `
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button
          type="button"
          class="btn btn-secondary"
          data-edit="${escapeHTML(table)}"
          data-id="${escapeHTML(id)}"
          style="padding:6px 10px"
        >Edit</button>

        <button
          type="button"
          class="btn"
          data-delete="${escapeHTML(table)}"
          data-id="${escapeHTML(id)}"
          style="padding:6px 10px;background:#fee4e2;color:#b42318"
        >Hapus</button>
      </div>
    `;
  }

  function renderGuruTable() {
    const body = $("tableGuru");
    if (!body) return;

    const rows = state.data.guru;

    body.innerHTML = rows.length ? rows.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHTML(item.idGuru)}</td>
        <td>${escapeHTML(item.namaGuru)}</td>
        <td>${actionButtons("guru", item)}</td>
      </tr>
    `).join("") : emptyRow(4, "Belum ada data guru.");
  }

  function renderSiswaTable() {
    const body = $("tableSiswa");
    if (!body) return;

    const rows = state.data.siswa;

    body.innerHTML = rows.length ? rows.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHTML(item.nis)}</td>
        <td>${escapeHTML(item.namaSiswa)}</td>
        <td>${escapeHTML(item.kelas)}</td>
        <td>${actionButtons("siswa", item)}</td>
      </tr>
    `).join("") : emptyRow(5, "Belum ada data siswa.");
  }

  function renderPengampuTable() {
    const body = $("tablePengampu");
    if (!body) return;

    const rows = state.data.pengampu;

    body.innerHTML = rows.length ? rows.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHTML(item.idGuru)}</td>
        <td>${escapeHTML(item.namaGuru)}</td>
        <td>${escapeHTML(item.mapel)}</td>
        <td>${escapeHTML(item.kelas)}</td>
        <td>${actionButtons("pengampu", item)}</td>
      </tr>
    `).join("") : emptyRow(6, "Belum ada data pengampu.");
  }

  function renderUjianTable() {
    const body = $("tableUjian");
    if (!body) return;

    const rows = state.data.ujian;

    body.innerHTML = rows.length ? rows.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHTML(item.idUjian)}</td>
        <td>${escapeHTML(item.jenis)}</td>
        <td>${escapeHTML(item.mapel)}</td>
        <td>${escapeHTML(item.kelas)}</td>
        <td>${escapeHTML(item.durasi)}</td>
        <td>${isActive(item.aktif) ? "Aktif" : "Tidak Aktif"}</td>
        <td>${actionButtons("ujian", item)}</td>
      </tr>
    `).join("") : emptyRow(8, "Belum ada pengaturan ujian.");
  }

  function renderWaktuTable() {
    const body = $("tableWaktu");
    if (!body) return;

    const rows = state.data.waktu;

    body.innerHTML = rows.length ? rows.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${formatDate(item.tanggal)}</td>
        <td>${escapeHTML(item.mulai)}</td>
        <td>${escapeHTML(item.selesai)}</td>
        <td>${escapeHTML(item.istirahatMulai || "-")}</td>
        <td>${escapeHTML(item.istirahatSelesai || "-")}</td>
        <td>${actionButtons("waktu", item)}</td>
      </tr>
    `).join("") : emptyRow(7, "Belum ada pengaturan waktu.");
  }

  // ---------------------------------------------------------
  // RENDER JADWAL
  // ---------------------------------------------------------

  function renderScheduleTable() {
    const body = $("tableJadwal");
    if (!body) return;

    const rows = state.jadwal;

    body.innerHTML = rows.length ? rows.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${formatDate(item.tanggal)}</td>
        <td>${escapeHTML(item.jamMulai || "-")}</td>
        <td>${escapeHTML(item.jamSelesai || "-")}</td>
        <td>${escapeHTML(item.jenis || "-")}</td>
        <td>${escapeHTML(item.mapel || "-")}</td>
        <td>${escapeHTML(item.kelas || "-")}</td>
        <td>${escapeHTML(item.namaGuru || "-")}</td>
        <td>${escapeHTML(item.pesertaNama || "-")}</td>
        <td>${escapeHTML(item.status || "-")}</td>
      </tr>
    `).join("") : emptyRow(10, "Jadwal belum dibuat.");
  }

  // ---------------------------------------------------------
  // FORM TAMBAH DAN EDIT
  // ---------------------------------------------------------

  function buildField(field, value = "") {
    const id = "field_" + field.name;
    const required = field.required ? "required" : "";
    const readonly = field.readonly ? "readonly" : "";
    const placeholder = field.placeholder
      ? `placeholder="${escapeHTML(field.placeholder)}"`
      : "";

    if (field.type === "select") {
      const options = (field.options || []).map(option => `
        <option value="${escapeHTML(option[0])}"
          ${String(value) === String(option[0]) ? "selected" : ""}>
          ${escapeHTML(option[1])}
        </option>
      `).join("");

      return `
        <div class="form-group">
          <label for="${id}">${escapeHTML(field.label)}</label>
          <select id="${id}" name="${field.name}" ${required}>
            ${options}
          </select>
        </div>
      `;
    }

    if (field.type === "selectGuru") {
      const options = state.data.guru
        .filter(item => isActive(item.aktif))
        .map(item => `
          <option value="${escapeHTML(item.idGuru)}"
            ${String(value) === String(item.idGuru) ? "selected" : ""}>
            ${escapeHTML(item.idGuru)} - ${escapeHTML(item.namaGuru)}
          </option>
        `).join("");

      return `
        <div class="form-group">
          <label for="${id}">${escapeHTML(field.label)}</label>
          <select id="${id}" name="${field.name}" ${required}>
            <option value="">Pilih guru</option>
            ${options}
          </select>
        </div>
      `;
    }

    return `
      <div class="form-group">
        <label for="${id}">${escapeHTML(field.label)}</label>
        <input
          id="${id}"
          name="${field.name}"
          type="${field.type || "text"}"
          value="${escapeHTML(value)}"
          ${required}
          ${readonly}
          ${placeholder}
          ${field.min !== undefined ? `min="${field.min}"` : ""}
          ${field.max !== undefined ? `max="${field.max}"` : ""}
        >
      </div>
    `;
  }

  function openRecordDialog(table, record = null) {
    const config = TABLES[table];
    if (!config) return;

    state.currentTable = table;
    state.editingId = record
      ? getRecordId(table, record)
      : null;

    if ($("modalTitle")) {
      $("modalTitle").textContent =
        (record ? "Edit " : "Tambah ") + config.title;
    }

    if ($("formFields")) {
      $("formFields").innerHTML = config.fields.map(field => {
        let value = record ? record[field.name] : "";

        if (field.name === "aktif" && value === "") {
          value = "TRUE";
        }

        return buildField(field, value);
      }).join("");
    }

    const dialog = $("editDialog");
    if (dialog && !dialog.open) dialog.showModal();
  }

  function closeRecordDialog() {
    const dialog = $("editDialog");
    if (dialog?.open) dialog.close();

    state.currentTable = "";
    state.editingId = null;
  }

  async function saveCurrentRecord(event) {
    event.preventDefault();

    const table = state.currentTable;
    const config = TABLES[table];

    if (!config) return;

    const form = $("editForm");
    const formData = new FormData(form);
    const data = {};

    config.fields.forEach(field => {
      let value = formData.get(field.name);
      if (value === null) value = "";

      if (field.type === "number" && value !== "") {
        value = Number(value);
      }

      data[field.name] = value;
    });

    // Buat ID otomatis untuk data baru jika kolom ID dikosongkan.
    if (!state.editingId && !data[config.idField]) {
      const prefixes = {
        guru: "G",
        pengampu: "P",
        ujian: "U",
        waktu: "W"
      };

      if (table !== "siswa") {
        data[config.idField] = makeId(prefixes[table] || "D");
      }
    }

    // ID tidak boleh berubah ketika mengedit data.
    if (state.editingId) {
      data[config.idField] = state.editingId;
    }

    const saveButton = form.querySelector('button[type="submit"]');
    setButtonLoading(saveButton, true, "Menyimpan...");

    try {
      await API.saveRecord(table, data);

      closeRecordDialog();
      await loadAllData();

      showAlert(config.title + " berhasil disimpan.");
    } catch (error) {
      showAlert("Gagal menyimpan data: " + error.message, "error");
    } finally {
      setButtonLoading(saveButton, false);
    }
  }

  // ---------------------------------------------------------
  // HAPUS DATA
  // ---------------------------------------------------------

  async function removeRecord(table, id) {
    const config = TABLES[table];
    if (!config) return;

    const confirmed = window.confirm(
      `Yakin ingin menghapus data ${config.title} dengan ID ${id}?`
    );

    if (!confirmed) return;

    try {
      await API.deleteRecord(table, id);
      await loadAllData();
      showAlert("Data berhasil dihapus.");
    } catch (error) {
      showAlert("Gagal menghapus data: " + error.message, "error");
    }
  }

  // ---------------------------------------------------------
  // GENERATE JADWAL
  // ---------------------------------------------------------

  async function runGenerateSchedule(button) {
    const confirmed = window.confirm(
      "Buat ulang jadwal ujian otomatis?\n\n" +
      "Pastikan data guru, siswa, pengampu, ujian, dan waktu sudah benar."
    );

    if (!confirmed) return;

    setButtonLoading(button, true, "Membuat jadwal...");

    try {
      const result = await API.generateSchedule();

      await loadSchedule();
      await loadAllData();

      const message = result?.message ||
        "Proses penjadwalan selesai. Periksa hasil pada menu Jadwal Ujian.";

      showAlert(message);
      openPage("jadwal");
    } catch (error) {
      showAlert("Gagal membuat jadwal: " + error.message, "error");
    } finally {
      setButtonLoading(button, false);
    }
  }

  // ---------------------------------------------------------
  // IMPORT CSV SISWA
  // ---------------------------------------------------------

  function parseCSVLine(line) {
    const result = [];
    let current = "";
    let quoted = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        if (quoted && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          quoted = !quoted;
        }
      } else if (char === "," && !quoted) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }

    result.push(current.trim());
    return result;
  }

  async function importCSVStudents() {
    const fileInput = $("csvSiswa");
    const file = fileInput?.files?.[0];

    if (!file) {
      showAlert("Pilih file CSV terlebih dahulu.", "warning");
      return;
    }

    try {
      const text = await file.text();
      const lines = text.replace(/^\uFEFF/, "")
        .split(/\r?\n/)
        .filter(line => line.trim() !== "");

      if (lines.length < 2) {
        throw new Error("File CSV tidak memiliki data siswa.");
      }

      const header = parseCSVLine(lines[0]).map(value =>
        value.toLowerCase().replace(/\s+/g, "")
      );

      const findColumn = (names) =>
        header.findIndex(item => names.includes(item));

      const nisIndex = findColumn(["nis"]);
      const namaIndex = findColumn(["namasiswa", "nama"]);
      const kelasIndex = findColumn(["kelas"]);

      if (nisIndex < 0 || namaIndex < 0 || kelasIndex < 0) {
        throw new Error(
          "Header CSV harus memuat NIS, Nama Siswa, dan Kelas."
        );
      }

      const students = [];

      for (let i = 1; i < lines.length; i++) {
        const columns = parseCSVLine(lines[i]);

        const nis = columns[nisIndex] || "";
        const namaSiswa = columns[namaIndex] || "";
        const kelas = columns[kelasIndex] || "";

        if (nis && namaSiswa && kelas) {
          students.push({ nis, namaSiswa, kelas });
        }
      }

      if (!students.length) {
        throw new Error("Tidak ditemukan baris siswa yang valid.");
      }

      const confirmed = window.confirm(
        `Ditemukan ${students.length} data siswa.\nImport sekarang?`
      );

      if (!confirmed) return;

      const button = $("importSiswaBtn");
      setButtonLoading(button, true, "Mengimpor...");

      try {
        await API.importStudents(students);
        await loadAllData();

        fileInput.value = "";
        showAlert(`${students.length} data siswa berhasil dikirim untuk diimpor.`);
      } finally {
        setButtonLoading(button, false);
      }
    } catch (error) {
      showAlert("Import CSV gagal: " + error.message, "error");
    }
  }

  // ---------------------------------------------------------
  // CETAK DOKUMEN
  // ---------------------------------------------------------

  function printDocument(title, content) {
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      showAlert("Izinkan pop-up browser untuk mencetak dokumen.", "warning");
      return;
    }

    printWindow.document.open();
    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8">
        <title>${escapeHTML(title)}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            color: #222;
            margin: 24px;
            font-size: 12px;
          }
          h1, h2, h3 { text-align: center; margin: 5px 0; }
          .subtitle { text-align:center; margin-bottom:20px; }
          table {
            width:100%;
            border-collapse:collapse;
            margin:12px 0 24px;
          }
          th, td {
            border:1px solid #555;
            padding:7px;
            text-align:left;
            vertical-align:top;
          }
          th { background:#eee; }
          .student-card {
            border:1px solid #333;
            padding:14px;
            margin:12px 0;
            page-break-inside:avoid;
          }
          .page-break { page-break-after:always; }
          @media print {
            body { margin:12mm; }
            button { display:none; }
          }
        </style>
      </head>
      <body>
        ${content}
        <script>
          window.onload = function() {
            window.print();
          };
        <\/script>
      </body>
      </html>
    `);
    printWindow.document.close();
  }

  function tableHTML(headers, rows) {
    return `
      <table>
        <thead>
          <tr>${headers.map(h => `<th>${escapeHTML(h)}</th>`).join("")}</tr>
        </thead>
        <tbody>
          ${rows.length ? rows.map(row => `
            <tr>${row.map(cell => `<td>${escapeHTML(cell ?? "-")}</td>`).join("")}</tr>
          `).join("") : `<tr><td colspan="${headers.length}">Belum ada data.</td></tr>`}
        </tbody>
      </table>
    `;
  }

  async function printStudents() {
    const data = await API.getPrintStudents();
    const students = normalizeArray(data);

    const content = `
      <h2>SMK MAHARATI</h2>
      <h3>KARTU UJIAN SISWA</h3>
      <p class="subtitle">Tahun Pelajaran ${new Date().getFullYear()}/${new Date().getFullYear() + 1}</p>
      ${students.map(student => {
        const exams = normalizeArray(student.jadwal);
        return `
          <div class="student-card">
            <h3>KARTU UJIAN</h3>
            <p><b>NIS:</b> ${escapeHTML(student.nis)}</p>
            <p><b>Nama:</b> ${escapeHTML(student.namaSiswa)}</p>
            <p><b>Kelas:</b> ${escapeHTML(student.kelas)}</p>
            ${tableHTML(
              ["Tanggal", "Mulai", "Selesai", "Jenis", "Mata Pelajaran", "Guru"],
              exams.map(item => [
                formatDate(item.tanggal),
                item.jamMulai,
                item.jamSelesai,
                item.jenis,
                item.mapel,
                item.namaGuru
              ])
            )}
          </div>
        `;
      }).join("")}
    `;

    printDocument("Kartu Ujian Siswa - SMK Maharati", content);
  }

  async function printTeachers() {
    const data = await API.getPrintTeachers();
    const teachers = normalizeArray(data);

    const content = `
      <h2>SMK MAHARATI</h2>
      <h3>JADWAL GURU PENGUJI</h3>
      <p class="subtitle">Tahun Pelajaran ${new Date().getFullYear()}/${new Date().getFullYear() + 1}</p>
      ${teachers.map(teacher => `
        <h3 style="text-align:left;margin-top:24px">
          ${escapeHTML(teacher.namaGuru)} (${escapeHTML(teacher.idGuru)})
        </h3>
        ${tableHTML(
          ["Tanggal", "Mulai", "Selesai", "Jenis", "Mata Pelajaran", "Kelas", "Peserta"],
          normalizeArray(teacher.jadwal).map(item => [
            formatDate(item.tanggal),
            item.jamMulai,
            item.jamSelesai,
            item.jenis,
            item.mapel,
            item.kelas,
            item.pesertaNama
          ])
        )}
      `).join("")}
    `;

    printDocument("Jadwal Guru - SMK Maharati", content);
  }

  async function printGeneral() {
    const data = await API.getPrintGeneral();
    const scheduled = normalizeArray(data?.terjadwal);
    const unscheduled = normalizeArray(data?.belumTerjadwal);

    const content = `
      <h2>SMK MAHARATI</h2>
      <h3>JADWAL UMUM UJIAN</h3>
      <p class="subtitle">Tahun Pelajaran ${new Date().getFullYear()}/${new Date().getFullYear() + 1}</p>

      <h3 style="text-align:left">A. Jadwal Terjadwal</h3>
      ${tableHTML(
        ["No", "Tanggal", "Mulai", "Selesai", "Jenis", "Mapel", "Kelas", "Guru", "Peserta"],
        scheduled.map((item, index) => [
          index + 1,
          formatDate(item.tanggal),
          item.jamMulai,
          item.jamSelesai,
          item.jenis,
          item.mapel,
          item.kelas,
          item.namaGuru,
          item.pesertaNama
        ])
      )}

      <h3 style="text-align:left">B. Belum Terjadwal</h3>
      ${tableHTML(
        ["No", "Jenis", "Mapel", "Kelas", "Guru", "Keterangan"],
        unscheduled.map((item, index) => [
          index + 1,
          item.jenis,
          item.mapel,
          item.kelas,
          item.namaGuru,
          item.keterangan
        ])
      )}
    `;

    printDocument("Jadwal Umum - SMK Maharati", content);
  }

  async function handlePrint(type) {
    try {
      if (type === "siswa") await printStudents();
      else if (type === "guru") await printTeachers();
      else if (type === "umum") await printGeneral();
    } catch (error) {
      showAlert("Gagal menyiapkan dokumen: " + error.message, "error");
    }
  }

  // ---------------------------------------------------------
  // EVENT LISTENERS
  // ---------------------------------------------------------

  function bindEvents() {
    // Login.
    $("loginForm")?.addEventListener("submit", async (event) => {
      event.preventDefault();

      const username = $("username").value.trim();
      const password = $("password").value;
      const button = $("loginForm").querySelector('button[type="submit"]');

      if (!username || !password) {
        showLoginMessage("Username dan password wajib diisi.");
        return;
      }

      setButtonLoading(button, true, "Memeriksa akun...");
      showLoginMessage("");

      try {
        await API.login(username, password);

        $("loginView")?.classList.add("hidden");
        $("appView")?.classList.remove("hidden");

        await refreshApplication();
        openPage("dashboard");

        showAlert("Login berhasil. Selamat datang di Sistem Penjadwalan Ujian.");
      } catch (error) {
        showLoginMessage(error.message || "Login gagal.");
      } finally {
        setButtonLoading(button, false);
      }
    });

    // Navigasi.
    $("navigation")?.addEventListener("click", (event) => {
      const button = event.target.closest("[data-page]");
      if (button) openPage(button.dataset.page);
    });

    // Logout.
    $("logoutBtn")?.addEventListener("click", async () => {
      if (!window.confirm("Yakin ingin keluar dari aplikasi?")) return;

      try {
        await API.logout();
      } catch (error) {
        API.clearSession();
      }

      $("appView")?.classList.add("hidden");
      $("loginView")?.classList.remove("hidden");
      $("loginForm")?.reset();
      showLoginMessage("Anda telah keluar dari aplikasi.", "success");
    });

    // Tambah data.
    document.querySelectorAll("[data-add]").forEach(button => {
      button.addEventListener("click", () => {
        openRecordDialog(button.dataset.add);
      });
    });

    // Edit dan hapus melalui delegasi event.
    document.addEventListener("click", (event) => {
      const editButton = event.target.closest("[data-edit]");
      const deleteButton = event.target.closest("[data-delete]");

      if (editButton) {
        const table = editButton.dataset.edit;
        const id = editButton.dataset.id;
        const config = TABLES[table];

        const record = state.data[table].find(item =>
          getRecordId(table, item) === id
        );

        if (record && config) openRecordDialog(table, record);
      }

      if (deleteButton) {
        removeRecord(
          deleteButton.dataset.delete,
          deleteButton.dataset.id
        );
      }
    });

    // Simpan form.
    $("editForm")?.addEventListener("submit", saveCurrentRecord);

    // Tutup modal.
    $("closeDialog")?.addEventListener("click", closeRecordDialog);
    $("cancelDialog")?.addEventListener("click", closeRecordDialog);

    $("editDialog")?.addEventListener("click", (event) => {
      if (event.target === $("editDialog")) closeRecordDialog();
    });

    // Generate jadwal.
    $("generateBtn")?.addEventListener("click", function () {
      runGenerateSchedule(this);
    });

    $("generateBtnPage")?.addEventListener("click", function () {
      runGenerateSchedule(this);
    });

    // Refresh.
    $("refreshBtn")?.addEventListener("click", async () => {
      try {
        await refreshApplication();
        showAlert("Data berhasil diperbarui.");
      } catch (error) {
        // Pesan error sudah ditampilkan pada fungsi pemuatan.
      }
    });

    // Import CSV.
    $("importSiswaBtn")?.addEventListener("click", importCSVStudents);

    // Cetak.
    document.querySelectorAll("[data-print]").forEach(button => {
      button.addEventListener("click", () => {
        handlePrint(button.dataset.print);
      });
    });
  }

  // ---------------------------------------------------------
  // PEMERIKSAAN SESSION SAAT HALAMAN DIBUKA
  // ---------------------------------------------------------

  async function initializeApplication() {
    bindEvents();

    $("appView")?.classList.add("hidden");
    $("loginView")?.classList.remove("hidden");

    try {
      const session = await API.checkSession();

      if (session.valid) {
        $("loginView")?.classList.add("hidden");
        $("appView")?.classList.remove("hidden");

        await refreshApplication();
        openPage("dashboard");
      }
    } catch (error) {
      API.clearSession();
    }
  }

  // Jalankan setelah seluruh elemen HTML siap.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeApplication);
  } else {
    initializeApplication();
  }

})();
