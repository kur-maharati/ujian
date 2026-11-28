
/* =========================================
   SISTEM PENJADWALAN UJIAN SMK MAHARATI
   CONFIG.JS
========================================= */

const APP_CONFIG = {

  // Identitas aplikasi
  APP_NAME: "Sistem Penjadwalan Ujian",
  SCHOOL_NAME: "SMK Maharati",
  APP_VERSION: "1.0.0",

  // URL Google Apps Script
  // Akan diisi setelah backend selesai dibuat dan di-deploy.
  API_URL: "https://script.google.com/a/macros/binaharatipama.com/s/AKfycbyU4vLOXZTMOqhMpyt6eomQoAZ3pafQffqbvZUyF4zHDl02AH9wa7lDhTquIUkGLQpd/exec",

  // Pengaturan aplikasi
  SETTINGS: {

    // Zona waktu Indonesia
    TIMEZONE: "Asia/Jakarta",

    // Ukuran kelompok ujian
    MIN_GROUP_SIZE: 3,
    MAX_GROUP_SIZE: 5,

    // Jam operasional default
    DEFAULT_START_TIME: "07:30",
    DEFAULT_END_TIME: "15:00",

    // Pengaturan sesi
    DEFAULT_EXAM_DURATION: 30,

    // Durasi sesi dalam menit
    MIN_EXAM_DURATION: 5,

    // Jumlah hari maksimal untuk penjadwalan
    MAX_SCHEDULE_DAYS: 30

  },

  // Nama tabel database Google Sheets
  SHEETS: {

    GURU: "GURU",
    SISWA: "SISWA",
    PENGAMPU: "PENGAMPU",
    UJIAN: "UJIAN",
    WAKTU: "WAKTU",
    HASIL: "HASIL",
    ADMIN: "ADMIN"

  },

  // Pengaturan penyimpanan sesi login
  SESSION: {

    STORAGE_KEY: "maharati_exam_session",
    USER_KEY: "maharati_exam_user"

  }

};
