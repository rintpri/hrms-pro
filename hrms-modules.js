/* ============================================================
   HRM Pro Enterprise — Module Registry & Generic CRUD UI
   Semua modul memakai skema yang sama: field, kolom, filter,
   validasi, audit, workflow, dan ekspor.
   ============================================================ */
(function () {
  'use strict';
  const H = window.HRMS;
  if (!H) return;

  /* Alias lokal agar transform pada skema bisa memakai employeeName(id). */
  const employeeName = id => H.ui.employeeName(id);
  const employeeCollator = new Intl.Collator('id', { sensitivity: 'base', numeric: true });
  const employeeDisplayName = e => String((e && (e.name || e.fullName)) || '').trim();

  const f = (name, label, type, opts) => Object.assign({ name, label, type: type || 'text' }, opts || {});
  const c = (key, label, type) => ({ key, label, type: type || 'text' });
  const employeeOptions = () => data.employees.slice()
    .sort((a, b) => employeeCollator.compare(employeeDisplayName(a), employeeDisplayName(b)) ||
      employeeCollator.compare(String((a && a.nip) || ''), String((b && b.nip) || '')))
    .map(e => ({ value: e.id, label: (e.nip ? e.nip + ' — ' : '') + (e.name || e.fullName || '') }));
  const statusOptions = ['Draft', 'Pending', 'Menunggu Persetujuan', 'Disetujui', 'Ditolak', 'Selesai', 'Aktif', 'Nonaktif', 'Batal'];
  const yesNo = ['Ya', 'Tidak'];

  H.ui = {
    state: { module: 'organization', tab: null, search: {}, filters: {}, page: {} },
    schemas: {},
    special: {},

    field(name, label, type, opts) { return f(name, label, type, opts); },
    column(key, label, type) { return c(key, label, type); },
    employeeOptions,
    statusOptions,

    /* ---------- Definisi modul ---------- */
    define() {
      const S = H.ui.schemas;

      S.organization = {
        title: 'Manajemen Organisasi', subtitle: 'Struktur perusahaan, unit kerja, jabatan, dan perencanaan headcount', icon: 'i-building',
        tabs: [
          { key: 'units', title: 'Unit Kerja', collection: 'orgUnits',
            fields: [f('name', 'Nama Unit', 'text', { required: true }), f('type', 'Jenis', 'select', { options: ['Perusahaan', 'Unit Usaha', 'Cabang', 'Departemen', 'Divisi', 'Seksi'] }), f('parent', 'Unit Induk', 'text'), f('head', 'Kepala Unit', 'text'), f('location', 'Lokasi Kerja', 'text'), f('code', 'Kode', 'text'), f('description', 'Keterangan', 'textarea')],
            columns: [c('code', 'Kode'), c('name', 'Nama Unit'), c('type', 'Jenis'), c('parent', 'Induk'), c('head', 'Kepala'), c('location', 'Lokasi')],
            filters: [f('type', 'Jenis', 'select', { options: ['Perusahaan', 'Unit Usaha', 'Cabang', 'Departemen', 'Divisi', 'Seksi'] })] },
          { key: 'positions', title: 'Jabatan', collection: 'positions',
            fields: [f('title', 'Nama Jabatan', 'text', { required: true }), f('code', 'Kode Jabatan', 'text'), f('department', 'Departemen', 'text'), f('grade', 'Grade', 'text'), f('level', 'Level', 'text'), f('jobDescription', 'Deskripsi Jabatan', 'textarea'), f('requirements', 'Persyaratan', 'textarea'), f('reportsTo', 'Atasan Langsung', 'text')],
            columns: [c('code', 'Kode'), c('title', 'Jabatan'), c('department', 'Departemen'), c('grade', 'Grade'), c('level', 'Level'), c('reportsTo', 'Atasan')],
            filters: [f('department', 'Departemen', 'text')] },
          { key: 'headcount', title: 'Headcount Plan', collection: 'headcountPlans',
            fields: [f('department', 'Departemen', 'text', { required: true }), f('year', 'Tahun', 'text', { required: true }), f('planned', 'Rencana Headcount', 'number'), f('approvedBy', 'Disetujui Oleh', 'text'), f('note', 'Catatan', 'textarea')],
            columns: [c('year', 'Tahun'), c('department', 'Departemen'), c('planned', 'Rencana', 'number'), c('approvedBy', 'Disetujui Oleh')],
            filters: [f('year', 'Tahun', 'text')] },
          { key: 'chart', title: 'Bagan Organisasi', custom: 'orgChart' }
        ]
      };

      S.recruitment = {
        title: 'Rekrutmen & Seleksi', subtitle: 'Manpower planning, ATS, interview, offer, dan onboarding', icon: 'i-user-check',
        tabs: [
          { key: 'requisitions', title: 'Kebutuhan', collection: 'requisitions', workflow: 'recruitment',
            fields: [f('code', 'Kode', 'text'), f('position', 'Posisi', 'text', { required: true }), f('department', 'Departemen', 'text'), f('qty', 'Jumlah', 'number'), f('employmentType', 'Jenis Kontrak', 'select', { options: ['PKWTT', 'PKWT', 'Magang'] }), f('reason', 'Alasan', 'textarea'), f('status', 'Status', 'select', { options: statusOptions })],
            columns: [c('code', 'Kode'), c('position', 'Posisi'), c('department', 'Departemen'), c('qty', 'Jumlah', 'number'), c('status', 'Status', 'badge')],
            filters: [f('status', 'Status', 'select', { options: statusOptions })] },
          { key: 'applicants', title: 'Kandidat', collection: 'applicants',
            fields: [f('name', 'Nama', 'text', { required: true }), f('nik', 'NIK', 'text'), f('email', 'Email', 'email'), f('phone', 'Telepon', 'text'), f('position', 'Posisi Dilamar', 'text'), f('source', 'Sumber', 'select', { options: ['Job Portal', 'Referensi', 'Agency', 'Media Sosial', 'Lainnya'] }), f('stage', 'Tahap', 'select', { options: ['Applied', 'Screening', 'Interview', 'Test', 'Offer', 'Hired', 'Rejected'] }), f('score', 'Skor', 'number'), f('cvLink', 'Link CV', 'text'), f('note', 'Catatan', 'textarea')],
            columns: [c('name', 'Nama'), c('position', 'Posisi'), c('source', 'Sumber'), c('stage', 'Tahap', 'badge'), c('score', 'Skor', 'number'), c('email', 'Email')],
            filters: [f('stage', 'Tahap', 'select', { options: ['Applied', 'Screening', 'Interview', 'Test', 'Offer', 'Hired', 'Rejected'] })] },
          { key: 'interviews', title: 'Interview', collection: 'interviews',
            fields: [f('applicantName', 'Nama Kandidat', 'text', { required: true }), f('position', 'Posisi', 'text'), f('date', 'Tanggal', 'date', { required: true }), f('time', 'Jam', 'time'), f('interviewer', 'Interviewer', 'text'), f('method', 'Metode', 'select', { options: ['Online', 'Offline', 'Hybrid'] }), f('score', 'Skor', 'number'), f('result', 'Hasil', 'select', { options: ['Pending', 'Lulus', 'Tidak Lulus'] }), f('note', 'Catatan', 'textarea')],
            columns: [c('applicantName', 'Kandidat'), c('date', 'Tanggal', 'date'), c('time', 'Jam'), c('interviewer', 'Interviewer'), c('score', 'Skor', 'number'), c('result', 'Hasil', 'badge')],
            filters: [f('result', 'Hasil', 'select', { options: ['Pending', 'Lulus', 'Tidak Lulus'] })] },
          { key: 'offers', title: 'Job Offer', collection: 'offers', workflow: 'recruitment',
            fields: [f('applicantName', 'Nama Kandidat', 'text', { required: true }), f('position', 'Posisi', 'text'), f('salary', 'Gaji Pokok', 'money'), f('offerDate', 'Tanggal Offer', 'date'), f('deadline', 'Batas Konfirmasi', 'date'), f('status', 'Status', 'select', { options: ['Draft', 'Dikirim', 'Diterima', 'Ditolak'] }), f('note', 'Catatan', 'textarea')],
            columns: [c('applicantName', 'Kandidat'), c('position', 'Posisi'), c('salary', 'Gaji', 'money'), c('deadline', 'Batas', 'date'), c('status', 'Status', 'badge')],
            filters: [f('status', 'Status', 'select', { options: ['Draft', 'Dikirim', 'Diterima', 'Ditolak'] })] },
          { key: 'onboarding', title: 'Onboarding', collection: 'onboarding',
            fields: [f('name', 'Nama Karyawan Baru', 'text', { required: true }), f('position', 'Posisi', 'text'), f('startDate', 'Tanggal Mulai', 'date'), f('items', 'Checklist (pisah dengan koma)', 'text'), f('completed', 'Selesai', 'number'), f('status', 'Status', 'select', { options: ['Direncanakan', 'Berlangsung', 'Selesai'] }), f('note', 'Catatan', 'textarea')],
            columns: [c('name', 'Nama'), c('position', 'Posisi'), c('startDate', 'Mulai', 'date'), c('completed', 'Selesai', 'number'), c('status', 'Status', 'badge')],
            filters: [f('status', 'Status', 'select', { options: ['Direncanakan', 'Berlangsung', 'Selesai'] })] }
        ]
      };

      S.workflow = {
        title: 'Workflow & Persetujuan', subtitle: 'Konfigurasi multi-level, inbox approval, dan riwayat', icon: 'i-shield',
        tabs: [
          { key: 'configs', title: 'Konfigurasi', collection: 'workflowConfigs',
            fields: [f('type', 'Jenis Transaksi', 'text', { required: true }), f('name', 'Nama Workflow', 'text', { required: true }), f('levelsText', 'Tahapan (role, pisah koma)', 'text'), f('active', 'Aktif', 'checkbox')],
            columns: [c('type', 'Jenis'), c('name', 'Nama'), c('levelsSummary', 'Tahapan'), c('active', 'Aktif', 'boolean')],
            transform: r => Object.assign({}, r, { levelsSummary: (r.levels || []).map(l => H.ROLES[l.role] || l.role).join(' → ') }) },
          { key: 'inbox', title: 'Persetujuan Saya', custom: 'approvalInbox' },
          { key: 'history', title: 'Riwayat', collection: 'approvals',
            fields: [f('title', 'Judul', 'text'), f('type', 'Jenis', 'text'), f('status', 'Status', 'select', { options: ['Pending', 'Approved', 'Rejected', 'Revision'] })],
            columns: [c('title', 'Judul'), c('type', 'Jenis'), c('status', 'Status', 'badge'), c('currentStep', 'Tahap', 'number'), c('createdAt', 'Diajukan', 'datetime')],
            filters: [f('status', 'Status', 'select', { options: ['Pending', 'Approved', 'Rejected', 'Revision'] })], readonly: true }
        ]
      };

      S.payroll = {
        title: 'Payroll & Kompensasi', subtitle: 'Gaji, tunjangan, BPJS, PPh 21, THR, dan slip gaji', icon: 'i-wallet',
        tabs: [
          { key: 'runs', title: 'Proses Gaji', custom: 'payrollRuns' },
          { key: 'slips', title: 'Slip Gaji', collection: 'payslips',
            fields: [f('employeeId', 'Karyawan', 'employee'), f('period', 'Periode', 'month'), f('gross', 'Gross', 'money'), f('totalDeduction', 'Potongan', 'money'), f('net', 'Net', 'money'), f('status', 'Status', 'select', { options: statusOptions })],
            columns: [c('nip', 'NIP'), c('employeeName', 'Nama'), c('period', 'Periode'), c('gross', 'Gross', 'money'), c('totalDeduction', 'Potongan', 'money'), c('net', 'Net', 'money'), c('status', 'Status', 'badge')],
            filters: [f('period', 'Periode', 'month')], readonly: true, view: 'payslip' },
          { key: 'components', title: 'Komponen Gaji', collection: 'payrollComponents',
            fields: [f('name', 'Nama Komponen', 'text', { required: true }), f('type', 'Jenis', 'select', { options: ['earning', 'deduction'] }), f('category', 'Kategori', 'select', { options: ['fixed', 'variable', 'attendance', 'bpjs', 'tax', 'loan', 'other'] }), f('source', 'Sumber', 'text'), f('amount', 'Nominal', 'money'), f('active', 'Aktif', 'checkbox')],
            columns: [c('name', 'Komponen'), c('type', 'Jenis'), c('category', 'Kategori'), c('source', 'Sumber'), c('amount', 'Nominal', 'money'), c('active', 'Aktif', 'boolean')] },
          { key: 'wageScale', title: 'Skala Upah', custom: 'wageScale' },
          { key: 'loans', title: 'Pinjaman', collection: 'loans',
            fields: [f('employeeId', 'Karyawan', 'employee', { required: true }), f('amount', 'Jumlah Pinjaman', 'money', { required: true }), f('installment', 'Cicilan per Bulan', 'money'), f('installments', 'Jumlah Cicilan', 'number'), f('paidInstallments', 'Cicilan Terbayar', 'number'), f('startPeriod', 'Mulai Periode', 'month'), f('status', 'Status', 'select', { options: ['Aktif', 'Lunas'] }), f('note', 'Catatan', 'textarea')],
            columns: [c('employeeName', 'Karyawan'), c('amount', 'Jumlah', 'money'), c('installment', 'Cicilan', 'money'), c('paidInstallments', 'Terbayar', 'number'), c('status', 'Status', 'badge')],
            filters: [f('status', 'Status', 'select', { options: ['Aktif', 'Lunas'] })], transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) },
          { key: 'settings', title: 'Aturan & Tarif', custom: 'payrollSettings' }
        ]
      };

      S.performance = {
        title: 'Manajemen Kinerja', subtitle: 'KPI, penilaian, kompetensi, dan rencana perbaikan', icon: 'i-award',
        tabs: [
          { key: 'kpis', title: 'KPI', collection: 'kpis',
            fields: [f('name', 'Nama KPI', 'text', { required: true }), f('department', 'Departemen', 'text'), f('category', 'Kategori', 'text'), f('target', 'Target', 'text'), f('weight', 'Bobot (%)', 'number'), f('period', 'Periode', 'text'), f('description', 'Definisi', 'textarea')],
            columns: [c('name', 'KPI'), c('department', 'Departemen'), c('category', 'Kategori'), c('target', 'Target'), c('weight', 'Bobot', 'number'), c('period', 'Periode')],
            filters: [f('period', 'Periode', 'text')] },
          { key: 'appraisals', title: 'Penilaian', collection: 'appraisals',
            fields: [f('employeeId', 'Karyawan', 'employee', { required: true }), f('period', 'Periode', 'text', { required: true }), f('date', 'Tanggal', 'date'), f('evaluator', 'Penilai', 'text'), f('method', 'Metode', 'select', { options: ['Self', 'Supervisor', '360 Degree', 'Peer'] }), f('category', 'Kategori', 'text'), f('score', 'Skor', 'number', { required: true, min: 0, max: 100 }), f('strength', 'Kekuatan', 'textarea'), f('gap', 'Kesenjangan', 'textarea'), f('recommendation', 'Rekomendasi', 'textarea'), f('status', 'Status', 'select', { options: ['Draft', 'Selesai'] })],
            columns: [c('employeeName', 'Karyawan'), c('period', 'Periode'), c('method', 'Metode'), c('category', 'Kategori'), c('score', 'Skor', 'number'), c('status', 'Status', 'badge')],
            filters: [f('period', 'Periode', 'text'), f('status', 'Status', 'select', { options: ['Draft', 'Selesai'] })],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) },
          { key: 'competencies', title: 'Kompetensi', collection: 'competencies',
            fields: [f('employeeId', 'Karyawan', 'employee', { required: true }), f('competency', 'Nama Kompetensi', 'text', { required: true }), f('level', 'Level Saat Ini', 'select', { options: ['Dasar', 'Menengah', 'Mahir', 'Ahli'] }), f('targetLevel', 'Level Target', 'select', { options: ['Dasar', 'Menengah', 'Mahir', 'Ahli'] }), f('assessedBy', 'Penilai', 'text'), f('date', 'Tanggal', 'date'), f('note', 'Catatan', 'textarea')],
            columns: [c('employeeName', 'Karyawan'), c('competency', 'Kompetensi'), c('level', 'Level'), c('targetLevel', 'Target'), c('date', 'Tanggal', 'date')],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) },
          { key: 'pips', title: 'PIP', collection: 'pips',
            fields: [f('employeeId', 'Karyawan', 'employee', { required: true }), f('start', 'Mulai', 'date'), f('end', 'Selesai', 'date'), f('issue', 'Isu Kinerja', 'textarea'), f('target', 'Target Perbaikan', 'textarea'), f('support', 'Dukungan', 'textarea'), f('status', 'Status', 'select', { options: ['Draft', 'Berjalan', 'Selesai', 'Gagal'] })],
            columns: [c('employeeName', 'Karyawan'), c('start', 'Mulai', 'date'), c('end', 'Selesai', 'date'), c('status', 'Status', 'badge')],
            filters: [f('status', 'Status', 'select', { options: ['Draft', 'Berjalan', 'Selesai', 'Gagal'] })],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) }
        ]
      };

      S.training = {
        title: 'Training & Pengembangan', subtitle: 'TNA, anggaran, pelatihan, sertifikasi, dan IDP', icon: 'i-graduation',
        tabs: [
          { key: 'needs', title: 'Analisis Kebutuhan', collection: 'trainingNeeds',
            fields: [f('department', 'Departemen', 'text'), f('competency', 'Kompetensi', 'text', { required: true }), f('gap', 'Kesenjangan', 'textarea'), f('priority', 'Prioritas', 'select', { options: ['Tinggi', 'Sedang', 'Rendah'] }), f('year', 'Tahun', 'text'), f('status', 'Status', 'select', { options: ['Draft', 'Disetujui'] })],
            columns: [c('department', 'Departemen'), c('competency', 'Kompetensi'), c('priority', 'Prioritas', 'badge'), c('year', 'Tahun')],
            filters: [f('priority', 'Prioritas', 'select', { options: ['Tinggi', 'Sedang', 'Rendah'] })] },
          { key: 'budget', title: 'Anggaran', collection: 'trainingBudgets',
            fields: [f('year', 'Tahun', 'text', { required: true }), f('department', 'Departemen', 'text'), f('allocated', 'Alokasi', 'money'), f('used', 'Terpakai', 'money'), f('note', 'Catatan', 'textarea')],
            columns: [c('year', 'Tahun'), c('department', 'Departemen'), c('allocated', 'Alokasi', 'money'), c('used', 'Terpakai', 'money')],
            filters: [f('year', 'Tahun', 'text')] },
          { key: 'history', title: 'Riwayat Training', collection: 'trainings',
            fields: [f('employeeId', 'Karyawan', 'employee', { required: true }), f('name', 'Nama Training', 'text', { required: true }), f('provider', 'Penyedia', 'text'), f('category', 'Kategori', 'text'), f('start', 'Mulai', 'date'), f('end', 'Selesai', 'date'), f('hours', 'Jam', 'number'), f('cost', 'Biaya', 'money'), f('status', 'Status', 'select', { options: ['Direncanakan', 'Berlangsung', 'Selesai', 'Dibatalkan'] }), f('evaluation', 'Evaluasi', 'textarea'), f('certificate', 'Sertifikat', 'text')],
            columns: [c('employeeName', 'Karyawan'), c('name', 'Training'), c('provider', 'Penyedia'), c('start', 'Mulai', 'date'), c('hours', 'Jam', 'number'), c('status', 'Status', 'badge')],
            filters: [f('status', 'Status', 'select', { options: ['Direncanakan', 'Berlangsung', 'Selesai', 'Dibatalkan'] })],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) },
          { key: 'certifications', title: 'Sertifikasi', collection: 'certifications',
            fields: [f('employeeId', 'Karyawan', 'employee', { required: true }), f('name', 'Nama Sertifikasi', 'text', { required: true }), f('issuer', 'Lembaga', 'text'), f('issued', 'Tanggal Terbit', 'date'), f('expiryDate', 'Berlaku Hingga', 'date'), f('number', 'Nomor', 'text'), f('status', 'Status', 'select', { options: ['Aktif', 'Kedaluwarsa'] })],
            columns: [c('employeeName', 'Karyawan'), c('name', 'Sertifikasi'), c('issuer', 'Lembaga'), c('issued', 'Terbit', 'date'), c('expiryDate', 'Berlaku', 'date'), c('status', 'Status', 'badge')],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) },
          { key: 'idp', title: 'IDP', collection: 'idps',
            fields: [f('employeeId', 'Karyawan', 'employee', { required: true }), f('year', 'Tahun', 'text'), f('goal', 'Tujuan Pengembangan', 'textarea', { required: true }), f('actions', 'Rencana Aksi', 'textarea'), f('targetDate', 'Target', 'date'), f('status', 'Status', 'select', { options: ['Draft', 'Berjalan', 'Selesai'] })],
            columns: [c('employeeName', 'Karyawan'), c('year', 'Tahun'), c('goal', 'Tujuan'), c('targetDate', 'Target', 'date'), c('status', 'Status', 'badge')],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) }
        ]
      };

      S.career = {
        title: 'Career & Talent Management', subtitle: 'Jalur karier, grade, talent pool, suksesi, dan mutasi', icon: 'i-trend',
        tabs: [
          { key: 'paths', title: 'Jalur Karier', collection: 'careerPaths',
            fields: [f('name', 'Nama Jalur', 'text', { required: true }), f('track', 'Jenis Jalur', 'select', { options: ['Manajerial', 'Teknis', 'Fungsional'] }), f('levels', 'Tingkatan (pisah koma)', 'text'), f('description', 'Keterangan', 'textarea')],
            columns: [c('name', 'Jalur'), c('track', 'Jenis'), c('levels', 'Tingkatan')] },
          { key: 'grades', title: 'Grade & Level', collection: 'jobGrades',
            fields: [f('grade', 'Grade', 'text', { required: true }), f('level', 'Level', 'text'), f('minSalary', 'Gaji Min', 'money'), f('maxSalary', 'Gaji Max', 'money'), f('description', 'Keterangan', 'textarea')],
            columns: [c('grade', 'Grade'), c('level', 'Level'), c('minSalary', 'Min', 'money'), c('maxSalary', 'Max', 'money')] },
          { key: 'talent', title: 'Talent Pool', collection: 'talentPool',
            fields: [f('employeeId', 'Karyawan', 'employee', { required: true }), f('category', 'Kategori', 'select', { options: ['High Potential', 'High Performer', 'Core', 'Risiko'] }), f('potential', 'Potensi', 'select', { options: ['Tinggi', 'Sedang', 'Rendah'] }), f('performance', 'Kinerja', 'select', { options: ['Tinggi', 'Sedang', 'Rendah'] }), f('note', 'Catatan', 'textarea')],
            columns: [c('employeeName', 'Karyawan'), c('category', 'Kategori', 'badge'), c('potential', 'Potensi'), c('performance', 'Kinerja')],
            filters: [f('category', 'Kategori', 'select', { options: ['High Potential', 'High Performer', 'Core', 'Risiko'] })],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) },
          { key: 'succession', title: 'Suksesi', collection: 'succession',
            fields: [f('position', 'Posisi Kritis', 'text', { required: true }), f('incumbent', 'Penjabat Saat Ini', 'text'), f('candidateId', 'Kandidat', 'employee'), f('readiness', 'Kesiapan', 'select', { options: ['Siap Sekarang', 'Siap 1 Tahun', 'Siap 2 Tahun', 'Perlu Pengembangan'] }), f('note', 'Catatan', 'textarea')],
            columns: [c('position', 'Posisi'), c('incumbent', 'Penjabat'), c('candidateName', 'Kandidat'), c('readiness', 'Kesiapan', 'badge')],
            transform: r => Object.assign({ candidateName: employeeName(r.candidateId) }, r) },
          { key: 'moves', title: 'Promosi / Mutasi', collection: 'careerMoves', workflow: 'career',
            fields: [f('employeeId', 'Karyawan', 'employee', { required: true }), f('type', 'Jenis', 'select', { options: ['Promosi', 'Mutasi', 'Rotasi', 'Demosi'] }), f('fromPosition', 'Jabatan Lama', 'text'), f('toPosition', 'Jabatan Baru', 'text'), f('fromDepartment', 'Divisi Lama', 'text'), f('toDepartment', 'Divisi Baru', 'text'), f('effectiveDate', 'Tanggal Efektif', 'date'), f('reason', 'Alasan', 'textarea'), f('status', 'Status', 'select', { options: statusOptions })],
            columns: [c('employeeName', 'Karyawan'), c('type', 'Jenis', 'badge'), c('toPosition', 'Jabatan Baru'), c('toDepartment', 'Divisi Baru'), c('effectiveDate', 'Efektif', 'date'), c('status', 'Status', 'badge')],
            filters: [f('type', 'Jenis', 'select', { options: ['Promosi', 'Mutasi', 'Rotasi', 'Demosi'] })],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) }
        ]
      };

      S.relations = {
        title: 'Hubungan Industrial', subtitle: 'Disiplin, pengaduan, investigasi, pemutusan, dan dokumentasi', icon: 'i-shield',
        tabs: [
          { key: 'discipline', title: 'Riwayat Disiplin', collection: 'discipline',
            fields: [f('employeeId', 'Karyawan', 'employee', { required: true }), f('level', 'Jenis', 'select', { options: ['SP1', 'SP2', 'SP3', 'Peringatan Lisan'] }), f('date', 'Tanggal', 'date', { required: true }), f('violation', 'Pelanggaran', 'textarea'), f('action', 'Tindakan', 'textarea'), f('expiryDate', 'Berlaku Hingga', 'date'), f('status', 'Status', 'select', { options: ['Aktif', 'Selesai'] })],
            columns: [c('employeeName', 'Karyawan'), c('level', 'Jenis', 'badge'), c('date', 'Tanggal', 'date'), c('violation', 'Pelanggaran'), c('status', 'Status', 'badge')],
            filters: [f('level', 'Jenis', 'select', { options: ['SP1', 'SP2', 'SP3', 'Peringatan Lisan'] })],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) },
          { key: 'grievances', title: 'Pengaduan', collection: 'grievances',
            fields: [f('employeeId', 'Karyawan', 'employee'), f('date', 'Tanggal', 'date'), f('category', 'Kategori', 'text'), f('complaint', 'Isi Pengaduan', 'textarea', { required: true }), f('status', 'Status', 'select', { options: ['Diterima', 'Diproses', 'Selesai', 'Ditolak'] }), f('resolution', 'Penyelesaian', 'textarea')],
            columns: [c('employeeName', 'Karyawan'), c('date', 'Tanggal', 'date'), c('category', 'Kategori'), c('status', 'Status', 'badge')],
            filters: [f('status', 'Status', 'select', { options: ['Diterima', 'Diproses', 'Selesai', 'Ditolak'] })],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) },
          { key: 'investigations', title: 'Investigasi & BAP', collection: 'investigations',
            fields: [f('number', 'Nomor BAP', 'text'), f('employeeId', 'Karyawan', 'employee'), f('date', 'Tanggal', 'date'), f('issue', 'Perkara', 'textarea'), f('findings', 'Temuan', 'textarea'), f('decision', 'Keputusan', 'textarea'), f('status', 'Status', 'select', { options: ['Dibuka', 'Berjalan', 'Selesai'] })],
            columns: [c('number', 'Nomor'), c('employeeName', 'Karyawan'), c('date', 'Tanggal', 'date'), c('issue', 'Perkara'), c('status', 'Status', 'badge')],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) },
          { key: 'terminations', title: 'Pemutusan Hubungan Kerja', collection: 'terminations',
            fields: [f('employeeId', 'Karyawan', 'employee', { required: true }), f('type', 'Jenis', 'select', { options: ['Pengunduran Diri', 'PHK', 'Pensiun', 'Kontrak Berakhir'] }), f('date', 'Tanggal', 'date'), f('reason', 'Alasan', 'textarea'), f('finalPayment', 'Pembayaran Akhir', 'money'), f('status', 'Status', 'select', { options: ['Diajukan', 'Disetujui', 'Selesai'] })],
            columns: [c('employeeName', 'Karyawan'), c('type', 'Jenis'), c('date', 'Tanggal', 'date'), c('finalPayment', 'Pembayaran', 'money'), c('status', 'Status', 'badge')],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) },
          { key: 'exits', title: 'Exit Interview', collection: 'exitInterviews',
            fields: [f('employeeId', 'Karyawan', 'employee', { required: true }), f('date', 'Tanggal', 'date'), f('interviewer', 'Interviewer', 'text'), f('reason', 'Alasan Keluar', 'textarea'), f('feedback', 'Masukan', 'textarea'), f('rehire', 'Bisa Direkrut Ulang', 'select', { options: yesNo })],
            columns: [c('employeeName', 'Karyawan'), c('date', 'Tanggal', 'date'), c('interviewer', 'Interviewer'), c('rehire', 'Rehire')],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) },
          { key: 'clearance', title: 'Clearance', collection: 'clearance',
            fields: [f('employeeId', 'Karyawan', 'employee', { required: true }), f('date', 'Tanggal', 'date'), f('items', 'Item Clearance', 'textarea'), f('status', 'Status', 'select', { options: ['Berjalan', 'Selesai'] }), f('note', 'Catatan', 'textarea')],
            columns: [c('employeeName', 'Karyawan'), c('date', 'Tanggal', 'date'), c('status', 'Status', 'badge')],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) },
          { key: 'severance', title: 'Dashboard Pesangon', custom: 'severanceDashboard' },
          { key: 'agreements', title: 'Perjanjian & Peraturan', collection: 'agreements',
            fields: [f('title', 'Judul', 'text', { required: true }), f('type', 'Jenis', 'select', { options: ['Peraturan Perusahaan', 'Perjanjian Kerja Bersama', 'Perjanjian Lain'] }), f('number', 'Nomor', 'text'), f('effectiveDate', 'Berlaku Sejak', 'date'), f('expiryDate', 'Berlaku Hingga', 'date'), f('fileLink', 'Link Dokumen', 'text'), f('note', 'Catatan', 'textarea')],
            columns: [c('title', 'Judul'), c('type', 'Jenis'), c('number', 'Nomor'), c('effectiveDate', 'Mulai', 'date'), c('expiryDate', 'Hingga', 'date')] }
        ]
      };

      S.documents = {
        title: 'Manajemen Dokumen', subtitle: 'Arsip kepegawaian, jenis dokumen, dan permintaan dokumen', icon: 'i-folder',
        tabs: [
          { key: 'archive', title: 'Arsip', collection: 'documents',
            fields: [f('employeeId', 'Karyawan', 'employee', { required: true }), f('type', 'Jenis Dokumen', 'text', { required: true }), f('name', 'Nama Dokumen', 'text', { required: true }), f('date', 'Tanggal Dokumen', 'date'), f('expiryDate', 'Berlaku Hingga', 'date'), f('location', 'Lokasi / Link', 'text'), f('note', 'Catatan', 'textarea')],
            columns: [c('employeeName', 'Karyawan'), c('type', 'Jenis'), c('name', 'Dokumen'), c('date', 'Tanggal', 'date'), c('expiryDate', 'Hingga', 'date')],
            filters: [f('type', 'Jenis', 'text')],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) },
          { key: 'types', title: 'Jenis Dokumen', collection: 'documentTypes',
            fields: [f('name', 'Nama Jenis', 'text', { required: true }), f('category', 'Kategori', 'text'), f('retentionYears', 'Retensi (tahun)', 'number'), f('required', 'Wajib', 'checkbox'), f('note', 'Catatan', 'textarea')],
            columns: [c('name', 'Jenis'), c('category', 'Kategori'), c('retentionYears', 'Retensi', 'number'), c('required', 'Wajib', 'boolean')] },
          { key: 'requests', title: 'Permintaan', collection: 'documentRequests', workflow: 'document',
            fields: [f('employeeId', 'Karyawan', 'employee', { required: true }), f('documentType', 'Jenis Dokumen', 'text', { required: true }), f('date', 'Tanggal', 'date'), f('purpose', 'Keperluan', 'textarea'), f('status', 'Status', 'select', { options: statusOptions })],
            columns: [c('employeeName', 'Karyawan'), c('documentType', 'Jenis'), c('date', 'Tanggal', 'date'), c('status', 'Status', 'badge')],
            filters: [f('status', 'Status', 'select', { options: statusOptions })],
            transform: r => Object.assign({ employeeName: employeeName(r.employeeId) }, r) },
          { key: 'announcements', title: 'Pengumuman', collection: 'announcements',
            fields: [f('title', 'Judul', 'text', { required: true }), f('date', 'Tanggal', 'date'), f('audience', 'Penerima', 'text'), f('body', 'Isi Pengumuman', 'textarea'), f('status', 'Status', 'select', { options: ['Draft', 'Diterbitkan'] })],
            columns: [c('title', 'Judul'), c('date', 'Tanggal', 'date'), c('audience', 'Penerima'), c('status', 'Status', 'badge')],
            filters: [f('status', 'Status', 'select', { options: ['Draft', 'Diterbitkan'] })] }
        ]
      };

      S.ess = { title: 'Employee Self Service', subtitle: 'Portal karyawan: profil, absensi, cuti, gaji, dan dokumen', icon: 'i-users', tabs: [{ key: 'home', title: 'Portal Saya', custom: 'ess' }] };
      S.analytics = { title: 'HR Analytics & Laporan', subtitle: 'Dashboard analitik, KPI, rekomendasi, dan laporan otomatis', icon: 'i-trend', tabs: [{ key: 'dashboard', title: 'Analitik', custom: 'analytics' }, { key: 'reports', title: 'Laporan', custom: 'reports' }] };
      S.notifications = { title: 'Pusat Notifikasi', subtitle: 'Pengingat approval, kontrak, dokumen, training, dan ulang tahun', icon: 'i-bell', tabs: [{ key: 'all', title: 'Semua Notifikasi', custom: 'notifications' }] };
      S.access = { title: 'Akses & Keamanan', subtitle: 'Pengguna, peran, kewenangan, dan jejak audit', icon: 'i-shield', tabs: [
        { key: 'users', title: 'Pengguna', collection: 'users',
          notice: 'Akun karyawan dibuat otomatis dari data karyawan: username = NIP dan password awal = NIP. Karyawan wajib mengganti password saat pertama masuk. Data karyawan baru atau hasil impor akan disinkronkan otomatis.',
          fields: [f('username', 'Username', 'text', { required: true }), f('displayName', 'Nama Tampilan', 'text'), f('employeeId', 'Karyawan Terkait', 'employee'), f('role', 'Peran', 'select', { options: Object.keys(H.ROLES).map(k => ({ value: k, label: H.ROLES[k] })), required: true }), f('status', 'Status', 'select', { options: ['Aktif', 'Nonaktif'] }), f('scopeText', 'Divisi (pisah koma)', 'text'), f('password', 'Password Baru', 'password'), f('passwordConfirm', 'Ulangi Password', 'password')],
          columns: [c('username', 'Username'), c('displayName', 'Nama'), c('roleLabel', 'Peran'), c('status', 'Status', 'badge'), c('passwordState', 'Status Password'), c('lastLogin', 'Login Terakhir', 'datetime')],
          transform: r => Object.assign({ roleLabel: H.ROLES[r.role] || r.role, passwordState: H.auth.passwordState ? H.auth.passwordState(r) : '-' }, r),
          filters: [f('role', 'Peran', 'select', { options: Object.keys(H.ROLES).map(k => ({ value: k, label: H.ROLES[k] })) }), f('status', 'Status', 'select', { options: ['Aktif', 'Nonaktif'] })],
          specialSave: 'user' },
        { key: 'matrix', title: 'Matriks Kewenangan', custom: 'permissionMatrix' },
        { key: 'audit', title: 'Jejak Audit', collection: 'auditLogs', readonly: true,
          columns: [c('at', 'Waktu', 'datetime'), c('username', 'Pengguna'), c('role', 'Peran'), c('action', 'Aksi'), c('module', 'Modul'), c('detail', 'Keterangan')],
          filters: [f('module', 'Modul', 'text')] }
      ] };
      S.settings = { title: 'Konfigurasi Sistem', subtitle: 'Aturan ketenagakerjaan, tampilan, cadangan, dan data awal', icon: 'i-settings', tabs: [{ key: 'general', title: 'Pengaturan', custom: 'enterpriseSettings' }] };
    },

    employeeName(id) {
      const e = data.employees.find(x => x.id === id);
      return e ? (e.name || e.fullName || '') : '-';
    },

    module(key) { return H.ui.schemas[key]; },
    activeTab() {
      const mod = H.ui.module(H.ui.state.module);
      if (!mod) return null;
      return (mod.tabs || []).find(t => t.key === H.ui.state.tab) || mod.tabs[0];
    },
    tabCollection(tab) { return tab && tab.collection ? H.db.collection(tab.collection) : []; },

    open(moduleKey, tabKey) {
      const mod = H.ui.module(moduleKey);
      if (!mod) { toast('Modul tidak ditemukan.', 'error'); return; }
      if (!H.can(moduleKey, 'view')) { toast('Akses ditolak untuk modul ' + mod.title + '.', 'error'); return; }
      H.ui.state.module = moduleKey;
      H.ui.state.tab = tabKey || (mod.tabs[0] && mod.tabs[0].key);
      if (typeof navigate === 'function') navigate('enterprise');
      $('#pageTitle').textContent = mod.title;
      $('#pageSubtitle').textContent = mod.subtitle;
      H.ui.render();
      H.log('view', moduleKey, '', 'Membuka modul');
    },

    recordSet(tab) {
      let rows = H.ui.tabCollection(tab).slice();
      rows = rows.filter(r => {
        if (!H.scope.canSeeEmployee(r.employeeId)) {
          if (r.employeeId) return false;
          if (r.candidateId && !H.scope.canSeeEmployee(r.candidateId)) return false;
        }
        return true;
      });
      if (tab.transform) rows = rows.map(tab.transform);
      const key = H.ui.state.module + ':' + tab.key;
      const search = String(H.ui.state.search[key] || '').toLowerCase().trim();
      if (search) rows = rows.filter(r => Object.values(r).some(v => String(v == null ? '' : v).toLowerCase().indexOf(search) >= 0));
      Object.keys(H.ui.state.filters).forEach(fk => {
        if (fk.indexOf(key + ':') !== 0) return;
        const field = fk.slice(key.length + 1);
        const val = H.ui.state.filters[fk];
        if (val) rows = rows.filter(r => String(r[field]) === String(val));
      });
      rows.sort((a, b) => String(b.createdAt || b.date || b.id || '').localeCompare(String(a.createdAt || a.date || a.id || '')));
      return rows;
    },

    render() {
      const host = document.getElementById('entModuleBody');
      if (!host) return;
      const mod = H.ui.module(H.ui.state.module);
      const tab = H.ui.activeTab();
      if (!mod || !tab) { host.innerHTML = '<div class="empty-state">Modul tidak tersedia.</div>'; return; }
      let html = '<div class="ent-module-head"><div class="ent-module-icon"><svg class="icon"><use href="#' + mod.icon + '"/></svg></div><div><h2>' + H.esc(mod.title) + '</h2><p>' + H.esc(mod.subtitle) + '</p></div></div>';
      html += '<div class="ent-tabs">' + mod.tabs.map(t => '<button class="ent-tab' + (t.key === tab.key ? ' active' : '') + '" data-ent-action="tab" data-tab="' + t.key + '">' + H.esc(t.title) + '</button>').join('') + '</div>';
      const custom = H.ui.special[tab.custom];
      html += custom ? custom() : H.ui.renderTable(mod, tab);
      host.innerHTML = html;
    },

    renderTable(mod, tab) {
      const key = H.ui.state.module + ':' + tab.key;
      const rows = H.ui.recordSet(tab);
      const page = H.ui.state.page[key] || 1;
      const pageSize = 10;
      const pages = Math.max(1, Math.ceil(rows.length / pageSize));
      const visible = rows.slice((Math.min(page, pages) - 1) * pageSize, Math.min(page, pages) * pageSize);
      const columns = tab.columns || (tab.fields || []).slice(0, 5).map(x => c(x.name, x.label));
      const canCreate = !tab.readonly && H.can(H.ui.state.module, 'create');
      const canDelete = !tab.readonly && H.can(H.ui.state.module, 'delete');
      const filters = tab.filters || [];

      let html = tab.notice ? '<div class="info-banner" style="margin:0 0 14px"><svg class="icon"><use href="#i-info"/></svg><div><strong>Akun otomatis</strong><p>' + H.esc(tab.notice) + '</p></div></div>' : '';
      html += '<div class="card ent-card"><div class="ent-toolbar">';
      html += '<div class="filter-bar" style="margin:0"><div class="search-field"><svg class="icon"><use href="#i-search"/></svg><input class="input" type="search" data-ent-search="' + key + '" value="' + H.esc(H.ui.state.search[key] || '') + '" placeholder="Cari data..." /></div>';
      filters.forEach(fl => {
        const fk = key + ':' + fl.name;
        const opts = H.ui.optionsFor(fl);
        html += '<select class="select" data-ent-filter="' + fk + '"><option value="">Semua ' + H.esc(fl.label) + '</option>' + opts.map(o => {
          const v = typeof o === 'object' ? o.value : o;
          const l = typeof o === 'object' ? o.label : o;
          return '<option value="' + H.esc(v) + '"' + (String(H.ui.state.filters[fk] || '') === String(v) ? ' selected' : '') + '>' + H.esc(l) + '</option>';
        }).join('') + '</select>';
      });
      html += '</div><div class="header-actions">';
      if (canCreate) html += '<button class="btn btn-primary btn-sm" data-ent-action="add"><svg class="icon"><use href="#i-plus"/></svg> Tambah</button>';
      html += '<button class="btn btn-secondary btn-sm" data-ent-action="export-table"><svg class="icon"><use href="#i-download"/></svg> CSV</button>';
      html += '<button class="btn btn-secondary btn-sm" data-ent-action="print-table"><svg class="icon"><use href="#i-printer"/></svg> Cetak</button>';
      html += '</div></div>';

      html += '<div class="table-wrap"><table class="table ent-table"><thead><tr>' + columns.map(col => '<th>' + H.esc(col.label) + '</th>').join('') + '<th style="width:150px">Aksi</th></tr></thead><tbody>';
      if (!visible.length) html += '<tr><td colspan="' + (columns.length + 1) + '"><div class="empty-state"><svg class="icon"><use href="#i-info"/></svg><p>Belum ada data pada tabel ini.</p></div></td></tr>';
      visible.forEach(r => {
        const rec = r;
        html += '<tr>' + columns.map(col => '<td>' + H.ui.cell(rec[col.key], col.type) + '</td>').join('') + '<td><div class="row-actions">';
        if (tab.view === 'payslip') html += '<button class="action-btn" data-ent-action="view-payslip" data-id="' + r.id + '" title="Lihat slip"><svg class="icon"><use href="#i-eye"/></svg></button>';
        else if (!tab.readonly) html += '<button class="action-btn" data-ent-action="view" data-id="' + r.id + '" title="Lihat"><svg class="icon"><use href="#i-eye"/></svg></button>';
        const approval = tab.workflow ? H.db.collection('approvals').find(a => a.refId === r.id && a.type === tab.workflow) : null;
        if (approval && approval.status === 'Pending' && H.can('workflow', 'approve')) {
          html += '<button class="action-btn" data-ent-action="approve" data-id="' + approval.id + '" title="Setujui"><svg class="icon"><use href="#i-check"/></svg></button>';
          html += '<button class="action-btn" data-ent-action="reject" data-id="' + approval.id + '" title="Tolak"><svg class="icon"><use href="#i-x"/></svg></button>';
        } else if (tab.workflow && (!approval || approval.status === 'Revision') && H.can(H.ui.state.module, 'create')) {
          html += '<button class="action-btn" data-ent-action="submit-workflow" data-id="' + r.id + '" title="Kirim persetujuan"><svg class="icon"><use href="#i-check-circle"/></svg></button>';
        }
        if (!tab.readonly && H.can(H.ui.state.module, 'edit')) html += '<button class="action-btn" data-ent-action="edit" data-id="' + r.id + '" title="Ubah"><svg class="icon"><use href="#i-edit"/></svg></button>';
        if (canDelete) html += '<button class="action-btn danger" data-ent-action="delete" data-id="' + r.id + '" title="Hapus"><svg class="icon"><use href="#i-trash"/></svg></button>';
        html += '</div></td></tr>';
      });
      html += '</tbody></table></div>';
      html += '<div class="ent-table-foot"><span>' + rows.length + ' data · halaman ' + Math.min(page, pages) + '/' + pages + '</span><div class="pagination">' +
        '<button class="page-btn" data-ent-action="page" data-dir="-1"' + (page <= 1 ? ' disabled' : '') + '>‹</button>' +
        '<button class="page-btn" data-ent-action="page" data-dir="1"' + (page >= pages ? ' disabled' : '') + '>›</button></div></div></div>';
      return html;
    },

    optionsFor(field) {
      if (field.options) return field.options.map(o => typeof o === 'object' ? o : { value: o, label: o });
      if (field.type === 'employee') return employeeOptions();
      return [];
    },

    cell(value, type) {
      if (value == null || value === '') return '<span style="color:var(--muted-2)">—</span>';
      if (type === 'money') return H.money(value);
      if (type === 'date') return H.dateLabel(value);
      if (type === 'datetime') return H.dateTime(value);
      if (type === 'number') return H.num(value).toLocaleString('id-ID');
      if (type === 'boolean') return value ? '<span class="badge success">Ya</span>' : '<span class="badge">Tidak</span>';
      if (type === 'badge') {
        const cls = /Disetujui|Selesai|Aktif|Lulus|Hired|High|Siap Sekarang|Dibayar/.test(String(value)) ? 'success' :
          /Pending|Draft|Berjalan|Menunggu|Berlangsung|Screening/.test(String(value)) ? 'warning' :
            /Ditolak|Gagal|Rejected|Nonaktif|Batal/.test(String(value)) ? 'danger' : 'info';
        return '<span class="badge ' + cls + '">' + H.esc(value) + '</span>';
      }
      return H.esc(value);
    },

    fieldHTML(field, value) {
      const v = value == null ? '' : value;
      const id = 'entf_' + field.name;
      const req = field.required ? ' required' : '';
      const ro = field.readonly ? ' readonly' : '';
      let input = '';
      if (field.type === 'textarea') input = '<textarea class="input" id="' + id + '" name="' + field.name + '" rows="3"' + req + '>' + H.esc(v) + '</textarea>';
      else if (field.type === 'select') {
        const opts = field.options || [];
        input = '<select class="select" id="' + id + '" name="' + field.name + '" style="width:100%"' + req + '><option value="">— Pilih —</option>' + opts.map(o => {
          const val = typeof o === 'object' ? o.value : o;
          const label = typeof o === 'object' ? o.label : o;
          return '<option value="' + H.esc(val) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + H.esc(label) + '</option>';
        }).join('') + '</select>';
      } else if (field.type === 'employee') {
        input = '<select class="select" id="' + id + '" name="' + field.name + '" style="width:100%"' + req + '><option value="">— Pilih karyawan —</option>' + employeeOptions().map(o =>
          '<option value="' + H.esc(o.value) + '"' + (String(v) === String(o.value) ? ' selected' : '') + '>' + H.esc(o.label) + '</option>').join('') + '</select>';
      } else if (field.type === 'checkbox') input = '<label class="ent-check"><input type="checkbox" id="' + id + '" name="' + field.name + '"' + (v ? ' checked' : '') + ' /> ' + H.esc(field.label) + '</label>';
      else {
        const type = field.type === 'money' || field.type === 'number' ? 'number' : field.type;
        const extra = field.type === 'money' || field.type === 'number' ? ' step="any"' + (field.min != null ? ' min="' + field.min + '"' : '') + (field.max != null ? ' max="' + field.max + '"' : '') : '';
        input = '<input class="input" type="' + type + '" id="' + id + '" name="' + field.name + '" value="' + H.esc(v) + '"' + req + extra + ro + ' style="width:100%" />';
      }
      if (field.type === 'checkbox') return '<div class="field full">' + input + '</div>';
      return '<div class="field' + (field.type === 'textarea' ? ' full' : '') + '"><label for="' + id + '">' + H.esc(field.label) + (field.required ? ' *' : '') + '</label>' + input + '</div>';
    },

    openForm(moduleKey, tabKey, id) {
      const mod = H.ui.module(moduleKey);
      const tab = mod && mod.tabs.find(t => t.key === tabKey);
      if (!tab || tab.readonly || !tab.fields) return;
      const action = id ? 'edit' : 'create';
      if (!H.can(moduleKey, action)) { toast('Akses ditolak untuk ' + (id ? 'mengubah' : 'menambah') + ' data.', 'error'); return; }
      const list = H.ui.tabCollection(tab);
      const rec = id ? list.find(r => r.id === id) : {};
      let body = '<form id="entForm" class="form-grid" data-module="' + moduleKey + '" data-tab="' + tabKey + '" data-id="' + H.esc(id || '') + '">';
      const linkLocked = tab.specialSave === 'user' && id && rec.employeeId;
      if (linkLocked) body += '<div class="field full"><div class="info-banner"><svg class="icon"><use href="#i-info"/></svg><div><strong>Akun tersinkron dengan data karyawan.</strong><p>Username mengikuti NIP karyawan dan tidak dapat diubah. Untuk mengganti NIP, perbarui data karyawan terkait.</p></div></div></div>';
      (tab.fields || []).forEach(fl => {
        const field = (linkLocked && fl.name === 'username') ? Object.assign({}, fl, { readonly: true }) : fl;
        let value = rec[fl.name];
        if (fl.name === 'levelsText' && Array.isArray(rec.levels)) value = rec.levels.map(l => l.role).join(', ');
        if (fl.name === 'scopeText' && rec.scope) value = (rec.scope.divisions || []).join(', ');
        if (value === undefined && fl.type === 'date') value = H.today();
        body += H.ui.fieldHTML(field, value);
      });
      if (tab.workflow) body += '<div class="field full"><div class="info-banner"><svg class="icon"><use href="#i-info"/></svg><div><strong>Alur persetujuan aktif.</strong><p>Data baru akan dikirim ke workflow sesuai konfigurasi.</p></div></div></div>';
      body += '</form>';
      openModal({
        title: (id ? 'Ubah ' : 'Tambah ') + (tab.title.replace(/s$/, '') || 'Data'),
        size: 'large', body,
        footer: '<button class="btn btn-secondary" data-action="close-modal">Batal</button><button type="submit" form="entForm" class="btn btn-primary"><svg class="icon"><use href="#i-check"/></svg> Simpan</button>'
      });
    },

    async saveForm(form) {
      const moduleKey = form.dataset.module, tabKey = form.dataset.tab, id = form.dataset.id;
      const mod = H.ui.module(moduleKey);
      const tab = mod && mod.tabs.find(t => t.key === tabKey);
      if (!tab) return;
      const fd = new FormData(form);
      const record = id ? H.clone(H.db.find(tab.collection, id) || {}) : {};
      for (const fl of tab.fields) {
        if (fl.type === 'checkbox') { record[fl.name] = fd.has(fl.name); continue; }
        const raw = String(fd.get(fl.name) || '').trim();
        if (fl.required && !raw) { toast('Field ' + fl.label + ' wajib diisi.', 'error'); return; }
        if ((fl.type === 'number' || fl.type === 'money') && raw) {
          const num = H.num(raw);
          if (fl.min != null && num < fl.min || fl.max != null && num > fl.max) { toast('Nilai ' + fl.label + ' di luar rentang.', 'error'); return; }
          record[fl.name] = num;
        } else record[fl.name] = raw;
      }
      if (record.start && record.end && record.end < record.start) { toast('Tanggal akhir tidak boleh sebelum tanggal awal.', 'error'); return; }
      if (tab.workflow && !record.status) record.status = 'Pending';

      if (tab.specialSave === 'user') {
        const pass = String(fd.get('password') || '');
        const confirm = String(fd.get('passwordConfirm') || '');
        if (!id && !pass) { toast('Password wajib diisi untuk akun baru.', 'error'); return; }
        if (pass || confirm) {
          if (pass !== confirm) { toast('Konfirmasi password tidak cocok.', 'error'); return; }
          if (pass.length < 6) { toast('Password minimal 6 karakter.', 'error'); return; }
          record.passwordHash = await H.auth.hash(pass);
          if (H.server && H.server.active) record._serverPassword = pass;
        }
        record.username = String(record.username || '').trim().toLowerCase();
        if (record.employeeId) {
          const linked = data.employees.find(e => e.id === record.employeeId);
          const linkedNip = linked ? String(linked.nip || linked.nik || '').trim() : '';
          if (linkedNip) record.username = linkedNip.toLowerCase();
          record.passwordSource = 'legacy';
        }
        const duplicate = H.db.collection('users').find(u => u.username === record.username && u.id !== id);
        if (duplicate) { toast('Username sudah digunakan akun lain.', 'error'); return; }
        delete record.password; delete record.passwordConfirm;
        record.scope = { divisions: String(record.scopeText || '').split(',').map(s => s.trim()).filter(Boolean), locations: [], positions: [] };
        delete record.scopeText;
        if (!record.role) record.role = 'employee';
        if (!id) record.status = record.status || 'Aktif';
        if (id) record.statusManual = true;
        if (pass) {
          delete record.defaultPassword;
          record.mustChange = false;
          if (record.passwordSource === 'legacy' || record.employeeId) {
            H.auth.writeLegacyPassword(record.username, pass, record.nip || '', false);
          }
        }
      }
      if (tabKey === 'configs' && record.levelsText != null) {
        record.levels = String(record.levelsText).split(',').map(s => s.trim()).filter(Boolean).map(role => ({ role }));
        delete record.levelsText;
      }
      if (!id) { record.id = H.uid(tab.collection.slice(0, 3)); record.createdAt = new Date().toISOString(); }
      record.updatedAt = new Date().toISOString();
      H.db.upsert(tab.collection, record);
      H.log(id ? 'edit' : 'create', moduleKey, record.id, (id ? 'Mengubah ' : 'Menambah ') + tab.title);
      if (!id && tab.workflow && !record.approvalId) {
        const approval = H.workflow.start(tab.workflow, record.id, { title: (tab.title || moduleKey) + ' — ' + (record.name || record.title || record.position || record.id) });
        if (approval) record.approvalId = approval.id;
      }
      H.db.save(false);
      closeModal();
      toast('Data berhasil disimpan.', 'success');
      H.ui.render();
    },

    removeRecord(id) {
      const tab = H.ui.activeTab();
      if (!tab || !tab.collection) return;
      const rec = H.db.find(tab.collection, id);
      if (!rec) return;
      confirmDialog('Hapus data', 'Data "' + (rec.name || rec.title || rec.position || id) + '" akan dihapus. Tindakan ini tercatat di jejak audit.', () => {
        H.db.remove(tab.collection, id);
        H.db.collection('approvals').filter(a => a.refId === id).forEach(a => { a.status = 'Batal'; });
        H.log('delete', H.ui.state.module, id, 'Menghapus ' + tab.title);
        H.db.save(false);
        toast('Data dihapus.', 'success');
        H.ui.render();
      }, true);
    },

    exportTable() {
      const tab = H.ui.activeTab();
      if (!tab) return;
      const rows = H.ui.recordSet(tab);
      const columns = tab.columns || (tab.fields || []).map(x => c(x.name, x.label));
      const out = [columns.map(col => col.label)];
      rows.forEach(r => out.push(columns.map(col => {
        const v = r[col.key];
        return col.type === 'money' ? H.num(v) : v == null ? '' : v;
      })));
      H.downloadCSV(H.ui.state.module + '_' + tab.key + '_' + H.today() + '.csv', out);
      H.log('export', H.ui.state.module, '', 'Ekspor ' + rows.length + ' baris');
    },

    printTable() {
      const tab = H.ui.activeTab();
      if (!tab) return;
      const rows = H.ui.recordSet(tab).map(r => {
        const o = {};
        (tab.columns || []).forEach(col => {
          let v = r[col.key];
          if (col.type === 'money') v = H.money(v);
          else if (col.type === 'date') v = H.dateLabel(v);
          o[col.label] = v == null ? '' : v;
        });
        return o;
      });
      H.printReport(tab.title, rows, 'Modul ' + H.ui.module(H.ui.state.module).title);
    },

    initDelegates() {
      document.addEventListener('click', e => {
        const nav = e.target.closest('[data-ent-module]');
        if (nav) { H.ui.open(nav.dataset.entModule, nav.dataset.tab); return; }
        const actionEl = e.target.closest('[data-ent-action]');
        if (!actionEl) return;
        const action = actionEl.dataset.entAction;
        const tab = H.ui.activeTab();
        if (action === 'tab') { H.ui.state.tab = actionEl.dataset.tab; H.ui.render(); return; }
        if (action === 'add') { H.ui.openForm(H.ui.state.module, tab.key, null); return; }
        if (action === 'edit') { H.ui.openForm(H.ui.state.module, tab.key, actionEl.dataset.id); return; }
        if (action === 'delete') { H.ui.removeRecord(actionEl.dataset.id); return; }
        if (action === 'view') { H.ui.openForm(H.ui.state.module, tab.key, actionEl.dataset.id); return; }
        if (action === 'export-table') { H.ui.exportTable(); return; }
        if (action === 'print-table') { H.ui.printTable(); return; }
        if (action === 'page') {
          const key = H.ui.state.module + ':' + tab.key;
          H.ui.state.page[key] = Math.max(1, (H.ui.state.page[key] || 1) + Number(actionEl.dataset.dir));
          H.ui.render(); return;
        }
        if (action === 'approve' || action === 'reject' || action === 'revise') {
          if (!H.require('workflow', 'approve')) return;
          const doIt = () => {
            try {
              const note = (document.getElementById('entDecisionNote') || {}).value || '';
              H.workflow.decide(actionEl.dataset.id, action, note);
              H.notifications.refresh(); H.db.save(false); closeModal();
              toast('Keputusan tersimpan: ' + action, 'success'); H.ui.render();
            } catch (err) { toast(err.message, 'error'); }
          };
          if (action === 'approve') doIt();
          else openModal({ title: action === 'reject' ? 'Tolak pengajuan' : 'Minta revisi', size: 'small',
            body: '<div class="field"><label>Catatan</label><textarea class="input" id="entDecisionNote" rows="3"></textarea></div>',
            footer: '<button class="btn btn-secondary" data-action="close-modal">Batal</button><button class="btn btn-primary" data-ent-action="confirm-decision" data-decision="' + action + '" data-id="' + actionEl.dataset.id + '">Kirim</button>' });
          return;
        }
        if (action === 'confirm-decision') {
          try {
            const note = (document.getElementById('entDecisionNote') || {}).value || '';
            H.workflow.decide(actionEl.dataset.id, actionEl.dataset.decision, note);
            H.notifications.refresh(); H.db.save(false); closeModal();
            toast('Keputusan tersimpan.', 'success'); H.ui.render();
          } catch (err) { toast(err.message, 'error'); }
          return;
        }
        if (action === 'delegate') {
          const users = H.db.collection('users').filter(u => u.status === 'Aktif').map(u => ({ value: u.id, label: u.username + ' — ' + H.ROLES[u.role] }));
          openModal({ title: 'Delegasi persetujuan', size: 'small',
            body: '<div class="field"><label>Delegasikan ke</label><select class="select" id="entDelegateTo" style="width:100%">' + users.map(u => '<option value="' + u.id + '">' + H.esc(u.label) + '</option>').join('') + '</select></div>',
            footer: '<button class="btn btn-secondary" data-action="close-modal">Batal</button><button class="btn btn-primary" data-ent-action="confirm-delegate" data-id="' + actionEl.dataset.id + '">Delegasi</button>' });
          return;
        }
        if (action === 'confirm-delegate') {
          try { H.workflow.delegate(actionEl.dataset.id, $('#entDelegateTo').value); closeModal(); toast('Persetujuan didelegasikan.', 'success'); H.ui.render(); }
          catch (err) { toast(err.message, 'error'); }
          return;
        }
        if (action === 'submit-workflow') {
          const rec = H.db.find(tab.collection, actionEl.dataset.id);
          if (!rec) return;
          try {
            const approval = H.workflow.start(tab.workflow, rec.id, { title: tab.title + ' — ' + (rec.name || rec.position || rec.id) });
            if (approval) { rec.approvalId = approval.id; rec.status = 'Pending'; }
            H.db.save(false); toast('Dikirim ke workflow persetujuan.', 'success'); H.ui.render();
          } catch (err) { toast(err.message, 'error'); }
          return;
        }
      }, false);

      document.addEventListener('submit', e => {
        if (e.target.id === 'entForm') { e.preventDefault(); H.ui.saveForm(e.target); }
      });
      document.addEventListener('input', e => {
        if (e.target.dataset.entSearch != null) {
          H.ui.state.search[e.target.dataset.entSearch] = e.target.value;
          H.ui.state.page[e.target.dataset.entSearch] = 1;
          H.ui.render();
          const input = document.querySelector('[data-ent-search="' + e.target.dataset.entSearch + '"]');
          if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
        }
      });
      document.addEventListener('change', e => {
        if (e.target.dataset.entFilter != null) {
          H.ui.state.filters[e.target.dataset.entFilter] = e.target.value;
          H.ui.state.page[e.target.dataset.entFilter.split(':').slice(0, 2).join(':')] = 1;
          H.ui.render();
        }
      });
    },

    init() {
      H.ui.define();
      H.ui.initDelegates();
    }
  };

  H.ui.init();
})();
