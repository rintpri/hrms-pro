/* ============================================================
   HRM Pro Enterprise — Core
   Namespace bersama: window.HRMS
   Modul ini menyediakan data, auth/RBAC, audit, notifikasi,
   workflow persetujuan, dan utilitas ekspor.
   ============================================================ */
(function () {
  'use strict';

  const H = window.HRMS = window.HRMS || {};
  H.VERSION = '2.0.0';

  /* ---------- Konstanta ---------- */
  const COLLECTIONS = [
    'users', 'auditLogs', 'notifications', 'workflowConfigs', 'approvals',
    'orgUnits', 'positions', 'headcountPlans',
    'requisitions', 'applicants', 'interviews', 'offers', 'onboarding',
    'attendanceSummaries', 'payrollComponents', 'payrollRuns', 'payslips', 'loans',
    'kpis', 'appraisals', 'competencies', 'pips',
    'trainingNeeds', 'trainingBudgets', 'certifications', 'idps',
    'careerPaths', 'jobGrades', 'talentPool', 'succession', 'careerMoves',
    'discipline', 'grievances', 'investigations', 'terminations',
    'exitInterviews', 'clearance', 'agreements',
    'documentTypes', 'announcements', 'documentRequests'
  ];

  H.ROLES = {
    super_admin: 'Super Administrator',
    hr_admin: 'HR Administrator',
    hr_manager: 'HR Manager',
    dept_manager: 'Department Manager',
    supervisor: 'Supervisor',
    employee: 'Employee'
  };

  const ALL = ['view', 'create', 'edit', 'delete', 'approve', 'export', 'config'];
  const VIEW = ['view'];
  const VIEW_EXPORT = ['view', 'export'];
  const HR_WRITE = ['view', 'create', 'edit', 'delete', 'export'];
  const HR_APPROVE = ['view', 'create', 'edit', 'delete', 'approve', 'export'];

  H.PERMISSIONS = {
    super_admin: ALL,
    hr_admin: {
      dashboard: VIEW_EXPORT, employees: HR_WRITE, departments: HR_WRITE,
      organization: HR_WRITE, recruitment: HR_WRITE, attendance: HR_WRITE,
      leaves: HR_APPROVE, payroll: HR_APPROVE, performance: HR_WRITE,
      training: HR_WRITE, career: HR_WRITE, relations: HR_WRITE,
      documents: HR_WRITE, ess: VIEW_EXPORT, analytics: VIEW_EXPORT,
      workflow: HR_APPROVE, notifications: VIEW, access: VIEW,
      settings: ['view', 'config', 'export']
    },
    hr_manager: {
      dashboard: VIEW_EXPORT, employees: VIEW_EXPORT, departments: VIEW,
      organization: VIEW, recruitment: ['view', 'approve', 'export'],
      attendance: VIEW_EXPORT, leaves: HR_APPROVE, payroll: ['view', 'approve', 'export'],
      performance: HR_APPROVE, training: ['view', 'approve', 'export'],
      career: ['view', 'approve', 'export'], relations: ['view', 'approve', 'export'],
      documents: VIEW_EXPORT, ess: VIEW_EXPORT, analytics: VIEW_EXPORT,
      workflow: ['view', 'approve'], notifications: VIEW, access: VIEW, settings: VIEW
    },
    dept_manager: {
      dashboard: VIEW, employees: VIEW, departments: VIEW, organization: VIEW,
      recruitment: VIEW, attendance: VIEW, leaves: ['view', 'create', 'approve'],
      payroll: VIEW, performance: ['view', 'approve'], training: VIEW,
      career: VIEW, relations: VIEW, documents: VIEW, ess: VIEW_EXPORT,
      analytics: VIEW, workflow: ['view', 'approve'], notifications: VIEW
    },
    supervisor: {
      dashboard: VIEW, employees: VIEW, organization: VIEW, attendance: VIEW,
      leaves: ['view', 'create', 'approve'], payroll: VIEW,
      performance: ['view', 'approve'], training: VIEW, career: VIEW,
      documents: VIEW, ess: VIEW_EXPORT, analytics: VIEW,
      workflow: ['view', 'approve'], notifications: VIEW
    },
    employee: {
      dashboard: VIEW, attendance: ['view', 'create'],
      leaves: ['view', 'create'], payroll: VIEW, performance: VIEW,
      training: VIEW, career: VIEW, documents: VIEW, ess: VIEW_EXPORT,
      notifications: VIEW
    }
  };

  const DEFAULT_PAYROLL_SETTINGS = {
    currency: 'IDR',
    workingDaysPerMonth: 30,
    overtimeRatePerDay: 25000,
    mealRatePerDay: 1250,
    transportRatePerDay: 750,
    absenceDeductionPerDay: 0,
    bpjs: {
      kesehatan: { employeeRate: 0.01, employerRate: 0.04, salaryCap: 12000000 },
      jht: { employeeRate: 0.02, employerRate: 0.037, salaryCap: 30000000 },
      jp: { employeeRate: 0.01, employerRate: 0, salaryCap: 9000000 },
      jkk: { employeeRate: 0, employerRate: 0.0089, salaryCap: 45000000 },
      jkm: { employeeRate: 0, employerRate: 0.003, salaryCap: 45000000 }
    },
    ptkp: {
      'TK/0': 54000000, 'TK/1': 58500000, 'TK/2': 63000000, 'TK/3': 67500000,
      'K/0': 58500000, 'K/1': 63000000, 'K/2': 67500000, 'K/3': 72000000
    },
    taxMethod: 'progressive',
    taxBrackets: [
      { upTo: 60000000, rate: 0.05 },
      { upTo: 250000000, rate: 0.15 },
      { upTo: 500000000, rate: 0.25 },
      { upTo: 1000000000000000, rate: 0.30 }
    ],
    thrMonths: 12,
    leaveEntitlement: 12,
    companyBPJSResponsibility: true,
    regulationNote: 'Tarif BPJS, PTKP, dan bracket PPh 21 bersifat konfigurabel. Validasi ulang terhadap regulasi terbaru sebelum dipakai untuk pelaporan resmi.'
  };

  const DEFAULT_WORKFLOWS = [
    { id: 'wf_leave', type: 'leave', name: 'Pengajuan Cuti & Izin', active: true, levels: [{ role: 'supervisor' }, { role: 'dept_manager' }, { role: 'hr_manager' }] },
    { id: 'wf_overtime', type: 'overtime', name: 'Pengajuan Lembur', active: true, levels: [{ role: 'supervisor' }, { role: 'dept_manager' }] },
    { id: 'wf_payroll', type: 'payroll', name: 'Proses Payroll', active: true, levels: [{ role: 'hr_manager' }, { role: 'super_admin' }] },
    { id: 'wf_document', type: 'document', name: 'Permintaan Dokumen', active: true, levels: [{ role: 'hr_admin' }] },
    { id: 'wf_career', type: 'career', name: 'Promosi / Mutasi', active: true, levels: [{ role: 'dept_manager' }, { role: 'hr_manager' }] },
    { id: 'wf_recruitment', type: 'recruitment', name: 'Persetujuan Rekrutmen', active: true, levels: [{ role: 'hr_manager' }, { role: 'super_admin' }] }
  ];

  /* ---------- Utilitas ---------- */
  const pad = n => String(n).padStart(2, '0');
  H.esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  H.uid = p => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  H.clone = o => JSON.parse(JSON.stringify(o));
  H.today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  H.num = v => { const s = String(v == null ? '' : v).replace(/[^\d.-]/g, ''); const n = parseFloat(s); return isFinite(n) ? n : 0; };
  H.int = v => Math.round(H.num(v));
  H.money = (v, withPrefix) => (withPrefix === false ? '' : 'Rp ') + H.num(v).toLocaleString('id-ID', { maximumFractionDigits: 0 });
  H.dateLabel = v => {
    if (!v) return '-';
    const d = new Date(v + (String(v).length === 10 ? 'T00:00:00' : ''));
    return isNaN(d.getTime()) ? String(v) : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  };
  H.dateTime = v => {
    if (!v) return '-';
    const d = new Date(v);
    return isNaN(d.getTime()) ? String(v) : d.toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  H.daysBetween = (a, b) => {
    if (!a || !b) return 0;
    return Math.round((new Date(b) - new Date(a)) / 86400000);
  };
  H.age = birthDate => {
    if (!birthDate) return null;
    const d = new Date(birthDate);
    if (isNaN(d.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - d.getFullYear();
    if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) age--;
    return age;
  };
  H.serviceYears = joinDate => {
    if (!joinDate) return null;
    return Math.max(0, H.daysBetween(joinDate, H.today()) / 365.25);
  };
  H.monthRange = period => {
    const [y, m] = String(period || H.today().slice(0, 7)).split('-').map(Number);
    if (!y || !m) return ['', ''];
    const last = new Date(y, m, 0).getDate();
    return [y + '-' + pad(m) + '-01', y + '-' + pad(m) + '-' + pad(last)];
  };
  H.workingDays = (start, end) => {
    let count = 0;
    const d = new Date(start + 'T00:00:00');
    const last = new Date(end + 'T00:00:00');
    for (; d <= last; d.setDate(d.getDate() + 1)) {
      if (d.getDay() !== 0 && d.getDay() !== 6) count++;
    }
    return count;
  };

  /* ---------- Data ---------- */
  H.db = {
    get: () => data,
    save: (silent) => { if (typeof saveData === 'function') saveData(silent !== false); },
    collection(name) {
      if (!data[name]) data[name] = [];
      if (!Array.isArray(data[name])) data[name] = [];
      return data[name];
    },
    find(name, id) { return H.db.collection(name).find(r => r.id === id); },
    upsert(name, record) {
      const list = H.db.collection(name);
      const idx = list.findIndex(r => r.id === record.id);
      if (idx >= 0) list[idx] = { ...list[idx], ...record };
      else list.unshift(record);
      return record;
    },
    remove(name, id) {
      const list = H.db.collection(name);
      const idx = list.findIndex(r => r.id === id);
      if (idx >= 0) return list.splice(idx, 1)[0];
      return null;
    }
  };

  H.ensureData = function () {
    COLLECTIONS.forEach(k => H.db.collection(k));
    if (!data.payrollSettings || typeof data.payrollSettings !== 'object') data.payrollSettings = H.clone(DEFAULT_PAYROLL_SETTINGS);
    else {
      data.payrollSettings = { ...H.clone(DEFAULT_PAYROLL_SETTINGS), ...data.payrollSettings,
        bpjs: { ...DEFAULT_PAYROLL_SETTINGS.bpjs, ...(data.payrollSettings.bpjs || {}) },
        ptkp: { ...DEFAULT_PAYROLL_SETTINGS.ptkp, ...(data.payrollSettings.ptkp || {}) }
      };
    }
    if (!data.workflowConfigs.length) data.workflowConfigs = H.clone(DEFAULT_WORKFLOWS);
    DEFAULT_WORKFLOWS.forEach(def => {
      if (!data.workflowConfigs.some(w => w.type === def.type)) data.workflowConfigs.push(H.clone(def));
    });
    if (!data.settings) data.settings = {};
    if (!data.settings.companyName) data.settings.companyName = 'PT SUMBER KITA INDAH';
  };

  /* ---------- Autentikasi & RBAC ---------- */
  const SESSION_KEY = 'hrms_session_v2';
  const LEGACY_AUTH_KEY = 'hrmpro_auth_v1';
  let session = null;

  const nipKey = v => String(v == null ? '' : v).trim().toLowerCase();
  function readLegacyAuth() {
    try {
      const raw = localStorage.getItem(LEGACY_AUTH_KEY);
      const val = raw ? JSON.parse(raw) : {};
      return val && typeof val === 'object' ? val : {};
    } catch (err) { return {}; }
  }
  function writeLegacyAuth(store) {
    try { localStorage.setItem(LEGACY_AUTH_KEY, JSON.stringify(store || {})); }
    catch (err) { /* abaikan */ }
  }
  function legacyRecord(username) {
    return readLegacyAuth()[nipKey(username)] || null;
  }

  async function deriveHash(password, salt) {
    const enc = new TextEncoder();
    if (window.crypto && crypto.subtle && crypto.subtle.importKey && crypto.subtle.deriveBits) {
      try {
        const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
        const bits = await crypto.subtle.deriveBits(
          { name: 'PBKDF2', salt: enc.encode(salt), iterations: 150000, hash: 'SHA-256' }, key, 256);
        return 'pbkdf2$150000$' + Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, '0')).join('');
      } catch (err) { /* lanjut ke fallback */ }
    }
    /* Fallback hanya untuk browser tanpa Web Crypto (file:// lama). */
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    const input = salt + '|' + password + '|hrms';
    for (let i = 0; i < input.length; i++) {
      h1 = Math.imul(h1 ^ input.charCodeAt(i), 0x01000193) >>> 0;
      h2 = Math.imul(h2 + input.charCodeAt(i) + i, 0x85ebca6b) >>> 0;
    }
    return 'fallback$' + h1.toString(16) + '$' + h2.toString(16);
  }

  H.auth = {
    async hash(password) {
      const salt = H.uid('salt') + Date.now().toString(36);
      return salt + ':' + await deriveHash(password, salt);
    },
    async verify(password, stored) {
      const parts = String(stored || '').split(':');
      if (parts.length < 2) return false;
      return (await deriveHash(password, parts[0])) === parts.slice(1).join(':');
    },
    async setup(username, password, role) {
      const usernameClean = String(username || '').trim().toLowerCase();
      if (usernameClean.length < 3) throw new Error('Username minimal 3 karakter.');
      if (String(password || '').length < 8) throw new Error('Password minimal 8 karakter.');
      if (H.db.collection('users').some(u => u.username === usernameClean)) throw new Error('Username sudah digunakan.');
      const user = {
        id: H.uid('usr'), username: usernameClean,
        displayName: 'Administrator', role: role || 'super_admin',
        employeeId: '', scope: { divisions: [], locations: [], positions: [] },
        passwordHash: await H.auth.hash(password), status: 'Aktif',
        createdAt: new Date().toISOString(), lastLogin: null
      };
      H.db.collection('users').unshift(user);
      H.log('create', 'access', user.id, 'Akun administrator awal dibuat');
      H.db.save(false);
      return user;
    },
    async login(username, password) {
      const key = nipKey(username);
      const u = H.db.collection('users').find(x => x.username === key && x.status === 'Aktif');
      if (!u || !(await H.auth.checkPassword(u, password))) throw new Error('Username atau password salah.');
      if (u.passwordSource === 'legacy') {
        const rec = legacyRecord(u.username);
        if (rec && typeof rec.mustChange === 'boolean') u.mustChange = rec.mustChange;
      }
      session = { userId: u.id, token: H.uid('tok'), loginAt: Date.now(), expiresAt: Date.now() + 8 * 3600000 };
      try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch (err) { /* abaikan */ }
      u.lastLogin = new Date().toISOString();
      H.log('login', 'access', u.id, 'Login berhasil');
      H.db.save(true);
      return u;
    },
    async checkPassword(u, password) {
      if (!u) return false;
      const pass = String(password == null ? '' : password);
      if (u.passwordSource === 'legacy') {
        const rec = legacyRecord(u.username);
        if (rec) return pass === String(rec.password == null ? '' : rec.password);
        if (u.passwordHash) return H.auth.verify(pass, u.passwordHash);
        return pass === String(u.username || '') || pass === String(u.nip || '');
      }
      if (u.passwordHash) return H.auth.verify(pass, u.passwordHash);
      if (u.defaultPassword != null) return pass === String(u.defaultPassword);
      if (u.autoProvisioned) return pass === String(u.username || '') || pass === String(u.nip || '');
      return false;
    },
    async setPassword(userId, newPassword) {
      const u = H.db.find('users', userId);
      if (!u) throw new Error('Akun tidak ditemukan.');
      const pass = String(newPassword == null ? '' : newPassword);
      if (pass.length < 6) throw new Error('Password minimal 6 karakter.');
      u.passwordHash = await H.auth.hash(pass);
      delete u.defaultPassword;
      u.mustChange = false;
      if (u.passwordSource === 'legacy' || u.employeeId) {
        const store = readLegacyAuth();
        const key = nipKey(u.username);
        const prev = store[key] || {};
        const nip = String(prev.nip || u.nip || u.username || '').trim() || u.username;
        store[key] = { nip, password: pass, mustChange: false, updatedAt: new Date().toISOString() };
        writeLegacyAuth(store);
      }
      H.log('edit', 'access', u.id, 'Password akun diubah pengguna');
      H.db.save(true);
      return u;
    },
    async changePassword(currentPassword, newPassword) {
      const u = H.auth.current();
      if (!u) throw new Error('Sesi tidak ditemukan. Silakan masuk kembali.');
      if (!(await H.auth.checkPassword(u, currentPassword))) throw new Error('Password saat ini salah.');
      return H.auth.setPassword(u.id, newPassword);
    },
    writeLegacyPassword(username, password, nip, mustChange) {
      const key = nipKey(username);
      if (!key) return;
      const store = readLegacyAuth();
      const prev = store[key] || {};
      store[key] = {
        nip: String(nip || prev.nip || username || '').trim(),
        password: String(password == null ? '' : password),
        mustChange: mustChange !== false,
        updatedAt: new Date().toISOString()
      };
      writeLegacyAuth(store);
    },
    passwordState(u) {
      if (!u) return '-';
      if (u.passwordSource === 'legacy') {
        const rec = legacyRecord(u.username);
        if (!rec) return 'Default (NIP)';
        return rec.mustChange ? 'Default (NIP)' : 'Sudah diubah';
      }
      if (u.defaultPassword != null) return 'Default';
      if (u.passwordHash) return 'Diatur admin';
      return 'Belum diatur';
    },
    provisionEmployees() {
      const employees = Array.isArray(data.employees) ? data.employees : [];
      const users = H.db.collection('users');
      const legacy = readLegacyAuth();
      const byName = {};
      users.forEach(u => { byName[nipKey(u.username)] = u; });
      let changed = false, legacyChanged = false;
      employees.forEach(emp => {
        if (!emp) return;
        const nip = String(emp.nip || emp.nik || '').trim();
        const key = nipKey(nip);
        if (!key) return;
        const name = String(emp.name || emp.fullName || '').trim();
        const inactive = /nonaktif|tidak aktif|inactive|resign|keluar/i.test(String(emp.status || ''));
        let u = byName[key];
        if (!u) {
          u = {
            id: H.uid('usr'), username: key, displayName: name || nip,
            employeeId: emp.id || '', role: 'employee',
            scope: { divisions: [], locations: [], positions: [] },
            status: inactive ? 'Nonaktif' : 'Aktif',
            passwordSource: 'legacy',
            mustChange: legacy[key] ? !!legacy[key].mustChange : true,
            createdAt: new Date().toISOString(), lastLogin: null, autoProvisioned: true
          };
          users.push(u); byName[key] = u; changed = true;
        } else {
          if (name && u.displayName !== name) { u.displayName = name; changed = true; }
          if (emp.id && u.employeeId !== emp.id) { u.employeeId = emp.id; changed = true; }
          if (u.role === 'employee' && !u.passwordSource) { u.passwordSource = 'legacy'; changed = true; }
          if (u.passwordSource === 'legacy' && legacy[key] && typeof legacy[key].mustChange === 'boolean' && u.mustChange !== !!legacy[key].mustChange) {
            u.mustChange = !!legacy[key].mustChange; changed = true;
          }
          if (u.autoProvisioned && !u.statusManual) {
            const target = inactive ? 'Nonaktif' : 'Aktif';
            if (u.status !== target) { u.status = target; changed = true; }
          }
        }
        if (!legacy[key]) {
          legacy[key] = { nip, password: nip, mustChange: true, updatedAt: new Date().toISOString() };
          legacyChanged = true;
        }
      });
      if (legacyChanged) writeLegacyAuth(legacy);
      if (changed) H.db.save(true);
      return changed;
    },
    ensureDefaultAdmin() {
      const users = H.db.collection('users');
      const activeAdmin = users.find(u => u.status === 'Aktif' && (u.role === 'super_admin' || u.role === 'hr_admin'));
      if (activeAdmin) return activeAdmin;
      let u = users.find(x => x.username === 'admin');
      if (u) {
        if (u.status !== 'Aktif') { u.status = 'Aktif'; H.db.save(true); }
        return u;
      }
      u = {
        id: H.uid('usr'), username: 'admin', displayName: 'Administrator',
        employeeId: '', role: 'super_admin',
        scope: { divisions: [], locations: [], positions: [] },
        passwordHash: '', defaultPassword: 'admin123', status: 'Aktif',
        createdAt: new Date().toISOString(), lastLogin: null, mustChange: false, autoProvisioned: true
      };
      users.unshift(u);
      H.db.save(true);
      return u;
    },
    signInAs(userId) {
      const u = H.db.find('users', userId);
      if (!u || u.status !== 'Aktif') return null;
      session = { userId: u.id, token: H.uid('tok'), loginAt: Date.now(), expiresAt: Date.now() + 8 * 3600000 };
      try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch (err) { /* abaikan */ }
      u.lastLogin = new Date().toISOString();
      H.db.save(true);
      return u;
    },
    restore() {
      try {
        const raw = sessionStorage.getItem(SESSION_KEY);
        if (!raw) return null;
        const s = JSON.parse(raw);
        if (!s.expiresAt || s.expiresAt < Date.now()) { sessionStorage.removeItem(SESSION_KEY); return null; }
        const u = H.db.find('users', s.userId);
        if (!u || u.status !== 'Aktif') return null;
        if (u.passwordSource === 'legacy') {
          const rec = legacyRecord(u.username);
          if (rec && typeof rec.mustChange === 'boolean') u.mustChange = rec.mustChange;
        }
        session = s;
        return u;
      } catch (err) { return null; }
    },
    logout() {
      if (session) H.log('logout', 'access', session.userId, 'Logout');
      session = null;
      try { sessionStorage.removeItem(SESSION_KEY); } catch (err) { /* abaikan */ }
    },
    current() {
      if (!session) return null;
      const u = H.db.find('users', session.userId);
      return u && u.status === 'Aktif' ? u : null;
    },
    isSetup() { return H.db.collection('users').length > 0; }
  };

  H.can = function (module, action) {
    const u = H.auth.current();
    if (!u) return false;
    const roles = H.PERMISSIONS[u.role];
    if (!roles) return false;
    if (roles === ALL || roles instanceof Object && Object.getPrototypeOf(roles) !== Object.prototype) return true;
    const allowed = roles[module] || [];
    return allowed.indexOf(action) >= 0 || allowed.indexOf('config') >= 0 && action === 'config';
  };

  H.require = function (module, action) {
    if (H.can(module, action)) return true;
    toast('Akses ditolak: peran Anda tidak memiliki kewenangan ' + action + ' pada modul ini.', 'error');
    return false;
  };

  H.scope = {
    divisions() {
      const u = H.auth.current();
      if (!u || u.role === 'super_admin' || u.role === 'hr_admin' || u.role === 'hr_manager') return null;
      const scope = u.scope || {};
      return Array.isArray(scope.divisions) && scope.divisions.length ? scope.divisions : null;
    },
    employeeIds() {
      const u = H.auth.current();
      if (!u) return [];
      if (u.role === 'super_admin' || u.role === 'hr_admin' || u.role === 'hr_manager') return data.employees.map(e => e.id);
      if (u.role === 'employee') return u.employeeId ? [u.employeeId] : [];
      const divisions = H.scope.divisions();
      return data.employees.filter(e => !divisions || divisions.indexOf(e.department) >= 0).map(e => e.id);
    },
    canSeeEmployee(employeeId) {
      const u = H.auth.current();
      if (!u) return false;
      if (u.role === 'super_admin' || u.role === 'hr_admin' || u.role === 'hr_manager') return true;
      if (u.role === 'employee') return u.employeeId === employeeId;
      const divisions = H.scope.divisions();
      const emp = data.employees.find(e => e.id === employeeId);
      return !!emp && (!divisions || divisions.indexOf(emp.department) >= 0);
    }
  };

  /* ---------- Audit ---------- */
  H.log = function (action, module, recordId, detail) {
    const u = H.auth.current();
    H.db.collection('auditLogs').unshift({
      id: H.uid('log'), at: new Date().toISOString(),
      userId: u ? u.id : 'system', username: u ? u.username : 'system',
      role: u ? u.role : '-', action, module, recordId: recordId || '',
      detail: String(detail || '').slice(0, 400)
    });
    const logs = H.db.collection('auditLogs');
    if (logs.length > 2000) logs.length = 2000;
  };

  /* ---------- Notifikasi ---------- */
  H.notifications = {
    refresh() {
      const generated = [];
      const add = (key, type, title, text, href, severity) => generated.push({ id: 'n_' + key, key, type, title, text, href: href || '#enterprise/notifications', severity: severity || 'info', at: new Date().toISOString() });

      const pending = H.db.collection('approvals').filter(a => a.status === 'Pending').length;
      if (pending) add('approval_pending', 'approval', 'Persetujuan menunggu', pending + ' pengajuan menunggu keputusan Anda.', '#enterprise/workflow', 'warning');

      const today = H.today();
      const soon = new Date(); soon.setDate(soon.getDate() + 30);
      const soonISO = soon.getFullYear() + '-' + pad(soon.getMonth() + 1) + '-' + pad(soon.getDate());
      data.employees.forEach(e => {
        if (e.contractEnd && e.contractEnd >= today && e.contractEnd <= soonISO)
          add('contract_' + e.id, 'contract', 'Kontrak segera berakhir', (e.name || e.fullName) + ' — ' + H.dateLabel(e.contractEnd), '#employees', 'warning');
        if (e.birthDate && e.birthDate.slice(5) === today.slice(5))
          add('birthday_' + e.id, 'birthday', 'Ulang tahun karyawan', (e.name || e.fullName) + ' hari ini.', '#employees', 'success');
        const join = String(e.joinDate || '').slice(5);
        if (join && join === today.slice(5))
          add('anniversary_' + e.id, 'anniversary', 'Hari ulang tahun kerja', (e.name || e.fullName) + ' merayakan masa kerja.', '#employees', 'info');
      });
      H.db.collection('documents').forEach(doc => {
        if (doc.expiryDate && doc.expiryDate >= today && doc.expiryDate <= soonISO)
          add('doc_' + doc.id, 'document', 'Dokumen segera kedaluwarsa', (doc.name || doc.type || 'Dokumen') + ' — ' + H.dateLabel(doc.expiryDate), '#enterprise/documents', 'warning');
      });
      H.db.collection('trainings').forEach(t => {
        if (t.status === 'Direncanakan' && t.start >= today && t.start <= soonISO)
          add('training_' + t.id, 'training', 'Pelatihan terjadwal', (t.name || 'Pelatihan') + ' — ' + H.dateLabel(t.start), '#enterprise/training', 'info');
      });
      const anomalies = data.attendance.filter(a => a.code === 'A').length;
      if (anomalies) add('att_anomaly', 'anomaly', 'Anomali kehadiran', anomalies + ' catatan alpa pada periode tersimpan.', '#attendance', 'warning');
      H.db.collection('payrollRuns').forEach(r => {
        if (r.status === 'Draft') add('payroll_' + r.id, 'payroll', 'Payroll siap diproses', 'Periode ' + r.period + ' menunggu persetujuan.', '#enterprise/payroll', 'warning');
      });

      const read = {};
      H.db.collection('notifications').forEach(n => { if (n.read) read[n.id] = true; });
      generated.forEach(n => { if (read[n.id]) n.read = true; });
      data.notifications = generated;
      return generated;
    },
    unread() { return H.db.collection('notifications').filter(n => !n.read).length; },
    markRead(id) {
      const n = H.db.find('notifications', id);
      if (n) { n.read = true; H.db.save(false); }
    },
    markAllRead() {
      H.db.collection('notifications').forEach(n => { n.read = true; });
      H.db.save(false);
    }
  };

  /* ---------- Workflow ---------- */
  H.workflow = {
    config(type) { return H.db.collection('workflowConfigs').find(w => w.type === type && w.active !== false); },
    start(type, refId, meta) {
      const cfg = H.workflow.config(type);
      if (!cfg || !cfg.levels || !cfg.levels.length) return null;
      const approval = {
        id: H.uid('appr'), type, refId: refId || '',
        title: meta && meta.title || type, requesterId: meta && meta.requesterId || (H.auth.current() || {}).id || '',
        status: 'Pending', currentStep: 0, createdAt: new Date().toISOString(),
        steps: cfg.levels.map((lvl, i) => ({
          index: i, role: lvl.role, label: H.ROLES[lvl.role] || lvl.role,
          status: i === 0 ? 'Pending' : 'Waiting', approverId: null,
          delegateTo: null, actedAt: null, note: ''
        })),
        history: [{ at: new Date().toISOString(), actor: (H.auth.current() || {}).username || 'system', action: 'Diajukan', note: '' }]
      };
      H.db.collection('approvals').unshift(approval);
      H.log('submit', 'workflow', approval.id, 'Workflow ' + type + ' dimulai');
      return approval;
    },
    pendingForUser() {
      const u = H.auth.current();
      if (!u) return [];
      return H.db.collection('approvals').filter(a => {
        if (a.status !== 'Pending') return false;
        const step = a.steps[a.currentStep];
        if (!step) return false;
        if (u.role === 'super_admin') return true;
        return step.role === u.role || (step.delegateTo && step.delegateTo === u.id);
      });
    },
    decide(id, decision, note) {
      const a = H.db.find('approvals', id);
      const u = H.auth.current();
      if (!a || a.status !== 'Pending') throw new Error('Pengajuan tidak ditemukan atau sudah selesai.');
      const step = a.steps[a.currentStep];
      if (!step) throw new Error('Langkah persetujuan tidak valid.');
      if (!(u.role === 'super_admin' || step.role === u.role || step.delegateTo === u.id))
        throw new Error('Bukan kewenangan Anda pada tahap ini.');
      if (['approve', 'reject', 'revise'].indexOf(decision) < 0) throw new Error('Keputusan tidak dikenal.');
      step.approverId = u.id;
      step.actedAt = new Date().toISOString();
      step.note = String(note || '');
      step.status = decision === 'approve' ? 'Approved' : decision === 'reject' ? 'Rejected' : 'Revision';
      a.history.push({ at: step.actedAt, actor: u.username, action: decision, note: step.note, level: step.index + 1 });
      if (decision === 'reject') a.status = 'Rejected';
      else if (decision === 'revise') a.status = 'Revision';
      else if (a.currentStep + 1 < a.steps.length) {
        a.currentStep++;
        a.steps[a.currentStep].status = 'Pending';
      } else a.status = 'Approved';
      H.log(decision, 'workflow', a.id, 'Tahap ' + (step.index + 1) + ' — ' + decision);
      if (a.status === 'Approved' && typeof H.workflow.onComplete[a.type] === 'function') {
        H.workflow.onComplete[a.type](a);
      }
      H.db.save(true);
      return a;
    },
    delegate(id, userId) {
      const a = H.db.find('approvals', id);
      if (!a || a.status !== 'Pending') throw new Error('Pengajuan tidak aktif.');
      const u = H.auth.current();
      const step = a.steps[a.currentStep];
      if (!(u && (u.role === 'super_admin' || step.role === u.role))) throw new Error('Tidak ada kewenangan delegasi.');
      step.delegateTo = userId;
      a.history.push({ at: new Date().toISOString(), actor: u.username, action: 'Delegasi', note: 'Didelegasikan ke ' + (H.db.find('users', userId) || {}).username });
      H.log('delegate', 'workflow', a.id, 'Delegasi persetujuan');
      H.db.save(true);
    },
    onComplete: {}
  };

  H.workflow.onComplete.leave = a => {
    const l = data.leaves.find(x => x.id === a.refId);
    if (l) l.status = 'Disetujui';
  };
  H.workflow.onComplete.payroll = a => {
    const run = H.db.find('payrollRuns', a.refId);
    if (run) { run.status = 'Disetujui'; H.payroll && H.payroll.syncPayslips(run.id, 'Disetujui'); }
  };
  H.workflow.onComplete.career = a => {
    const m = H.db.find('careerMoves', a.refId);
    if (m) m.status = 'Disetujui';
  };
  H.workflow.onComplete.recruitment = a => {
    const r = H.db.find('requisitions', a.refId);
    if (r) r.status = 'Disetujui';
  };
  H.workflow.onComplete.document = a => {
    const d = H.db.find('documentRequests', a.refId);
    if (d) d.status = 'Disetujui';
  };

  /* ---------- Ekspor ---------- */
  H.download = function (filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  H.csvCell = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  H.toCSV = rows => '\ufeff' + rows.map(r => r.map(H.csvCell).join(',')).join('\r\n');
  H.downloadCSV = function (filename, rows) { H.download(filename, H.toCSV(rows), 'text/csv;charset=utf-8'); };
  H.downloadJSON = function (filename, obj) { H.download(filename, JSON.stringify(obj, null, 2), 'application/json;charset=utf-8'); };
  H.printReport = function (title, rows, subtitle) {
    const head = rows.length ? Object.keys(rows[0]) : [];
    const area = document.getElementById('printArea');
    if (!area) { window.print(); return; }
    area.innerHTML =
      '<div class="print-head"><h2>' + H.esc(title) + '</h2><p>' + H.esc(subtitle || '') + '</p>' +
      '<p>' + H.esc(data.settings.companyName || '') + ' · ' + H.dateTime(new Date().toISOString()) + '</p></div>' +
      '<table class="print-table"><thead><tr>' + head.map(h => '<th>' + H.esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map(r => '<tr>' + head.map(h => '<td>' + H.esc(r[h]) + '</td>').join('') + '</tr>').join('') +
      '</tbody></table><div class="print-footer"><span>' + H.esc(title) + '</span><span>Dihasilkan otomatis oleh HRM Pro</span></div>';
    window.print();
  };

  /* ---------- Bootstrap data ---------- */
  H.ensureData();
  H.notifications.refresh();
})();
