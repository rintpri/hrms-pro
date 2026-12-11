/* ============================================================
   HRM Pro Enterprise — Skala Upah Otomatis
   Membentuk matriks upah dari UMK yang sudah diisi pada modul
   Pesangon, lalu dikalikan rasio jabatan, masa kerja, dan
   keterampilan yang dapat diedit.

   Catatan: rasio bawaan adalah contoh kebijakan internal, bukan
   ketentuan hukum. Nominal UMK dan rasio wajib diverifikasi.
   ============================================================ */
(function () {
  'use strict';
  const H = window.HRMS;
  if (!H) return;
  const S = H.ui.special;
  const esc = H.esc;

  const STORE_KEY = 'hrms_wage_scale_v1';
  const SETTINGS_VERSION = 3;
  const POSITION_VERSION = 2;
  const TENURE_VERSION = 3;

  const DEFAULT_SETTINGS = {
    version: SETTINGS_VERSION,
    basis: 'UU No. 27 Tahun 2026',
    umkRefKey: 'umk_bekasi_2026',
    umkAmount: 0,
    rounding: 1000,
    positions: [
      { key: 'staff', label: 'Staff', factor: 1.00 },
      { key: 'pelaksana', label: 'Pelaksana', factor: 1.00 },
      { key: 'operator', label: 'Operator', factor: 1.03 },
      { key: 'driver', label: 'Driver', factor: 1.03 },
      { key: 'co_driver', label: 'Co Driver', factor: 1.00 },
      { key: 'senior_staff', label: 'Senior Staff', factor: 1.12 },
      { key: 'supervisor', label: 'Supervisor', factor: 1.25 },
      { key: 'manager', label: 'Manajer', factor: 1.50 },
      { key: 'senior_manager', label: 'Senior Manajer', factor: 1.75 }
    ],
    skills: [
      { key: 'dasar', label: 'Dasar', factor: 1.00 },
      { key: 'terampil', label: 'Terampil', factor: 1.05 },
      { key: 'mahir', label: 'Mahir', factor: 1.10 },
      { key: 'ahli', label: 'Ahli', factor: 1.18 }
    ],
    tenureBands: [
      { key: 't1', label: '1 – <3 tahun', minYears: 1, factor: 1.03 },
      { key: 't3', label: '3 – <7 tahun', minYears: 3, factor: 1.06 },
      { key: 't7', label: '7 – <15 tahun', minYears: 7, factor: 1.10 },
      { key: 't15', label: '15 – <20 tahun', minYears: 15, factor: 1.15 },
      { key: 't20', label: '>20 tahun', minYears: 20, factor: 1.20 }
    ]
  };

  let store = null;
  let umkDraft = null;
  let dirty = false;

  /* ---------- Utilitas ---------- */
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function notify(message, type) {
    if (typeof toast === 'function') toast(message, type || 'success');
  }

  function normalizeRows(defaults, saved, needsYears) {
    const source = Array.isArray(saved) && saved.length ? saved : defaults;
    return source.filter(r => r && typeof r === 'object').map((r, i) => {
      const row = {
        key: String(r.key || (needsYears ? 'tenure' : 'row') + '_' + i + '_' + Date.now().toString(36)),
        label: String(r.label || '').trim() || ('Baris ' + (i + 1)),
        factor: Math.max(0.01, H.num(r.factor) || 1)
      };
      if (needsYears) row.minYears = Math.max(0, H.num(r.minYears));
      return row;
    });
  }

  /* Pisahkan "Staff / Pelaksana" dan tambahkan jabatan operasional baru. */
  function migratePositions(savedPositions) {
    const list = (Array.isArray(savedPositions) ? savedPositions : [])
      .map(p => Object.assign({}, p)).filter(Boolean);
    const entryKeys = ['staff', 'pelaksana', 'operator', 'driver', 'co_driver'];
    const existing = {};
    list.forEach(p => { if (p && entryKeys.indexOf(p.key) >= 0) existing[p.key] = p; });
    if (existing.staff && /staff\s*[\/&]\s*pelaksana/i.test(String(existing.staff.label || ''))) {
      existing.staff.label = 'Staff';
    }
    const firstEntry = list.findIndex(p => p && entryKeys.indexOf(p.key) >= 0);
    const insertAt = firstEntry >= 0 ? firstEntry : 0;
    const others = list.filter(p => !(p && entryKeys.indexOf(p.key) >= 0));
    const block = entryKeys.map(key => {
      if (existing[key]) return existing[key];
      const def = DEFAULT_SETTINGS.positions.find(p => p.key === key);
      return def ? clone(def) : null;
    }).filter(Boolean);
    const before = list.slice(0, insertAt).filter(p => !(p && entryKeys.indexOf(p.key) >= 0)).length;
    others.splice(before, 0, ...block);
    return others;
  }

  /* Rentang masa kerja baru: 1–<3, 3–<7, 7–<15, 15–<20, dan >20 tahun. */
  function migrateTenureBands(savedBands) {
    const list = (Array.isArray(savedBands) ? savedBands : []).filter(r => r && typeof r === 'object');
    return DEFAULT_SETTINGS.tenureBands.map(def => {
      const row = clone(def);
      const match = list.find(r => H.num(r.minYears) === def.minYears);
      if (match) row.factor = Math.max(0.01, H.num(match.factor) || def.factor);
      return row;
    });
  }

  function loadStore() {
    let parsed = null;
    try {
      const raw = localStorage.getItem(STORE_KEY);
      parsed = raw ? JSON.parse(raw) : null;
    } catch (err) { parsed = null; }
    const base = clone(DEFAULT_SETTINGS);
    const saved = parsed && parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {};
    const savedVersion = H.num(saved.version);
    const out = Object.assign({}, base, saved);
    out.basis = String(saved.basis || base.basis).trim() || base.basis;
    out.umkRefKey = String(saved.umkRefKey || base.umkRefKey).trim() || base.umkRefKey;
    out.umkAmount = Math.max(0, H.num(saved.umkAmount));
    out.rounding = Math.max(1, H.num(saved.rounding) || base.rounding);
    const positionSource = savedVersion < POSITION_VERSION
      ? migratePositions(saved.positions || base.positions)
      : saved.positions;
    out.positions = normalizeRows(base.positions, positionSource, false);
    out.skills = normalizeRows(base.skills, saved.skills, false);
    const tenureSource = savedVersion < TENURE_VERSION
      ? migrateTenureBands(saved.tenureBands)
      : saved.tenureBands;
    out.tenureBands = normalizeRows(base.tenureBands, tenureSource, true);
    out.employeeMap = saved.employeeMap && typeof saved.employeeMap === 'object' && !Array.isArray(saved.employeeMap)
      ? saved.employeeMap : {};
    out.version = Math.max(SETTINGS_VERSION, savedVersion);
    return { settings: out };
  }

  function persist() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ settings: store.settings, updatedAt: new Date().toISOString() }));
    } catch (err) { /* abaikan */ }
  }

  function ensure() {
    if (!store) store = loadStore();
    if (umkDraft == null) umkDraft = severanceUmk();
  }

  function severanceReferences() {
    try {
      return H.severance && typeof H.severance.wageReferences === 'function' ? H.severance.wageReferences() : [];
    } catch (err) { return []; }
  }

  function currentReference() {
    const refs = severanceReferences();
    return refs.find(r => r.key === store.settings.umkRefKey) || refs[0] || null;
  }

  function severanceUmk() {
    const ref = currentReference();
    if (ref) return Math.max(0, H.num(ref.amount));
    return Math.max(0, H.num(store.settings.umkAmount));
  }

  function effectiveUmk() {
    return Math.max(0, H.num(umkDraft != null ? umkDraft : severanceUmk()));
  }

  function roundingValue() {
    return Math.max(1, H.num(store.settings.rounding) || 1000);
  }

  function sortedTenure() {
    return (store.settings.tenureBands || []).slice().sort((a, b) => H.num(a.minYears) - H.num(b.minYears));
  }

  function tenureFactor(years) {
    const bands = sortedTenure();
    if (!bands.length) return 1;
    let factor = Math.max(0.01, H.num(bands[0].factor) || 1);
    bands.forEach(b => {
      if (Math.max(0, H.num(years)) >= H.num(b.minYears)) factor = Math.max(0.01, H.num(b.factor) || 1);
    });
    return factor;
  }

  function wageFor(position, skill, years) {
    const raw = effectiveUmk()
      * Math.max(0.01, H.num(position && position.factor) || 1)
      * Math.max(0.01, H.num(skill && skill.factor) || 1)
      * tenureFactor(years);
    const step = roundingValue();
    return Math.max(0, Math.round(raw / step) * step);
  }

  /* ---------- Simulasi per karyawan ---------- */
  const POSITION_HINTS = {
    senior_manager: ['senior manager', 'general manager', 'direktur', 'director', 'vice president', 'chief'],
    manager: ['manager', 'manajer', 'kepala', 'head', 'kabag', 'kadiv'],
    supervisor: ['supervisor', 'spv', 'koordinator', 'coordinator', 'team lead'],
    senior_staff: ['senior', 'lead', 'specialist', 'engineer', 'developer', 'designer', 'accountant', 'akuntan', 'analyst', 'analis', 'konsultan', 'consultant'],
    co_driver: ['co driver', 'codriver', 'asisten driver', 'kenek'],
    driver: ['driver', 'sopir', 'pengemudi'],
    operator: ['operator', 'mesin', 'produksi', 'forklift', 'alat berat'],
    pelaksana: ['pelaksana', 'lapangan', 'umum', 'helper', 'buruh'],
    staff: ['staff', 'staf', 'officer', 'admin', 'marketer', 'recruiter', 'assistant', 'asisten']
  };

  function normalizeText(value) {
    return String(value == null ? '' : value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function employeeList() {
    const source = (typeof data !== 'undefined' && data && Array.isArray(data.employees)) ? data.employees.slice() : [];
    return source.sort((a, b) => {
      const nameA = String(a.name || a.fullName || '');
      const nameB = String(b.name || b.fullName || '');
      return nameA.localeCompare(nameB, 'id', { sensitivity: 'base', numeric: true }) ||
        String(a.nip || '').localeCompare(String(b.nip || ''), 'id', { sensitivity: 'base', numeric: true });
    });
  }

  function tenureYears(joinDate) {
    const text = String(joinDate || '').trim();
    if (!text) return null;
    const start = new Date(text + 'T00:00:00');
    if (isNaN(start.getTime())) return null;
    const years = (Date.now() - start.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
    return Math.round(Math.max(0, years) * 10) / 10;
  }

  function inferPositionKey(positionLabel) {
    const positions = store.settings.positions || [];
    if (!positions.length) return '';
    const text = normalizeText(positionLabel);
    // Label spesifik (mis. "Lead Developer") diprioritaskan sebelum heuristic level umum.
    let matched = '';
    let matchedLength = 0;
    positions.forEach(p => {
      const label = normalizeText(p.label);
      if (!label) return;
      if (text && text.indexOf(label) >= 0 && label.length > matchedLength) {
        matched = p.key;
        matchedLength = label.length;
      }
    });
    if (matched) return matched;
    for (const key of ['senior_manager', 'manager', 'supervisor', 'senior_staff', 'co_driver', 'driver', 'operator', 'pelaksana', 'staff']) {
      if (!positions.some(p => p.key === key)) continue;
      if ((POSITION_HINTS[key] || []).some(hint => text.indexOf(hint) >= 0)) return key;
    }
    return (positions.find(p => p.key === 'staff') || positions[0]).key;
  }

  function mappingFor(emp) {
    const positions = store.settings.positions || [];
    const skills = store.settings.skills || [];
    const saved = (store.settings.employeeMap || {})[emp.id] || {};
    let positionKey = saved.positionKey;
    if (!positions.some(p => p.key === positionKey)) positionKey = inferPositionKey(emp.position);
    let skillKey = saved.skillKey;
    if (!skills.some(s => s.key === skillKey)) skillKey = (skills.find(s => s.key === 'dasar') || skills[0] || {}).key || '';
    return { positionKey, skillKey };
  }

  function employeeRows() {
    ensure();
    return employeeList().map(emp => {
      const mapping = mappingFor(emp);
      const position = (store.settings.positions || []).find(p => p.key === mapping.positionKey) || null;
      const skill = (store.settings.skills || []).find(s => s.key === mapping.skillKey) || null;
      const years = tenureYears(emp.joinDate);
      const wage = wageFor(position, skill, years == null ? 0 : years);
      const current = H.num(emp.salary);
      return {
        emp, name: String(emp.name || emp.fullName || '').trim(), position, skill,
        years, wage, current, diff: current > 0 ? wage - current : null
      };
    });
  }

  function employeeSummary(rows) {
    const active = rows.filter(r => String(r.emp.status || '') === 'Aktif').length;
    const totalWage = rows.reduce((sum, r) => sum + r.wage, 0);
    const paid = rows.filter(r => r.current > 0);
    const totalCurrent = paid.reduce((sum, r) => sum + r.current, 0);
    const totalDiff = paid.reduce((sum, r) => sum + (r.wage - r.current), 0);
    const above = paid.filter(r => r.wage > r.current).length;
    const below = paid.filter(r => r.wage < r.current).length;
    const same = paid.length - above - below;
    const noSalary = rows.length - paid.length;
    const noJoin = rows.filter(r => r.years == null).length;
    const belowUmk = effectiveUmk() ? rows.filter(r => r.wage < effectiveUmk()).length : 0;
    const totalYears = rows.filter(r => r.years != null).reduce((sum, r) => sum + r.years, 0);
    const avgYears = rows.length - noJoin ? totalYears / (rows.length - noJoin) : 0;
    return { active, totalWage, totalCurrent, totalDiff, above, below, same, noSalary, noJoin, belowUmk, avgYears, paidCount: paid.length };
  }

  function signedMoney(value) {
    const n = H.num(value);
    if (!n) return H.money(0);
    return (n > 0 ? '+' : '−') + H.money(Math.abs(n));
  }

  function factorNote(row) {
    if (!effectiveUmk()) return 'UMK dasar belum diisi';
    return H.num(row.position && row.position.factor).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '× jabatan · ' +
      tenureFactor(row.years == null ? 0 : row.years).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '× masa kerja · ' +
      H.num(row.skill && row.skill.factor).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '× keterampilan';
  }

  function employeeSimHTML() {
    const rows = employeeRows();
    const s = employeeSummary(rows);
    const canEdit = H.can('payroll', 'edit');
    const positions = store.settings.positions || [];
    const skills = store.settings.skills || [];
    const header = '<div class="card-header"><div><h3>Simulasi per karyawan</h3><p>Upah simulasi dihitung dari level jabatan, masa kerja, dan asumsi keterampilan setiap karyawan.</p></div>' +
      '<div class="header-actions">' +
      (canEdit ? '<button class="btn btn-ghost btn-sm" data-ws-emp-auto title="Kembalikan semua pemetaan ke otomatis"><svg class="icon"><use href="#i-refresh"/></svg> Pemetaan otomatis</button>' : '') +
      '<button class="btn btn-secondary btn-sm" data-ws-emp-export><svg class="icon"><use href="#i-download"/></svg> CSV</button>' +
      '<button class="btn btn-secondary btn-sm" data-ws-emp-print><svg class="icon"><use href="#i-printer"/></svg> Cetak</button>' +
      '</div></div>';
    if (!effectiveUmk()) {
      return '<div class="card ent-card">' + header +
        '<div class="empty-state"><svg class="icon"><use href="#i-info"/></svg><p>Isi UMK dasar untuk menghitung simulasi per karyawan.</p></div></div>';
    }
    if (!rows.length) {
      return '<div class="card ent-card">' + header +
        '<div class="empty-state"><p>Belum ada data karyawan.</p></div></div>';
    }
    return '<div class="card ent-card">' + header +
      '<div class="ent-kpis ws-kpis">' +
      kpi('Karyawan', rows.length, s.active + ' aktif') +
      kpi('Total upah simulasi', H.money(s.totalWage), 'seluruh karyawan') +
      kpi('Total gaji pokok', H.money(s.totalCurrent), s.noSalary ? s.noSalary + ' belum diisi' : s.paidCount + ' karyawan') +
      kpi('Selisih', signedMoney(s.totalDiff), s.above + ' di atas · ' + s.below + ' di bawah') +
      '</div>' +
      '<div class="table-wrap"><table class="table ws-table ws-emp-table"><thead><tr>' +
      '<th>Karyawan</th><th>Jabatan aktual</th><th>Masa kerja</th><th>Level skala</th><th>Keterampilan</th><th>Upah simulasi</th><th>Gaji pokok</th><th>Selisih</th>' +
      '</tr></thead><tbody>' +
      rows.map(row => {
        const emp = row.emp;
        const diffClass = row.diff == null ? 'ws-diff-none' : row.diff > 0 ? 'ws-diff-up' : row.diff < 0 ? 'ws-diff-down' : 'ws-diff-same';
        const diffText = row.diff == null ? 'Gaji belum diisi' : row.diff === 0 ? 'Sesuai' : signedMoney(row.diff);
        const tenureText = row.years == null ? '—' : row.years.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' th';
        return '<tr>' +
          '<td><div class="ws-emp-name"><strong>' + esc(row.name || 'Tanpa nama') + '</strong><small>' + esc(emp.nip || '—') + ' · ' + esc(emp.status || 'Tanpa status') + '</small></div></td>' +
          '<td>' + esc(emp.position || 'Belum diisi') + '</td>' +
          '<td>' + esc(tenureText) + (emp.joinDate ? '<small class="ws-factor-note">' + esc(H.dateLabel(emp.joinDate)) + '</small>' : '') + '</td>' +
          '<td><select class="select ws-emp-select" data-ws-emp="position" data-emp="' + esc(emp.id) + '">' +
          positions.map(p => '<option value="' + esc(p.key) + '"' + (p.key === (row.position && row.position.key) ? ' selected' : '') + '>' + esc(p.label) + '</option>').join('') +
          '</select></td>' +
          '<td><select class="select ws-emp-select" data-ws-emp="skill" data-emp="' + esc(emp.id) + '">' +
          skills.map(sk => '<option value="' + esc(sk.key) + '"' + (sk.key === (row.skill && row.skill.key) ? ' selected' : '') + '>' + esc(sk.label) + '</option>').join('') +
          '</select></td>' +
          '<td class="ws-wage"><strong>' + H.money(row.wage) + '</strong><small class="ws-factor-note">' + esc(factorNote(row)) + '</small></td>' +
          '<td class="ws-wage">' + (row.current > 0 ? H.money(row.current) : '<span class="ws-muted">Belum diisi</span>') + '</td>' +
          '<td><span class="ws-diff ' + diffClass + '">' + esc(diffText) + '</span></td>' +
          '</tr>';
      }).join('') +
      '</tbody></table></div>' +
      '<div class="ws-emp-notes">' +
      '<span>Rata-rata masa kerja <b>' + s.avgYears.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' tahun</b></span>' +
      (s.noJoin ? '<span><b>' + s.noJoin + '</b> karyawan tanpa tanggal bergabung</span>' : '') +
      (s.noSalary ? '<span><b>' + s.noSalary + '</b> karyawan tanpa gaji pokok</span>' : '') +
      (s.same ? '<span><b>' + s.same + '</b> sudah sesuai</span>' : '') +
      (s.belowUmk ? '<span><b>' + s.belowUmk + '</b> di bawah UMK</span>' : '') +
      '</div>' +
      '<div class="note-box" style="margin-top:12px"><svg class="icon"><use href="#i-info"/></svg><span><b>Pemetaan jabatan.</b> Level skala dipetakan otomatis dari nama jabatan dan dapat diubah per karyawan. Masa kerja dihitung dari tanggal bergabung sampai hari ini. Keterampilan bawaan adalah <b>' + esc((skills.find(x => x.key === 'dasar') || skills[0] || {}).label || '—') + '</b>; ubah bila perlu. Nilai ini hanya simulasi dan tidak mengubah payroll.</span></div>' +
      '</div>';
  }

  function matrixData() {
    const cols = sortedTenure();
    const positions = store.settings.positions || [];
    const skills = store.settings.skills || [];
    const groups = positions.map(position => ({
      position,
      skills: skills.map(skill => ({
        skill,
        wages: cols.map(col => wageFor(position, skill, col.minYears))
      }))
    }));
    const rows = [];
    groups.forEach(group => group.skills.forEach(item => rows.push({
      position: group.position.label,
      skill: item.skill.label,
      wages: item.wages
    })));
    return { cols, groups, rows };
  }

  function summaryData() {
    const data = matrixData();
    const all = data.rows.reduce((acc, row) => acc.concat(row.wages), []);
    const min = all.length ? Math.min.apply(null, all) : 0;
    const max = all.length ? Math.max.apply(null, all) : 0;
    const umk = effectiveUmk();
    return {
      umk,
      min,
      max,
      ratio: umk > 0 ? max / umk : 0,
      positions: (store.settings.positions || []).length,
      skills: (store.settings.skills || []).length,
      bands: data.cols.length
    };
  }

  /* ---------- Baca input ---------- */
  function readSettingsFromDOM() {
    const basis = document.getElementById('wsBasis');
    const rounding = document.getElementById('wsRounding');
    const umk = document.getElementById('wsUmk');
    if (basis) store.settings.basis = String(basis.value || '').trim() || DEFAULT_SETTINGS.basis;
    if (rounding) store.settings.rounding = Math.max(1, H.num(rounding.value) || 1000);
    if (umk) umkDraft = Math.max(0, H.num(umk.value));

    ['positions', 'skills', 'tenureBands'].forEach(group => {
      document.querySelectorAll('[data-ws-group="' + group + '"]').forEach(el => {
        const row = (store.settings[group] || []).find(r => r.key === el.dataset.key);
        if (!row) return;
        const prop = el.dataset.prop;
        if (prop === 'label') row.label = String(el.value || '').trim() || row.label;
        else if (prop === 'factor') row.factor = Math.max(0.01, H.num(el.value));
        else if (prop === 'minYears') row.minYears = Math.max(0, H.num(el.value));
      });
    });
  }

  /* ---------- Render ---------- */
  function kpi(label, value, note) {
    return '<div class="ent-kpi"><span>' + esc(label) + '</span><strong>' + value + '</strong>' +
      (note ? '<small>' + esc(note) + '</small>' : '') + '</div>';
  }

  function summaryHTML() {
    const s = summaryData();
    return '<div class="ent-kpis ws-kpis">' +
      kpi('UMK dasar', s.umk ? H.money(s.umk) : '—', currentReference() ? currentReference().label : 'Belum diisi') +
      kpi('Upah terendah', s.umk ? H.money(s.min) : '—', 'jabatan + keterampilan terendah') +
      kpi('Upah tertinggi', s.umk ? H.money(s.max) : '—', 'kombinasi faktor tertinggi') +
      kpi('Rasio tertinggi', s.umk ? s.ratio.toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '× UMK' : '—', 'sebelum pembulatan') +
      '</div>' +
      (s.umk ? '' : '<div class="note-box"><svg class="icon"><use href="#i-alert"/></svg><span><b>UMK dasar belum diisi.</b> Isi nominal UMK Kabupaten Bekasi pada kolom di atas, atau lengkapi parameter Pesangon terlebih dahulu. Skala upah belum dapat dibentuk.</span></div>');
  }

  function formulaHTML() {
    return '<div class="ws-formula"><svg class="icon"><use href="#i-trend"/></svg><span><b>Rumus:</b> upah = UMK × faktor jabatan × faktor masa kerja × faktor keterampilan, ' +
      'dibulatkan ke Rp ' + H.num(roundingValue()).toLocaleString('id-ID') + '. ' +
      'Baris masa kerja berlaku mulai tahun yang diisi sampai baris berikutnya.</span></div>';
  }

  function factorRowsHTML(group, rows, needsYears) {
    return rows.map(row =>
      '<tr>' +
      '<td><input class="input" data-ws-group="' + group + '" data-key="' + esc(row.key) + '" data-prop="label" value="' + esc(row.label) + '" /></td>' +
      (needsYears ? '<td><input class="input" type="number" min="0" step="0.5" data-ws-group="' + group + '" data-key="' + esc(row.key) + '" data-prop="minYears" value="' + esc(row.minYears) + '" /></td>' : '') +
      '<td><input class="input" type="number" min="0.01" step="0.01" data-ws-group="' + group + '" data-key="' + esc(row.key) + '" data-prop="factor" value="' + esc(row.factor) + '" /></td>' +
      '<td><button class="action-btn danger" data-ws-remove="' + group + '" data-key="' + esc(row.key) + '" title="Hapus baris"><svg class="icon"><use href="#i-trash"/></svg></button></td>' +
      '</tr>'
    ).join('');
  }

  function factorCard(group, title, subtitle, rows, needsYears, addLabel) {
    return '<div class="card ent-card ws-factor-card">' +
      '<div class="card-header"><div><h3>' + esc(title) + '</h3><p>' + esc(subtitle) + '</p></div>' +
      '<button class="btn btn-ghost btn-sm" data-ws-add="' + group + '"><svg class="icon"><use href="#i-plus"/></svg> ' + esc(addLabel) + '</button></div>' +
      '<div class="table-wrap"><table class="table ws-factor-table"><thead><tr><th>Label</th>' +
      (needsYears ? '<th>Mulai (tahun)</th>' : '') + '<th>Faktor</th><th></th></tr></thead><tbody>' +
      factorRowsHTML(group, rows, needsYears) + '</tbody></table></div></div>';
  }

  function simHTML() {
    const positions = store.settings.positions || [];
    const skills = store.settings.skills || [];
    const firstPosition = positions[0] || null;
    const firstSkill = skills[0] || null;
    const initialWage = firstPosition && firstSkill ? wageFor(firstPosition, firstSkill, 0) : 0;
    const initialDetail = effectiveUmk() && firstPosition && firstSkill
      ? (H.num(firstPosition.factor).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '× jabatan · ' +
        H.num(firstSkill.factor).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '× keterampilan · ' +
        tenureFactor(0).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '× masa kerja')
      : 'UMK dasar belum diisi';
    return '<div class="card ent-card"><div class="card-header"><div><h3>Simulasi upah</h3><p>Pilih jabatan, keterampilan, dan masa kerja untuk melihat upah bulanan.</p></div></div>' +
      '<div class="ws-sim-grid">' +
      '<div class="field"><label>Jabatan</label><select class="select" data-ws-sim="position">' +
      positions.map(p => '<option value="' + esc(p.key) + '">' + esc(p.label) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>Keterampilan</label><select class="select" data-ws-sim="skill">' +
      skills.map(s => '<option value="' + esc(s.key) + '">' + esc(s.label) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>Masa kerja (tahun)</label><input class="input" type="number" min="0" step="0.5" value="0" data-ws-sim="years" /></div>' +
      '<div class="ws-sim-result"><span>Upah bulanan</span><strong id="wsSimResult">' + (effectiveUmk() && firstPosition ? H.money(initialWage) : '—') + '</strong><small id="wsSimDetail">' + esc(initialDetail) + '</small></div>' +
      '</div></div>';
  }

  function matrixHTML() {
    const data = matrixData();
    if (!effectiveUmk()) {
      return '<div class="empty-state"><svg class="icon"><use href="#i-info"/></svg><p>Isi UMK dasar untuk membentuk skala upah.</p></div>';
    }
    if (!data.rows.length || !data.cols.length) {
      return '<div class="empty-state"><p>Tambahkan minimal satu jabatan, satu keterampilan, dan satu baris masa kerja.</p></div>';
    }
    return '<div class="table-wrap"><table class="table ws-table"><thead><tr><th>Jabatan</th><th>Keterampilan</th>' +
      data.cols.map(col => '<th>' + esc(col.label) + '<small>mulai ' + H.num(col.minYears) + ' th</small></th>').join('') +
      '</tr></thead><tbody>' +
      data.groups.map(group => group.skills.map((item, index) =>
        '<tr>' +
        (index === 0 ? '<td rowspan="' + group.skills.length + '" class="ws-pos">' + esc(group.position.label) + '</td>' : '') +
        '<td>' + esc(item.skill.label) + '</td>' +
        item.wages.map(w => '<td class="ws-wage">' + H.money(w) + '</td>').join('') +
        '</tr>'
      ).join('')).join('') +
      '</tbody></table></div>';
  }

  function renderOutputs() {
    const summary = document.getElementById('wsSummary');
    const matrix = document.getElementById('wsMatrix');
    const formula = document.getElementById('wsFormula');
    if (summary) summary.innerHTML = summaryHTML();
    if (matrix) matrix.innerHTML = matrixHTML();
    if (formula) formula.innerHTML = formulaHTML();
    renderSim();
    renderEmployeeSim();
  }

  function renderEmployeeSim() {
    const host = document.getElementById('wsEmployeeSim');
    if (host) host.innerHTML = employeeSimHTML();
  }

  function renderSim() {
    const p = document.querySelector('[data-ws-sim="position"]');
    const s = document.querySelector('[data-ws-sim="skill"]');
    const y = document.querySelector('[data-ws-sim="years"]');
    const out = document.getElementById('wsSimResult');
    const detail = document.getElementById('wsSimDetail');
    if (!p || !s || !y || !out) return;
    const position = (store.settings.positions || []).find(r => r.key === p.value) || (store.settings.positions || [])[0];
    const skill = (store.settings.skills || []).find(r => r.key === s.value) || (store.settings.skills || [])[0];
    const years = Math.max(0, H.num(y.value));
    const wage = wageFor(position, skill, years);
    out.textContent = effectiveUmk() ? H.money(wage) : '—';
    if (detail) {
      detail.textContent = effectiveUmk()
        ? (H.num(position && position.factor).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '× jabatan · ' +
          H.num(skill && skill.factor).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '× keterampilan · ' +
          tenureFactor(years).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '× masa kerja')
        : 'UMK dasar belum diisi';
    }
  }

  function pageHTML() {
    const ref = currentReference();
    const canEdit = H.can('payroll', 'edit');
    return '<div id="wsForm">' +
      '<div class="card ent-card">' +
      '<div class="card-header"><div><h3>Skala Upah Otomatis</h3><p>Bentuk struktur upah dari UMK, lalu sesuaikan rasio jabatan, masa kerja, dan keterampilan.</p></div>' +
      '<div class="header-actions">' +
      (canEdit ? '<button class="btn btn-primary btn-sm" data-ws-action="save"><svg class="icon"><use href="#i-check"/></svg> Simpan</button>' : '') +
      '<button class="btn btn-secondary btn-sm" data-ws-action="export"><svg class="icon"><use href="#i-download"/></svg> CSV</button>' +
      '<button class="btn btn-secondary btn-sm" data-ws-action="print"><svg class="icon"><use href="#i-printer"/></svg> Cetak</button>' +
      (canEdit ? '<button class="btn btn-ghost btn-sm" data-ws-action="reset"><svg class="icon"><use href="#i-refresh"/></svg> Reset rasio</button>' : '') +
      '</div></div>' +
      '<div class="ws-base-grid">' +
      '<div class="field"><label>UMK dasar (Rp per bulan)</label><input class="input" type="number" min="0" step="1000" id="wsUmk" value="' + esc(effectiveUmk()) + '" />' +
      '<small class="ws-hint">' + (ref ? 'Tersinkron dengan ' + esc(ref.label) + ' di parameter Pesangon.' : 'Referensi Pesangon tidak ditemukan; nominal disimpan pada menu ini.') + '</small></div>' +
      '<div class="field"><label>Pembulatan upah (Rp)</label><input class="input" type="number" min="1" step="500" id="wsRounding" value="' + esc(roundingValue()) + '" /></div>' +
      '<div class="field"><label>Dasar hukum / kebijakan</label><input class="input" id="wsBasis" value="' + esc(store.settings.basis) + '" /></div>' +
      '</div>' +
      '<div id="wsFormula">' + formulaHTML() + '</div>' +
      (canEdit ? '<div class="ws-inline-actions"><button class="btn btn-ghost btn-sm" data-ws-action="open-severance"><svg class="icon"><use href="#i-wallet"/></svg> Buka parameter UMK di Pesangon</button></div>' : '') +
      '</div>' +
      '<div id="wsSummary">' + summaryHTML() + '</div>' +
      '<div class="ws-grid">' +
      factorCard('positions', 'Faktor jabatan', 'Penyesuaian berdasarkan level/jabatan. Contoh rasio, silakan ubah.', store.settings.positions, false, 'Tambah jabatan') +
      factorCard('skills', 'Faktor keterampilan', 'Penyesuaian berdasarkan tingkat keterampilan/kompetensi.', store.settings.skills, false, 'Tambah keterampilan') +
      '</div>' +
      factorCard('tenureBands', 'Faktor masa kerja', 'Kenaikan bertahap berdasarkan masa kerja. Baris berlaku mulai tahun yang diisi.', store.settings.tenureBands, true, 'Tambah rentang') +
      simHTML() +
      '<div class="card ent-card"><div class="card-header"><div><h3>Matriks skala upah</h3><p>Upah bulanan untuk setiap kombinasi jabatan, keterampilan, dan masa kerja.</p></div>' +
      '<button class="btn btn-ghost btn-sm" data-ws-action="open-severance"><svg class="icon"><use href="#i-wallet"/></svg> Atur UMK</button></div>' +
      '<div id="wsMatrix">' + matrixHTML() + '</div></div>' +
      '<div id="wsEmployeeSim">' + employeeSimHTML() + '</div>' +
      '<div class="note-box"><svg class="icon"><use href="#i-alert"/></svg><span><b>Simulasi kebijakan internal.</b> Rasio bawaan bukan ketentuan hukum dan dapat diubah. Nominal UMK Kabupaten Bekasi wajib diisi serta diverifikasi ke ketetapan resmi. Skala ini tidak otomatis mengubah gaji karyawan pada payroll.</span></div>' +
      '</div>';
  }

  /* ---------- Aksi ---------- */
  function addRow(group) {
    if (!H.require('payroll', 'edit')) return;
    readSettingsFromDOM();
    const arr = store.settings[group];
    if (group === 'positions') arr.push({ key: H.uid('pos'), label: 'Jabatan baru', factor: 1 });
    else if (group === 'skills') arr.push({ key: H.uid('ski'), label: 'Keterampilan baru', factor: 1 });
    else arr.push({ key: H.uid('ten'), label: 'Rentang baru', minYears: 0, factor: 1 });
    dirty = true;
    H.ui.render();
  }

  function removeRow(group, key) {
    if (!H.require('payroll', 'edit')) return;
    readSettingsFromDOM();
    const arr = store.settings[group];
    if (!arr || arr.length <= 1) { notify('Minimal satu baris harus tersisa.', 'error'); return; }
    const index = arr.findIndex(r => r.key === key);
    if (index < 0) return;
    arr.splice(index, 1);
    dirty = true;
    H.ui.render();
  }

  function save() {
    if (!H.require('payroll', 'edit')) return;
    readSettingsFromDOM();
    const umk = effectiveUmk();
    if (!umk) { notify('Isi nominal UMK dasar terlebih dahulu.', 'error'); return; }
    if (!(store.settings.positions || []).length || !(store.settings.skills || []).length || !(store.settings.tenureBands || []).length) {
      notify('Lengkapi minimal satu jabatan, keterampilan, dan rentang masa kerja.', 'error');
      return;
    }
    store.settings.tenureBands.sort((a, b) => H.num(a.minYears) - H.num(b.minYears));
    const knownEmployees = new Set(employeeList().map(e => e.id));
    Object.keys(store.settings.employeeMap || {}).forEach(id => {
      if (!knownEmployees.has(id)) delete store.settings.employeeMap[id];
    });
    store.settings.umkAmount = umk;
    if (H.severance && typeof H.severance.setWageReference === 'function') {
      const ref = H.severance.setWageReference(store.settings.umkRefKey, { amount: umk });
      if (!ref) notify('Referensi UMK tidak ditemukan; nominal disimpan pada menu Skala Upah.', 'info');
    }
    persist();
    dirty = false;
    H.log('config', 'payroll', '', 'Skala upah otomatis diperbarui (UMK ' + umk + ')');
    notify('Skala upah disimpan dan UMK disinkronkan.', 'success');
    H.ui.render();
  }

  function resetRatios() {
    if (!H.require('payroll', 'edit')) return;
    const run = () => {
      readSettingsFromDOM();
      const keepRef = store.settings.umkRefKey;
      const keepUmk = effectiveUmk();
      const keepMap = clone(store.settings.employeeMap || {});
      store.settings = clone(DEFAULT_SETTINGS);
      store.settings.umkRefKey = keepRef;
      store.settings.umkAmount = keepUmk;
      store.settings.employeeMap = keepMap;
      umkDraft = keepUmk;
      dirty = true;
      H.ui.render();
      notify('Rasio dikembalikan ke contoh bawaan. Klik Simpan untuk menerapkan.', 'info');
    };
    if (typeof confirmDialog === 'function') {
      confirmDialog('Reset rasio skala upah', 'Seluruh faktor jabatan, keterampilan, dan masa kerja akan dikembalikan ke contoh bawaan. Nominal UMK tetap dipertahankan.', run, true);
    } else if (window.confirm('Reset seluruh rasio ke contoh bawaan?')) run();
  }

  function exportCSV() {
    readSettingsFromDOM();
    const data = matrixData();
    if (!effectiveUmk() || !data.rows.length) { notify('Isi UMK dan lengkapi rasio sebelum mengekspor.', 'error'); return; }
    const head = ['Jabatan', 'Keterampilan'].concat(data.cols.map(col => col.label));
    const rows = [head].concat(data.rows.map(row => [row.position, row.skill].concat(row.wages.map(w => H.num(w)))));
    H.downloadCSV('skala_upah_' + H.today() + '.csv', rows);
    H.log('export', 'payroll', '', 'Ekspor skala upah otomatis');
    notify('Skala upah diekspor ke CSV.', 'success');
  }

  function printScale() {
    readSettingsFromDOM();
    const data = matrixData();
    if (!effectiveUmk() || !data.rows.length) { notify('Isi UMK dan lengkapi rasio sebelum mencetak.', 'error'); return; }
    const rows = data.rows.map(row => {
      const out = { 'Jabatan': row.position, 'Keterampilan': row.skill };
      data.cols.forEach((col, i) => { out[col.label] = H.money(row.wages[i]); });
      return out;
    });
    H.printReport('Skala Upah Otomatis', rows,
      'UMK dasar ' + H.money(effectiveUmk()) + ' · ' + (store.settings.basis || '') + ' · pembulatan ' + H.money(roundingValue()));
    H.log('print', 'payroll', '', 'Cetak skala upah otomatis');
  }

  function resetEmployeeMapping() {
    if (!H.require('payroll', 'edit')) return;
    readSettingsFromDOM();
    store.settings.employeeMap = {};
    dirty = true;
    renderOutputs();
    notify('Pemetaan level jabatan dikembalikan ke otomatis.', 'info');
  }

  function exportEmployeesCSV() {
    readSettingsFromDOM();
    const rows = employeeRows();
    if (!effectiveUmk() || !rows.length) { notify('Isi UMK dan pastikan ada data karyawan sebelum mengekspor.', 'error'); return; }
    const head = ['NIP', 'Nama', 'Status', 'Jabatan Aktual', 'Tanggal Bergabung', 'Masa Kerja (tahun)',
      'Level Skala', 'Faktor Jabatan', 'Keterampilan', 'Faktor Keterampilan', 'Faktor Masa Kerja',
      'Upah Simulasi', 'Gaji Pokok', 'Selisih'];
    const out = [head].concat(rows.map(row => [
      row.emp.nip || '', row.name, row.emp.status || '', row.emp.position || '',
      row.emp.joinDate || '', row.years == null ? '' : row.years,
      row.position ? row.position.label : '', row.position ? H.num(row.position.factor) : '',
      row.skill ? row.skill.label : '', row.skill ? H.num(row.skill.factor) : '',
      tenureFactor(row.years == null ? 0 : row.years),
      H.num(row.wage), row.current, row.diff == null ? '' : H.num(row.diff)
    ]));
    H.downloadCSV('simulasi_skala_upah_karyawan_' + H.today() + '.csv', out);
    H.log('export', 'payroll', '', 'Ekspor simulasi skala upah per karyawan');
    notify('Simulasi skala upah per karyawan diekspor ke CSV.', 'success');
  }

  function printEmployees() {
    readSettingsFromDOM();
    const rows = employeeRows();
    if (!effectiveUmk() || !rows.length) { notify('Isi UMK dan pastikan ada data karyawan sebelum mencetak.', 'error'); return; }
    const out = rows.map(row => ({
      'NIP': row.emp.nip || '',
      'Nama': row.name,
      'Jabatan': row.emp.position || '',
      'Masa Kerja': row.years == null ? '-' : row.years.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' th',
      'Level Skala': row.position ? row.position.label : '',
      'Keterampilan': row.skill ? row.skill.label : '',
      'Upah Simulasi': H.money(row.wage),
      'Gaji Pokok': row.current > 0 ? H.money(row.current) : '-',
      'Selisih': row.diff == null ? '-' : signedMoney(row.diff)
    }));
    H.printReport('Simulasi Skala Upah per Karyawan', out,
      'UMK dasar ' + H.money(effectiveUmk()) + ' · ' + (store.settings.basis || '') + ' · pembulatan ' + H.money(roundingValue()));
    H.log('print', 'payroll', '', 'Cetak simulasi skala upah per karyawan');
  }

  /* ---------- Layar ---------- */
  S.wageScale = function () {
    ensure();
    if (!dirty) umkDraft = severanceUmk();
    return pageHTML();
  };

  /* ---------- Event ---------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-ws-action],[data-ws-add],[data-ws-remove],[data-ws-emp-auto],[data-ws-emp-export],[data-ws-emp-print]');
    if (!el) return;
    if (el.dataset.wsAdd) { e.preventDefault(); addRow(el.dataset.wsAdd); return; }
    if (el.dataset.wsRemove) { e.preventDefault(); removeRow(el.dataset.wsRemove, el.dataset.key); return; }
    if (el.hasAttribute('data-ws-emp-auto')) { e.preventDefault(); resetEmployeeMapping(); return; }
    if (el.hasAttribute('data-ws-emp-export')) { e.preventDefault(); exportEmployeesCSV(); return; }
    if (el.hasAttribute('data-ws-emp-print')) { e.preventDefault(); printEmployees(); return; }
    const action = el.dataset.wsAction;
    if (action === 'save') { e.preventDefault(); save(); return; }
    if (action === 'export') { e.preventDefault(); exportCSV(); return; }
    if (action === 'print') { e.preventDefault(); printScale(); return; }
    if (action === 'reset') { e.preventDefault(); resetRatios(); return; }
    if (action === 'open-severance') {
      e.preventDefault();
      if (typeof H.ui.open === 'function') H.ui.open('relations', 'severance');
      return;
    }
  });

  document.addEventListener('input', e => {
    if (!e.target.closest('#wsForm')) return;
    if (e.target.matches('[data-ws-emp]')) return;
    if (e.target.matches('[data-ws-sim]')) { renderSim(); return; }
    readSettingsFromDOM();
    dirty = true;
    renderOutputs();
  });

  document.addEventListener('change', e => {
    if (e.target.closest('#wsForm') && e.target.matches('[data-ws-sim]')) renderSim();
    const mapEl = e.target.closest('[data-ws-emp]');
    if (!mapEl || !mapEl.dataset.emp) return;
    readSettingsFromDOM();
    const map = store.settings.employeeMap || (store.settings.employeeMap = {});
    const entry = Object.assign({}, map[mapEl.dataset.emp] || {});
    if (mapEl.dataset.wsEmp === 'position') entry.positionKey = mapEl.value;
    else if (mapEl.dataset.wsEmp === 'skill') entry.skillKey = mapEl.value;
    else return;
    map[mapEl.dataset.emp] = entry;
    dirty = true;
    renderOutputs();
  });

  /* API untuk pengujian / integrasi modul lain. */
  H.wageScale = {
    load: loadStore,
    defaults: () => clone(DEFAULT_SETTINGS),
    compute: (positionFactor, skillFactor, tenureYears, umk) => {
      ensure();
      const base = Math.max(0, H.num(umk != null ? umk : effectiveUmk()));
      const raw = base * Math.max(0.01, H.num(positionFactor) || 1) * Math.max(0.01, H.num(skillFactor) || 1) * tenureFactor(tenureYears);
      const step = roundingValue();
      return Math.max(0, Math.round(raw / step) * step);
    },
    matrix: () => matrixData(),
    employees: () => employeeRows().map(row => ({
      id: row.emp.id,
      nip: row.emp.nip || '',
      name: row.name,
      status: row.emp.status || '',
      actualPosition: row.emp.position || '',
      joinDate: row.emp.joinDate || '',
      years: row.years,
      levelKey: row.position ? row.position.key : '',
      level: row.position ? row.position.label : '',
      skillKey: row.skill ? row.skill.key : '',
      skill: row.skill ? row.skill.label : '',
      wage: row.wage,
      salary: row.current,
      diff: row.diff
    })),
    summary: () => employeeSummary(employeeRows())
  };
})();
