/* ============================================================
   HRM Pro Enterprise — Dashboard Perhitungan Pesangon
   Kalkulator pesangon, riwayat, parameter aturan, dan cetak.

   Catatan regulasi:
   Tabel dan pengali bawaan mengikuti skema pesangon yang umum
   dipakai (UU Ketenagakerjaan jo. PP 35/2021). Seluruh parameter
   dapat diubah pada bagian "Dasar hukum & parameter" sehingga
   dapat diselaraskan dengan UU No. 27 Tahun 2026 atau peraturan
   perusahaan. Verifikasi ke salinan resmi sebelum dipakai sebagai
   dasar pembayaran.
   ============================================================ */
(function () {
  'use strict';
  const H = window.HRMS;
  if (!H) return;
  const S = H.ui.special;
  const esc = H.esc;
  const money = H.money;

  const STORE_KEY = 'hrms_severance_v1';

  /* ---------- Parameter bawaan ---------- */
  const DEFAULT_WAGE_REFERENCES = [
    { key: 'umk_bekasi_2026', label: 'UMK Kabupaten Bekasi 2026', amount: 0, note: 'Isi nominal sesuai ketetapan resmi UMK/UMP yang berlaku.' }
  ];

  const DEFAULT_SETTINGS = {
    basis: 'UU No. 27 Tahun 2026',
    uphPercent: 15,
    leaveDivisor: 25,
    taxEnabled: true,
    wageReferences: DEFAULT_WAGE_REFERENCES,
    table: [
      { label: 'Kurang dari 1 tahun', minYears: 0, up: 1, upmk: 0 },
      { label: '1 – kurang dari 2 tahun', minYears: 1, up: 2, upmk: 2 },
      { label: '2 – kurang dari 3 tahun', minYears: 2, up: 3, upmk: 3 },
      { label: '3 – kurang dari 4 tahun', minYears: 3, up: 4, upmk: 4 },
      { label: '4 – kurang dari 5 tahun', minYears: 4, up: 5, upmk: 5 },
      { label: '5 – kurang dari 6 tahun', minYears: 5, up: 6, upmk: 6 },
      { label: '6 – kurang dari 7 tahun', minYears: 6, up: 7, upmk: 7 },
      { label: '7 – kurang dari 8 tahun', minYears: 7, up: 8, upmk: 8 },
      { label: '8 tahun atau lebih', minYears: 8, up: 9, upmk: 10 }
    ],
    reasons: [
      { key: 'efisiensi', label: 'Efisiensi / restrukturisasi perusahaan', up: 1, upmk: 1, uph: true },
      { key: 'tutup_rugi', label: 'Perusahaan tutup karena rugi / force majeure', up: 0.5, upmk: 0.5, uph: true },
      { key: 'tutup', label: 'Perusahaan tutup (bukan rugi / force majeure)', up: 1, upmk: 1, uph: true },
      { key: 'pailit', label: 'Perusahaan pailit', up: 0.5, upmk: 0.5, uph: true },
      { key: 'merger', label: 'Merger, akuisisi, atau perubahan status', up: 1, upmk: 1, uph: true },
      { key: 'sakit', label: 'Sakit berkepanjangan / cacat akibat kerja', up: 2, upmk: 1, uph: true },
      { key: 'pensiun', label: 'Mencapai usia pensiun', up: 1.75, upmk: 1, uph: true },
      { key: 'meninggal', label: 'Meninggal dunia', up: 2, upmk: 1, uph: true },
      { key: 'resign', label: 'Pengunduran diri', up: 0, upmk: 0, uph: true, pisah: true },
      { key: 'mangkir', label: 'Mangkir 5 hari kerja / tidak kembali', up: 0, upmk: 0, uph: true, pisah: true },
      { key: 'pelanggaran_pk', label: 'Pelanggaran ketentuan PK / peraturan', up: 0, upmk: 0, uph: true, pisah: true },
      { key: 'pelanggaran_berat', label: 'Pelanggaran berat / mendesak', up: 0.5, upmk: 0, uph: true },
      { key: 'pekerja_phk', label: 'Pekerja mengajukan PHK (perusahaan melanggar)', up: 2, upmk: 1, uph: true },
      { key: 'pkwt', label: 'Kontrak berakhir (PKWT)', up: 0, upmk: 0, uph: false, pkwt: true }
    ],
    /* PPh 21 final atas pesangon (estimasi, progresif). */
    taxBrackets: [
      { limit: 50000000, rate: 0 },
      { limit: 100000000, rate: 0.05 },
      { limit: 500000000, rate: 0.15 },
      { limit: null, rate: 0.25 }
    ]
  };

  /* ---------- State modul ---------- */
  let store = null;      // { settings, records }
  let draft = null;      // data form aktif
  let activeId = null;   // id riwayat yang sedang dimuat
  let rulesOpen = false; // status buka panel parameter

  /* ---------- Utilitas ---------- */
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function notify(message, type) {
    if (typeof toast === 'function') toast(message, type || 'success');
  }

  function mergeSettings(saved) {
    const base = clone(DEFAULT_SETTINGS);
    if (!saved || typeof saved !== 'object') return base;
    const out = Object.assign({}, base, saved);
    out.table = base.table.map((row, i) => Object.assign({}, row,
      (Array.isArray(saved.table) && saved.table[i]) || {}));
    out.reasons = base.reasons.map(r => Object.assign({}, r,
      (Array.isArray(saved.reasons) ? saved.reasons.find(x => x && x.key === r.key) : null) || {}));
    (Array.isArray(saved.reasons) ? saved.reasons : []).forEach(r => {
      if (r && r.key && !out.reasons.some(x => x.key === r.key)) out.reasons.push(Object.assign({}, r));
    });
    out.taxBrackets = base.taxBrackets;
    const savedRefs = Array.isArray(saved.wageReferences) ? saved.wageReferences : [];
    out.wageReferences = base.wageReferences.map(ref => {
      const found = savedRefs.find(x => x && x.key === ref.key) || {};
      return {
        key: ref.key,
        label: String(found.label || ref.label || '').trim() || ref.label,
        amount: Math.max(0, H.num(found.amount != null ? found.amount : ref.amount)),
        note: String(found.note != null ? found.note : ref.note || '').trim()
      };
    });
    savedRefs.forEach(ref => {
      if (ref && ref.key && !out.wageReferences.some(x => x.key === ref.key)) {
        out.wageReferences.push({
          key: String(ref.key),
          label: String(ref.label || ref.key).trim(),
          amount: Math.max(0, H.num(ref.amount)),
          note: String(ref.note || '').trim()
        });
      }
    });
    out.uphPercent = Math.min(100, Math.max(0, H.num(out.uphPercent)));
    out.leaveDivisor = Math.max(1, H.num(out.leaveDivisor) || 25);
    if (!out.basis) out.basis = base.basis;
    return out;
  }

  function loadStore() {
    let parsed = null;
    try {
      const raw = localStorage.getItem(STORE_KEY);
      parsed = raw ? JSON.parse(raw) : null;
    } catch (err) { parsed = null; }
    return {
      settings: mergeSettings(parsed && parsed.settings),
      records: parsed && Array.isArray(parsed.records) ? parsed.records.filter(r => r && r.id) : []
    };
  }

  function persist() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (err) { /* abaikan */ }
  }

  function ensure() {
    if (!store) store = loadStore();
    if (!draft) draft = defaultDraft();
  }

  function clampNum(value, min, max) {
    const n = H.num(value);
    if (max != null && n > max) return max;
    if (min != null && n < min) return min;
    return n;
  }

  function fmtFactor(value) {
    return Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: 2 });
  }

  function monthsBetween(start, end) {
    if (!start || !end) return 0;
    const a = new Date(start + 'T00:00:00');
    const b = new Date(end + 'T00:00:00');
    if (isNaN(a.getTime()) || isNaN(b.getTime()) || b <= a) return 0;
    let months = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
    if (b.getDate() < a.getDate()) months--;
    return Math.max(0, months);
  }

  function serviceLabel(months) {
    if (!months) return 'kurang dari 1 bulan';
    const y = Math.floor(months / 12);
    const m = months % 12;
    const parts = [];
    if (y) parts.push(y + ' tahun');
    if (m) parts.push(m + ' bulan');
    return parts.length ? parts.join(' ') : 'kurang dari 1 bulan';
  }

  function rowFor(table, years) {
    let row = table[0];
    table.forEach(r => { if (years >= H.num(r.minYears)) row = r; });
    return row;
  }

  function reasonFor(settings, key) {
    return settings.reasons.find(r => r.key === key) || settings.reasons[0];
  }

  function wageReferenceFor(settings, key) {
    const refs = (settings && settings.wageReferences) || [];
    return refs.find(r => r.key === key) || null;
  }

  function wageBreakdown(employee) {
    const base = H.num(employee && employee.salary);
    const allowances = (Array.isArray(data.allowances) ? data.allowances : []).filter(a =>
      a && employee && employee.id && a.employeeId === employee.id &&
      String(a.status || 'Aktif').toLowerCase() !== 'nonaktif' &&
      String(a.period || '').toLowerCase() === 'bulanan' &&
      !/kinerja|variabel|insentif/i.test(String(a.type || '')));
    const fixed = allowances.reduce((sum, a) => sum + H.num(a.amount), 0);
    return { base, fixed, allowances, total: base + fixed };
  }

  function finalTax(amount, brackets) {
    let tax = 0;
    let lower = 0;
    for (const b of (brackets || [])) {
      const upper = b.limit == null ? amount : Math.min(amount, b.limit);
      if (upper > lower) tax += (upper - lower) * H.num(b.rate);
      if (b.limit == null || amount <= b.limit) break;
      lower = b.limit;
    }
    return Math.round(Math.max(0, tax));
  }

  /* ---------- Draft ---------- */
  function defaultDraft() {
    const d = {
      employeeId: '', name: '', nip: '', position: '', department: '',
      type: 'PKWTT', joinDate: '', endDate: H.today(),
      reasonKey: 'efisiensi', wageRef: '', wage: '', leaveDays: '0', addLeave: false, pisah: '0'
    };
    const emp = (data.employees || [])[0];
    if (emp) applyEmployee(d, emp);
    return d;
  }

  function applyEmployee(d, employee) {
    const wb = wageBreakdown(employee);
    d.employeeId = employee.id;
    d.name = employee.name || employee.fullName || '';
    d.nip = employee.nip || '';
    d.position = employee.position || '';
    d.department = employee.department || '';
    d.joinDate = employee.joinDate || '';
    d.wageRef = '';
    d.wage = String(wb.total || '');
    const contract = String(employee.contractType || employee.employmentType || '').toUpperCase();
    if (contract.indexOf('PKWT') >= 0 || (!contract && employee.contractEnd)) d.type = 'PKWT';
    else d.type = 'PKWTT';
  }

  function draftFromRecord(rec) {
    return {
      employeeId: rec.employeeId || '',
      name: rec.name || '',
      nip: rec.nip || '',
      position: rec.position || '',
      department: rec.department || '',
      type: rec.type || 'PKWTT',
      joinDate: rec.joinDate || '',
      endDate: rec.endDate || H.today(),
      reasonKey: rec.reasonKey || 'efisiensi',
      wageRef: rec.wageRef || '',
      wage: rec.wage == null ? '' : String(rec.wage),
      leaveDays: String(rec.leaveDays || 0),
      addLeave: !!rec.addLeave,
      pisah: String(rec.pisah || 0)
    };
  }

  /* ---------- Perhitungan ---------- */
  function compute(d, settings) {
    d = d || {};
    if (!settings && store) settings = store.settings;
    const cfg = settings || DEFAULT_SETTINGS;
    const reason = reasonFor(cfg, d.reasonKey);
    const wage = Math.max(0, H.num(d.wage));
    const wageRef = wageReferenceFor(cfg, d.wageRef);
    const minimumWage = wageRef ? Math.max(0, H.num(wageRef.amount)) : 0;
    const belowMinimum = !!(minimumWage && wage > 0 && wage < minimumWage);
    const months = monthsBetween(d.joinDate, d.endDate);
    const years = Math.floor(months / 12);
    const row = rowFor(cfg.table, years);
    const up = Math.round(wage * H.num(row.up) * H.num(reason.up));
    const upmk = Math.round(wage * H.num(row.upmk) * H.num(reason.upmk));
    const uphRate = reason.uph === false ? 0 : H.num(cfg.uphPercent) / 100;
    const uph = Math.round((up + upmk) * uphRate);
    const leaveDays = Math.max(0, H.num(d.leaveDays));
    const leavePay = d.addLeave && leaveDays ? Math.round(wage / Math.max(1, H.num(cfg.leaveDivisor)) * leaveDays) : 0;
    const pisah = reason.pisah ? Math.max(0, Math.round(H.num(d.pisah))) : 0;
    const pkwt = reason.pkwt ? Math.round(wage * months / 12) : 0;
    const gross = up + upmk + uph + leavePay + pisah + pkwt;
    const taxEnabled = cfg.taxEnabled !== false;
    const tax = taxEnabled ? finalTax(gross, cfg.taxBrackets) : 0;

    const components = [
      {
        key: 'up', label: 'Uang Pesangon (UP)', amount: up,
        detail: fmtFactor(reason.up) + ' x ' + fmtFactor(row.up) + ' bulan upah'
      },
      {
        key: 'upmk', label: 'Uang Penghargaan Masa Kerja (UPMK)', amount: upmk,
        detail: fmtFactor(reason.upmk) + ' x ' + fmtFactor(row.upmk) + ' bulan upah'
      }
    ];
    if (reason.uph !== false) {
      components.push({
        key: 'uph', label: 'Uang Penggantian Hak (UPH)', amount: uph,
        detail: fmtFactor(cfg.uphPercent) + '% x (UP + UPMK)'
      });
    }
    if (d.addLeave && leaveDays) {
      components.push({
        key: 'leave', label: 'Uang Cuti Belum Diambil', amount: leavePay,
        detail: leaveDays + ' hari x (upah / ' + fmtFactor(cfg.leaveDivisor) + ')'
      });
    }
    if (reason.pisah && pisah) {
      components.push({ key: 'pisah', label: 'Uang Pisah', amount: pisah, detail: 'Sesuai PK / PP / kesepakatan' });
    }
    if (reason.pkwt) {
      components.push({
        key: 'pkwt', label: 'Uang Kompensasi PKWT', amount: pkwt,
        detail: months + ' bulan / 12 x upah'
      });
    }

    return {
      employeeId: d.employeeId || '',
      name: d.name || '',
      nip: d.nip || '',
      position: d.position || '',
      department: d.department || '',
      type: d.type || 'PKWTT',
      joinDate: d.joinDate || '',
      endDate: d.endDate || '',
      reasonKey: reason.key,
      reasonLabel: reason.label,
      months,
      years,
      serviceLabel: serviceLabel(months),
      wage,
      wageRef: wageRef ? wageRef.key : '',
      wageRefLabel: wageRef ? wageRef.label : '',
      minimumWage,
      belowMinimum,
      wageBase: d.employeeId ? wageBreakdown(data.employees.find(e => e.id === d.employeeId) || {}).base : 0,
      wageFixed: d.employeeId ? wageBreakdown(data.employees.find(e => e.id === d.employeeId) || {}).fixed : 0,
      tableLabel: row.label,
      tableUp: H.num(row.up),
      tableUpmk: H.num(row.upmk),
      upFactor: H.num(reason.up),
      upmkFactor: H.num(reason.upmk),
      uphPercent: reason.uph === false ? 0 : H.num(cfg.uphPercent),
      leaveDivisor: H.num(cfg.leaveDivisor),
      leaveDays: d.addLeave ? leaveDays : 0,
      addLeave: !!d.addLeave,
      pisah: reason.pisah ? pisah : 0,
      components,
      gross,
      taxEnabled,
      tax,
      net: gross - tax,
      basis: cfg.basis,
      note: ''
    };
  }

  function currentRes() {
    const res = compute(draft, store.settings);
    if (activeId) {
      const rec = store.records.find(r => r.id === activeId);
      if (rec) {
        res.id = rec.id;
        res.createdAt = rec.createdAt;
        res.updatedAt = rec.updatedAt || '';
      }
    }
    return res;
  }

  /* ---------- Form ---------- */
  function field(name, label, control, hint) {
    return '<div class="field"><label for="sev_' + name + '">' + esc(label) + '</label>' + control +
      (hint ? '<small>' + hint + '</small>' : '') + '</div>';
  }

  function formHTML(d) {
    const employees = (data.employees || []).slice().sort((a, b) =>
      String(a.name || a.fullName || '').localeCompare(String(b.name || b.fullName || ''), 'id', { sensitivity: 'base', numeric: true }));
    const options = '<option value="">— Isi manual —</option>' + employees.map(e =>
      '<option value="' + esc(e.id) + '"' + (e.id === d.employeeId ? ' selected' : '') + '>' +
      esc((e.nip ? e.nip + ' — ' : '') + (e.name || '')) + '</option>').join('');
    const reasonOptions = store.settings.reasons.map(r =>
      '<option value="' + esc(r.key) + '"' + (r.key === d.reasonKey ? ' selected' : '') + '>' +
      esc(r.label) + '</option>').join('');
    const wb = d.employeeId ? wageBreakdown((data.employees || []).find(e => e.id === d.employeeId) || {}) : null;
    const refs = store.settings.wageReferences || [];
    const activeRef = wageReferenceFor(store.settings, d.wageRef);
    const refOptions = '<option value="">— Upah aktual / manual —</option>' + refs.map(r =>
      '<option value="' + esc(r.key) + '"' + (r.key === d.wageRef ? ' selected' : '') + '>' +
      esc(r.label) + (H.num(r.amount) > 0 ? ' — ' + money(r.amount) : ' — nominal belum diisi') + '</option>').join('');
    const wageBelow = activeRef && H.num(activeRef.amount) > 0 && H.num(d.wage) > 0 && H.num(d.wage) < H.num(activeRef.amount);
    const scaleHTML = activeRef && H.num(activeRef.amount) > 0
      ? '<div class="sev-scale"><span>Skala ' + esc(activeRef.label) + ':</span>' +
        [1, 1.25, 1.5, 2].map(m => '<button type="button" class="btn btn-ghost btn-sm" data-sev-wage-mult="' + m + '">' + fmtFactor(m) + '×</button>').join('') +
        '<small>Klik untuk mengisi upah; tetap dapat diedit manual.</small></div>'
      : '';
    const refNotice = activeRef && !(H.num(activeRef.amount) > 0)
      ? '<div class="note-box" style="margin-top:8px"><svg class="icon"><use href="#i-alert"/></svg><span>Nominal <b>' + esc(activeRef.label) + '</b> belum diisi. Lengkapi pada panel <b>Dasar hukum &amp; parameter perhitungan</b> di bawah sebelum memakai referensi ini.</span></div>'
      : '';
    const wageHint = (wb && (wb.base || wb.fixed)
      ? 'Gaji pokok ' + money(wb.base) + ' + tunjangan tetap ' + money(wb.fixed) + ' = ' + money(wb.total)
      : 'Upah dasar pesangon: gaji pokok + tunjangan tetap (bukan tunjangan variabel).') +
      (activeRef && H.num(activeRef.amount) > 0 ? ' · Referensi ' + activeRef.label + ': ' + money(activeRef.amount) : '');

    return '<form id="sevForm" autocomplete="off"><div class="card ent-card" style="margin-bottom:0">' +
      '<div class="card-header"><div><h3>Data Perhitungan</h3>' +
      '<p>Pilih karyawan atau isi manual — komponen dihitung otomatis</p></div>' +
      '<span class="sev-chip">' + esc(store.settings.basis) + '</span></div>' +
      '<div class="form-grid">' +
      '<div class="full">' + field('employeeId', 'Karyawan', '<select class="select" id="sev_employeeId" data-sev-field="employeeId">' + options + '</select>') + '</div>' +
      field('name', 'Nama Pekerja', '<input class="input" id="sev_name" data-sev-field="name" value="' + esc(d.name) + '" placeholder="Nama lengkap" />') +
      field('nip', 'NIP / ID', '<input class="input" id="sev_nip" data-sev-field="nip" value="' + esc(d.nip) + '" placeholder="Nomor induk" />') +
      field('type', 'Status Hubungan Kerja', '<select class="select" id="sev_type" data-sev-field="type">' +
        '<option value="PKWTT"' + (d.type === 'PKWTT' ? ' selected' : '') + '>PKWTT (tetap)</option>' +
        '<option value="PKWT"' + (d.type === 'PKWT' ? ' selected' : '') + '>PKWT (kontrak)</option></select>') +
      field('joinDate', 'Tanggal Mulai Kerja', '<input class="input" type="date" id="sev_joinDate" data-sev-field="joinDate" value="' + esc(d.joinDate) + '" />') +
      field('endDate', 'Tanggal PHK / Berakhir', '<input class="input" type="date" id="sev_endDate" data-sev-field="endDate" value="' + esc(d.endDate) + '" />') +
      '<div class="full">' + field('reasonKey', 'Alasan PHK', '<select class="select" id="sev_reasonKey" data-sev-field="reasonKey">' + reasonOptions + '</select>',
        'Pengali UP / UPMK mengikuti parameter pada bagian bawah.') + '</div>' +
      '<div class="full">' + field('wageRef', 'Skala upah / referensi', '<select class="select" id="sev_wageRef" data-sev-field="wageRef">' + refOptions + '</select>',
        'Pilih referensi UMK untuk mengisi upah otomatis. Nominal referensi dapat diubah pada panel parameter di bawah.') + '</div>' +
      '<div class="full">' + field('wage', 'Upah Bulanan (Rp)', '<input class="input" type="number" min="0" step="1000" id="sev_wage" data-sev-field="wage" value="' + esc(d.wage) + '" />', wageHint) + '</div>' +
      (scaleHTML ? '<div class="full">' + scaleHTML + '</div>' : '') +
      (refNotice ? '<div class="full">' + refNotice + '</div>' : '') +
      (wageBelow ? '<div class="full"><div class="note-box"><svg class="icon"><use href="#i-alert"/></svg><span><b>Upah di bawah ' + esc(activeRef.label) + '.</b> Upah ' + money(d.wage) + ' lebih rendah dari referensi ' + money(activeRef.amount) + '. Periksa kembali dasar upah sebelum menyimpan.</span></div></div>' : '') +
      field('leaveDays', 'Sisa Cuti (hari)', '<input class="input" type="number" min="0" step="1" id="sev_leaveDays" data-sev-field="leaveDays" value="' + esc(d.leaveDays) + '" />') +
      field('pisah', 'Uang Pisah (Rp)', '<input class="input" type="number" min="0" step="1000" id="sev_pisah" data-sev-field="pisah" value="' + esc(d.pisah) + '" />',
        'Dipakai hanya untuk alasan yang menimbulkan uang pisah.') +
      '<div class="full"><label class="ent-check"><input type="checkbox" data-sev-field="addLeave"' + (d.addLeave ? ' checked' : '') + ' /> Tambahkan uang cuti belum diambil sebagai komponen terpisah</label></div>' +
      '</div></div></form>';
  }

  /* ---------- Hasil ---------- */
  function resultHTML(res, ctx) {
    const saved = ctx && ctx.saved;
    const components = (res.components || []).map(c =>
      '<div class="ent-slip-line"><span>' + esc(c.label) +
      '<small style="display:block;color:var(--muted);font-size:10.5px;margin-top:2px">' + esc(c.detail || '') + '</small></span>' +
      '<strong style="white-space:nowrap">' + money(c.amount) + '</strong></div>').join('');

    return '<div class="card ent-card" style="margin-bottom:0">' +
      '<div class="card-header"><div><h3>Rincian Perhitungan</h3>' +
      '<p>Simulasi berdasarkan parameter aktif — bukan bukti pembayaran</p></div>' +
      (saved ? '<span class="badge success">Tersimpan</span>' : '<span class="badge info">Draft</span>') + '</div>' +
      '<div class="ent-slip">' +
      '<h4>Ringkasan</h4>' +
      '<div class="ent-slip-line"><span>Masa kerja</span><strong>' + esc(res.serviceLabel || '-') + '</strong></div>' +
      '<div class="ent-slip-line"><span>Upah bulanan</span><strong>' + money(res.wage) + '</strong></div>' +
      (res.wageRefLabel ? '<div class="ent-slip-line"><span>Skala upah</span><strong style="text-align:right;max-width:60%">' + esc(res.wageRefLabel) + '</strong></div>' : '') +
      '<div class="ent-slip-line"><span>Alasan PHK</span><strong style="text-align:right;max-width:60%">' + esc(res.reasonLabel || '-') + '</strong></div>' +
      '<div class="ent-slip-line"><span>Pengali</span><strong>' + fmtFactor(res.upFactor) + ' x UP / ' + fmtFactor(res.upmkFactor) + ' x UPMK</strong></div>' +
      '<h4>Komponen</h4>' + components +
      '</div>' +
      '<div class="sev-total"><div><span>Total pesangon (bruto)</span><strong>' + money(res.gross) + '</strong>' +
      '<small>Dasar: ' + esc(res.basis || '-') + '</small></div>' +
      '<div style="text-align:right"><span>Estimasi PPh 21 final</span><strong style="font-size:15px">' +
      (res.taxEnabled === false ? '—' : money(res.tax)) + '</strong>' +
      '<small>Neto ' + money(res.net) + '</small></div></div>' +
      (res.belowMinimum ? '<div class="note-box" style="margin-top:12px"><svg class="icon"><use href="#i-alert"/></svg><span><b>Upah di bawah referensi ' + esc(res.wageRefLabel || 'UMK') + '.</b> Upah ' + money(res.wage) + ' &lt; ' + money(res.minimumWage) + '. Perhitungan tetap disimpan sebagai simulasi, tetapi wajib diverifikasi.</span></div>' : '') +
      '<div class="header-actions" style="justify-content:flex-start;margin-top:14px">' +
      '<button class="btn btn-primary btn-sm" data-sev-action="save"><svg class="icon"><use href="#i-check"/></svg> ' +
      (saved ? 'Perbarui Riwayat' : 'Simpan ke Riwayat') + '</button>' +
      '<button class="btn btn-secondary btn-sm" data-sev-action="print-current"><svg class="icon"><use href="#i-printer"/></svg> Cetak Rincian</button>' +
      '<button class="btn btn-ghost btn-sm" data-sev-action="reset"><svg class="icon"><use href="#i-refresh"/></svg> Reset</button>' +
      '</div></div>';
  }

  /* ---------- Riwayat ---------- */
  function recordFromRes(res) {
    return Object.assign({}, res, {
      id: H.uid('sev'),
      createdAt: new Date().toISOString()
    });
  }

  function historyHTML() {
    const rows = store.records.slice().sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    let body = '';
    if (!rows.length) {
      body = '<tr><td colspan="7"><div class="empty-state"><svg class="icon"><use href="#i-wallet"/></svg>' +
        '<p>Belum ada perhitungan tersimpan. Hitung lalu tekan <b>Simpan ke Riwayat</b>.</p></div></td></tr>';
    } else {
      rows.forEach(r => {
        body += '<tr>' +
          '<td>' + H.dateLabel(String(r.createdAt || '').slice(0, 10)) + '<div class="doc-meta">' + esc(r.basis || '') + '</div></td>' +
          '<td><strong>' + esc(r.name || '-') + '</strong><div class="doc-meta">' + esc(r.nip || '-') + '</div></td>' +
          '<td>' + esc(r.reasonLabel || '-') + '</td>' +
          '<td>' + esc(r.serviceLabel || '-') + '</td>' +
          '<td>' + money(r.wage) + '</td>' +
          '<td><strong>' + money(r.gross) + '</strong></td>' +
          '<td><div class="row-actions">' +
          '<button class="action-btn" data-sev-action="load" data-id="' + esc(r.id) + '" title="Muat ke kalkulator"><svg class="icon"><use href="#i-eye"/></svg></button>' +
          '<button class="action-btn" data-sev-action="print" data-id="' + esc(r.id) + '" title="Cetak"><svg class="icon"><use href="#i-printer"/></svg></button>' +
          '<button class="action-btn danger" data-sev-action="delete" data-id="' + esc(r.id) + '" title="Hapus"><svg class="icon"><use href="#i-trash"/></svg></button>' +
          '</div></td></tr>';
      });
    }
    return '<div class="card ent-card"><div class="card-header"><div><h3>Riwayat Perhitungan</h3>' +
      '<p>' + rows.length + ' perhitungan tersimpan pada perangkat ini</p></div>' +
      '<div class="header-actions">' +
      '<button class="btn btn-secondary btn-sm" data-sev-action="print-list"><svg class="icon"><use href="#i-printer"/></svg> Cetak Daftar</button>' +
      '<button class="btn btn-secondary btn-sm" data-sev-action="export"><svg class="icon"><use href="#i-download"/></svg> CSV</button>' +
      '</div></div><div class="table-wrap"><table class="table ent-table"><thead><tr>' +
      '<th>Tanggal</th><th>Karyawan</th><th>Alasan</th><th>Masa Kerja</th><th>Upah</th><th>Total</th><th style="width:110px">Aksi</th>' +
      '</tr></thead><tbody>' + body + '</tbody></table></div></div>';
  }

  /* ---------- Parameter ---------- */
  function rulesHTML() {
    const cfg = store.settings;
    const tableRows = cfg.table.map((row, i) =>
      '<tr><td>' + esc(row.label) + '</td>' +
      '<td><input class="input" type="number" min="0" step="0.5" data-sev-rule="table" data-index="' + i + '" data-prop="up" value="' + esc(row.up) + '" /></td>' +
      '<td><input class="input" type="number" min="0" step="0.5" data-sev-rule="table" data-index="' + i + '" data-prop="upmk" value="' + esc(row.upmk) + '" /></td>' +
      '</tr>').join('');
    const reasonRows = cfg.reasons.map(r => {
      const tags = [r.uph !== false ? 'UPH' : '', r.pisah ? 'Uang pisah' : '', r.pkwt ? 'Kompensasi PKWT' : '']
        .filter(Boolean).map(t => '<span class="badge secondary" style="margin-right:4px">' + esc(t) + '</span>').join('');
      return '<tr><td>' + esc(r.label) + '</td>' +
        '<td><input class="input" type="number" min="0" step="0.05" data-sev-rule="reason" data-key="' + esc(r.key) + '" data-prop="up" value="' + esc(r.up) + '" /></td>' +
        '<td><input class="input" type="number" min="0" step="0.05" data-sev-rule="reason" data-key="' + esc(r.key) + '" data-prop="upmk" value="' + esc(r.upmk) + '" /></td>' +
        '<td>' + (tags || '—') + '</td></tr>';
    }).join('');

    return '<details class="card ent-card sev-details"' + (rulesOpen ? ' open' : '') + '><summary>Dasar hukum &amp; parameter perhitungan</summary>' +
      '<div class="sev-details-body">' +
      '<div class="form-grid">' +
      '<div class="full">' + field('basis', 'Dasar hukum / acuan', '<input class="input" id="sev_basis" value="' + esc(cfg.basis) + '" />') + '</div>' +
      field('uphPercent', 'UPH (% dari UP + UPMK)', '<input class="input" type="number" min="0" max="100" step="1" id="sev_uphPercent" value="' + esc(cfg.uphPercent) + '" />') +
      field('leaveDivisor', 'Pembagi upah harian (cuti)', '<input class="input" type="number" min="1" step="1" id="sev_leaveDivisor" value="' + esc(cfg.leaveDivisor) + '" />') +
      '<div class="full"><label class="ent-check"><input type="checkbox" id="sev_taxEnabled"' + (cfg.taxEnabled !== false ? ' checked' : '') + ' /> Hitung estimasi PPh 21 final pesangon</label></div>' +
      '</div>' +
      '<h4 style="font-size:12px;margin:18px 0 8px">Skala upah &amp; UMK</h4>' +
      '<div class="table-wrap"><table class="table sev-rule-table"><thead><tr><th>Referensi</th><th>Nominal per bulan (Rp)</th></tr></thead><tbody>' +
      (cfg.wageReferences || []).map(r =>
        '<tr><td><input class="input" data-sev-rule="wageRef" data-key="' + esc(r.key) + '" data-prop="label" value="' + esc(r.label) + '" /></td>' +
        '<td><input class="input" type="number" min="0" step="1000" data-sev-rule="wageRef" data-key="' + esc(r.key) + '" data-prop="amount" value="' + esc(r.amount) + '" placeholder="Nominal UMK" /></td></tr>').join('') +
      '</tbody></table></div>' +
      '<div class="note-box" style="margin:12px 0 0"><svg class="icon"><use href="#i-info"/></svg><span>Isi nominal UMK Kabupaten Bekasi sesuai ketetapan resmi yang berlaku. Nilai ini dipakai sebagai referensi skala upah dan peringatan bila upah di bawah UMK; bukan pengganti ketetapan upah minimum.</span></div>' +
      '<h4 style="font-size:12px;margin:18px 0 8px">Tabel pengali pesangon</h4>' +
      '<div class="table-wrap"><table class="table sev-rule-table"><thead><tr><th>Masa kerja</th><th>UP (bulan upah)</th><th>UPMK (bulan upah)</th></tr></thead><tbody>' + tableRows + '</tbody></table></div>' +
      '<h4 style="font-size:12px;margin:18px 0 8px">Pengali per alasan PHK</h4>' +
      '<div class="table-wrap"><table class="table sev-rule-table"><thead><tr><th>Alasan</th><th>Pengali UP</th><th>Pengali UPMK</th><th>Komponen</th></tr></thead><tbody>' + reasonRows + '</tbody></table></div>' +
      '<div class="note-box" style="margin:16px 0 0"><svg class="icon"><use href="#i-alert"/></svg><span>' +
      '<b>Verifikasi regulasi.</b> Nilai bawaan mengikuti skema pesangon yang berlaku umum (UU Ketenagakerjaan jo. PP 35/2021). ' +
      'Sesuaikan tabel/pengali dengan UU No. 27 Tahun 2026 atau peraturan perusahaan Anda. Perhitungan ini alat bantu simulasi, bukan penetapan hukum.' +
      '</span></div>' +
      '<div class="header-actions" style="justify-content:flex-start;margin-top:14px">' +
      '<button class="btn btn-primary btn-sm" data-sev-action="save-rules"><svg class="icon"><use href="#i-check"/></svg> Simpan Parameter</button>' +
      '<button class="btn btn-secondary btn-sm" data-sev-action="reset-rules"><svg class="icon"><use href="#i-refresh"/></svg> Kembalikan Bawaan</button>' +
      '</div></div></details>';
  }

  /* ---------- KPI ---------- */
  function kpiHTML() {
    const records = store.records;
    const total = records.reduce((sum, r) => sum + H.num(r.gross), 0);
    const average = records.length ? total / records.length : 0;
    const highest = records.reduce((max, r) => Math.max(max, H.num(r.gross)), 0);
    return '<div class="ent-kpis">' +
      '<div class="ent-kpi"><span>Perhitungan Tersimpan</span><strong>' + records.length + '</strong><small>riwayat di perangkat ini</small></div>' +
      '<div class="ent-kpi"><span>Total Pesangon</span><strong>' + money(total) + '</strong><small>akumulasi bruto</small></div>' +
      '<div class="ent-kpi"><span>Rata-rata</span><strong>' + money(average) + '</strong><small>per perhitungan</small></div>' +
      '<div class="ent-kpi"><span>Tertinggi</span><strong>' + money(highest) + '</strong><small>nilai bruto</small></div>' +
      '</div>';
  }

  /* ---------- Cetak ---------- */
  function docNumber(res) {
    const year = String(res.createdAt || new Date().toISOString()).slice(0, 4);
    const seq = String(res.id || '').slice(-6).toUpperCase() || 'DRAFT';
    return 'PES/' + year + '/' + seq;
  }

  function buildDoc(res) {
    const company = (data.settings && data.settings.companyName) || 'Perusahaan';
    const components = (res.components || []).map((c, i) =>
      '<tr><td class="num">' + (i + 1) + '</td><td>' + esc(c.label) + '</td><td>' + esc(c.detail || '') + '</td>' +
      '<td class="num">' + money(c.amount) + '</td></tr>').join('');
    const identity = [
      ['Nama Pekerja', res.name || '-', 'NIP / ID', res.nip || '-'],
      ['Departemen', res.department || '-', 'Jabatan', res.position || '-'],
      ['Hubungan Kerja', res.type || '-', 'Masa Kerja', res.serviceLabel || '-'],
      ['Mulai Kerja', H.dateLabel(res.joinDate), 'Tanggal PHK', H.dateLabel(res.endDate)],
      ['Alasan PHK', res.reasonLabel || '-', 'Upah Bulanan', money(res.wage)],
      ['Referensi Upah', res.wageRefLabel || '-', 'Status UMK', res.minimumWage ? (res.belowMinimum ? 'Di bawah UMK' : 'Sesuai / di atas UMK') : 'Belum diisi']
    ].map(row => '<tr><td>' + esc(row[0]) + '</td><td>' + esc(row[1]) + '</td>' +
      '<td>' + esc(row[2]) + '</td><td>' + esc(row[3]) + '</td></tr>').join('');

    const taxRow = res.taxEnabled === false
      ? '<tr><td colspan="3">Estimasi PPh 21 final</td><td class="num">—</td></tr>'
      : '<tr><td colspan="3">Estimasi PPh 21 final</td><td class="num">' + money(res.tax) + '</td></tr>';

    return '<div class="print-head"><div><div class="print-logo">' + esc(company) + '</div>' +
      '<h1>RINCIAN PERHITUNGAN PESANGON</h1><p>' + esc(res.basis || '-') + '</p></div>' +
      '<div class="print-meta">No. ' + esc(docNumber(res)) + '<br>Dicetak: ' + H.dateTime(new Date().toISOString()) + '</div></div>' +
      '<div class="print-summary">' +
      '<div class="print-summary-item"><span>Pekerja</span><strong>' + esc(res.name || '-') + '</strong></div>' +
      '<div class="print-summary-item"><span>Masa Kerja</span><strong>' + esc(res.serviceLabel || '-') + '</strong></div>' +
      '<div class="print-summary-item"><span>Upah Bulanan</span><strong>' + money(res.wage) + '</strong></div>' +
      '<div class="print-summary-item"><span>Total Bruto</span><strong>' + money(res.gross) + '</strong></div></div>' +
      '<h2>Identitas Pekerja</h2><table class="print-table sev-ident">' + identity + '</table>' +
      '<h2>Komponen Perhitungan</h2><table class="print-table"><thead><tr><th style="width:34px">No</th><th>Komponen</th>' +
      '<th>Dasar Perhitungan</th><th style="width:140px" class="num">Jumlah</th></tr></thead><tbody>' + components + '</tbody>' +
      '<tfoot><tr class="sev-total-row"><td colspan="3">TOTAL PESANGON (BRUTO)</td><td class="num">' + money(res.gross) + '</td></tr>' +
      taxRow +
      '<tr class="sev-total-row"><td colspan="3">TOTAL DITERIMA (NETO)</td><td class="num">' + money(res.net) + '</td></tr></tfoot></table>' +
      '<p class="sev-note">Perhitungan ini merupakan simulasi berdasarkan parameter <b>' + esc(res.basis || '-') + '</b> ' +
      (res.wageRefLabel ? 'dengan referensi skala upah <b>' + esc(res.wageRefLabel) + '</b>' + (res.minimumWage ? ' (' + money(res.minimumWage) + ')' : '') + ' ' : '') +
      'dan data yang tersedia pada sistem. Nilai final wajib diverifikasi oleh HR, Payroll, dan/atau penasihat hukum. ' +
      'Dokumen ini bukan bukti pembayaran dan tidak menggantikan perjanjian kerja, peraturan perusahaan, atau putusan pengadilan.</p>' +
      '<div class="sev-sign"><div>Disusun oleh<br><br><br>________________________<br>HR / Payroll</div>' +
      '<div>Diperiksa oleh<br><br><br>________________________<br>Atasan Langsung</div>' +
      '<div>Diterima oleh<br><br><br>________________________<br>' + esc(res.name || 'Pekerja') + '</div></div>';
  }

  function printPortrait() {
    let style = document.getElementById('sevPageStyle');
    if (!style) {
      style = document.createElement('style');
      style.id = 'sevPageStyle';
      style.textContent = '@media print{@page{size:A4 portrait;margin:12mm}}';
      document.head.appendChild(style);
    }
    const cleanup = () => {
      const node = document.getElementById('sevPageStyle');
      if (node) node.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 8000);
    }, 60);
  }

  function printDetail(res) {
    const area = document.getElementById('printArea');
    if (!area) { window.print(); return; }
    area.innerHTML = buildDoc(res);
    printPortrait();
    H.log('print', 'relations', res.id || '', 'Cetak rincian pesangon ' + (res.name || ''));
  }

  function printList() {
    const records = store.records.slice().sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    if (!records.length) { notify('Belum ada riwayat untuk dicetak.', 'error'); return; }
    const rows = records.map(r => ({
      'Tanggal': H.dateLabel(String(r.createdAt || '').slice(0, 10)),
      'Karyawan': r.name || '-',
      'NIP': r.nip || '-',
      'Alasan PHK': r.reasonLabel || '-',
      'Masa Kerja': r.serviceLabel || '-',
      'Upah': money(r.wage),
      'Skala Upah': r.wageRefLabel || '-',
      'Status UMK': r.minimumWage ? (r.belowMinimum ? 'Di bawah UMK' : 'Sesuai / di atas UMK') : '-',
      'Total Bruto': money(r.gross),
      'PPh 21': money(r.tax),
      'Neto': money(r.net)
    }));
    const pageStyle = document.getElementById('sevPageStyle');
    if (pageStyle) pageStyle.remove();
    H.printReport('Daftar Perhitungan Pesangon', rows, 'Akumulasi ' + records.length + ' perhitungan tersimpan');
  }

  function exportCSV() {
    if (!store.records.length) { notify('Belum ada riwayat untuk diekspor.', 'error'); return; }
    const head = ['Tanggal', 'Karyawan', 'NIP', 'Alasan PHK', 'Masa Kerja', 'Upah', 'Skala Upah', 'Status UMK', 'UP', 'UPMK', 'UPH', 'Cuti', 'Uang Pisah', 'Kompensasi PKWT', 'Total Bruto', 'PPh 21', 'Neto', 'Dasar Hukum'];
    const rows = [head].concat(store.records.slice().sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))).map(r => {
      const pick = key => H.num(((r.components || []).find(c => c.key === key) || {}).amount);
      return [
        String(r.createdAt || '').slice(0, 10), r.name || '', r.nip || '', r.reasonLabel || '', r.serviceLabel || '',
        H.num(r.wage), r.wageRefLabel || '', r.minimumWage ? (r.belowMinimum ? 'Di bawah UMK' : 'Sesuai / di atas UMK') : '',
        pick('up'), pick('upmk'), pick('uph'), pick('leave'), pick('pisah'), pick('pkwt'),
        H.num(r.gross), H.num(r.tax), H.num(r.net), r.basis || ''
      ];
    }));
    H.downloadCSV('perhitungan_pesangon_' + H.today() + '.csv', rows);
    H.log('export', 'relations', '', 'Ekspor ' + store.records.length + ' perhitungan pesangon');
  }

  /* ---------- Aksi ---------- */
  function saveCurrent() {
    ensure();
    const res = compute(draft, store.settings);
    if (!res.name) { notify('Isi nama pekerja sebelum menyimpan.', 'error'); return; }
    const rec = recordFromRes(res);
    if (activeId) {
      const idx = store.records.findIndex(r => r.id === activeId);
      if (idx >= 0) {
        rec.id = activeId;
        rec.createdAt = store.records[idx].createdAt || rec.createdAt;
        rec.updatedAt = new Date().toISOString();
        store.records[idx] = rec;
      } else {
        activeId = null;
      }
    }
    if (!activeId) {
      store.records.unshift(rec);
      activeId = rec.id;
    }
    persist();
    H.log('create', 'relations', activeId, 'Perhitungan pesangon disimpan: ' + res.name + ' ' + money(res.gross));
    notify('Perhitungan pesangon disimpan.', 'success');
    H.ui.render();
  }

  function loadRecord(id) {
    const rec = store.records.find(r => r.id === id);
    if (!rec) return;
    draft = draftFromRecord(rec);
    activeId = rec.id;
    H.ui.render();
    notify('Riwayat dimuat ke kalkulator.', 'info');
  }

  function performDelete(id) {
    const rec = store.records.find(r => r.id === id);
    if (!rec) return;
    store.records = store.records.filter(r => r.id !== id);
    if (activeId === id) activeId = null;
    persist();
    if (typeof closeModal === 'function') closeModal();
    H.log('delete', 'relations', id, 'Perhitungan pesangon dihapus: ' + (rec.name || ''));
    notify('Perhitungan dihapus.', 'success');
    H.ui.render();
  }

  function deleteRecord(id) {
    const rec = store.records.find(r => r.id === id);
    if (!rec) return;
    if (typeof openModal === 'function') {
      openModal({
        title: 'Hapus perhitungan',
        subtitle: rec.name || '',
        size: 'small',
        body: '<p style="font-size:13px;color:var(--muted)">Riwayat perhitungan sebesar <b>' + money(rec.gross) +
          '</b> akan dihapus dari perangkat ini. Tindakan ini tidak dapat dibatalkan.</p>',
        footer: '<button class="btn btn-secondary" data-action="close-modal">Batal</button>' +
          '<button class="btn btn-danger" data-sev-action="confirm-delete" data-id="' + esc(id) + '">Hapus</button>'
      });
    } else if (confirm('Hapus perhitungan ini?')) {
      performDelete(id);
    }
  }

  function saveRules() {
    const cfg = store.settings;
    const basisEl = document.getElementById('sev_basis');
    const uphEl = document.getElementById('sev_uphPercent');
    const divisorEl = document.getElementById('sev_leaveDivisor');
    const taxEl = document.getElementById('sev_taxEnabled');
    if (basisEl) cfg.basis = String(basisEl.value || '').trim() || DEFAULT_SETTINGS.basis;
    if (uphEl) cfg.uphPercent = clampNum(uphEl.value, 0, 100);
    if (divisorEl) cfg.leaveDivisor = clampNum(divisorEl.value, 1, 31);
    if (taxEl) cfg.taxEnabled = !!taxEl.checked;
    document.querySelectorAll('[data-sev-rule]').forEach(el => {
      const kind = el.dataset.sevRule;
      const prop = el.dataset.prop;
      if (kind === 'wageRef') {
        const ref = (cfg.wageReferences || []).find(r => r.key === el.dataset.key);
        if (!ref) return;
        if (prop === 'label') ref.label = String(el.value || '').trim() || ref.label;
        else ref.amount = Math.max(0, clampNum(el.value, 0, 999999999));
        return;
      }
      const value = clampNum(el.value, 0, 999);
      if (kind === 'table') {
        const row = cfg.table[H.num(el.dataset.index)];
        if (row) row[prop] = value;
      } else if (kind === 'reason') {
        const reason = cfg.reasons.find(r => r.key === el.dataset.key);
        if (reason) reason[prop] = value;
      }
    });
    persist();
    H.log('edit', 'relations', '', 'Parameter perhitungan pesangon diperbarui');
    notify('Parameter perhitungan disimpan.', 'success');
    rulesOpen = true;
    H.ui.render();
  }

  function resetRules() {
    store.settings = clone(DEFAULT_SETTINGS);
    persist();
    notify('Parameter dikembalikan ke nilai bawaan.', 'info');
    rulesOpen = true;
    H.ui.render();
  }

  function resetDraft() {
    draft = defaultDraft();
    activeId = null;
    H.ui.render();
  }

  /* ---------- Event ---------- */
  function readField(el) {
    const key = el.dataset.sevField;
    if (!key) return;
    draft[key] = el.type === 'checkbox' ? el.checked : el.value;
    /* Ganti pekerja = perhitungan baru; edit field lain tetap memperbarui riwayat yang dimuat. */
    if (key === 'employeeId') activeId = null;
  }

  function syncFormFields() {
    const map = {
      name: draft.name, nip: draft.nip, joinDate: draft.joinDate,
      wage: draft.wage, wageRef: draft.wageRef, type: draft.type
    };
    Object.keys(map).forEach(key => {
      const el = document.querySelector('[data-sev-field="' + key + '"]');
      if (el) el.value = map[key] == null ? '' : map[key];
    });
  }

  function updateResult() {
    const host = document.getElementById('sevResultHost');
    if (!host) return;
    host.innerHTML = resultHTML(compute(draft, store.settings), { saved: !!activeId });
  }

  let bound = false;
  function bindEvents() {
    if (bound) return;
    bound = true;

    document.addEventListener('click', e => {
      const multEl = e.target.closest('[data-sev-wage-mult]');
      if (multEl) {
        e.preventDefault();
        const ref = wageReferenceFor(store.settings, draft.wageRef);
        if (ref && H.num(ref.amount) > 0) {
          draft.wage = String(Math.round(H.num(ref.amount) * H.num(multEl.dataset.sevWageMult)));
          syncFormFields();
          updateResult();
        }
        return;
      }
      const el = e.target.closest('[data-sev-action]');
      if (!el) return;
      const action = el.dataset.sevAction;
      const id = el.dataset.id;
      if (action === 'save') { e.preventDefault(); saveCurrent(); return; }
      if (action === 'print-current') { e.preventDefault(); printDetail(currentRes()); return; }
      if (action === 'reset') { e.preventDefault(); resetDraft(); return; }
      if (action === 'load') { e.preventDefault(); loadRecord(id); return; }
      if (action === 'delete') { e.preventDefault(); deleteRecord(id); return; }
      if (action === 'confirm-delete') { e.preventDefault(); performDelete(el.dataset.id); return; }
      if (action === 'print') {
        e.preventDefault();
        const rec = store.records.find(r => r.id === id);
        if (rec) printDetail(rec);
        return;
      }
      if (action === 'print-list') { e.preventDefault(); printList(); return; }
      if (action === 'export') { e.preventDefault(); exportCSV(); return; }
      if (action === 'save-rules') { e.preventDefault(); saveRules(); return; }
      if (action === 'reset-rules') { e.preventDefault(); resetRules(); return; }
    });

    document.addEventListener('submit', e => {
      if (e.target && e.target.id === 'sevForm') e.preventDefault();
    });

    document.addEventListener('input', e => {
      const el = e.target.closest('#sevForm [data-sev-field]');
      if (!el) return;
      readField(el);
      updateResult();
    });

    document.addEventListener('change', e => {
      const el = e.target.closest('#sevForm [data-sev-field]');
      if (!el) return;
      readField(el);
      if (el.dataset.sevField === 'employeeId') {
        const employee = (data.employees || []).find(x => x.id === el.value);
        if (employee) {
          applyEmployee(draft, employee);
          syncFormFields();
        } else {
          draft.employeeId = '';
        }
      }
      if (el.dataset.sevField === 'wageRef') {
        const ref = wageReferenceFor(store.settings, el.value);
        if (ref && H.num(ref.amount) > 0) draft.wage = String(H.num(ref.amount));
        H.ui.render();
        return;
      }
      updateResult();
    });
  }

  /* ---------- Layar ---------- */
  S.severanceDashboard = function () {
    ensure();
    bindEvents();
    return kpiHTML() +
      '<div class="ent-two-col">' + formHTML(draft) +
      '<div id="sevResultHost">' + resultHTML(currentRes(), { saved: !!activeId }) + '</div></div>' +
      historyHTML() + rulesHTML();
  };

  /* Ekspose engine agar dapat diuji / dipakai modul lain. */
  H.severance = {
    compute: (input, settings) => compute(input || draft, settings || (store && store.settings) || DEFAULT_SETTINGS),
    defaults: () => clone(DEFAULT_SETTINGS),
    load: loadStore,
    months: monthsBetween,
    serviceLabel,
    wageReferences() {
      ensure();
      return clone((store.settings.wageReferences || []));
    },
    setWageReference(key, patch) {
      ensure();
      const ref = (store.settings.wageReferences || []).find(r => r.key === key);
      if (!ref) return null;
      if (patch && patch.label != null) ref.label = String(patch.label || '').trim() || ref.label;
      if (patch && patch.amount != null) ref.amount = Math.max(0, H.num(patch.amount));
      if (patch && patch.note != null) ref.note = String(patch.note || '').trim();
      persist();
      H.log('edit', 'relations', '', 'Referensi skala upah diperbarui: ' + ref.label);
      return clone(ref);
    }
  };
})();
