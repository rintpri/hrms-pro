/* ============================================================
   HRM Pro Enterprise — Jembatan mode server (PHP + MySQL)
   Dimuat sebelum hrms-app.js. Jika diakses lewat HTTP/S dan
   penanda server aktif, seluruh data & login memakai api.php.
   ============================================================ */
(function () {
  'use strict';
  const H = window.HRMS;
  if (!H) return;

  const API = 'api.php';
  const SERVER_KEY = 'hrms_server_mode';
  const SKIP_SYNC = { auditLogs: true, notifications: true };

  const S = H.server = {
    active: false,
    online: false,
    fatal: null,
    user: null,
    permissions: null,
    revisions: {},
    snapshot: {},
    lastError: null
  };

  async function request(action, options) {
    const opt = options || {};
    let res;
    try {
      res = await fetch(API + '?action=' + encodeURIComponent(action), {
        method: opt.method || 'GET',
        credentials: 'same-origin',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: opt.body ? JSON.stringify(opt.body) : undefined
      });
    } catch (err) {
      throw new Error('Tidak dapat menghubungi server: ' + err.message);
    }
    let json;
    try { json = await res.json(); }
    catch (err) { throw new Error('Respons server tidak valid (HTTP ' + res.status + ').'); }
    const error = new Error(json.error || 'Permintaan gagal (HTTP ' + res.status + ').');
    error.status = res.status;
    error.payload = json;
    if (!res.ok || json.error) throw error;
    return json;
  }

  function applyCollections(collections) {
    Object.keys(collections || {}).forEach(name => {
      data[name] = H.clone(collections[name]);
    });
  }

  function applyBootstrap(payload) {
    S.user = payload.user || null;
    S.permissions = payload.permissions === 'ALL' ? 'ALL' : (payload.permissions || {});
    S.revisions = payload.revisions || {};
    applyCollections(payload.collections);
  }

  function markClean() {
    Object.keys(S.revisions).forEach(name => {
      if (SKIP_SYNC[name]) return;
      S.snapshot[name] = JSON.stringify(data[name] === undefined ? [] : data[name]);
    });
  }
  S.afterEnsure = markClean;

  let timer = null;
  let queue = Promise.resolve();

  function scheduleSync() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      queue = queue.then(syncNow).catch(err => {
        S.lastError = err && err.message || String(err);
        if (typeof toast === 'function') toast('Sinkronisasi gagal: ' + S.lastError, 'error');
      });
    }, 400);
  }

  async function syncNow() {
    const names = Object.keys(S.revisions);
    for (const name of names) {
      if (SKIP_SYNC[name]) continue;
      const value = data[name] === undefined ? [] : data[name];
      const json = JSON.stringify(value);
      if (S.snapshot[name] === json) continue;

      try {
        if (name === 'users' && Array.isArray(value)) {
          for (const user of value) {
            if (!user || !user._serverPassword) continue;
            const saved = await request('save_user', {
              method: 'POST',
              body: {
                id: user.id, username: user.username, password: user._serverPassword,
                displayName: user.displayName, employeeId: user.employeeId,
                role: user.role, scope: user.scope, status: user.status
              }
            });
            delete user._serverPassword;
            if (saved && saved.revision != null) S.revisions[name] = saved.revision;
            if (saved && saved.user) {
              user.passwordHash = '';
              user.lastLogin = saved.user.lastLogin || null;
            }
          }
        }

        const saved = await request('save_collection', {
          method: 'POST',
          body: { collection: name, payload: value, revision: S.revisions[name] || 0 }
        });
        if (saved.revision != null) S.revisions[name] = saved.revision;
        if (saved.ignored) {
          S.snapshot[name] = json;
          continue;
        }
        if (saved.payload !== undefined) data[name] = H.clone(saved.payload);
        S.snapshot[name] = JSON.stringify(data[name]);
        S.lastError = null;
      } catch (err) {
        if (err.status === 401) {
          S.user = null;
          if (typeof toast === 'function') toast('Sesi berakhir. Silakan masuk kembali.', 'error');
          location.reload();
          return;
        }
        if (err.status === 409 && err.payload && err.payload.payload !== undefined) {
          data[name] = H.clone(err.payload.payload);
          if (err.payload.revision != null) S.revisions[name] = err.payload.revision;
          S.snapshot[name] = JSON.stringify(data[name]);
          if (typeof toast === 'function') toast('Data ' + name + ' berubah di server. Muat ulang dan ulangi perubahan Anda.', 'error');
        } else {
          S.lastError = err && err.message || String(err);
          throw err;
        }
      }
    }
  }

  function installOverrides() {
    H.auth.isSetup = () => true;
    H.auth.current = () => (S.user && S.user.status === 'Aktif') ? S.user : null;
    H.auth.restore = () => (S.user && S.user.status === 'Aktif') ? S.user : null;

    H.auth.login = async function (username, password) {
      const payload = await request('login', { method: 'POST', body: { username, password } });
      applyBootstrap(payload);
      markClean();
      if (typeof H.ensureData === 'function') H.ensureData();
      markClean();
      return S.user;
    };

    H.auth.setup = async function () {
      throw new Error('Pada mode server, akun administrator dibuat lewat install.php.');
    };

    H.auth.logout = function () {
      S.user = null;
      S.permissions = null;
      try {
        fetch(API + '?action=logout', { method: 'POST', credentials: 'same-origin', keepalive: true }).catch(() => {});
      } catch (err) { /* abaikan */ }
    };

    H.can = function (module, action) {
      const p = S.permissions;
      if (!p) return false;
      if (p === 'ALL') return true;
      const allowed = p[module] || [];
      return allowed.indexOf(action) >= 0 || (allowed.indexOf('config') >= 0 && action === 'config');
    };

    window.saveData = function (silent) {
      scheduleSync();
      if (!silent && typeof window.renderAll === 'function') window.renderAll();
    };
  }

  S.beforeBoot = async function (force) {
    let flag = false;
    try { flag = localStorage.getItem(SERVER_KEY) === '1'; } catch (err) { /* abaikan */ }
    if (/[?&]server=1(?:&|$)/.test(location.search)) flag = true;
    if (!force && (!flag || !/^https?:$/.test(location.protocol))) return;

    let confirmed = false;
    try {
      const res = await fetch(API + '?action=bootstrap', {
        credentials: 'same-origin', headers: { 'Accept': 'application/json' }
      });
      if (res.status === 401) {
        S.active = true;
        S.online = true;
        confirmed = true;
      } else {
        const json = await res.json();
        if (!res.ok || !json.ok) throw new Error(json.error || 'HTTP ' + res.status);
        applyBootstrap(json);
        S.active = true;
        S.online = true;
        confirmed = true;
      }
      try { localStorage.setItem(SERVER_KEY, '1'); } catch (err) { /* abaikan */ }
    } catch (err) {
      S.fatal = 'Mode server diaktifkan, tetapi api.php tidak dapat dihubungi: ' + err.message +
        '. Periksa config.php, hak akses file, dan ekstensi PDO MySQL pada hosting.';
    }
    if (confirmed) installOverrides();
  };
})();
