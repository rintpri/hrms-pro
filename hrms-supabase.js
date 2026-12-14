/* ============================================================
   HRM Pro — Adapter Supabase (mode online)
   Dipasang sebelum hrms-app.js. Mengganti localStorage/session
   dengan Supabase Auth + tabel public.app_states.

   CATATAN:
   - File ini di-load sebagai script biasa, lalu memuat
     supabase/client.js lewat dynamic import().
   - Variabel global `data` berasal dari app.js dan tetap dipakai
     supaya seluruh modul lama tidak perlu diubah.
   ============================================================ */
(function () {
  'use strict';

  const H = window.HRMS;
  if (!H) return;

  const STATE_ID = 'main';
  const ROLE_MAP = {
    super_admin: 'super_admin',
    admin_hr: 'hr_admin',
    hr_admin: 'hr_admin',
    hr_manager: 'hr_manager',
    dept_manager: 'dept_manager',
    supervisor: 'supervisor',
    manager: 'dept_manager',
    employee: 'employee'
  };

  let client = null;
  let projectUrl = '';
  let currentUser = null;
  let remoteReady = false;
  let saveTimer = null;
  let bootError = null;

  function localRole(role) {
    return ROLE_MAP[role] || 'employee';
  }

  function replaceData(next) {
    if (!next || typeof next !== 'object' || Array.isArray(next)) return;
    Object.keys(data).forEach(function (key) { delete data[key]; });
    Object.assign(data, next);
    data.updatedAt = data.updatedAt || new Date().toISOString();
  }

  function makeUser(authUser, profile) {
    return {
      id: 'sb_' + authUser.id,
      username: authUser.email || '',
      displayName: (profile && profile.full_name) || authUser.email || 'Administrator',
      role: localRole(profile && profile.role),
      employeeId: (profile && profile.employee_id) || '',
      scope: { divisions: [], locations: [], positions: [] },
      passwordHash: '',
      status: 'Aktif',
      createdAt: authUser.created_at || new Date().toISOString(),
      lastLogin: null
    };
  }

  async function pullRemote() {
    const result = await client
      .from('app_states')
      .select('data')
      .eq('id', STATE_ID)
      .maybeSingle();

    if (result.error) throw result.error;
    if (!result.data) throw new Error('Baris app_states.main belum ada. Jalankan migrasi 20261130000003_app_state.sql.');

    replaceData(result.data.data);
    remoteReady = true;
  }

  async function pushRemote() {
    if (!client || !remoteReady || !currentUser) return;
    const payload = JSON.parse(JSON.stringify(data));
    const result = await client.from('app_states').upsert({
      id: STATE_ID,
      data: payload,
      updated_at: new Date().toISOString(),
      updated_by: currentUser.id.replace(/^sb_/, '')
    });
    if (result.error) throw result.error;
  }

  function schedulePush() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(function () {
      pushRemote().catch(function (err) {
        console.error('Supabase sync gagal:', err);
        if (window.toast) {
          window.toast('Gagal menyimpan ke Supabase: ' + err.message, 'error');
        }
      });
    }, 500);
  }

  async function afterLogin(authUser) {
    const profileResult = await client
      .from('profiles')
      .select('id, employee_id, role, full_name')
      .eq('id', authUser.id)
      .maybeSingle();

    if (profileResult.error) throw profileResult.error;
    if (!profileResult.data) {
      throw new Error(
        'Profil Supabase tidak ditemukan. Buat profil dengan role admin HR untuk ' + authUser.email + '.'
      );
    }

    const role = profileResult.data.role;
    const adminRoles = ['super_admin', 'hr_admin', 'hr_manager', 'admin_hr'];
    if (adminRoles.indexOf(role) < 0) {
      throw new Error(
        'Akun ini berrole "' + role + '". Mode online hanya untuk Admin HR. ' +
        'Ubah role di public.profiles menjadi super_admin.'
      );
    }

    currentUser = makeUser(authUser, profileResult.data);
    H.log('login', 'access', currentUser.id, 'Login Supabase berhasil');
    await pullRemote();
    return currentUser;
  }

  /* ---------- Pasang override sebelum bootstrap aplikasi ---------- */

  const originalBeforeBoot = H.server && H.server.beforeBoot;

  H.server = H.server || {};
  H.server.online = true;
  H.server.active = false;
  H.server.beforeBoot = async function () {
    // Mode PHP lama tetap bisa dipakai lewat ?server=1.
    if (/(?:^\?|[?&])server=1(?:&|$)/.test(location.search) && originalBeforeBoot) {
      await originalBeforeBoot(true);
      if (H.server.fatal || H.server.active) return;
    }

    try {
      const mod = await import('./supabase/client.js');
      client = mod.supabase;
      projectUrl = mod.supabaseUrl || '';
      if (!client) throw new Error(mod.configStatus);

      const { data: authData } = await client.auth.getUser();
      if (authData && authData.user) {
        await afterLogin(authData.user);
      }
    } catch (err) {
      bootError = err;
      console.error('Supabase bootstrap gagal:', err);
    }
  };

  /* ---------- Autentikasi: pakai Supabase Auth ---------- */

  H.auth.setup = async function () {
    throw new Error('Mode online: buat akun di Supabase Dashboard → Authentication → Users.');
  };

  H.auth.isSetup = function () { return true; };

  H.auth.login = async function (username, password) {
    if (!client) throw new Error(bootError ? bootError.message : 'Supabase belum siap.');
    const email = String(username || '').trim();
    const result = await client.auth.signInWithPassword({ email, password });
    if (result.error) {
      throw new Error(
        'Login gagal: ' + result.error.message + (projectUrl ? ' [project: ' + projectUrl + ']' : '')
      );
    }
    return afterLogin(result.user);
  };

  // Harus sinkron: hrms-app.js memanggilnya tanpa await.
  H.auth.restore = function () { return currentUser; };

  H.auth.current = function () { return currentUser; };

  H.auth.logout = function () {
    if (currentUser) H.log('logout', 'access', currentUser.id, 'Logout Supabase');
    currentUser = null;
    remoteReady = false;
    if (client) client.auth.signOut().catch(function (err) { console.warn(err); });
  };

  /* ---------- Penyimpanan: pakai app_states ---------- */

  window.saveData = function (silent) {
    data.updatedAt = new Date().toISOString();
    schedulePush();
    if (!silent && typeof window.renderAll === 'function') window.renderAll();
  };

  H.db.save = function (silent) { window.saveData(silent !== false); };

  window.HRMS_SUPABASE = {
    get client() { return client; },
    get ready() { return remoteReady; },
    get error() { return bootError; },
    pull: pullRemote,
    push: pushRemote
  };
})();
