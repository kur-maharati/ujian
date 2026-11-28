
/* =========================================================
   MAHARATI EXAM - API CONNECTION
   Frontend : GitHub Pages
   Backend  : Google Apps Script
   ========================================================= */

(function () {
  "use strict";

  const API_URL = APP_CONFIG.API_URL;
  const SESSION_KEY = APP_CONFIG.SESSION.STORAGE_KEY;
  const USER_KEY = APP_CONFIG.SESSION.USER_KEY;

  const SOURCE_NAME = "MAHARATI_EXAM";
  const REQUEST_TIMEOUT = 30000;

  // ---------------------------------------------------------
  // UTILITAS
  // ---------------------------------------------------------

  function createRequestId() {
    return "REQ-" + Date.now() + "-" +
      Math.random().toString(36).substring(2, 10);
  }

  function getToken() {
    return localStorage.getItem(SESSION_KEY) || "";
  }

  function saveSession(token, username) {
    if (!token) {
      throw new Error("Token sesi tidak ditemukan dari server.");
    }

    localStorage.setItem(SESSION_KEY, token);
    localStorage.setItem(USER_KEY, username || "admin");
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function getUsername() {
    return localStorage.getItem(USER_KEY) || "";
  }

  function ensureConfig() {
    if (!API_URL || !/^https:\/\/script\.google\.com\//.test(API_URL)) {
      throw new Error("API_URL belum dikonfigurasi dengan benar di config.js.");
    }
  }

  // ---------------------------------------------------------
  // POST MELALUI IFRAME
  // Mengikuti mekanisme doPost() pada Code.gs
  // ---------------------------------------------------------

  function postRequest(action, params = {}) {
    ensureConfig();

    return new Promise((resolve, reject) => {
      const requestId = createRequestId();
      const iframeName = "maharati_frame_" +
        requestId.replace(/[^a-zA-Z0-9]/g, "");

      const iframe = document.createElement("iframe");
      iframe.name = iframeName;
      iframe.style.display = "none";
      iframe.setAttribute("aria-hidden", "true");

      const form = document.createElement("form");
      form.method = "POST";
      form.action = API_URL;
      form.target = iframeName;
      form.style.display = "none";

      const payload = {
        action: action,
        requestId: requestId,
        ...params
      };

      const payloadInput = document.createElement("input");
      payloadInput.type = "hidden";
      payloadInput.name = "payload";
      payloadInput.value = JSON.stringify(payload);

      form.appendChild(payloadInput);

      let completed = false;

      function cleanup() {
        window.removeEventListener("message", handleMessage);
        if (form.parentNode) form.parentNode.removeChild(form);
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }

      function finish(error, result) {
        if (completed) return;
        completed = true;
        clearTimeout(timeout);
        cleanup();

        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      }

      function handleMessage(event) {
  let response = event.data;

  // Mendukung respons yang dikirim sebagai teks JSON.
  if (typeof response === "string") {
    try {
      response = JSON.parse(response);
    } catch (error) {
      return;
    }
  }

  // Cocokkan identitas permintaan.
  if (!response || response.source !== SOURCE_NAME) return;
  if (response.requestId !== requestId) return;

        if (!response || response.source !== SOURCE_NAME) return;
        if (response.requestId !== requestId) return;

        if (response.success !== true) {
          finish(new Error(response.message || "Permintaan gagal."));
          return;
        }

        finish(null, response.data);
      }

      window.addEventListener("message", handleMessage);

      const timeout = setTimeout(() => {
        finish(new Error(
          "Koneksi ke server timeout. Periksa deployment Apps Script."
        ));
      }, REQUEST_TIMEOUT);

      document.body.appendChild(iframe);
      document.body.appendChild(form);

      try {
        form.submit();
      } catch (error) {
        finish(error);
      }
    });
  }

  // ---------------------------------------------------------
  // GET JSONP
  // Mengikuti mekanisme doGet() pada Code.gs
  // ---------------------------------------------------------

  function getRequest(action, params = {}) {
    ensureConfig();

    return new Promise((resolve, reject) => {
      const callbackName = "maharatiCallback_" +
        createRequestId().replace(/[^a-zA-Z0-9]/g, "");

      const script = document.createElement("script");
      const query = new URLSearchParams({
        action: action,
        callback: callbackName,
        ...params
      });

      let completed = false;

      function cleanup() {
        delete window[callbackName];
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
      }

      function finish(error, result) {
        if (completed) return;
        completed = true;
        clearTimeout(timeout);
        cleanup();

        if (error) reject(error);
        else resolve(result);
      }

      window[callbackName] = function (response) {
        if (!response || response.success !== true) {
          finish(new Error(
            response?.message || "Pemeriksaan sesi gagal."
          ));
          return;
        }

        finish(null, response);
      };

      script.onerror = function () {
        finish(new Error("Gagal menghubungi server Apps Script."));
      };

      const timeout = setTimeout(() => {
        finish(new Error("Pemeriksaan sesi mengalami timeout."));
      }, REQUEST_TIMEOUT);

      script.src = API_URL + "?" + query.toString();
      document.body.appendChild(script);
    });
  }

  // ---------------------------------------------------------
  // AUTENTIKASI
  // ---------------------------------------------------------

  async function login(username, password) {
    const result = await postRequest("login", {
      username: username,
      password: password
    });

    const token = result?.token ||
      result?.sessionToken ||
      result?.session?.token;

    const account = result?.username || username;

    saveSession(token, account);

    return result;
  }

  async function logout() {
    const token = getToken();

    try {
      if (token) {
        await postRequest("logout", { token: token });
      }
    } finally {
      clearSession();
    }

    return true;
  }

  async function checkSession() {
    const token = getToken();

    if (!token) {
      return {
        valid: false,
        message: "Belum login."
      };
    }

    try {
      const result = await getRequest("checkSession", {
        token: token
      });

      return {
        valid: true,
        username: result.username || getUsername()
      };
    } catch (error) {
      clearSession();

      return {
        valid: false,
        message: error.message
      };
    }
  }

  // ---------------------------------------------------------
  // DATA MASTER
  // ---------------------------------------------------------

  async function getData() {
    return postRequest("getData", {
      token: getToken()
    });
  }

  async function getTable(table) {
    return postRequest("getTable", {
      token: getToken(),
      table: table
    });
  }

  async function saveRecord(table, data) {
    return postRequest("saveRecord", {
      token: getToken(),
      table: table,
      data: data
    });
  }

  async function deleteRecord(table, id) {
    return postRequest("deleteRecord", {
      token: getToken(),
      table: table,
      id: id
    });
  }

  async function importStudents(data) {
    return postRequest("importStudents", {
      token: getToken(),
      data: data
    });
  }

  // ---------------------------------------------------------
  // PENJADWALAN
  // ---------------------------------------------------------

  async function generateSchedule() {
    return postRequest("generateSchedule", {
      token: getToken()
    });
  }

  async function getSchedule() {
    return postRequest("getSchedule", {
      token: getToken()
    });
  }

  // ---------------------------------------------------------
  // DATA CETAK
  // ---------------------------------------------------------

  async function getPrintStudents() {
    return postRequest("getPrintStudents", {
      token: getToken()
    });
  }

  async function getPrintTeachers() {
    return postRequest("getPrintTeachers", {
      token: getToken()
    });
  }

  async function getPrintGeneral() {
    return postRequest("getPrintGeneral", {
      token: getToken()
    });
  }

  // ---------------------------------------------------------
  // API PUBLIC
  // ---------------------------------------------------------

  window.MaharatiAPI = {
    login,
    logout,
    checkSession,

    getToken,
    getUsername,
    clearSession,

    getData,
    getTable,
    saveRecord,
    deleteRecord,
    importStudents,

    generateSchedule,
    getSchedule,

    getPrintStudents,
    getPrintTeachers,
    getPrintGeneral,

    request: postRequest
  };

  // Alias agar mudah digunakan di app.js
  window.API = window.MaharatiAPI;

})();
