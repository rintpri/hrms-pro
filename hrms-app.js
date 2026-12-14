/* ============================================================
   HRM Pro Enterprise — Bootstrap
   Menghubungkan lapisan enterprise ke aplikasi yang sudah ada:
   navigasi, login/RBAC, tema, data awal, dan sinkronisasi render.
   ============================================================ */
(async function () {
  'use strict';
  const H = window.HRMS;
  if (!H) return;
  if (H.server && H.server.beforeBoot) await H.server.beforeBoot();
  if (H.server && H.server.fatal) {
    const box = document.createElement('div');
    box.className = 'auth-overlay';
    box.innerHTML = '<div class="auth-card"><h2>Koneksi server gagal</h2><div class="auth-error">' + H.esc(H.server.fatal) + '</div></div>';
    document.body.appendChild(box);
    return;
  }
  const esc = H.esc;

  /* ---------- Tema ---------- */
  const THEME_KEY = 'hrms_theme_v1';
  H.setTheme = function (theme) {
    const chosen = theme || 'light';
    try { localStorage.setItem(THEME_KEY, chosen); } catch (err) { /* abaikan */ }
    const apply = () => {
      const value = chosen === 'auto' ? (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : chosen;
      document.documentElement.setAttribute('data-theme', value);
    };
    apply();
    if (window.matchMedia) {
      const mq = matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', () => { if (chosen === 'auto') apply(); });
    }
  };
  (function initTheme() {
    let saved = 'light';
    try { saved = localStorage.getItem(THEME_KEY) || 'light'; } catch (err) { /* abaikan */ }
    H.setTheme(saved);
  })();

  /* ---------- Navigasi enterprise ---------- */
  const NAV_GROUPS = [
    { label: 'ORGANISASI & TALENTA', items: [
      ['organization', 'Struktur Organisasi', 'i-building'],
      ['recruitment', 'Rekrutmen', 'i-user-check'],
      ['career', 'Karier & Talenta', 'i-trend'],
      ['performance', 'Kinerja', 'i-award'],
      ['training', 'Training', 'i-graduation']
    ]},
    { label: 'OPERASIONAL HR', items: [
      ['payroll', 'Payroll', 'i-wallet'],
      ['payroll', 'Skala Upah', 'i-trend', 'wageScale'],
      ['relations', 'Hubungan Industrial', 'i-shield'],
      ['relations', 'Pesangon', 'i-wallet', 'severance'],
      ['documents', 'Dokumen', 'i-folder'],
      ['workflow', 'Workflow', 'i-check-circle']
    ]},
    { label: 'LAYANAN & ANALITIK', items: [
      ['ess', 'Self Service', 'i-users'],
      ['analytics', 'Analytics', 'i-trend'],
      ['notifications', 'Notifikasi', 'i-bell'],
      ['access', 'Akses & Keamanan', 'i-shield'],
      ['settings', 'Konfigurasi', 'i-settings']
    ]}
  ];

  function injectNavigation() {
    const sidebar = document.getElementById('sidebar');
    const footer = sidebar && sidebar.querySelector('.sidebar-footer');
    if (!sidebar || !footer || document.getElementById('entNavInjected')) return;
    const wrap = document.createElement('div');
    wrap.id = 'entNavInjected';
    wrap.innerHTML = NAV_GROUPS.map(group =>
      '<div class="nav-label">' + group.label + '</div><nav class="nav">' + group.items.map(([key, label, icon, tab]) =>
        '<button class="nav-item" data-ent-module="' + key + '"' + (tab ? ' data-tab="' + tab + '"' : '') + '><svg class="icon"><use href="#' + icon + '"/></svg><span>' + label + '</span></button>'
      ).join('') + '</nav>'
    ).join('');
    sidebar.insertBefore(wrap, footer);

    const content = document.querySelector('main.content');
    if (content && !document.getElementById('page-enterprise')) {
      const section = document.createElement('section');
      section.className = 'page';
      section.id = 'page-enterprise';
      section.innerHTML = '<div id="entModuleBody"></div>';
      content.appendChild(section);
    }
    Object.keys(H.ui.schemas).forEach(k => {
      pageInfo[k] = [H.ui.schemas[k].title, H.ui.schemas[k].subtitle];
    });
    pageInfo.enterprise = ['HRMS Enterprise', 'Sistem manajemen sumber daya manusia terpadu'];

    const topRight = document.querySelector('.topbar-right');
    if (topRight && !document.getElementById('entSidebarToggle')) {
      const btn = document.createElement('button');
      btn.className = 'icon-btn';
      btn.id = 'entSidebarToggle';
      btn.title = 'Perkecil / perbesar menu';
      btn.setAttribute('aria-label', 'Perkecil menu');
      btn.innerHTML = '<svg class="icon"><use href="#i-menu"/></svg>';
      btn.addEventListener('click', () => document.body.classList.toggle('sidebar-collapsed'));
      topRight.insertBefore(btn, topRight.firstChild);
    }
  }

  /* ---------- Data awal dari laporan absensi ---------- */
  H.applySeed = function (opts) {
    opts = opts || {};
    const seedData = window.HRMS_SEED;
    if (!seedData || !Array.isArray(seedData.employees) || !seedData.employees.length) throw new Error('Data awal tidak ditemukan.');
    const divisions = Array.from(new Set(seedData.employees.map(e => e.division).filter(Boolean)));
    data.settings = Object.assign({}, data.settings, { companyName: seedData.meta.company || data.settings.companyName });
    data.departments = divisions.map((name, i) => ({ id: 'd_seed_' + i, name, head: '', description: 'Dari laporan absensi ' + seedData.meta.sourceFile }));
    const byNik = {};
    data.employees = seedData.employees.map((e, i) => {
      const emp = {
        id: 'emp_seed_' + i, nip: e.nik, name: e.fullName, email: '', phone: '',
        department: e.division, position: '', joinDate: '', status: 'Aktif', salary: 0,
        address: '', bank: e.bank || '', mealRate: 1250, transportRate: 750,
        birthDate: '', gender: '', education: '', religion: '', ptkpStatus: 'TK/0', workLocation: '',
        contractStart: '', contractEnd: '', source: 'laporan_absensi'
      };
      byNik[e.nik] = emp.id;
      return emp;
    });
    data.attendance = seedData.attendances.map((a, i) => ({
      id: 'att_seed_' + i, employeeId: byNik[a.nik], date: a.date, code: a.code,
      overtime: !!a.overtime, note: a.overtime ? 'Lembur tercatat' : ''
    }));
    data.attendanceSummaries = H.clone(seedData.attendanceSummaries || []);
    if (opts.resetDemo) {
      ['leaves', 'documents', 'allowances', 'trainings', 'histories', 'evaluations'].forEach(k => { data[k] = []; });
    }
    const periodStart = String(seedData.meta.periodStart || '');
    const periodEnd = String(seedData.meta.periodEnd || '');
    const reportStart = String(seedData.meta.reportStart || periodStart);
    const reportEnd = String(seedData.meta.reportEnd || periodEnd);
    const reportMonths = [];
    if (/^\d{4}-\d{2}/.test(reportStart) && /^\d{4}-\d{2}/.test(reportEnd)) {
      let y = Number(reportStart.slice(0, 4)), m = Number(reportStart.slice(5, 7));
      const ey = Number(reportEnd.slice(0, 4)), em = Number(reportEnd.slice(5, 7));
      while (y < ey || (y === ey && m <= em)) {
        if (m >= 1 && m <= 12) reportMonths.push(y + '-' + String(m).padStart(2, '0'));
        m += 1;
        if (m > 12) { m = 1; y += 1; }
      }
    }
    state.attMonth = (periodEnd || H.today()).slice(0, 7);
    try {
      saveSource(ATT_SOURCE_ID, {
        fileName: seedData.meta.sourceFile, rowCount: data.attendance.length,
        period: periodStart + ' s/d ' + periodEnd,
        scopeStart: periodStart, scopeEnd: periodEnd, scopeMonth: state.attMonth,
        reportPeriod: reportStart && reportEnd ? { start: reportStart, end: reportEnd } : null,
        reportMonths,
        importedAt: new Date().toISOString(), sampleNips: seedData.employees.slice(0, 3).map(e => e.nik)
      });
    } catch (err) { /* abaikan */ }
    H.log('import', 'settings', '', 'Impor data awal: ' + seedData.meta.employeeCount + ' karyawan, ' + seedData.meta.attendanceCount + ' absensi');
    return seedData.meta;
  };

  /* ---------- Login / setup ---------- */
  let authOverlay = null;

  function updateIdentity() {
    const u = H.auth.current();
    const topName = document.querySelector('.topbar-user strong');
    const topAvatar = document.querySelector('.topbar-user .avatar');
    const sideName = document.querySelector('.user-mini-info strong');
    const sideRole = document.querySelector('.user-mini-info span');
    const sideAvatar = document.getElementById('sidebarAvatar');
    if (u) {
      if (topName) topName.textContent = u.displayName || u.username;
      if (sideName) sideName.textContent = u.displayName || u.username;
      if (sideRole) sideRole.textContent = H.ROLES[u.role] || u.role;
      const initials = String(u.displayName || u.username).split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
      if (topAvatar) topAvatar.textContent = initials;
      if (sideAvatar) sideAvatar.textContent = initials;
      const notif = document.querySelector('#notifBtn .notif-dot');
      if (notif) notif.style.display = H.notifications.unread() ? '' : 'none';
    }
    applyNavVisibility();
    if (state.page === 'enterprise' && !H.can(H.ui.state.module, 'view')) {
      const fallback = H.can('ess', 'view') ? 'ess' : 'dashboard';
      if (fallback !== 'dashboard') H.ui.open(fallback);
      else if (typeof navigate === 'function') navigate('dashboard');
    } else if (state.page !== 'enterprise' && !H.can(LEGACY_MODULE[state.page] || 'dashboard', 'view')) {
      if (typeof navigate === 'function') navigate('dashboard');
    }
  }

  const LEGACY_MODULE = {
    dashboard: 'dashboard', employees: 'employees', departments: 'departments',
    allowances: 'payroll', leaves: 'leaves', attendance: 'attendance',
    documents: 'documents', trainings: 'training', histories: 'employees',
    evaluations: 'performance', settings: 'settings'
  };

  function applyNavVisibility() {
    const current = H.auth.current();
    document.querySelectorAll('[data-ent-module]').forEach(btn => {
      btn.style.display = H.can(btn.dataset.entModule, 'view') ? '' : 'none';
    });
    document.querySelectorAll('[data-page]').forEach(btn => {
      if (current && current.role === 'employee') {
        btn.style.display = btn.dataset.page === 'dashboard' ? '' : 'none';
        return;
      }
      const module = LEGACY_MODULE[btn.dataset.page];
      btn.style.display = !module || H.can(module, 'view') ? '' : 'none';
    });
  }

  function showAuth(mode, error, opts) {
    opts = opts || {};
    if (mode === 'change' && !H.auth.current()) mode = 'login';
    if (!authOverlay) {
      authOverlay = document.createElement('div');
      authOverlay.id = 'hrmsAuth';
      authOverlay.className = 'auth-overlay';
      document.body.appendChild(authOverlay);
    }
    const setup = mode === 'setup';
    const change = mode === 'change';
    const user = H.auth.current();
    const hasSeed = !!(window.HRMS_SEED && window.HRMS_SEED.employees && window.HRMS_SEED.employees.length);
    let html = '<div class="auth-card"><div class="auth-brand"><div class="auth-logo"><svg class="icon"><use href="#i-spark"/></svg></div>' +
      '<div><strong>HRM<span>Pro</span></strong><small>ENTERPRISE SUITE</small></div></div>';
    if (change) {
      html += '<h2>Ganti Password</h2><p>' +
        (opts.requireCurrent
          ? 'Masukkan password saat ini, lalu buat password baru untuk akun Anda.'
          : 'Password awal Anda adalah NIP. Wajib membuat password baru sebelum masuk ke dashboard.') + '</p>' +
        (error ? '<div class="auth-error">' + esc(error) + '</div>' : '') +
        '<form id="entAuthForm" class="auth-form">' +
        (opts.requireCurrent ? '<div class="field"><label>Password Saat Ini</label><input class="input" type="password" name="currentPassword" autocomplete="current-password" required /></div>' : '') +
        '<div class="field"><label>Password Baru</label><input class="input" type="password" name="newPassword" autocomplete="new-password" required minlength="6" /></div>' +
        '<div class="field"><label>Ulangi Password Baru</label><input class="input" type="password" name="confirm" autocomplete="new-password" required minlength="6" /></div>' +
        '<button type="submit" class="btn btn-primary auth-submit">Simpan Password</button>' +
        (opts.requireCurrent ? '<button type="button" class="btn btn-ghost btn-sm" id="entAuthCancel" style="margin-top:6px">Batal</button>' : '') +
        '</form>';
    } else {
      html += '<h2>' + (setup ? 'Buat akun administrator' : 'Masuk ke sistem') + '</h2>' +
        '<p>' + (setup ? 'Akun pertama memiliki kewenangan penuh. Data disimpan di perangkat ini.' : 'Masuk dengan akun yang terdaftar. Karyawan menggunakan NIP sebagai username dan password awal.') + '</p>' +
        (error ? '<div class="auth-error">' + esc(error) + '</div>' : '') +
        '<form id="entAuthForm" class="auth-form">' +
        '<div class="field"><label>Username</label><input class="input" name="username" autocomplete="username" required minlength="' + (setup ? 3 : 1) + '" /></div>' +
        '<div class="field"><label>Password</label><input class="input" type="password" name="password" autocomplete="' + (setup ? 'new-password' : 'current-password') + '" required minlength="' + (setup ? 8 : 1) + '" /></div>' +
        (setup ? '<div class="field"><label>Ulangi Password</label><input class="input" type="password" name="confirm" autocomplete="new-password" required minlength="8" /></div>' : '') +
        (setup && hasSeed ? '<label class="auth-check"><input type="checkbox" name="seed" checked /> <span>Impor data dari <b>' + esc(window.HRMS_SEED.meta.sourceFile) + '</b> (' + window.HRMS_SEED.meta.employeeCount + ' karyawan)</span></label>' : '') +
        '<button type="submit" class="btn btn-primary auth-submit">' + (setup ? 'Buat Akun & Masuk' : 'Masuk') + '</button></form>';
    }
    html += '<div class="auth-foot"><svg class="icon"><use href="#i-shield"/></svg><span>' + esc(data.settings.companyName || '') + ' - Akses dibatasi sesuai peran</span></div></div>';
    authOverlay.innerHTML = html;
    document.body.classList.add('hrms-locked');
    const form = document.getElementById('entAuthForm');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(form);
      if (change) {
        try {
          const newPass = String(fd.get('newPassword') || '');
          const confirm = String(fd.get('confirm') || '');
          if (newPass.length < 6) throw new Error('Password baru minimal 6 karakter.');
          if (newPass !== confirm) throw new Error('Konfirmasi password tidak cocok.');
          if (user && newPass.trim().toLowerCase() === String(user.username || '').toLowerCase()) throw new Error('Password baru tidak boleh sama dengan username/NIP.');
          if (opts.requireCurrent) {
            const current = String(fd.get('currentPassword') || '');
            if (!(await H.auth.checkPassword(user, current))) throw new Error('Password saat ini salah.');
          }
          await H.auth.setPassword(user.id, newPass);
          hideAuth();
          updateIdentity();
          H.notifications.refresh();
          if (typeof renderAll === 'function') renderAll();
          toast('Password berhasil diganti.', 'success');
        } catch (err) { showAuth('change', err.message, opts); }
        return;
      }
      const username = String(fd.get('username') || '');
      const password = String(fd.get('password') || '');
      try {
        if (setup) {
          if (password !== String(fd.get('confirm') || '')) throw new Error('Konfirmasi password tidak cocok.');
          await H.auth.setup(username, password, 'super_admin');
          if (fd.get('seed')) H.applySeed({ resetDemo: true });
        }
        const loginUser = await H.auth.login(username, password);
        if (loginUser.mustChange) { showAuth('change', '', { requireCurrent: false }); return; }
        hideAuth();
        updateIdentity();
        H.notifications.refresh();
        if (typeof renderAll === 'function') renderAll();
        toast('Selamat datang di HRM Pro.', 'success');
      } catch (err) { showAuth(mode, err.message, opts); }
    });
    const cancel = document.getElementById('entAuthCancel');
    if (cancel) cancel.addEventListener('click', hideAuth);
  }

  function hideAuth() {
    if (authOverlay) authOverlay.remove();
    authOverlay = null;
    document.body.classList.remove('hrms-locked');
  }

  /* Sinkronkan sesi aplikasi utama dengan akun HRMS agar tidak perlu login dua kali. */
  H.applyMainSession = function (opts) {
    opts = opts || {};
    H.auth.provisionEmployees();
    if (H.db.collection('users').length) H.auth.ensureDefaultAdmin();
    let main = null;
    try {
      const raw = localStorage.getItem('hrmpro_session_v1');
      if (raw) main = JSON.parse(raw);
    } catch (err) { main = null; }
    if (!main) {
      if (!H.auth.current()) showAuth(H.auth.isSetup() ? 'login' : 'setup');
      return false;
    }
    let user = null;
    if (main.role === 'admin') {
      user = H.db.collection('users').find(u => u.status === 'Aktif' && (u.role === 'super_admin' || u.role === 'hr_admin'));
      if (!user) user = H.auth.ensureDefaultAdmin();
    } else if (main.role === 'employee' && main.nip) {
      const key = String(main.nip).trim().toLowerCase();
      user = H.db.collection('users').find(u => u.username === key && u.status === 'Aktif');
    }
    if (!user) {
      if (!H.auth.current()) showAuth(H.auth.isSetup() ? 'login' : 'setup');
      return false;
    }
    H.auth.signInAs(user.id);
    if (user.mustChange) { showAuth('change', '', { requireCurrent: false }); return false; }
    hideAuth();
    updateIdentity();
    H.notifications.refresh();
    if (!opts.silent && typeof renderAll === 'function') renderAll();
    return true;
  };

  /* ---------- Sinkronisasi dengan aplikasi lama ---------- */
  function patchLegacy() {
    const originalRenderAll = window.renderAll;
    window.renderAll = function () {
      if (typeof originalRenderAll === 'function') originalRenderAll();
      H.auth.provisionEmployees();
      if (!H.auth.current()) return;
      H.notifications.refresh();
      updateIdentity();
      if (state.page === 'enterprise') H.ui.render();
    };

    const originalSaveLeave = window.saveLeave;
    window.saveLeave = function (form) {
      const beforeIds = data.leaves.map(l => l.id);
      if (typeof originalSaveLeave === 'function') originalSaveLeave(form);
      const created = data.leaves.find(l => beforeIds.indexOf(l.id) < 0);
      if (created) {
        const approval = H.workflow.start('leave', created.id, { title: 'Cuti ' + created.type + ' — ' + H.ui.employeeName(created.employeeId) });
        if (approval) created.approvalId = approval.id;
        H.log('submit', 'leaves', created.id, 'Pengajuan cuti dikirim ke workflow');
        H.notifications.refresh();
        H.db.save(true);
      }
    };
  }

  /* ---------- Init ---------- */
  injectNavigation();
  patchLegacy();
  H.ensureData();
  if (H.server && H.server.afterEnsure) H.server.afterEnsure();
  H.auth.provisionEmployees();
  if (H.db.collection('users').length) H.auth.ensureDefaultAdmin();

  document.addEventListener('click', e => {
    const logout = e.target.closest('[data-ent-action="logout"]');
    if (logout) {
      H.auth.logout();
      if (typeof window.logout === 'function') window.logout();
      else showAuth('login');
      hideAuth();
      toast('Anda telah keluar.', 'info');
      return;
    }
  });

  window.addEventListener('hashchange', () => {
    const hash = location.hash.slice(1);
    if (hash.indexOf('enterprise/') === 0) {
      const parts = hash.split('/');
      H.ui.open(parts[1] || 'organization', parts[2] || null);
    }
  });

  const restored = H.auth.restore();
  if (restored) {
    if (restored.mustChange) showAuth('change', '', { requireCurrent: false });
    else {
      hideAuth();
      updateIdentity();
      H.notifications.refresh();
      if (typeof renderAll === 'function') renderAll();
    }
  } else {
    H.applyMainSession();
  }

  /* Tombol ganti password dan keluar ditambahkan ke sidebar bila belum ada */
  const sideFooter = document.querySelector('.sidebar-footer');
  if (sideFooter && !document.getElementById('entLogoutBtn')) {
    if (!document.getElementById('entChangePasswordBtn')) {
      const changeBtn = document.createElement('button');
      changeBtn.id = 'entChangePasswordBtn';
      changeBtn.className = 'btn btn-ghost btn-sm';
      changeBtn.style.cssText = 'width:100%;justify-content:center;margin-top:8px';
      changeBtn.innerHTML = '<svg class="icon"><use href="#i-shield"/></svg> Ganti Password';
      changeBtn.addEventListener('click', () => showAuth('change', '', { requireCurrent: true }));
      sideFooter.appendChild(changeBtn);
    }
    const btn = document.createElement('button');
    btn.id = 'entLogoutBtn';
    btn.className = 'btn btn-ghost btn-sm';
    btn.style.cssText = 'width:100%;justify-content:center;margin-top:8px';
    btn.dataset.entAction = 'logout';
    btn.innerHTML = '<svg class="icon"><use href="#i-x"/></svg> Keluar';
    sideFooter.appendChild(btn);
  }
})();
