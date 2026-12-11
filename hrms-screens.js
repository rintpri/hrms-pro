/* ============================================================
   HRM Pro Enterprise — Specialized Screens
   Bagan organisasi, inbox approval, payroll, ESS, analitik,
   laporan, notifikasi, matriks akses, dan pengaturan.
   ============================================================ */
(function () {
  'use strict';
  const H = window.HRMS;
  if (!H) return;
  const S = H.ui.special;
  const esc = H.esc;
  const positionOptions = () => Array.from(new Set(data.employees
    .map(e => String(e.position || '').trim())
    .filter(Boolean)))
    .sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base', numeric: true }));

  S.orgChart = function () {
    const units = H.db.collection('orgUnits');
    const roots = units.filter(u => !u.parent || !units.some(x => x.name === u.parent));
    const renderNode = (u, depth) => {
      const children = units.filter(x => x.parent === u.name);
      return '<div class="ent-org-node"><div class="ent-org-card"><strong>' + esc(u.name) + '</strong><span>' + esc(u.type || 'Unit') + (u.head ? ' · ' + esc(u.head) : '') + '</span>' +
        (u.location ? '<small>' + esc(u.location) + '</small>' : '') + '</div>' +
        (children.length ? '<div class="ent-org-children">' + children.map(ch => renderNode(ch, depth + 1)).join('') + '</div>' : '') + '</div>';
    };
    return '<div class="card ent-card"><div class="card-header"><div><h3>Bagan Organisasi</h3><p>Berbasis data unit kerja; tambahkan unit pada tab Unit Kerja</p></div>' +
      '<button class="btn btn-primary btn-sm" data-ent-action="add"><svg class="icon"><use href="#i-plus"/></svg> Tambah Unit</button></div>' +
      (roots.length ? '<div class="ent-org">' + roots.map(u => renderNode(u, 0)).join('') + '</div>' : '<div class="empty-state"><p>Belum ada unit kerja. Tambahkan struktur organisasi terlebih dahulu.</p></div>') + '</div>';
  };

  S.approvalInbox = function () {
    const list = H.workflow.pendingForUser();
    let html = '<div class="card ent-card"><div class="card-header"><div><h3>Persetujuan Menunggu</h3><p>' + list.length + ' transaksi memerlukan keputusan Anda</p></div>' +
      '<button class="btn btn-secondary btn-sm" data-ent-action="refresh-inbox"><svg class="icon"><use href="#i-refresh"/></svg> Muat Ulang</button></div>';
    if (!list.length) html += '<div class="empty-state"><svg class="icon"><use href="#i-check-circle"/></svg><p>Tidak ada persetujuan menunggu.</p></div>';
    list.forEach(a => {
      const step = a.steps[a.currentStep];
      html += '<div class="ent-approval-card"><div class="ent-approval-main"><span class="badge warning">' + esc(step.label) + '</span><strong>' + esc(a.title) + '</strong>' +
        '<p>Diajukan ' + H.dateTime(a.createdAt) + ' · tahap ' + (a.currentStep + 1) + ' dari ' + a.steps.length + '</p></div>' +
        '<div class="header-actions"><button class="btn btn-success btn-sm" data-ent-action="approve" data-id="' + a.id + '">Setujui</button>' +
        '<button class="btn btn-danger btn-sm" data-ent-action="reject" data-id="' + a.id + '">Tolak</button>' +
        '<button class="btn btn-secondary btn-sm" data-ent-action="delegate" data-id="' + a.id + '">Delegasi</button></div></div>';
    });
    html += '</div><div class="card ent-card"><div class="card-header"><div><h3>Alur Persetujuan</h3><p>Konfigurasi tahapan yang berlaku</p></div></div><div class="ent-workflow-list">' +
      H.db.collection('workflowConfigs').map(w => '<div class="ent-workflow-item"><strong>' + esc(w.name) + '</strong><span>' + (w.levels || []).map(l => esc(H.ROLES[l.role] || l.role)).join(' → ') + '</span>' +
        '<span class="badge ' + (w.active ? 'success' : '') + '">' + (w.active ? 'Aktif' : 'Nonaktif') + '</span></div>').join('') + '</div></div>';
    return html;
  };

  S.payrollRuns = function () {
    const runs = H.db.collection('payrollRuns');
    let html = '<div class="card ent-card"><div class="card-header"><div><h3>Proses Payroll</h3><p>Hitung gaji otomatis dari data karyawan, absensi, tunjangan, dan aturan pajak</p></div>' +
      (H.can('payroll', 'create') ? '<button class="btn btn-primary btn-sm" data-ent-action="payroll-create"><svg class="icon"><use href="#i-plus"/></svg> Proses Baru</button>' : '') + '</div>';
    html += '<div class="ent-kpis">' +
      '<div class="ent-kpi"><span>Total Gross</span><strong>' + H.money(runs.reduce((s, r) => s + H.num(r.totalGross), 0)) + '</strong></div>' +
      '<div class="ent-kpi"><span>Total Net</span><strong>' + H.money(runs.reduce((s, r) => s + H.num(r.totalNet), 0)) + '</strong></div>' +
      '<div class="ent-kpi"><span>Biaya Perusahaan</span><strong>' + H.money(runs.reduce((s, r) => s + H.num(r.totalEmployerCost), 0)) + '</strong></div>' +
      '<div class="ent-kpi"><span>Jumlah Run</span><strong>' + runs.length + '</strong></div></div>';
    html += '<div class="table-wrap"><table class="table ent-table"><thead><tr><th>Periode</th><th>Jenis</th><th>Karyawan</th><th>Gross</th><th>Net</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
    if (!runs.length) html += '<tr><td colspan="7"><div class="empty-state"><p>Belum ada proses payroll.</p></div></td></tr>';
    runs.forEach(r => {
      html += '<tr><td>' + esc(r.period) + '<div class="doc-meta">' + esc(r.periodStart) + ' s/d ' + esc(r.periodEnd) + '</div></td><td>' + esc(r.type) + '</td><td>' + r.employeeCount + '</td>' +
        '<td>' + H.money(r.totalGross) + '</td><td>' + H.money(r.totalNet) + '</td><td>' + H.ui.cell(r.status, 'badge') + '</td><td><div class="row-actions">' +
        '<button class="action-btn" data-ent-action="payroll-view" data-id="' + r.id + '" title="Lihat slip"><svg class="icon"><use href="#i-eye"/></svg></button>';
      if (r.status === 'Draft' && H.can('payroll', 'create')) html += '<button class="action-btn" data-ent-action="payroll-submit" data-id="' + r.id + '" title="Kirim persetujuan"><svg class="icon"><use href="#i-check-circle"/></svg></button>';
      if (r.status === 'Dibayar') html += '<button class="action-btn" data-ent-action="payroll-export" data-id="' + r.id + '" title="Export transfer"><svg class="icon"><use href="#i-download"/></svg></button>';
      if (r.status === 'Disetujui' && H.can('payroll', 'edit')) html += '<button class="action-btn" data-ent-action="payroll-paid" data-id="' + r.id + '" title="Tandai dibayar"><svg class="icon"><use href="#i-wallet"/></svg></button>';
      html += '</div></td></tr>';
    });
    html += '</tbody></table></div></div>';
    return html;
  };

  S.payrollSettings = function () {
    const cfg = data.payrollSettings;
    const b = cfg.bpjs;
    const input = (name, label, value, type) => '<div class="field"><label>' + esc(label) + '</label><input class="input" type="' + (type || 'number') + '" name="' + name + '" value="' + esc(value) + '" step="any" style="width:100%" /></div>';
    let html = '<form id="entPayrollSettingsForm" class="settings-form"><div class="card ent-card"><div class="card-header"><div><h3>Aturan Payroll</h3><p>Semua tarif dapat diubah dan langsung dipakai pada perhitungan berikutnya</p></div></div><div class="form-grid">' +
      input('workingDaysPerMonth', 'Hari Kerja / Bulan', cfg.workingDaysPerMonth) +
      input('overtimeRatePerDay', 'Tarif Lembur / Hari', cfg.overtimeRatePerDay) +
      input('mealRatePerDay', 'Uang Makan / Hari', cfg.mealRatePerDay) +
      input('transportRatePerDay', 'Uang Transport / Hari', cfg.transportRatePerDay) +
      input('leaveEntitlement', 'Jatah Cuti Tahunan', cfg.leaveEntitlement) +
      input('thrMonths', 'Pembagi THR', cfg.thrMonths) + '</div>' +
      '<div class="field"><label>Metode Pajak</label><select class="select" name="taxMethod" style="width:100%"><option value="progressive"' + (cfg.taxMethod === 'progressive' ? ' selected' : '') + '>Progresif tahunan</option><option value="ter"' + (cfg.taxMethod === 'ter' ? ' selected' : '') + '>Nilai TER ditetapkan per karyawan</option></select></div>' +
      '</div>';
    html += '<div class="card ent-card"><div class="card-header"><div><h3>Tarif BPJS</h3><p>Rate pekerja dan perusahaan dalam desimal (contoh 0.01 = 1%)</p></div></div><div class="form-grid">';
    Object.keys(b).forEach(k => {
      html += input('bpjs_' + k + '_employee', k.toUpperCase() + ' — Pekerja', b[k].employeeRate) +
        input('bpjs_' + k + '_employer', k.toUpperCase() + ' — Perusahaan', b[k].employerRate) +
        input('bpjs_' + k + '_cap', k.toUpperCase() + ' — Batas Gaji', b[k].salaryCap);
    });
    html += '</div></div><div class="card ent-card"><div class="card-header"><div><h3>PTKP & Bracket PPh 21</h3><p>Nilai dalam Rupiah per tahun</p></div></div><div class="form-grid">';
    Object.keys(cfg.ptkp).forEach(k => { html += input('ptkp_' + k.replace('/', '_'), 'PTKP ' + k, cfg.ptkp[k]); });
    cfg.taxBrackets.forEach((br, i) => { html += input('bracket_' + i + '_upto', 'Bracket ' + (i + 1) + ' batas atas', isFinite(br.upTo) ? br.upTo : 0) + input('bracket_' + i + '_rate', 'Bracket ' + (i + 1) + ' rate', br.rate); });
    html += '</div><div class="note-box"><svg class="icon"><use href="#i-alert"/></svg><span>' + esc(cfg.regulationNote) + '</span></div></div>';
    html += '<div class="card ent-card"><div class="header-actions">' + (H.can('settings', 'config') ? '<button type="submit" class="btn btn-primary"><svg class="icon"><use href="#i-check"/></svg> Simpan Aturan</button>' : '') +
      '<button type="button" class="btn btn-secondary" data-ent-action="reset-legal">Kembalikan Nilai Default</button></div></div></form>';
    return html;
  };

  S.ess = function () {
    const u = H.auth.current();
    const emp = data.employees.find(e => e.id === u.employeeId) || (u.role === 'employee' ? null : data.employees[0]);
    if (!emp) return '<div class="card ent-card"><div class="empty-state"><svg class="icon"><use href="#i-users"/></svg><p>Akun Anda belum terhubung dengan data karyawan. Hubungkan melalui menu Akses & Keamanan.</p></div></div>';
    const leaves = data.leaves.filter(l => l.employeeId === emp.id);
    const balance = Math.max(0, H.num(data.payrollSettings.leaveEntitlement) - leaves.filter(l => l.type === 'Cuti Tahunan' && l.status === 'Disetujui').length);
    const att = data.attendance.filter(a => a.employeeId === emp.id);
    const slips = H.payroll.payslipsFor(emp.id);
    const trainings = data.trainings.filter(t => t.employeeId === emp.id);
    const announcements = H.db.collection('announcements').filter(a => a.status === 'Diterbitkan');
    return '<div class="ent-ess-hero"><div class="avatar avatar-primary ent-ess-avatar">' + esc((emp.name || '?').split(' ').map(x => x[0]).slice(0, 2).join('')) + '</div>' +
      '<div><h2>' + esc(emp.name) + '</h2><p>' + esc(emp.position || '-') + ' · ' + esc(emp.department || '-') + ' · NIP ' + esc(emp.nip || '-') + '</p>' +
      '<p>Masa kerja ' + (H.serviceYears(emp.joinDate) == null ? '-' : H.serviceYears(emp.joinDate).toFixed(1) + ' tahun') + (emp.birthDate ? ' · Usia ' + H.age(emp.birthDate) + ' tahun' : '') + '</p></div></div>' +
      '<div class="ent-kpis">' +
      '<div class="ent-kpi"><span>Sisa Cuti Tahunan</span><strong>' + balance + ' hari</strong></div>' +
      '<div class="ent-kpi"><span>Total Kehadiran</span><strong>' + att.filter(a => a.code === 'H').length + ' hari</strong></div>' +
      '<div class="ent-kpi"><span>Slip Gaji</span><strong>' + slips.length + '</strong></div>' +
      '<div class="ent-kpi"><span>Pelatihan</span><strong>' + trainings.length + '</strong></div></div>' +
      '<div class="ent-two-col"><div class="card ent-card"><div class="card-header"><div><h3>Aksi Cepat</h3><p>Layanan mandiri karyawan</p></div></div><div class="ent-quick">' +
      '<button data-ent-action="ess-leave"><svg class="icon"><use href="#i-calendar"/></svg> Ajukan Cuti</button>' +
      '<button data-ent-action="ess-attendance"><svg class="icon"><use href="#i-clock"/></svg> Riwayat Absensi</button>' +
      '<button data-ent-action="ess-payslip"><svg class="icon"><use href="#i-wallet"/></svg> Lihat Slip Gaji</button>' +
      '<button data-ent-action="ess-document"><svg class="icon"><use href="#i-file"/></svg> Minta Dokumen</button></div></div>' +
      '<div class="card ent-card"><div class="card-header"><div><h3>Pengumuman</h3><p>Informasi terbaru perusahaan</p></div></div>' +
      (announcements.length ? announcements.slice(0, 5).map(a => '<div class="ent-announcement"><strong>' + esc(a.title) + '</strong><span>' + H.dateLabel(a.date) + '</span><p>' + esc(a.body || '') + '</p></div>').join('') : '<div class="empty-state"><p>Belum ada pengumuman.</p></div>') + '</div></div>' +
      '<div class="card ent-card"><div class="card-header"><div><h3>Riwayat Cuti & Izin</h3><p>Pengajuan Anda</p></div></div><div class="table-wrap"><table class="table ent-table"><thead><tr><th>Jenis</th><th>Mulai</th><th>Selesai</th><th>Status</th></tr></thead><tbody>' +
      (leaves.length ? leaves.map(l => '<tr><td>' + esc(l.type) + '</td><td>' + H.dateLabel(l.start) + '</td><td>' + H.dateLabel(l.end) + '</td><td>' + H.ui.cell(l.status, 'badge') + '</td></tr>').join('') : '<tr><td colspan="4"><div class="empty-state"><p>Belum ada pengajuan.</p></div></td></tr>') + '</tbody></table></div></div>';
  };

  S.analytics = function () {
    const f = H.ui.state.analytics;
    const s = H.analytics.snapshot(f);
    const divisionKeys = Object.keys(s.divisions);
    const eduOrder = ['SMA/SMK', 'D1', 'D2', 'D3', 'S1', 'S2', 'S3', 'Lainnya', 'Belum diisi'];
    const eduKeys = Object.keys(s.educations).sort((a, b) => {
      const ia = eduOrder.indexOf(a), ib = eduOrder.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    const relKeys = Object.keys(s.religions).sort((a, b) => {
      if (a === 'Belum diisi') return 1;
      if (b === 'Belum diisi') return -1;
      return s.religions[b] - s.religions[a];
    });
    const filledRel = relKeys.filter(k => k !== 'Belum diisi');
    const majority = filledRel[0] || null;
    const majorityVal = majority ? s.religions[majority] : 0;
    const filledRelTotal = filledRel.reduce((n, k) => n + H.num(s.religions[k]), 0);
    const positionKeys = Object.keys(s.positions || {}).sort((a, b) => {
      if (a === 'Belum diisi') return 1;
      if (b === 'Belum diisi') return -1;
      return (H.num(s.positions[b]) - H.num(s.positions[a])) || a.localeCompare(b, 'id', { sensitivity: 'base', numeric: true });
    });
    const filledPositionKeys = positionKeys.filter(k => k !== 'Belum diisi');
    const topPosition = filledPositionKeys[0] || null;
    const topPositionCount = topPosition ? H.num(s.positions[topPosition]) : 0;
    const filledPositionTotal = filledPositionKeys.reduce((n, k) => n + H.num(s.positions[k]), 0);
    const topPositionPct = filledPositionTotal ? Math.round(topPositionCount / filledPositionTotal * 100) : 0;
    const noPosition = H.num((s.positions || {})['Belum diisi']);
    const recs = H.analytics.recommendations(f);
    const kpi = (label, value, note) => '<div class="ent-kpi"><span>' + label + '</span><strong>' + value + '</strong><small>' + note + '</small></div>';
    return '<div class="card ent-card"><div class="ent-filters">' +
      '<div class="field"><label>Periode</label><input class="input" type="month" data-ent-analytics="period" value="' + esc(f.period || '') + '" /></div>' +
      '<div class="field"><label>Divisi</label><select class="select" data-ent-analytics="division"><option value="">Semua divisi</option>' + Array.from(new Set(data.employees.map(e => e.department))).map(d => '<option' + (f.division === d ? ' selected' : '') + '>' + esc(d) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>Jabatan</label><select class="select" data-ent-analytics="position"><option value="">Semua jabatan</option>' + positionOptions().map(p => '<option' + (f.position === p ? ' selected' : '') + '>' + esc(p) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>Lokasi</label><select class="select" data-ent-analytics="location"><option value="">Semua lokasi</option>' + Array.from(new Set(data.employees.map(e => e.workLocation).filter(Boolean))).map(d => '<option' + (f.location === d ? ' selected' : '') + '>' + esc(d) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>Status</label><select class="select" data-ent-analytics="status"><option value="">Semua status</option>' + ['Aktif', 'Cuti', 'Tidak Aktif'].map(d => '<option' + (f.status === d ? ' selected' : '') + '>' + d + '</option>').join('') + '</select></div></div></div>' +
      '<div class="ent-kpis">' +
      kpi('Total Karyawan', s.total, 'termasuk nonaktif') +
      kpi('Karyawan Aktif', s.active, 'headcount saat ini') +
      kpi('Karyawan Baru', s.newEmployees, 'periode terpilih') +
      kpi('Resign', s.resigned, 'periode terpilih') +
      kpi('Turnover', s.turnover + '%', 'dari rata-rata headcount') +
      kpi('Tingkat Kehadiran', s.attendanceRate + '%', 'catatan periode') +
      kpi('Absenteeism', s.absenteeism + '%', 'kode alpa') +
      kpi('Rata-rata Kinerja', s.performanceScore == null ? '-' : s.performanceScore, 'skor 0–100') +
      kpi('Payroll Net', H.money(s.payrollNet), 'periode dipilih') +
      kpi('Biaya Tenaga Kerja', H.money(s.laborCost), 'gross + employer cost') +
      kpi('Approval Pending', s.pendingApprovals, 'seluruh workflow') +
      kpi('Lowongan Open', s.recruitmentOpen, 'rekrutmen aktif') + '</div>' +
      '<div class="ent-two-col"><div class="card ent-card"><div class="card-header"><div><h3>Distribusi Karyawan per Divisi</h3><p>Berdasarkan filter aktif</p></div></div>' +
      H.analytics.barChart(divisionKeys, divisionKeys.map(k => s.divisions[k])) + '</div>' +
      '<div class="card ent-card"><div class="card-header"><div><h3>Komposisi Gender</h3><p>Data yang sudah diisi</p></div></div>' +
      H.analytics.donut(Object.keys(s.genders).map((k, i) => ({ label: k, value: s.genders[k], color: ['#4f46e5', '#0ea5e9', '#f59e0b', '#10b981'][i % 4] }))) + '</div></div>' +
      '<div class="ent-two-col"><div class="card ent-card"><div class="card-header"><div><h3>Distribusi Karyawan per Jabatan</h3><p>Berdasarkan filter aktif</p></div></div>' +
      (positionKeys.length ? H.analytics.barChart(positionKeys, positionKeys.map(k => s.positions[k])) : '<div class="empty-state"><svg class="icon"><use href="#i-users"/></svg><p>Belum ada data jabatan.</p></div>') + '</div>' +
      '<div class="card ent-card"><div class="card-header"><div><h3>Ringkasan Jabatan</h3><p>Karyawan aktif pada filter aktif</p></div></div>' +
      '<div class="ent-kpi" style="margin-bottom:12px"><span>Jabatan Terbanyak</span><strong>' + esc(topPosition || 'Belum ada data') + '</strong><small>' +
      (topPosition ? topPositionCount + ' karyawan · ' + topPositionPct + '% dari karyawan berjabatan' : 'Isi field Jabatan pada data karyawan untuk melihat ringkasan') +
      '</small></div>' +
      '<div class="ent-kpi" style="margin-bottom:12px"><span>Jabatan Unik</span><strong>' + filledPositionKeys.length + '</strong><small>jabatan terisi pada filter aktif</small></div>' +
      '<div class="ent-kpi"><span>Belum Diisi</span><strong>' + noPosition + '</strong><small>karyawan aktif tanpa jabatan</small></div>' +
      '</div></div>' +
      '<div class="ent-two-col"><div class="card ent-card"><div class="card-header"><div><h3>Golongan Umur</h3><p>Karyawan aktif berdasarkan tanggal lahir</p></div></div>' +
      H.analytics.barChart(Object.keys(s.ages), Object.keys(s.ages).map(k => s.ages[k])) + '</div>' +
      '<div class="card ent-card"><div class="card-header"><div><h3>Pendidikan</h3><p>Tingkat pendidikan terakhir karyawan aktif</p></div></div>' +
      H.analytics.donut(eduKeys.map((k, i) => ({ label: k, value: s.educations[k], color: ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b', '#14b8a6'][i % 8] }))) + '</div></div>' +
      '<div class="card ent-card"><div class="card-header"><div><h3>Agama Mayoritas</h3><p>Komposisi agama karyawan aktif</p></div></div>' +
      '<div class="ent-kpi" style="margin-bottom:12px"><span>Agama Mayoritas</span><strong>' + esc(majority || 'Belum ada data') + '</strong><small>' +
      (majority ? majorityVal + ' dari ' + filledRelTotal + ' karyawan beragama (' + Math.round(majorityVal / (filledRelTotal || 1) * 100) + '%)' : 'Isi field Agama pada data karyawan untuk melihat mayoritas') +
      '</small></div>' + H.analytics.barChart(relKeys, relKeys.map(k => s.religions[k])) + '</div>' +
      '<div class="card ent-card"><div class="card-header"><div><h3>Rekomendasi Analitik</h3><p>Aturan explainable — wajib ditinjau manusia sebelum tindakan</p></div></div>' +
      recs.map(r => '<div class="ent-reco sev-' + r.severity + '"><div><span class="badge ' + (r.severity === 'high' ? 'danger' : r.severity === 'medium' ? 'warning' : 'info') + '">' + esc(r.severity) + '</span><strong>' + esc(r.title) + '</strong><p>' + esc(r.finding) + '</p><p><b>Alasan:</b> ' + esc(r.reason) + '</p><p><b>Rekomendasi:</b> ' + esc(r.recommendation) + '</p><small>' + r.evidence.map(esc).join(' · ') + '</small></div></div>').join('') + '</div>';
  };

  S.reports = function () {
    const f = H.ui.state.analytics;
    const key = H.ui.state.reportKey || 'employee_master';
    let result = null, error = '';
    try { result = H.reports.run(key, f); } catch (err) { error = err.message; }
    const columns = result ? result.columns : [];
    return '<div class="card ent-card"><div class="ent-filters">' +
      '<div class="field"><label>Jenis Laporan</label><select class="select" data-ent-report="key">' + Object.keys(H.reports.definitions).map(k => '<option value="' + k + '"' + (key === k ? ' selected' : '') + '>' + esc(H.reports.definitions[k].title) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>Periode</label><input class="input" type="month" data-ent-analytics="period" value="' + esc(f.period || '') + '" /></div>' +
      '<div class="field"><label>Divisi</label><select class="select" data-ent-analytics="division"><option value="">Semua divisi</option>' + Array.from(new Set(data.employees.map(e => e.department))).map(d => '<option' + (f.division === d ? ' selected' : '') + '>' + esc(d) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>Jabatan</label><select class="select" data-ent-analytics="position"><option value="">Semua jabatan</option>' + positionOptions().map(p => '<option' + (f.position === p ? ' selected' : '') + '>' + esc(p) + '</option>').join('') + '</select></div>' +
      '<div class="header-actions" style="align-self:end"><button class="btn btn-secondary btn-sm" data-ent-action="report-print"><svg class="icon"><use href="#i-printer"/></svg> PDF / Cetak</button>' +
      '<button class="btn btn-primary btn-sm" data-ent-action="report-export"><svg class="icon"><use href="#i-download"/></svg> Ekspor CSV</button></div></div></div>' +
      '<div class="card ent-card"><div class="card-header"><div><h3>' + esc(result ? result.title : 'Laporan') + '</h3><p>' + (result ? result.rows.length + ' baris data' : esc(error)) + '</p></div></div>' +
      '<div class="table-wrap"><table class="table ent-table"><thead><tr>' + columns.map(col => '<th>' + esc(col) + '</th>').join('') + '</tr></thead><tbody>' +
      (result && result.rows.length ? result.rows.map(r => '<tr>' + columns.map(col => '<td>' + H.ui.cell(r[col], '') + '</td>').join('') + '</tr>').join('') : '<tr><td colspan="' + Math.max(1, columns.length) + '"><div class="empty-state"><p>Tidak ada data.</p></div></td></tr>') + '</tbody></table></div></div>';
  };

  S.notifications = function () {
    H.notifications.refresh();
    const list = H.db.collection('notifications');
    const icons = { approval: 'i-check-circle', contract: 'i-file', document: 'i-folder', training: 'i-graduation', birthday: 'i-star', anniversary: 'i-award', anomaly: 'i-alert', payroll: 'i-wallet' };
    return '<div class="card ent-card"><div class="card-header"><div><h3>Notifikasi</h3><p>' + H.notifications.unread() + ' belum dibaca</p></div>' +
      '<button class="btn btn-secondary btn-sm" data-ent-action="notif-read-all"><svg class="icon"><use href="#i-check"/></svg> Tandai Semua Dibaca</button></div>' +
      (list.length ? list.map(n => '<div class="ent-notif' + (n.read ? ' read' : '') + '"><div class="ent-notif-icon"><svg class="icon"><use href="#' + (icons[n.type] || 'i-info') + '"/></svg></div><div>' +
        '<button class="ent-notif-link" data-ent-action="notif-open" data-href="' + esc(n.href || '#enterprise/notifications') + '"><strong>' + esc(n.title) + '</strong></button>' +
        '<p>' + esc(n.text) + '</p><small>' + H.dateTime(n.at) + '</small></div>' +
        '<div class="header-actions">' +
        (!n.read ? '<button class="btn btn-ghost btn-sm" data-ent-action="notif-read" data-id="' + n.id + '">Tandai dibaca</button>' : '') +
        '<button class="btn btn-ghost btn-sm" data-ent-action="notif-email" data-id="' + n.id + '" title="Susun email">Email</button>' +
        '<button class="btn btn-ghost btn-sm" data-ent-action="notif-wa" data-id="' + n.id + '" title="Susun pesan WhatsApp">WhatsApp</button></div></div>').join('') : '<div class="empty-state"><p>Tidak ada notifikasi.</p></div>') + '</div>';
  };

  S.permissionMatrix = function () {
    const mods = Object.keys(H.ui.schemas);
    let html = '<div class="card ent-card"><div class="card-header"><div><h3>Matriks Kewenangan</h3><p>Ringkasan hak akses per peran (baca saja)</p></div></div><div class="table-wrap"><table class="table ent-table"><thead><tr><th>Modul</th>' +
      Object.keys(H.ROLES).map(k => '<th>' + esc(H.ROLES[k]) + '</th>').join('') + '</tr></thead><tbody>';
    mods.forEach(m => {
      html += '<tr><td><strong>' + esc(H.ui.schemas[m].title) + '</strong></td>' + Object.keys(H.ROLES).map(role => {
        const perms = H.PERMISSIONS[role];
        const allowed = perms === H.PERMISSIONS.super_admin || (perms[m] || []).length > 0;
        return '<td>' + (allowed ? '<span class="badge success">Ya</span>' : '<span class="badge">Tidak</span>') + '</td>';
      }).join('') + '</tr>';
    });
    return html + '</tbody></table></div></div><div class="card ent-card info-banner"><svg class="icon"><use href="#i-shield"/></svg><div><strong>Catatan keamanan.</strong><p>Pembatasan ini berjalan di browser. Untuk kebutuhan produksi multi-perangkat, terapkan kontrol akses juga di server/API.</p></div></div>';
  };

  S.enterpriseSettings = function () {
    let html = '<div class="card ent-card"><div class="card-header"><div><h3>Tampilan & Pengalaman</h3><p>Pilih tema antarmuka</p></div></div><div class="ent-quick">' +
      '<button data-ent-action="theme" data-theme="light"><svg class="icon"><use href="#i-spark"/></svg> Mode Terang</button>' +
      '<button data-ent-action="theme" data-theme="dark"><svg class="icon"><use href="#i-settings"/></svg> Mode Gelap</button>' +
      '<button data-ent-action="theme" data-theme="auto"><svg class="icon"><use href="#i-refresh"/></svg> Ikuti Sistem</button></div></div>';
    html += '<div class="card ent-card"><div class="card-header"><div><h3>Cadangan & Pemulihan</h3><p> Ekspor seluruh data ke satu file JSON dan pulihkan kapan saja</p></div></div><div class="header-actions">' +
      '<button class="btn btn-primary btn-sm" data-ent-action="backup"><svg class="icon"><use href="#i-download"/></svg> Unduh Cadangan</button>' +
      '<button class="btn btn-secondary btn-sm" data-ent-action="restore"><svg class="icon"><use href="#i-upload"/></svg> Pulihkan dari File</button>' +
      '<input type="file" id="entRestoreFile" accept="application/json,.json" hidden /></div><div class="storage-card">Penyimpanan browser: <strong>' + Math.round((JSON.stringify(data).length / 1024)) + ' KB</strong> · terakhir diperbarui ' + H.dateTime(data.updatedAt) + '</div></div>';
    html += '<div class="card ent-card"><div class="card-header"><div><h3>Data Awal dari Laporan Absensi</h3><p>Impor 79 karyawan dan 1.885 catatan kehadiran dari file laporan yang disediakan</p></div></div>' +
      '<div class="info-banner"><svg class="icon"><use href="#i-info"/></svg><div><strong>Impor hanya mengganti data karyawan &amp; absensi.</strong><p>Data lain tidak diubah. Konfirmasi diminta sebelum proses; data Anda saat ini tidak akan ditimpa tanpa persetujuan.</p></div></div>' +
      '<div class="header-actions"><button class="btn btn-secondary btn-sm" data-ent-action="import-seed"><svg class="icon"><use href="#i-upload"/></svg> Impor / Perbarui Data Awal</button></div></div>';
    html += '<div class="card ent-card info-banner"><svg class="icon"><use href="#i-shield"/></svg><div><strong>Kepatuhan.</strong><p>Aturan BPJS, PTKP, dan PPh 21 pada modul Payroll bersifat konfigurabel. Verifikasi terhadap PP 35 Tahun 2021, UU 27 Tahun 2022, dan regulasi terbaru sebelum digunakan untuk pelaporan resmi.</p></div></div>';
    return html;
  };

  /* ---------- Event handler khusus ---------- */
  function payloadForm(title, body, actionName) {
    openModal({ title, size: 'small', body, footer: '<button class="btn btn-secondary" data-action="close-modal">Batal</button><button type="submit" form="' + actionName + '" class="btn btn-primary">Simpan</button>' });
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-ent-action]');
    if (!el) return;
    const action = el.dataset.entAction;
    const id = el.dataset.id;

    if (action === 'payroll-create') {
      if (!H.require('payroll', 'create')) return;
      payloadForm('Proses Payroll Baru',
        '<form id="entPayrollCreateForm" class="form-grid"><div class="field"><label>Periode *</label><input class="input" type="month" name="period" value="' + H.today().slice(0, 7) + '" required /></div>' +
        '<div class="field"><label>Jenis</label><select class="select" name="type" style="width:100%"><option>Gaji</option><option>THR</option></select></div>' +
        '<div class="field"><label>Mulai (opsional)</label><input class="input" type="date" name="periodStart" /></div>' +
        '<div class="field"><label>Selesai (opsional)</label><input class="input" type="date" name="periodEnd" /></div>' +
        '<div class="field full"><label>Catatan</label><textarea class="input" name="note" rows="2"></textarea></div>' +
        '<div class="field full"><label class="ent-check"><input type="checkbox" name="replace" /> Timpa run periode yang sama</label></div></form>', 'entPayrollCreateForm');
      return;
    }
    if (action === 'payroll-submit') {
      try { H.payroll.submitRun(id); H.notifications.refresh(); H.db.save(false); toast('Run dikirim ke workflow persetujuan.', 'success'); H.ui.render(); }
      catch (err) { toast(err.message, 'error'); }
      return;
    }
    if (action === 'payroll-paid') {
      confirmDialog('Tandai dibayar', 'Seluruh slip pada run ini akan berstatus Dibayar dan cicilan pinjaman bertambah.', () => {
        try { H.payroll.markPaid(id); H.db.save(false); toast('Run ditandai dibayar.', 'success'); H.ui.render(); }
        catch (err) { toast(err.message, 'error'); }
      });
      return;
    }
    if (action === 'payroll-export') { try { H.payroll.bankExport(id); toast('File transfer gaji diunduh.', 'success'); } catch (err) { toast(err.message, 'error'); } return; }
    if (action === 'payroll-view') {
      const slips = H.db.collection('payslips').filter(p => p.runId === id);
      openModal({ title: 'Rincian Slip Gaji', size: 'large', footer: '<button class="btn btn-secondary" data-action="close-modal">Tutup</button>',
        body: '<div class="table-wrap"><table class="table ent-table"><thead><tr><th>NIP</th><th>Nama</th><th>Gross</th><th>Potongan</th><th>Net</th><th>Status</th></tr></thead><tbody>' +
          slips.map(p => '<tr><td>' + esc(p.nip) + '</td><td>' + esc(p.employeeName) + '</td><td>' + H.money(p.gross) + '</td><td>' + H.money(p.totalDeduction) + '</td><td>' + H.money(p.net) + '</td><td>' + esc(p.status) + '</td></tr>').join('') + '</tbody></table></div>' });
      return;
    }
    if (action === 'view-payslip') {
      const p = H.db.find('payslips', id);
      if (!p) return;
      const lines = (arr) => arr.map(x => '<div class="ent-slip-line"><span>' + esc(x.name) + '</span><strong>' + H.money(x.amount) + '</strong></div>').join('');
      openModal({ title: 'Slip Gaji ' + p.period, size: 'small', footer: '<button class="btn btn-secondary" data-action="close-modal">Tutup</button>',
        body: '<div class="ent-slip"><p><strong>' + esc(p.employeeName) + '</strong> · ' + esc(p.nip) + '</p><h4>Pendapatan</h4>' + lines(p.earnings) +
          '<h4>Potongan</h4>' + lines(p.deductions) + '<div class="ent-slip-total"><span>Net Salary</span><strong>' + H.money(p.net) + '</strong></div>' +
          '<small>PTKP ' + esc(p.ptkpKey) + ' · PPh 21 ' + H.money(p.monthlyTax) + ' · Biaya perusahaan ' + H.money(p.employerCost) + '</small></div>' });
      return;
    }
    if (action === 'reset-legal') {
      confirmDialog('Kembalikan aturan default', 'Seluruh tarif BPJS, PTKP, dan bracket pajak akan dikembalikan ke nilai bawaan.', () => {
        data.payrollSettings = H.clone({ workingDaysPerMonth: 30, overtimeRatePerDay: 25000, mealRatePerDay: 1250, transportRatePerDay: 750, absenceDeductionPerDay: 0,
          bpjs: { kesehatan: { employeeRate: 0.01, employerRate: 0.04, salaryCap: 12000000 }, jht: { employeeRate: 0.02, employerRate: 0.037, salaryCap: 30000000 }, jp: { employeeRate: 0.01, employerRate: 0, salaryCap: 9000000 }, jkk: { employeeRate: 0, employerRate: 0.0089, salaryCap: 45000000 }, jkm: { employeeRate: 0, employerRate: 0.003, salaryCap: 45000000 } },
          ptkp: { 'TK/0': 54000000, 'TK/1': 58500000, 'TK/2': 63000000, 'TK/3': 67500000, 'K/0': 58500000, 'K/1': 63000000, 'K/2': 67500000, 'K/3': 72000000 },
          taxMethod: 'progressive', taxBrackets: [{ upTo: 60000000, rate: 0.05 }, { upTo: 250000000, rate: 0.15 }, { upTo: 500000000, rate: 0.25 }, { upTo: 1000000000000000, rate: 0.3 }], thrMonths: 12, leaveEntitlement: 12,
          regulationNote: 'Tarif bersifat konfigurabel dan wajib diverifikasi terhadap regulasi terbaru.' });
        H.db.save(false); toast('Aturan dikembalikan ke default.', 'success'); H.ui.render();
      }, true);
      return;
    }
    if (action === 'report-export') {
      const result = H.reports.run(H.ui.state.reportKey || 'employee_master', H.ui.state.analytics);
      H.downloadCSV(result.title.replace(/\s+/g, '_').toLowerCase() + '_' + H.today() + '.csv', [result.columns].concat(result.rows.map(r => result.columns.map(k => r[k]))));
      H.log('export', 'analytics', '', 'Ekspor ' + result.title);
      toast('Laporan diekspor.', 'success'); return;
    }
    if (action === 'report-print') {
      const result = H.reports.run(H.ui.state.reportKey || 'employee_master', H.ui.state.analytics);
      H.printReport(result.title, result.rows, 'Laporan HRM Pro'); return;
    }
    if (action === 'notif-read') { H.notifications.markRead(id); H.ui.render(); return; }
    if (action === 'notif-read-all') { H.notifications.markAllRead(); H.ui.render(); toast('Semua notifikasi ditandai dibaca.', 'success'); return; }
    if (action === 'notif-open') {
      const href = el.dataset.href || '#enterprise/notifications';
      if (href.indexOf('#enterprise/') === 0) {
        const parts = href.slice(1).split('/');
        H.ui.open(parts[1], parts[2] || null);
      } else window.location.hash = href;
      return;
    }
    if (action === 'notif-email' || action === 'notif-wa') {
      const n = H.db.collection('notifications').find(x => x.id === id);
      if (!n) return;
      const subject = '[HRM Pro] ' + n.title;
      const body = n.text + '\n\nDikirim dari HRM Pro — ' + (data.settings.companyName || '') + '\n' + H.dateTime(n.at);
      if (action === 'notif-email') {
        window.location.href = 'mailto:?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
        toast('Aplikasi email dibuka dengan draf notifikasi.', 'info');
      } else {
        window.open('https://wa.me/?text=' + encodeURIComponent(subject + '\n' + body), '_blank', 'noopener');
        toast('WhatsApp dibuka dengan draf notifikasi.', 'info');
      }
      return;
    }
    if (action === 'refresh-inbox') { H.ui.render(); return; }
    if (action === 'theme') { H.setTheme(el.dataset.theme); H.ui.render(); return; }
    if (action === 'backup') { H.downloadJSON('hrms_backup_' + H.today() + '.json', data); toast('Cadangan diunduh.', 'success'); return; }
    if (action === 'restore') { $('#entRestoreFile').click(); return; }
    if (action === 'import-seed') {
      if (typeof H.applySeed !== 'function') { toast('Data awal tidak tersedia.', 'error'); return; }
      confirmDialog('Impor data awal', 'Data karyawan dan absensi saat ini akan diganti dengan isi laporan absensi. Pastikan Anda sudah mengunduh cadangan bila perlu.', () => {
        H.applySeed(); H.notifications.refresh(); H.db.save(false); toast('Data awal berhasil diimpor.', 'success'); H.ui.render();
      }, true);
      return;
    }
    if (action === 'ess-leave') { navigate('leaves'); return; }
    if (action === 'ess-attendance') { navigate('attendance'); return; }
    if (action === 'ess-payslip') { H.ui.open('payroll', 'slips'); return; }
    if (action === 'ess-document') { H.ui.open('documents', 'requests'); return; }
  });

  document.addEventListener('submit', e => {
    if (e.target.id === 'entPayrollCreateForm') {
      e.preventDefault();
      if (!H.require('payroll', 'create')) return;
      const fd = new FormData(e.target);
      try {
        const run = H.payroll.createRun({
          period: fd.get('period'), type: fd.get('type') || 'Gaji',
          periodStart: fd.get('periodStart') || '', periodEnd: fd.get('periodEnd') || '',
          note: fd.get('note'), replace: fd.has('replace')
        });
        closeModal(); H.db.save(false); toast('Payroll ' + run.period + ' dihitung untuk ' + run.employeeCount + ' karyawan.', 'success'); H.ui.render();
      } catch (err) { toast(err.message, 'error'); }
      return;
    }
    if (e.target.id === 'entPayrollSettingsForm') {
      e.preventDefault();
      if (!H.require('settings', 'config')) return;
      const fd = new FormData(e.target);
      const cfg = data.payrollSettings;
      ['workingDaysPerMonth', 'overtimeRatePerDay', 'mealRatePerDay', 'transportRatePerDay', 'leaveEntitlement', 'thrMonths'].forEach(k => { if (fd.get(k) != null) cfg[k] = H.num(fd.get(k)); });
      cfg.taxMethod = fd.get('taxMethod') || 'progressive';
      Object.keys(cfg.bpjs).forEach(k => {
        ['employee', 'employer', 'cap'].forEach(part => {
          const key = 'bpjs_' + k + '_' + part;
          if (fd.get(key) != null) cfg.bpjs[k][part === 'cap' ? 'salaryCap' : part + 'Rate'] = H.num(fd.get(key));
        });
      });
      Object.keys(cfg.ptkp).forEach(k => { const key = 'ptkp_' + k.replace('/', '_'); if (fd.get(key) != null) cfg.ptkp[k] = H.num(fd.get(key)); });
      cfg.taxBrackets.forEach((br, i) => {
        const up = fd.get('bracket_' + i + '_upto'), rate = fd.get('bracket_' + i + '_rate');
        if (up != null) br.upTo = H.num(up);
        if (rate != null) br.rate = H.num(rate);
      });
      H.log('config', 'settings', '', 'Aturan payroll diperbarui');
      H.db.save(false); toast('Aturan payroll disimpan.', 'success');
      return;
    }
  });

  document.addEventListener('change', e => {
    if (e.target.dataset.entAnalytics != null) {
      H.ui.state.analytics[e.target.dataset.entAnalytics] = e.target.value;
      H.ui.render(); return;
    }
    if (e.target.dataset.entReport === 'key') { H.ui.state.reportKey = e.target.value; H.ui.render(); return; }
    if (e.target.id === 'entRestoreFile' && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        confirmDialog('Pulihkan cadangan', 'Seluruh data di browser akan diganti dengan isi file cadangan. Data saat ini tidak bisa dikembalikan kecuali Anda memiliki cadangan lain.', () => {
          try {
            const obj = JSON.parse(reader.result);
            if (!obj || !Array.isArray(obj.employees)) throw new Error('Format cadangan tidak valid.');
            Object.keys(obj).forEach(k => { data[k] = obj[k]; });
            H.ensureData(); H.db.save(false);
            toast('Cadangan berhasil dipulihkan.', 'success'); H.ui.render();
          } catch (err) { toast('Gagal memulihkan: ' + err.message, 'error'); }
        }, true);
      };
      reader.readAsText(file);
    }
  });

  H.ui.state.analytics = { period: '', division: '', position: '', location: '', status: '' };
  H.ui.state.reportKey = 'employee_master';
})();
