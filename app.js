/* ============================================================
   HRM Pro — Employee Management
   Data disimpan di localStorage. Ekspor/impor menggunakan Excel.
   ============================================================ */

const STORAGE_KEY = 'hrmpro_data_v1';
const SOURCE_KEY = 'hrmpro_sources_v1';
const AUTH_KEY = 'hrmpro_auth_v1';
const SESSION_KEY = 'hrmpro_session_v1';
const EMP_SOURCE_ID = 'source_employees';
const ATT_SOURCE_ID = 'source_attendance';
const EXCEL_SOURCE_ID = 'excel';
const EXCEL_HANDLE_ID = 'live_excel';
const HAD_SAVED_DATA = (()=>{ try{ return !!localStorage.getItem(STORAGE_KEY); }catch(err){ return false; } })();
const PAGE_SIZE = 8;

const DEFAULT_ADMIN = { username: 'admin', password: 'admin123', name: 'Admin HRD', role: 'admin' };

/* ---------- Data awal (demo) ---------- */
const seed = {
  settings: {
    companyName: 'PT Nusantara Digital',
    companyEmail: 'hrd@nusantaradigital.co.id',
    companyPhone: '(021) 5555-0188',
    companyAddress: 'Jl. Teknologi No. 88, Jakarta Selatan, DKI Jakarta'
  },
  departments: [
    { id: 'd1', name: 'Teknologi', head: 'Andi Pratama', description: 'Pengembangan produk, rekayasa perangkat lunak, dan infrastruktur teknologi.' },
    { id: 'd2', name: 'Pemasaran', head: 'Siti Nurhaliza', description: 'Strategi branding, kampanye digital, dan pertumbuhan pangsa pasar.' },
    { id: 'd3', name: 'Keuangan', head: 'Budi Santoso', description: 'Pengelolaan keuangan, anggaran, dan pelaporan kinerja finansial.' },
    { id: 'd4', name: 'Sumber Daya Manusia', head: 'Dewi Lestari', description: 'Rekrutmen, pengembangan talenta, dan kesejahteraan karyawan.' },
    { id: 'd5', name: 'Operasional', head: 'Rizky Ramadhan', description: 'Koordinasi proses bisnis, logistik, dan layanan pelanggan.' }
  ],
  employees: [
    { id:'e1', nip:'EMP-001', name:'Andi Pratama', email:'andi.pratama@nusantaradigital.co.id', phone:'0812-1100-2201', department:'Teknologi', position:'Lead Developer', joinDate:'2020-03-15', status:'Aktif', salary:18500000, address:'Jl. Melati No. 12, Jakarta' },
    { id:'e2', nip:'EMP-002', name:'Siti Nurhaliza', email:'siti.nurhaliza@nusantaradigital.co.id', phone:'0812-1100-2202', department:'Pemasaran', position:'Marketing Manager', joinDate:'2019-07-01', status:'Aktif', salary:16500000, address:'Jl. Mawar No. 45, Jakarta' },
    { id:'e3', nip:'EMP-003', name:'Budi Santoso', email:'budi.santoso@nusantaradigital.co.id', phone:'0812-1100-2203', department:'Keuangan', position:'Finance Manager', joinDate:'2018-11-12', status:'Aktif', salary:17000000, address:'Jl. Kenanga No. 8, Tangerang' },
    { id:'e4', nip:'EMP-004', name:'Dewi Lestari', email:'dewi.lestari@nusantaradigital.co.id', phone:'0812-1100-2204', department:'Sumber Daya Manusia', position:'HR Manager', joinDate:'2020-01-20', status:'Aktif', salary:15000000, address:'Jl. Anggrek No. 21, Jakarta' },
    { id:'e5', nip:'EMP-005', name:'Rizky Ramadhan', email:'rizky.ramadhan@nusantaradigital.co.id', phone:'0812-1100-2205', department:'Operasional', position:'Operations Supervisor', joinDate:'2021-05-10', status:'Aktif', salary:11500000, address:'Jl. Dahlia No. 33, Bekasi' },
    { id:'e6', nip:'EMP-006', name:'Maya Angelina', email:'maya.angelina@nusantaradigital.co.id', phone:'0812-1100-2206', department:'Teknologi', position:'UI/UX Designer', joinDate:'2022-02-14', status:'Aktif', salary:12500000, address:'Jl. Lily No. 7, Jakarta' },
    { id:'e7', nip:'EMP-007', name:'Fajar Nugroho', email:'fajar.nugroho@nusantaradigital.co.id', phone:'0812-1100-2207', department:'Teknologi', position:'Backend Engineer', joinDate:'2023-04-03', status:'Aktif', salary:14000000, address:'Jl. Kutilang No. 19, Depok' },
    { id:'e8', nip:'EMP-008', name:'Alya Putri', email:'alya.putri@nusantaradigital.co.id', phone:'0812-1100-2208', department:'Pemasaran', position:'Content Specialist', joinDate:'2023-08-21', status:'Cuti', salary:9500000, address:'Jl. Cempaka No. 5, Jakarta' },
    { id:'e9', nip:'EMP-009', name:'Dimas Aditya', email:'dimas.aditya@nusantaradigital.co.id', phone:'0812-1100-2209', department:'Keuangan', position:'Akuntan', joinDate:'2022-09-05', status:'Aktif', salary:11000000, address:'Jl. Pandan No. 14, Tangerang' },
    { id:'e10', nip:'EMP-010', name:'Nadia Salsabila', email:'nadia.salsabila@nusantaradigital.co.id', phone:'0812-1100-2210', department:'Sumber Daya Manusia', position:'HR Recruiter', joinDate:'2024-01-15', status:'Aktif', salary:9000000, address:'Jl. Seruni No. 3, Jakarta' },
    { id:'e11', nip:'EMP-011', name:'Arya Wijaya', email:'arya.wijaya@nusantaradigital.co.id', phone:'0812-1100-2211', department:'Operasional', position:'Staff Operasional', joinDate:'2024-06-03', status:'Tidak Aktif', salary:7500000, address:'Jl. Ipis No. 27, Bekasi' },
    { id:'e12', nip:'EMP-012', name:'Intan Permata', email:'intan.permata@nusantaradigital.co.id', phone:'0812-1100-2212', department:'Pemasaran', position:'Digital Marketer', joinDate:'2025-02-17', status:'Aktif', salary:10500000, address:'Jl. Violet No. 11, Jakarta' }
  ],
  leaves: [
    { id:'l1', employeeId:'e8', type:'Cuti Tahunan', start:'2026-11-20', end:'2026-11-27', reason:'Keperluan keluarga dan istirahat', status:'Disetujui' },
    { id:'l2', employeeId:'e6', type:'Cuti Sakit', start:'2026-11-24', end:'2026-11-25', reason:'Demam dan perlu istirahat', status:'Pending' },
    { id:'l3', employeeId:'e10', type:'Cuti Tahunan', start:'2026-12-05', end:'2026-12-08', reason:'Liburan akhir tahun', status:'Pending' },
    { id:'l4', employeeId:'e7', type:'Izin Khusus', start:'2026-10-12', end:'2026-10-12', reason:'Menghadiri acara pernikahan', status:'Disetujui' },
    { id:'l5', employeeId:'e12', type:'Cuti Tahunan', start:'2026-09-02', end:'2026-09-04', reason:'Keperluan pribadi', status:'Ditolak' }
  ],
  attendance: [],
  updatedAt: new Date().toISOString()
};

const EDUCATION_SEED = { e1:'S1', e2:'S1', e3:'S1', e4:'S2', e5:'D3', e6:'S1', e7:'S1', e8:'D3', e9:'S1', e10:'S1', e11:'SMA/SMK', e12:'S1' };
const BANK_SEED = { e1:'BANK BCA',e2:'BANK BCA',e3:'BANK BCA',e4:'BANK BCA',e5:'BANK BCA',e6:'BANK BCA',e7:'BANK MANDIRI',e8:'BANK MANDIRI',e9:'BANK MANDIRI',e10:'BANK MANDIRI',e11:'BANK MANDIRI',e12:'BANK MANDIRI' };
seed.employees.forEach((e,i)=>{
  if(!e.education) e.education = EDUCATION_SEED[e.id] || 'S1';
  if(!e.bank) e.bank = BANK_SEED[e.id] || 'BANK BCA';
  e.mealRate = e.mealRate ?? 1250;
  e.transportRate = e.transportRate ?? 750;
});

/* Absensi demo mengikuti model laporan: kode per karyawan per tanggal */
seed.attendance = [];
(function(){
  const fmt = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const start = new Date(2026,9,26), end = new Date(2026,10,25);
  seed.employees.forEach((e,i)=>{
    for(let d=new Date(start); d<=end; d.setDate(d.getDate()+1)){
      const day = d.getDay();
      if(day===0 || day===6) continue;
      const n = (i*7 + d.getDate()) % 20;
      const code = n===0?'A' : n===1?'I' : n===2?'S' : n===3?'L' : 'H';
      seed.attendance.push({ id:'a'+(i+1)+'-'+fmt(d), employeeId:e.id, date:fmt(d), code, note:'' });
    }
  });
})();

function todayISO(){
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}
seed.documents = [
  { id:'doc1', employeeId:'e1', type:'PKWT', name:'PKWT-2020/001', date:'2020-03-15', location:'\\\\server\\arsip\\karyawan\\EMP-001\\PKWT_Andi_Pratama.pdf', note:'Kontrak kerja awal, perpanjangan tahun 2023.' },
  { id:'doc2', employeeId:'e1', type:'PKWTT', name:'SK-2023/088', date:'2023-03-15', location:'\\\\server\\arsip\\karyawan\\EMP-001\\PKWTT_Andi_Pratama.pdf', note:'Status karyawan tetap.' },
  { id:'doc3', employeeId:'e2', type:'PKWTT', name:'SK-2019/042', date:'2019-07-01', location:'\\\\server\\arsip\\karyawan\\EMP-002\\PKWTT_Siti_Nurhaliza.pdf', note:'' },
  { id:'doc4', employeeId:'e6', type:'PKWT', name:'PKWT-2022/017', date:'2022-02-14', location:'https://drive.company.com/arsip/EMP-006/PKWT_Maya_Angelina.pdf', note:'Tersimpan di Google Drive HRD.' },
  { id:'doc5', employeeId:'e7', type:'PKWT', name:'PKWT-2023/031', date:'2023-04-03', location:'\\\\server\\arsip\\karyawan\\EMP-007\\PKWT_Fajar_Nugroho.pdf', note:'' },
  { id:'doc6', employeeId:'e8', type:'PKWT', name:'PKWT-2023/055', date:'2023-08-21', location:'\\\\server\\arsip\\karyawan\\EMP-008\\PKWT_Alya_Putri.pdf', note:'Diperpanjang sampai 2026.' },
  { id:'doc7', employeeId:'e10', type:'Ijazah', name:'Ijazah S1 Manajemen', date:'2023-09-20', location:'\\\\server\\arsip\\karyawan\\EMP-010\\Ijazah_Nadia.pdf', note:'Legalisir sudah dikumpulkan.' },
  { id:'doc8', employeeId:'e12', type:'KTP', name:'KTP 3175xxxx', date:'2025-02-17', location:'\\\\server\\arsip\\karyawan\\EMP-012\\KTP_Intan.pdf', note:'' }
];

seed.allowances = [
  { id:'al1', employeeId:'e1', type:'Tunjangan Jabatan', amount:3500000, period:'Bulanan', start:'2023-03-15', status:'Aktif', note:'Tunjangan lead developer.' },
  { id:'al2', employeeId:'e2', type:'Tunjangan Kinerja', amount:2500000, period:'Bulanan', start:'2024-01-01', status:'Aktif', note:'Berdasarkan evaluasi kinerja.' },
  { id:'al3', employeeId:'e3', type:'Tunjangan Jabatan', amount:3000000, period:'Bulanan', start:'2020-01-01', status:'Aktif', note:'' },
  { id:'al4', employeeId:'e4', type:'Tunjangan Kesehatan', amount:1200000, period:'Bulanan', start:'2025-01-01', status:'Aktif', note:'BPJS tambahan keluarga.' },
  { id:'al5', employeeId:'e5', type:'Tunjangan Transport', amount:900000, period:'Bulanan', start:'2024-06-01', status:'Aktif', note:'' },
  { id:'al6', employeeId:'e6', type:'Tunjangan Makan', amount:750000, period:'Bulanan', start:'2025-03-01', status:'Aktif', note:'' },
  { id:'al7', employeeId:'e7', type:'Tunjangan Jabatan', amount:1500000, period:'Bulanan', start:'2024-08-01', status:'Aktif', note:'' },
  { id:'al8', employeeId:'e9', type:'Tunjangan Makan', amount:750000, period:'Bulanan', start:'2025-03-01', status:'Aktif', note:'' },
  { id:'al9', employeeId:'e10', type:'Tunjangan Keluarga', amount:600000, period:'Bulanan', start:'2025-05-01', status:'Aktif', note:'' },
  { id:'al10', employeeId:'e12', type:'Tunjangan Kinerja', amount:1000000, period:'Bulanan', start:'2026-01-01', status:'Aktif', note:'Insentif kampanye Q4.' },
  { id:'al11', employeeId:'e11', type:'Tunjangan Transport', amount:500000, period:'Sekali', start:'2024-07-01', status:'Nonaktif', note:'Dibayarkan saat masih aktif.' }
];

seed.trainings = [
  { id:'tr1', employeeId:'e1', name:'Advanced System Architecture', provider:'Tech Academy', category:'Teknis', start:'2026-09-12', end:'2026-09-14', hours:24, status:'Selesai', certificate:'\\\\server\\arsip\\training\\2026\\Ardi_Architecture.pdf', note:'Sertifikasi arsitektur sistem.' },
  { id:'tr2', employeeId:'e6', name:'UI/UX Design Bootcamp', provider:'Design Center', category:'Desain', start:'2026-10-05', end:'2026-10-30', hours:40, status:'Selesai', certificate:'\\\\server\\arsip\\training\\2026\\Maya_UIUX.pdf', note:'' },
  { id:'tr3', employeeId:'e2', name:'Digital Marketing Strategy', provider:'Marketing Institute', category:'Pemasaran', start:'2026-08-20', end:'2026-08-22', hours:18, status:'Selesai', certificate:'', note:'' },
  { id:'tr4', employeeId:'e7', name:'CloudNative & Kubernetes', provider:'Cloud Academy', category:'Teknis', start:'2026-11-18', end:'2026-11-20', hours:21, status:'Berlangsung', certificate:'', note:'Sedang berjalan.' },
  { id:'tr5', employeeId:'e10', name:'Rekrutmen & Employer Branding', provider:'HR Academy', category:'SDM', start:'2026-12-03', end:'2026-12-05', hours:16, status:'Direncanakan', certificate:'', note:'' },
  { id:'tr6', employeeId:'e3', name:'Financial Reporting Standards', provider:'Finance Hub', category:'Keuangan', start:'2026-07-10', end:'2026-07-11', hours:14, status:'Selesai', certificate:'\\\\server\\arsip\\training\\2026\\Budi_FRS.pdf', note:'' },
  { id:'tr7', employeeId:'e12', name:'Performance Marketing Analytics', provider:'Digital Campus', category:'Pemasaran', start:'2026-06-15', end:'2026-06-17', hours:20, status:'Selesai', certificate:'', note:'' },
  { id:'tr8', employeeId:'e4', name:'Leadership for HR Managers', provider:'People Development', category:'Manajemen', start:'2026-05-06', end:'2026-05-08', hours:24, status:'Selesai', certificate:'\\\\server\\arsip\\training\\2026\\Dewi_Leadership.pdf', note:'' }
];

seed.histories = [
  { id:'h1', employeeId:'e1', date:'2023-03-15', type:'Promosi', title:'Promosi menjadi Lead Developer', description:'Bertanggung jawab memimpin tim backend dan arsitektur produk.' },
  { id:'h2', employeeId:'e1', date:'2020-03-15', type:'Jabatan', title:'Bergabung sebagai Software Engineer', description:'Bergabung di departemen Teknologi.' },
  { id:'h3', employeeId:'e2', date:'2022-01-01', type:'Jabatan', title:'Promosi menjadi Marketing Manager', description:'Memimpin tim pemasaran dan branding.' },
  { id:'h4', employeeId:'e6', date:'2024-04-01', type:'Gaji', title:'Penyesuaian gaji tahunan', description:'Kenaikan gaji sebesar 12% setelah evaluasi kinerja.' },
  { id:'h5', employeeId:'e7', date:'2025-06-01', type:'Jabatan', title:'Promosi menjadi Backend Engineer', description:'Naik jabatan dari Junior Developer.' },
  { id:'h6', employeeId:'e8', date:'2026-11-20', type:'Status', title:'Status berubah menjadi Cuti', description:'Cuti tahunan selama 8 hari.' },
  { id:'h7', employeeId:'e10', date:'2024-07-01', type:'Departemen', title:'Pindah ke departemen SDM', description:'Bergabung dengan tim rekrutmen.' },
  { id:'h8', employeeId:'e11', date:'2026-08-01', type:'Status', title:'Status berubah menjadi Tidak Aktif', description:'Karyawan tidak aktif sementara.' },
  { id:'h9', employeeId:'e12', date:'2025-02-17', type:'Jabatan', title:'Bergabung sebagai Digital Marketer', description:'Fokus pada kampanye media sosial dan iklan digital.' }
];

seed.evaluations = [
  { id:'ev1', employeeId:'e1', period:'2026-Q3', date:'2026-10-05', evaluator:'Dewi Lestari', score:92, category:'Kepemimpinan', status:'Selesai', note:'Sangat baik dalam memimpin tim dan menyelesaikan masalah teknis.', recommendation:'Lanjutkan pengembangan kepemimpinan melalui training lanjutan.' },
  { id:'ev2', employeeId:'e2', period:'2026-Q3', date:'2026-10-08', evaluator:'Andi Pratama', score:88, category:'Kinerja', status:'Selesai', note:'Konsisten mencapai target kampanye.', recommendation:'Tingkatkan kolaborasi lintas tim.' },
  { id:'ev3', employeeId:'e3', period:'2026-Q3', date:'2026-10-10', evaluator:'Dewi Lestari', score:85, category:'Kinerja', status:'Selesai', note:'Pelaporan keuangan tepat waktu dan akurat.', recommendation:'Ikuti training standar pelaporan terbaru.' },
  { id:'ev4', employeeId:'e6', period:'2026-Q3', date:'2026-10-12', evaluator:'Andi Pratama', score:90, category:'Kreativitas', status:'Selesai', note:'Desain produk sangat pengguna-sentris.', recommendation:'Dilibatkan dalam riset pengguna lintas produk.' },
  { id:'ev5', employeeId:'e7', period:'2026-Q4', date:'2026-11-20', evaluator:'Andi Pratama', score:78, category:'Kinerja', status:'Draft', note:'Target sprint masih perlu ditingkatkan.', recommendation:'Pendampingan teknis dan evaluasi bulanan.' },
  { id:'ev6', employeeId:'e9', period:'2026-Q3', date:'2026-10-15', evaluator:'Budi Santoso', score:82, category:'Kedisiplinan', status:'Selesai', note:'Disiplin dan teliti dalam pembukuan.', recommendation:'Tambah pelatihan sistem akuntansi.' },
  { id:'ev7', employeeId:'e10', period:'2026-Q3', date:'2026-10-18', evaluator:'Dewi Lestari', score:86, category:'Kerja Tim', status:'Selesai', note:'Aktif berkontribusi dalam proses rekrutmen.', recommendation:'Ikuti training employer branding.' },
  { id:'ev8', employeeId:'e12', period:'2026-Q3', date:'2026-10-20', evaluator:'Siti Nurhaliza', score:80, category:'Kinerja', status:'Selesai', note:'Kampanye digital mencapai target engagement.', recommendation:'Fokus pada analitik dan optimasi iklan.' }
];

/* ---------- State ---------- */
let state = {
  page: 'dashboard',
  empSearch: '', empDept: '', empStatus: '', empSort: 'name', empPage: 1,
  leaveFilter: 'Semua',
  attMonth: todayISO().slice(0,7), attBank: '',
  allowanceSearch: '', allowanceStatus: '',
  docSearch: '', docEmployee: '', docType: '',
  trainingSearch: '', trainingStatus: '',
  historySearch: '', historyType: '',
  evalSearch: '', evalStatus: '',
  detailEmpId: null, detailTab: 'profil', detailOpen: false
};

let auth = {
  session: loadSession(),
  pending: null // {role:'employee', nip, name, mustChange}
};

function loadSession(){
  try{ const raw = localStorage.getItem(SESSION_KEY); return raw ? JSON.parse(raw) : null; }
  catch(err){ return null; }
}
function saveSession(session){
  try{
    if(session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  }catch(err){ console.warn('Gagal simpan session', err); }
}
function loadAuthStore(){
  try{ const raw = localStorage.getItem(AUTH_KEY); const v = raw ? JSON.parse(raw) : {}; return v && typeof v==='object' ? v : {}; }
  catch(err){ return {}; }
}
function saveAuthStore(store){
  try{ localStorage.setItem(AUTH_KEY, JSON.stringify(store||{})); }
  catch(err){ console.warn('Gagal simpan auth', err); }
}
function nipKey(nip){ return String(nip||'').trim().toLowerCase(); }
function findEmployeeByNip(nip){
  const k = nipKey(nip);
  return data.employees.find(e=> nipKey(e.nip) === k) || null;
}
function ensureAuthForEmployee(emp){
  if(!emp || !String(emp.nip||'').trim()) return null;
  const store = loadAuthStore();
  const k = nipKey(emp.nip);
  if(!store[k]){
    store[k] = { nip: String(emp.nip).trim(), password: String(emp.nip).trim(), mustChange: true, updatedAt: new Date().toISOString() };
    saveAuthStore(store);
  }else{
    if(store[k].nip !== String(emp.nip).trim()){ store[k].nip = String(emp.nip).trim(); saveAuthStore(store); }
  }
  return store[k];
}
function syncAuthStoreWithEmployees(){
  const store = loadAuthStore();
  let changed = false;
  data.employees.forEach(emp=>{
    const k = nipKey(emp.nip);
    if(!k) return;
    if(!store[k]){ store[k] = { nip: String(emp.nip).trim(), password: String(emp.nip).trim(), mustChange: true, updatedAt: new Date().toISOString() }; changed = true; }
  });
  if(changed) saveAuthStore(store);
}
function verifyLogin(username, password){
  const u = String(username||'').trim();
  const p = String(password||'');
  if(!u || !p) return { ok:false, message:'NIP/username dan password wajib diisi.' };
  if(u.toLowerCase() === DEFAULT_ADMIN.username.toLowerCase()){
    if(p === DEFAULT_ADMIN.password) return { ok:true, role:'admin', name: DEFAULT_ADMIN.name, nip: 'ADMIN' };
    return { ok:false, message:'Password admin salah.' };
  }
  const emp = findEmployeeByNip(u);
  if(!emp) return { ok:false, message:'NIP tidak ditemukan di database karyawan.' };
  const rec = ensureAuthForEmployee(emp);
  if(String(p) !== String(rec.password||'')) return { ok:false, message:'Password salah. Password awal adalah NIP Anda (sebelum diganti).' };
  return { ok:true, role:'employee', nip: emp.nip, name: emp.name, mustChange: !!rec.mustChange, employeeId: emp.id };
}
function setEmployeePassword(nip, newPassword){
  const emp = findEmployeeByNip(nip);
  if(!emp) throw new Error('Karyawan tidak ditemukan.');
  const store = loadAuthStore();
  const k = nipKey(emp.nip);
  store[k] = { nip: String(emp.nip).trim(), password: String(newPassword), mustChange: false, updatedAt: new Date().toISOString() };
  saveAuthStore(store);
  return store[k];
}
function currentEmployee(){
  if(!auth.session || auth.session.role !== 'employee') return null;
  return data.employees.find(e=>nipKey(e.nip)===nipKey(auth.session.nip)) || null;
}
function isAdmin(){ return !!(auth.session && auth.session.role === 'admin'); }
function isLoggedIn(){ return !!auth.session && (isAdmin() || !!currentEmployee()); }
function canAccessPage(page){
  if(!isLoggedIn()) return false;
  if(isAdmin()) return true;
  return page === 'dashboard';
}
restoreSourceState();
let pendingImport = null;
let pendingImportFile = null;
let pendingAttImport = null;
let excelHandle = null;
let excelPermission = 'prompt';
let confirmCallback = null;

/* ---------- Utilitas ---------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const pad = (n) => String(n).padStart(2, '0');
function clone(o){ return JSON.parse(JSON.stringify(o)); }
const uid = (p) => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function esc(v){
  return String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function initials(name){
  return String(name || '').trim().split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('') || '?';
}
function calcAge(birthDate){
  if(!birthDate) return null;
  const d = new Date(String(birthDate).length===10 ? String(birthDate)+'T00:00:00' : birthDate);
  if(isNaN(d)) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if(m < 0 || (m===0 && now.getDate() < d.getDate())) age--;
  return age>=0 && age<120 ? age : null;
}
function renderBars(targetId, items, emptyText, colors){
  const el = $('#'+targetId);
  if(!el) return;
  const list = (items||[]).filter(x=>x && Number(x.n)>0);
  const max = Math.max(1, ...list.map(x=>Number(x.n)||0));
  const palette = colors && colors.length ? colors : ['#4f46e5','#6366f1','#818cf8'];
  el.innerHTML = list.length ? list.map((d,i)=>`
    <div class="bar-row"><span class="bar-name" title="${esc(d.name)}">${esc(d.name)}</span><div class="bar-track"><div class="bar-fill" style="width:${((Number(d.n)||0)/max*100).toFixed(2)}%;background:${palette[i%palette.length]}"></div></div><span class="bar-num">${d.n}</span></div>
  `).join('') : `<p class="empty-state">${esc(emptyText||'Belum ada data.')}</p>`;
}
const AVATAR_COLORS = [
  ['#6366f1','#8b5cf6'], ['#0ea5e9','#2563eb'], ['#f59e0b','#f97316'],
  ['#10b981','#059669'], ['#ec4899','#be185d'], ['#14b8a6','#0d9488']
];
function avatarStyle(name){
  const h = String(name||'').split('').reduce((a,c)=>a+c.charCodeAt(0), 0);
  const c = AVATAR_COLORS[h % AVATAR_COLORS.length];
  return `background:linear-gradient(135deg,${c[0]},${c[1]})`;
}
function avatarHTML(name, extra){
  return `<div class="avatar ${extra||''}" style="${avatarStyle(name)}">${esc(initials(name))}</div>`;
}
function rp(n){
  return 'Rp ' + new Intl.NumberFormat('id-ID').format(Number(n)||0);
}
function rpShort(n){
  const v = Number(n)||0;
  if(v >= 1e9) return 'Rp ' + (v/1e9).toFixed(1).replace('.',',') + ' M';
  if(v >= 1e6) return 'Rp ' + (v/1e6).toFixed(1).replace('.',',') + ' Jt';
  return rp(v);
}
function monthlyAllowance(empId){
  return data.allowances.filter(a=>a.employeeId===empId && a.status==='Aktif' && a.period==='Bulanan').reduce((s,a)=>s+(Number(a.amount)||0),0);
}
function fmtDate(s){
  if(!s) return '-';
  const d = new Date(String(s).length===10 ? s+'T00:00:00' : s);
  if(isNaN(d)) return String(s);
  return new Intl.DateTimeFormat('id-ID',{day:'2-digit',month:'short',year:'numeric'}).format(d);
}
function fmtDateTime(s){
  const d = new Date(s);
  if(isNaN(d)) return '-';
  return new Intl.DateTimeFormat('id-ID',{day:'2-digit',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(d);
}
function statusBadge(status){
  const map = {
    'Aktif':['success'], 'Cuti':['warning'], 'Tidak Aktif':['secondary'],
    'Pending':['warning'], 'Disetujui':['success'], 'Ditolak':['danger'],
    'Hadir':['success'], 'Terlambat':['warning'], 'Izin':['info'], 'Alpa':['danger'],
    'Direncanakan':['info'], 'Berlangsung':['warning'], 'Selesai':['success'], 'Draft':['secondary']
  };
  return `<span class="badge ${(map[status]||['secondary'])[0]}">${esc(status)}</span>`;
}
const ATT_CODES = ['H','A','I','S','W','D','C','L'];
const ATT_LABELS = { H:'Hadir', A:'Alpa', I:'Izin', S:'Sakit', W:'WFH', D:'Dinas', C:'Cuti', L:'Lembur' };
function normalizeAttCode(v){
  const s = String(v ?? '').trim();
  if(!s || s==='-' || /weekend/i.test(s)) return '';
  const first = s[0].toUpperCase();
  if(ATT_CODES.includes(first)) return first;
  if(/hadir|masuk|present/.test(s)) return 'H';
  if(/alpa|absen|alpha/.test(s)) return 'A';
  if(/izin|ijin|leave/.test(s)) return 'I';
  if(/sakit|sick/.test(s)) return 'S';
  if(/wfh|remote|work from home/.test(s)) return 'W';
  if(/dinas|business trip/.test(s)) return 'D';
  if(/cuti|vacation/.test(s)) return 'C';
  if(/lembur|overtime/.test(s)) return 'L';
  return '';
}
function legacyAttCode(status){
  return normalizeAttCode(status) || 'H';
}
/* Urutan karyawan A–Z dipakai untuk tabel, pilihan, cetak, dan ekspor. */
const employeeNameCollator = new Intl.Collator('id', { sensitivity: 'base', numeric: true });
function employeeDisplayName(e){
  return String((e && (e.name || e.fullName)) || '').trim();
}
function compareEmployeesAZ(a, b){
  return employeeNameCollator.compare(employeeDisplayName(a), employeeDisplayName(b)) ||
    String((a && a.nip) || '').localeCompare(String((b && b.nip) || ''), 'id', { numeric: true, sensitivity: 'base' });
}
function sortEmployeesAZ(list){
  return (Array.isArray(list) ? list.slice() : []).sort(compareEmployeesAZ);
}
function sortEmployeeData(){
  if(data && Array.isArray(data.employees)) data.employees.sort(compareEmployeesAZ);
}
/* Muat data setelah konstanta/fungsi normalisasi absensi siap (menghindari TDZ). */
let data = loadData();
function attPeriod(month){
  const [y,m] = String(month||state.attMonth||todayISO().slice(0,7)).split('-').map(Number);
  const start = new Date(y, m-2, 26);
  const end = new Date(y, m-1, 25);
  const dates = [];
  for(let d=new Date(start); d<=end; d.setDate(d.getDate()+1)) dates.push(isoFromDate(d));
  return { start:isoFromDate(start), end:isoFromDate(end), dates };
}
function isWeekendISO(s){
  const d = new Date(s+'T00:00:00');
  return !isNaN(d) && (d.getDay()===0 || d.getDay()===6);
}
function isoFromDate(d){
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
}
function normalizeDateCell(v){
  if(v === null || v === undefined || v === '') return '';
  if(v instanceof Date && !isNaN(v)) return isoFromDate(v);
  if(typeof v === 'number'){
    if(window.XLSX && XLSX.SSF){
      const p = XLSX.SSF.parse_date_code(v);
      if(p) return p.y+'-'+pad(p.m)+'-'+pad(p.d);
    }
    return '';
  }
  const s = String(v).trim();
  if(/^\d{4}-\d{1,2}-\d{1,2}/.test(s)) return s.slice(0,10).replace(/^(\d{4})-(\d{1,2})-(\d{1,2})$/, (_,y,m,d)=>`${y}-${pad(+m)}-${pad(+d)}`);
  let m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if(m) return m[3]+'-'+pad(+m[2])+'-'+pad(+m[1]);
  const d = new Date(s);
  return isNaN(d) ? s : isoFromDate(d);
}
function parseMoney(v){
  if(typeof v === 'number') return v;
  const s = String(v ?? '').replace(/[^\d]/g,'');
  return s ? parseInt(s,10) : 0;
}

/* ---------- Storage ---------- */
function loadSources(){
  try{ return JSON.parse(localStorage.getItem(SOURCE_KEY)) || {}; }
  catch(err){ return {}; }
}
function saveSources(sources){
  try{ localStorage.setItem(SOURCE_KEY, JSON.stringify(sources)); }
  catch(err){ console.warn('Gagal menyimpan metadata sumber data:', err); }
}
function saveSource(kind, info){
  const sources = loadSources();
  sources[kind] = { ...(sources[kind]||{}), ...info, updatedAt:new Date().toISOString() };
  saveSources(sources);
  return sources;
}
function clearSources(){
  try{ localStorage.removeItem(SOURCE_KEY); }catch(err){ /* abaikan */ }
}
function restoreSourceState(){
  const sources = loadSources();
  const src = sources[ATT_SOURCE_ID] || {};
  const period = String(src.period||'');
  let month = src.scopeMonth;
  if(!/^\d{4}-\d{2}$/.test(String(month||''))) month = /^\d{4}-\d{2}$/.test(period) ? period : sources.ui?.attMonth;
  if(/^\d{4}-\d{2}$/.test(String(month||''))) state.attMonth = month;
  const bank = sources.ui?.attBank ?? src.bank;
  if(typeof bank === 'string') state.attBank = bank;
}
function persistAttUI(){
  const sources = loadSources();
  sources.ui = { ...(sources.ui||{}), attMonth:state.attMonth, attBank:state.attBank };
  saveSources(sources);
}
function renderSourceStatus(kind, el){
  if(!el) return;
  const src = loadSources()[kind];
  if(!src){
    el.className = 'source-status is-empty';
    el.innerHTML = `<svg class="icon"><use href="#i-info"/></svg><span>Belum ada file yang diimpor. Data saat ini tersimpan otomatis di browser perangkat ini dan tetap dipakai setelah halaman dimuat ulang.</span>`;
    return;
  }
  const label = kind===EMP_SOURCE_ID
    ? `${src.rowCount||0} karyawan`
    : `${src.rowCount||0} sel · periode ${src.period||'-'}`;
  const live = !!src.live && !!loadSources()[EXCEL_SOURCE_ID] && loadSources()[EXCEL_SOURCE_ID].fileName===src.fileName;
  el.className = 'source-status';
  el.innerHTML = `<svg class="icon"><use href="#${live?'i-link':'i-check-circle'}"/></svg><span><strong>${live?'Terhubung langsung':'Data dari file'}:</strong> ${esc(src.fileName||'File import')} · ${esc(label)} · ${esc(fmtDateTime(src.importedAt||src.updatedAt))}. ${live?'Data terbaru dimuat otomatis dari Excel dan perubahan dapat disimpan kembali.':'Data ini tetap dipakai otomatis, tidak perlu diunggah ulang.'}</span>`;
}
function hashBytes(bytes){
  let h = 0x811c9dc5;
  for(let i=0;i<bytes.length;i++){ h ^= bytes[i]; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8,'0');
}
function fileSignature(file, hash){
  return { fileName:file.name, fileSize:file.size, fileModified:file.lastModified, hash };
}
function isSameSource(kind, signature){
  const src = loadSources()[kind];
  return !!(src && signature?.hash && src.hash===signature.hash && (src.fileSize==null || src.fileSize===signature.fileSize));
}
function sourceStillApplied(kind, src){
  if(!src) return false;
  if(kind===EMP_SOURCE_ID){
    if(Number.isFinite(src.rowCount) && data.employees.length!==src.rowCount) return false;
    return (src.sampleNips||[]).every(n=>data.employees.some(e=>String(e.nip)===String(n)));
  }
  const dates = new Set(src.dates||[]);
  if(Number.isFinite(src.rowCount) && dates.size && data.attendance.filter(a=>dates.has(a.date)).length!==src.rowCount) return false;
  return (src.sampleCells||[]).every(c=>{
    const emp = data.employees.find(e=>String(e.nip)===String(c.nip));
    return !!emp && data.attendance.some(a=>a.employeeId===emp.id && a.date===c.date);
  });
}
function loadData(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    const hadSaved = !!raw || HAD_SAVED_DATA;
    if(!raw && !HAD_SAVED_DATA){
      const fresh = clone(seed);
      fresh.employees.sort(compareEmployeesAZ);
      return fresh;
    }
    const p = raw ? JSON.parse(raw) : {};
    const result = {
      settings: { ...seed.settings, ...(p.settings||{}) },
      departments: Array.isArray(p.departments) ? p.departments : [],
      employees: Array.isArray(p.employees) ? p.employees : [],
      leaves: Array.isArray(p.leaves) ? p.leaves : [],
      attendance: Array.isArray(p.attendance)
        ? p.attendance.map(a=>{
            if(a.code && ATT_CODES.includes(a.code)) return a;
            if(a.status){ const c=legacyAttCode(a.status); return { id:a.id, employeeId:a.employeeId, date:a.date, code:c, note:a.note||'' }; }
            return a;
          })
        : (hadSaved ? [] : clone(seed.attendance))
    };
    result.employees.forEach(e=>{
      if(!e.bank) e.bank = 'BANK BCA';
      e.mealRate = e.mealRate ?? 1250;
      e.transportRate = e.transportRate ?? 750;
    });
    result.employees.sort(compareEmployeesAZ);
    ['documents','allowances','trainings','histories','evaluations'].forEach(key=>{
      if(Array.isArray(p[key])) result[key] = p[key];
      else if(hadSaved) result[key] = [];
      else result[key] = clone(seed[key]).filter(r=>result.employees.some(e=>e.id===r.employeeId));
    });
    /* Koleksi enterprise (users, payroll, workflow, dll.) ikut dipulihkan. */
    Object.keys(p).forEach(k=>{ if(!(k in result)) result[k] = p[k]; });
    result.updatedAt = p.updatedAt || new Date().toISOString();
    return result;
  }catch(err){
    console.warn('Gagal memuat data lokal:', err);
    return clone(seed);
  }
}
function saveData(silent){
  sortEmployeeData();
  data.updatedAt = new Date().toISOString();
  try{
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }catch(err){
    toast('Gagal menyimpan: penyimpanan browser penuh.', 'error');
    return;
  }
  if(!silent) renderAll();
}

/* ---------- Penyimpanan file dokumen (IndexedDB) ---------- */
function openFileDB(){
  return new Promise((resolve,reject)=>{
    if(!window.indexedDB){ reject(new Error('Browser tidak mendukung penyimpanan file.')); return; }
    const req = indexedDB.open('hrmpro_files', 2);
    req.onupgradeneeded = ()=>{
      const db = req.result;
      if(!db.objectStoreNames.contains('files')) db.createObjectStore('files');
      if(!db.objectStoreNames.contains('handles')) db.createObjectStore('handles');
    };
    req.onsuccess = ()=>resolve(req.result);
    req.onerror = ()=>reject(req.error);
  });
}
const FileStore = {
  async save(id, file){
    const db = await openFileDB();
    return new Promise((resolve,reject)=>{
      const tx = db.transaction('files','readwrite');
      tx.objectStore('files').put({ name:file.name, type:file.type, size:file.size, blob:file, uploadedAt:new Date().toISOString() }, id);
      tx.oncomplete = ()=>resolve();
      tx.onerror = ()=>reject(tx.error);
    });
  },
  async get(id){
    const db = await openFileDB();
    return new Promise((resolve,reject)=>{
      const tx = db.transaction('files','readonly');
      const req = tx.objectStore('files').get(id);
      req.onsuccess = ()=>resolve(req.result||null);
      req.onerror = ()=>reject(req.error);
    });
  },
  async delete(id){
    const db = await openFileDB();
    return new Promise((resolve,reject)=>{
      const tx = db.transaction('files','readwrite');
      tx.objectStore('files').delete(id);
      tx.oncomplete = ()=>resolve();
      tx.onerror = ()=>reject(tx.error);
    });
  }
};
const HandleStore = {
  async save(id, handle){
    const db = await openFileDB();
    return new Promise((resolve,reject)=>{
      const tx = db.transaction('handles','readwrite');
      tx.objectStore('handles').put(handle, id);
      tx.oncomplete = ()=>resolve();
      tx.onerror = ()=>reject(tx.error);
    });
  },
  async get(id){
    const db = await openFileDB();
    return new Promise((resolve,reject)=>{
      const tx = db.transaction('handles','readonly');
      const req = tx.objectStore('handles').get(id);
      req.onsuccess = ()=>resolve(req.result||null);
      req.onerror = ()=>reject(tx.error || req.error);
    });
  },
  async delete(id){
    const db = await openFileDB();
    return new Promise((resolve,reject)=>{
      const tx = db.transaction('handles','readwrite');
      tx.objectStore('handles').delete(id);
      tx.oncomplete = ()=>resolve();
      tx.onerror = ()=>reject(tx.error);
    });
  }
};
function docFileHTML(doc){
  if(doc.fileId){
    const size = doc.fileSize ? ` (${(doc.fileSize/1024).toFixed(0)} KB)` : '';
    return `<span style="display:inline-flex;flex-wrap:wrap;gap:6px"><button class="doc-file-btn" data-action="open-doc" data-id="${doc.id}"><svg class="icon"><use href="#i-eye"/></svg>${esc(doc.fileName||'Lihat file')}</button><button class="action-btn" data-action="download-doc" data-id="${doc.id}" title="Unduh dokumen"><svg class="icon"><use href="#i-download"/></svg></button></span><div class="doc-meta">Diunggah ${fmtDate(doc.uploadedAt)}${size}</div>`;
  }
  if(doc.location) return locationHTML(doc.location);
  return '<span style="font-size:11.5px;color:var(--muted)">File belum diunggah</span>';
}

/* ---------- Toast & Modal ---------- */
function toast(msg, type){
  const root = $('#toastRoot');
  const icons = { success:'i-check-circle', error:'i-x-circle', warning:'i-alert', info:'i-info' };
  const el = document.createElement('div');
  el.className = 'toast ' + (type||'info');
  el.innerHTML = `<svg class="icon"><use href="#${icons[type]||'i-info'}"/></svg><span>${esc(msg)}</span>`;
  root.appendChild(el);
  setTimeout(()=>{ el.style.opacity='0'; el.style.transform='translateX(25px)'; setTimeout(()=>el.remove(),250); }, 3200);
}
function openModal(opt){
  $('#modalRoot').innerHTML = `
    <div class="modal-backdrop" data-backdrop="1">
      <div class="modal ${opt.size||''}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div><h3>${esc(opt.title||'')}</h3>${opt.subtitle?`<p>${esc(opt.subtitle)}</p>`:''}</div>
          <button class="modal-close" data-action="close-modal" aria-label="Tutup"><svg class="icon"><use href="#i-x"/></svg></button>
        </div>
        <div class="modal-body">${opt.body||''}</div>
        ${opt.footer!==null?`<div class="modal-footer">${opt.footer||'<button class="btn btn-secondary" data-action="close-modal">Tutup</button>'}</div>`:''}
      </div>
    </div>`;
  document.body.style.overflow = 'hidden';
}
function closeModal(){
  $('#modalRoot').innerHTML = '';
  document.body.style.overflow = '';
  confirmCallback = null;
}
function confirmDialog(title, message, onYes, danger){
  confirmCallback = onYes;
  openModal({
    title, size:'small',
    body:`<div class="note-box" style="${danger?'background:var(--danger-soft);border-color:#fecaca;color:#991b1b':''}"><svg class="icon"><use href="#i-alert"/></svg><span>${esc(message)}</span></div>`,
    footer:`<button class="btn btn-secondary" data-action="close-modal">Batal</button><button class="btn ${danger?'btn-danger':'btn-primary'}" data-action="confirm-yes">${danger?'Ya, Hapus':'Ya, Lanjutkan'}</button>`
  });
}

/* ---------- Navigation ---------- */
const pageInfo = {
  dashboard: ['Dashboard','Ringkasan manajemen karyawan Anda'],
  employees: ['Karyawan','Kelola seluruh data karyawan perusahaan'],
  departments: ['Departemen','Struktur unit kerja perusahaan'],
  allowances: ['Tunjangan','Kelola tunjangan dan kompensasi tambahan'],
  leaves: ['Cuti & Izin','Pengajuan dan persetujuan karyawan'],
  attendance: ['Absensi','Laporan kehadiran bulanan'],
  documents: ['Arsip Dokumen','Arsip PKWT, PKWTT, dan dokumen kepegawaian'],
  trainings: ['Riwayat Training','Pelatihan dan sertifikasi karyawan'],
  histories: ['Riwayat','Perjalanan karier dan perubahan data karyawan'],
  evaluations: ['Evaluasi','Penilaian kinerja dan pengembangan karyawan'],
  settings: ['Pengaturan Data','Kelola data dan preferensi aplikasi']
};
function navigate(page){
  if(!pageInfo[page]) return;
  if(isLoggedIn() && !canAccessPage(page)){
    toast('Akses halaman ini khusus admin.', 'warning');
    page = 'dashboard';
  }
  state.page = page;
  state.detailOpen = false;
  $$('.nav-item').forEach(n=>n.classList.toggle('active', n.dataset.page===page));
  $$('.page').forEach(p=>p.classList.toggle('active', p.id==='page-'+page));
  $('#pageTitle').textContent = pageInfo[page][0];
  $('#pageSubtitle').textContent = pageInfo[page][1];
  $('#sidebar').classList.remove('open');
  $('#overlay').classList.remove('show');
  window.scrollTo({top:0,behavior:'smooth'});
  if(location.hash.slice(1)!==page) history.replaceState(null,'','#'+page);
}
window.addEventListener('hashchange', ()=>{
  const p = location.hash.slice(1);
  if(p && p!==state.page) navigate(p);
});

/* ---------- Auth UI ---------- */
function showAuth(mode='login'){
  const screen = $('#authScreen'); const app = $('#app');
  if(screen) screen.style.display = 'flex'; if(app) app.style.display = 'none';
  const loginForm = $('#loginForm'); const changeForm = $('#changePasswordForm');
  $('#loginError')?.classList.remove('show'); $('#changePasswordError')?.classList.remove('show');
  if(mode==='change'){
    if(loginForm) loginForm.style.display = 'none'; if(changeForm) changeForm.style.display = 'block';
    $('#authTitle').textContent = 'Ganti Password Wajib';
    $('#authSubtitle').textContent = 'Password awal adalah NIP Anda. Buat password baru sebelum masuk ke dashboard.';
  }else{
    if(loginForm) loginForm.style.display = 'block'; if(changeForm) changeForm.style.display = 'none';
    $('#authTitle').textContent = 'Masuk ke HRM Pro';
    $('#authSubtitle').textContent = 'Gunakan NIP sebagai nama pengguna. Password awal adalah NIP Anda.';
  }
}
function showApp(){ const s=$('#authScreen'); const a=$('#app'); if(s) s.style.display='none'; if(a) a.style.display=''; }
function authError(id,msg){ const el=$('#'+id); if(!el) return; el.textContent=msg; el.classList.toggle('show', !!msg); }
function initialsOf(name){ return String(name||'US').split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join('') || 'US'; }
function applyRoleNav(){
  const adminOnly = new Set(['employees','departments','allowances','leaves','attendance','documents','trainings','histories','evaluations','settings']);
  $$('.nav-item[data-page]').forEach(btn=>{ const p=btn.dataset.page; btn.style.display = (!isAdmin() && adminOnly.has(p)) ? 'none' : ''; });
  $$('.nav-label').forEach(l=>{ if(l.textContent.includes('PENGATURAN')) l.style.display = isAdmin() ? '' : 'none'; });
  const settingsNav = document.querySelector('.nav-item[data-page="settings"]')?.closest('nav');
  if(settingsNav) settingsNav.style.display = isAdmin() ? '' : 'none';
  const gs = $('#globalSearch')?.closest('.topbar-search'); if(gs) gs.style.display = isAdmin() ? '' : 'none';
  const notif = $('#notifBtn'); if(notif) notif.style.display = isAdmin() ? '' : 'none';
}
function applySessionUI(){
  if(!isLoggedIn()){ showAuth('login'); return false; }
  showApp();
  const emp = currentEmployee();
  const name = isAdmin() ? (auth.session.name||'Admin HRD') : (emp?.name || auth.session.name || 'Karyawan');
  const role = isAdmin() ? 'Administrator' : (emp?.position ? `Karyawan - ${emp.position}` : 'Karyawan');
  const ini = initialsOf(name);
  $('#sidebarName').textContent = name; $('#sidebarRole').textContent = role;
  $('#topbarUserName').textContent = name; $('#sidebarAvatar').textContent = ini; $('#topbarAvatar').textContent = ini;
  document.body.classList.toggle('role-employee', !isAdmin());
  document.body.classList.toggle('role-admin', isAdmin());
  applyRoleNav();
  return true;
}
function logout(){
  try{ if(window.HRMS && window.HRMS.auth) window.HRMS.auth.logout(); }
  catch(err){ /* abaikan */ }
  auth.session = null; auth.pending = null; saveSession(null); state.page='dashboard';
  showAuth('login');
  const lf=$('#loginForm'); if(lf) lf.reset(); const cf=$('#changePasswordForm'); if(cf) cf.reset();
}
function handleLoginSubmit(form){
  const fd = new FormData(form);
  const res = verifyLogin(fd.get('nip'), fd.get('password'));
  if(!res.ok){ authError('loginError', res.message); return; }
  if(res.role === 'employee' && res.mustChange){
    auth.pending = { role:'employee', nip: res.nip, name: res.name, employeeId: res.employeeId };
    form.reset(); authError('loginError',''); showAuth('change'); return;
  }
  auth.session = { role: res.role, nip: res.nip, name: res.name, employeeId: res.employeeId || null, loginAt: new Date().toISOString() };
  saveSession(auth.session); auth.pending = null; form.reset(); authError('loginError','');
  bootAfterAuth();
  toast(`Selamat datang, ${auth.session.name}.`, 'success');
}
function handleChangePasswordSubmit(form){
  const pending = auth.pending;
  if(!pending || pending.role !== 'employee'){ showAuth('login'); return; }
  const fd = new FormData(form);
  const np = String(fd.get('newPassword')||''); const cp = String(fd.get('confirmPassword')||'');
  if(np.length < 6){ authError('changePasswordError','Password baru minimal 6 karakter.'); return; }
  if(np !== cp){ authError('changePasswordError','Konfirmasi password tidak sama.'); return; }
  if(nipKey(np) === nipKey(pending.nip)){ authError('changePasswordError','Password baru tidak boleh sama dengan NIP.'); return; }
  try{ setEmployeePassword(pending.nip, np); }
  catch(err){ authError('changePasswordError', err.message || 'Gagal menyimpan password.'); return; }
  auth.session = { role:'employee', nip: pending.nip, name: pending.name, employeeId: pending.employeeId, loginAt: new Date().toISOString() };
  saveSession(auth.session); auth.pending=null; form.reset(); authError('changePasswordError','');
  bootAfterAuth();
  toast('Password berhasil diganti. Selamat datang.', 'success');
}
function bootAfterAuth(){
  try{ if(window.HRMS && typeof window.HRMS.applyMainSession === 'function') window.HRMS.applyMainSession({ silent: true }); }
  catch(err){ console.warn('Sinkronisasi sesi HRMS gagal:', err); }
  applySessionUI();
  renderAll();
  navigate('dashboard');
  initExcelLink();
}

/* ---------- Render ---------- */
function renderAll(){
  if(!applySessionUI()) return;
  syncAuthStoreWithEmployees();
  renderDashboard();
  renderEmployees();
  renderSourceStatus(EMP_SOURCE_ID, $('#empSourceStatus'));
  renderDepartments();
  renderAllowances();
  renderLeaves();
  renderAttendance();
  renderSourceStatus(ATT_SOURCE_ID, $('#attSourceStatus'));
  renderDocuments();
  renderTrainings();
  renderHistories();
  renderEvaluations();
  renderSettings();
  updateExcelUI();
  $('#navEmpCount').textContent = data.employees.length;
  $('#navLeaveCount').textContent = data.leaves.filter(l=>l.status==='Pending').length;
  $('#navDocCount').textContent = data.documents.length;
  $('#navEvalCount').textContent = data.evaluations.filter(e=>e.status==='Draft').length;
  $('#companyLabel').textContent = data.settings.companyName || 'HRM Pro';
  applyRoleNav();
}
function renderEmployeeSelfDashboard(){
  const emp = currentEmployee();
  const wrap = $('#employeeSelfDashboard');
  const admin = $('#adminDashboard');
  const actions = $('#dashboardAdminActions');
  if(actions) actions.style.display = 'none';
  if(admin) admin.style.display = 'none';
  if(wrap) wrap.style.display = 'block';
  $('#welcomeTitle').textContent = emp ? `Selamat datang, ${emp.name.split(' ')[0]}` : 'Selamat datang';
  $('#welcomeSubtitle').innerHTML = emp ? `Dashboard pribadi Anda (<strong>${esc(emp.nip)}</strong>). Data diambil otomatis dari database karyawan.` : 'Sesi karyawan tidak valid.';
  if(!emp){
    if(wrap) wrap.innerHTML = '<div class="card" style="padding:20px"><p>Data karyawan untuk akun ini tidak ditemukan. Silakan hubungi admin.</p></div>';
    return;
  }
  const myLeaves = data.leaves.filter(l=>l.employeeId===emp.id);
  const myDocs = data.documents.filter(d=>d.employeeId===emp.id);
  const myTrain = data.trainings.filter(t=>t.employeeId===emp.id);
  const myHist = data.histories.filter(h=>h.employeeId===emp.id);
  const myEval = data.evaluations.filter(v=>v.employeeId===emp.id);
  const month = new Date().toISOString().slice(0,7);
  const myAtt = data.attendance.filter(a=>a.employeeId===emp.id && String(a.date||'').startsWith(month));
  const hadir = myAtt.filter(a=>a.status==='Hadir').length;
  const izin = myAtt.filter(a=>['Izin','Sakit','Cuti'].includes(a.status)).length;
  const pendingLeave = myLeaves.filter(l=>l.status==='Pending').length;
  const recentLeaves = myLeaves.slice().sort((a,b)=>String(b.start||'').localeCompare(String(a.start||''))).slice(0,5);
  const recentDocs = myDocs.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).slice(0,5);
  wrap.innerHTML = `
    <div class="stats-grid" style="margin-bottom:20px">
      <div class="stat-card"><div class="stat-top"><div class="stat-icon indigo"><svg class="icon"><use href="#i-user"/></svg></div><span class="stat-trend up">${esc(emp.status||'-')}</span></div><div class="stat-value" style="font-size:22px">${esc(emp.name)}</div><div class="stat-label">${esc(emp.position||'-')} ? ${esc(emp.department||'-')}</div></div>
      <div class="stat-card"><div class="stat-top"><div class="stat-icon green"><svg class="icon"><use href="#i-calendar"/></svg></div><span class="stat-trend up">Bulan ini</span></div><div class="stat-value">${hadir}</div><div class="stat-label">Hari Hadir (${izin} izin/sakit/cuti)</div></div>
      <div class="stat-card"><div class="stat-top"><div class="stat-icon amber"><svg class="icon"><use href="#i-clock"/></svg></div><span class="stat-trend ${pendingLeave?'warn':'up'}">${pendingLeave} pending</span></div><div class="stat-value">${myLeaves.length}</div><div class="stat-label">Pengajuan Cuti/Izin</div></div>
      <div class="stat-card"><div class="stat-top"><div class="stat-icon blue"><svg class="icon"><use href="#i-file"/></svg></div><span class="stat-trend up">Dokumen</span></div><div class="stat-value">${myDocs.length}</div><div class="stat-label">Dokumen / ${myTrain.length} Training</div></div>
    </div>
    <div class="charts-grid" style="margin-bottom:20px">
      <div class="card chart-card">
        <div class="card-header"><div><h3>Profil Karyawan</h3><p>Data akun Anda (dari database karyawan)</p></div></div>
        <div style="padding:0 20px 20px">
          <div class="storage-row"><span>NIP / Username</span><strong>${esc(emp.nip||'-')}</strong></div>
          <div class="storage-row"><span>Nama</span><strong>${esc(emp.name||'-')}</strong></div>
          <div class="storage-row"><span>Departemen</span><strong>${esc(emp.department||'-')}</strong></div>
          <div class="storage-row"><span>Jabatan</span><strong>${esc(emp.position||'-')}</strong></div>
          <div class="storage-row"><span>Email</span><strong>${esc(emp.email||'-')}</strong></div>
          <div class="storage-row"><span>Telepon</span><strong>${esc(emp.phone||'-')}</strong></div>
          <div class="storage-row"><span>Tanggal Bergabung</span><strong>${esc(fmtDate(emp.joinDate)||'-')}</strong></div>
          <div class="storage-row"><span>Status</span><strong>${esc(emp.status||'-')}</strong></div>
        </div>
      </div>
      <div class="card chart-card">
        <div class="card-header"><div><h3>Pengajuan Cuti/Izin Terbaru</h3><p>Riwayat pengajuan Anda</p></div></div>
        <div style="padding:0 20px 20px">
          ${recentLeaves.length ? `<table class="table" style="width:100%"><thead><tr><th>Jenis</th><th>Tanggal</th><th>Status</th></tr></thead><tbody>${recentLeaves.map(l=>`<tr><td>${esc(l.type||'-')}</td><td>${esc(fmtDate(l.start)||'-')} - ${esc(fmtDate(l.end)||'-')}</td><td><span class="badge ${l.status==='Disetujui'?'badge-green':l.status==='Pending'?'badge-amber':'badge-red'}">${esc(l.status||'-')}</span></td></tr>`).join('')}</tbody></table>` : '<p class="empty-state">Belum ada pengajuan cuti/izin.</p>'}
        </div>
      </div>
    </div>
    <div class="charts-grid">
      <div class="card chart-card">
        <div class="card-header"><div><h3>Dokumen Saya</h3><p>Dokumen yang terkait dengan akun Anda</p></div></div>
        <div style="padding:0 20px 20px">
          ${recentDocs.length ? `<table class="table" style="width:100%"><thead><tr><th>Dokumen</th><th>Jenis</th><th>Tanggal</th></tr></thead><tbody>${recentDocs.map(d=>`<tr><td>${esc(d.name||'-')}</td><td>${esc(d.type||'-')}</td><td>${esc(fmtDate(d.date)||'-')}</td></tr>`).join('')}</tbody></table>` : '<p class="empty-state">Belum ada dokumen.</p>'}
        </div>
      </div>
      <div class="card chart-card">
        <div class="card-header"><div><h3>Ringkasan Lainnya</h3><p>Training, riwayat, evaluasi</p></div></div>
        <div style="padding:0 20px 20px">
          <div class="storage-row"><span>Total Training</span><strong>${myTrain.length}</strong></div>
          <div class="storage-row"><span>Total Riwayat</span><strong>${myHist.length}</strong></div>
          <div class="storage-row"><span>Total Evaluasi</span><strong>${myEval.length}</strong></div>
          <div class="storage-row"><span>Password</span><strong>Sudah diganti</strong></div>
          <p class="muted-note" style="margin-top:12px">Jika ada data yang tidak sesuai, hubungi Admin HRD.</p>
        </div>
      </div>
    </div>`;
}

function renderDashboard(){
  if(!isAdmin()){
    renderEmployeeSelfDashboard();
    return;
  }
  const wrap = $('#employeeSelfDashboard'); if(wrap){ wrap.style.display='none'; wrap.innerHTML=''; }
  const admin = $('#adminDashboard'); if(admin) admin.style.display='block';
  const actions = $('#dashboardAdminActions'); if(actions) actions.style.display='';
  $('#welcomeTitle').textContent = 'Selamat datang, Admin';
  $('#welcomeSubtitle').innerHTML = `Ini adalah ringkasan aktivitas kepegawaian <strong id="todayDate">${esc(fmtDate(todayISO()))}</strong>.`;

  const emps = data.employees;
  const active = emps.filter(e=>e.status==='Aktif').length;
  $('#statTotal').textContent = emps.length;
  $('#statActive').textContent = active;
  $('#statActivePct').textContent = (emps.length ? Math.round(active/emps.length*100) : 0) + '%';
  $('#statDepts').textContent = data.departments.length;
  $('#statSalary').textContent = rpShort(emps.reduce((s,e)=>s+(Number(e.salary)||0),0));
  $('#statAllowance').textContent = rpShort(data.allowances.filter(a=>a.status==='Aktif'&&a.period==='Bulanan').reduce((s,a)=>s+(Number(a.amount)||0),0));
  const scores = data.evaluations.map(e=>Number(e.score)||0).filter(n=>n>0);
  $('#statEval').textContent = scores.length ? Math.round(scores.reduce((a,b)=>a+b,0)/scores.length) : 0;
  $('#donutTotal').textContent = emps.length;

  const statuses = ['Aktif','Cuti','Tidak Aktif'];
  const colors = { 'Aktif':'#10b981', 'Cuti':'#f59e0b', 'Tidak Aktif':'#94a3b8' };
  let acc = 0;
  const parts = [];
  statuses.forEach(s=>{
    const n = emps.filter(e=>e.status===s).length;
    if(!n) return;
    const start = acc;
    acc += n / (emps.length||1) * 100;
    parts.push(`${colors[s]} ${start.toFixed(2)}% ${acc.toFixed(2)}%`);
  });
  $('#donutChart').style.background = parts.length ? `conic-gradient(${parts.join(',')})` : 'conic-gradient(#e2e8f0 0 100%)';
  $('#donutLegend').innerHTML = statuses.map(s=>{
    const n = emps.filter(e=>e.status===s).length;
    return `<div class="legend-item"><span class="legend-dot" style="background:${colors[s]}"></span><span>${s}</span><span>${n}</span></div>`;
  }).join('');

  const deptCounts = data.departments.map(d=>({name:d.name, n:emps.filter(e=>e.department===d.name).length})).sort((a,b)=>b.n-a.n);
  const unassigned = emps.filter(e=>!data.departments.some(d=>d.name===e.department)).length;
  if(unassigned) deptCounts.push({name:'Tanpa Departemen', n:unassigned});
  renderBars('deptBars', deptCounts, 'Belum ada departemen.', ['#4f46e5','#6366f1','#818cf8']);

  const genderMap = new Map();
  emps.forEach(e=>{ const k = String(e.gender||'').trim() || 'Belum diisi'; genderMap.set(k,(genderMap.get(k)||0)+1); });
  const genderOrder = ['Laki-laki','Perempuan','Belum diisi'];
  const genderCounts = [...genderMap.entries()].map(([name,n])=>({name,n})).sort((a,b)=>{
    const ia=genderOrder.indexOf(a.name), ib=genderOrder.indexOf(b.name);
    return (ia===-1?99:ia)-(ib===-1?99:ib) || b.n-a.n;
  });
  renderBars('genderBars', genderCounts, 'Belum ada data jenis kelamin.', ['#6366f1','#ec4899','#94a3b8']);

  const genderDept = data.departments.map(d=>{
    const members = emps.filter(e=>e.department===d.name);
    const l = members.filter(e=>String(e.gender||'').trim()==='Laki-laki').length;
    const p = members.filter(e=>String(e.gender||'').trim()==='Perempuan').length;
    const u = members.length - l - p;
    return {name:d.name, l, p, u, total:members.length};
  }).filter(x=>x.total>0);
  const unassignedMembers = emps.filter(e=>!data.departments.some(d=>d.name===e.department));
  if(unassignedMembers.length){
    const l = unassignedMembers.filter(e=>String(e.gender||'').trim()==='Laki-laki').length;
    const p = unassignedMembers.filter(e=>String(e.gender||'').trim()==='Perempuan').length;
    genderDept.push({name:'Tanpa Departemen', l, p, u:unassignedMembers.length-l-p, total:unassignedMembers.length});
  }
  const gdEl = $('#genderDeptBars');
  if(gdEl){
    const maxG = Math.max(1,...genderDept.map(x=>x.total));
    gdEl.innerHTML = genderDept.length ? genderDept.map(x=>`
      <div class="bar-row bar-row-stack">
        <span class="bar-name" title="${esc(x.name)}">${esc(x.name)}</span>
        <div class="bar-track bar-track-stack">
          <div class="bar-fill" style="width:${(x.l/maxG*100).toFixed(2)}%;background:#6366f1" title="Laki-laki: ${x.l}"></div>
          <div class="bar-fill" style="width:${(x.p/maxG*100).toFixed(2)}%;background:#ec4899" title="Perempuan: ${x.p}"></div>
          ${x.u?`<div class="bar-fill" style="width:${(x.u/maxG*100).toFixed(2)}%;background:#94a3b8" title="Belum diisi: ${x.u}"></div>`:''}
        </div>
        <span class="bar-num" title="Laki-laki / Perempuan / Belum diisi">${x.l}/${x.p}${x.u?'/'+x.u:''}</span>
      </div>
    `).join('') + `<div class="stack-legend"><span><i style="background:#6366f1"></i>Laki-laki</span><span><i style="background:#ec4899"></i>Perempuan</span><span><i style="background:#94a3b8"></i>Belum diisi</span></div>`
    : '<p class="empty-state">Belum ada data departemen.</p>';
  }

  const ageCounts = [
    {name:'< 20', n:0}, {name:'20-25', n:0}, {name:'26-30', n:0}, {name:'31-35', n:0},
    {name:'36-40', n:0}, {name:'41-45', n:0}, {name:'46-50', n:0}, {name:'> 50', n:0}, {name:'Belum diisi', n:0}
  ];
  emps.forEach(e=>{
    const age = calcAge(e.birthDate);
    if(age==null){ ageCounts[8].n++; return; }
    if(age < 20) ageCounts[0].n++; else if(age<=25) ageCounts[1].n++; else if(age<=30) ageCounts[2].n++;
    else if(age<=35) ageCounts[3].n++; else if(age<=40) ageCounts[4].n++; else if(age<=45) ageCounts[5].n++;
    else if(age<=50) ageCounts[6].n++; else ageCounts[7].n++;
  });
  renderBars('ageBars', ageCounts.filter(x=>x.n>0), 'Belum ada data tanggal lahir.', ['#0ea5e9','#38bdf8','#7dd3fc']);

  const religionMap = new Map();
  emps.forEach(e=>{ const k = String(e.religion||'').trim() || 'Belum diisi'; religionMap.set(k,(religionMap.get(k)||0)+1); });
  const religionCounts = [...religionMap.entries()].map(([name,n])=>({name,n})).sort((a,b)=>b.n-a.n || a.name.localeCompare(b.name,'id'));
  renderBars('religionBars', religionCounts, 'Belum ada data agama.', ['#10b981','#34d399','#6ee7b7']);

  const eduOrder = ['SD','SMP','SMA/SMK','D1','D2','D3','D4','S1','S2','S3','Lainnya','Belum diisi'];
  const eduMap = new Map();
  emps.forEach(e=>{ const k = String(e.education||'').trim() || 'Belum diisi'; eduMap.set(k,(eduMap.get(k)||0)+1); });
  const eduCounts = [...eduMap.entries()].map(([name,n])=>({name,n})).sort((a,b)=>{
    const ia = eduOrder.indexOf(a.name); const ib = eduOrder.indexOf(b.name);
    return (ia===-1?99:ia)-(ib===-1?99:ib) || b.n-a.n;
  });
  renderBars('educationBars', eduCounts, 'Belum ada data pendidikan.', ['#f59e0b','#fbbf24','#fcd34d']);

  const recent = [...emps].sort((a,b)=>String(b.joinDate).localeCompare(String(a.joinDate))).slice(0,5);
  $('#recentTable').innerHTML = recent.length ? recent.map(e=>{
    const d = data.departments.find(d=>d.name===e.department);
    return `<tr><td><div class="emp-cell">${avatarHTML(e.name)}<div><strong>${esc(e.name)}</strong><small>${esc(e.email)}</small></div></div></td><td>${esc(e.department||'-')}</td><td>${esc(e.position)}</td><td>${statusBadge(e.status)}</td><td>${fmtDate(e.joinDate)}</td></tr>`;
  }).join('') : `<tr><td colspan="5" class="empty-state"><strong>Belum ada karyawan.</strong>Klik "Tambah Karyawan" untuk memulai.</td></tr>`;

  const h = new Date().getHours();
  const greet = h<11?'Selamat pagi':h<15?'Selamat siang':h<18?'Selamat sore':'Selamat malam';
  const welcomeH2 = $('.welcome h2');
  if(welcomeH2) welcomeH2.textContent = `${greet}, Admin 👋`;
  $('#todayDate').textContent = fmtDate(todayISO());
}
function filteredEmployees(){
  let list = data.employees.filter(e=>{
    const q = state.empSearch.toLowerCase();
    const matchQ = !q || [e.name,e.nip,e.email,e.position,e.department,e.education].some(v=>String(v||'').toLowerCase().includes(q));
    const matchD = !state.empDept || e.department===state.empDept;
    const matchS = !state.empStatus || e.status===state.empStatus;
    return matchQ && matchD && matchS;
  });
  if(state.empSort==='salary') list.sort((a,b)=>(Number(b.salary)||0)-(Number(a.salary)||0));
  else if(state.empSort==='newest') list.sort((a,b)=>String(b.joinDate).localeCompare(String(a.joinDate)));
  else list.sort(compareEmployeesAZ);
  return list;
}
function renderEmployees(){
  const select = $('#empDeptFilter');
  const current = state.empDept;
  select.innerHTML = '<option value="">Semua Departemen</option>' + data.departments.map(d=>`<option value="${esc(d.name)}">${esc(d.name)}</option>`).join('');
  select.value = current;
  $('#empStatusFilter').value = state.empStatus;
  $('#empSort').value = state.empSort;

  const list = filteredEmployees();
  const pages = Math.max(1, Math.ceil(list.length/PAGE_SIZE));
  if(state.empPage > pages) state.empPage = pages;
  const start = (state.empPage-1)*PAGE_SIZE;
  const rows = list.slice(start, start+PAGE_SIZE);
  $('#empTableBody').innerHTML = rows.length ? rows.map(e=>`
    <tr>
      <td><div class="emp-cell">${avatarHTML(e.name)}<div><strong>${esc(e.name)}</strong><small>${esc(e.email)}</small></div></div></td>
      <td>${esc(e.nip)}</td><td>${esc(e.department||'-')}</td><td>${esc(e.position)}</td><td>${esc(e.education||'-')}</td>
      <td>${statusBadge(e.status)}</td><td>${rp(e.salary)}</td><td>${rpShort(monthlyAllowance(e.id))}</td>
      <td class="right"><div class="row-actions">
        <button class="action-btn" data-action="view-employee" data-id="${e.id}" title="Lihat detail"><svg class="icon"><use href="#i-eye"/></svg></button>
        <button class="action-btn" data-action="open-employee-form" data-id="${e.id}" title="Edit"><svg class="icon"><use href="#i-edit"/></svg></button>
        <button class="action-btn delete" data-action="delete-employee" data-id="${e.id}" title="Hapus"><svg class="icon"><use href="#i-trash"/></svg></button>
      </div></td>
    </tr>`).join('') : `<tr><td colspan="9" class="empty-state"><svg class="icon"><use href="#i-users"/></svg><strong>Tidak ada karyawan ditemukan</strong>Coba ubah kata kunci atau filter Anda.</td></tr>`;
  $('#empCount').textContent = list.length ? `Menampilkan ${start+1}–${Math.min(start+PAGE_SIZE,list.length)} dari ${list.length} karyawan` : 'Menampilkan 0 karyawan';
  $('#empPageInfo').textContent = `${state.empPage} / ${pages}`;
  $('#btnEmpPrev').disabled = state.empPage<=1;
  $('#btnEmpNext').disabled = state.empPage>=pages;
}
function renderDepartments(){
  const palette = [
    ['var(--primary-soft)','var(--primary)'], ['var(--info-soft)','var(--info)'],
    ['var(--warning-soft)','var(--warning)'], ['var(--success-soft)','var(--success)'],
    ['#fdf2f8','#db2777'], ['#f5f3ff','#7c3aed']
  ];
  $('#deptGrid').innerHTML = data.departments.length ? data.departments.map((d,i)=>{
    const members = data.employees.filter(e=>e.department===d.name);
    const c = palette[i%palette.length];
    return `<div class="dept-card">
      <div class="dept-head"><div class="dept-icon" style="background:${c[0]};color:${c[1]}"><svg class="icon"><use href="#i-building"/></svg></div><div><h4>${esc(d.name)}</h4><p>Kepala: ${esc(d.head||'Belum ditentukan')}</p></div></div>
      <p>${esc(d.description||'Tidak ada deskripsi departemen.')}</p>
      <div class="dept-metrics"><div class="dept-metric"><strong>${members.length}</strong><span>Karyawan</span></div><div class="dept-metric"><strong>${rpShort(members.reduce((s,e)=>s+(Number(e.salary)||0),0))}</strong><span>Total Gaji</span></div></div>
      <div class="dept-actions"><button class="btn btn-secondary btn-sm" data-action="open-department-form" data-id="${d.id}"><svg class="icon"><use href="#i-edit"/></svg> Edit</button><button class="btn btn-ghost btn-sm" data-action="delete-department" data-id="${d.id}"><svg class="icon"><use href="#i-trash"/></svg> Hapus</button></div>
    </div>`;
  }).join('') : `<div class="card empty-state"><svg class="icon"><use href="#i-building"/></svg><strong>Belum ada departemen.</strong>Tambahkan departemen baru untuk mengelola unit kerja.</div>`;
}
function renderLeaves(){
  const counts = {
    'Semua': data.leaves.length,
    'Pending': data.leaves.filter(l=>l.status==='Pending').length,
    'Disetujui': data.leaves.filter(l=>l.status==='Disetujui').length,
    'Ditolak': data.leaves.filter(l=>l.status==='Ditolak').length
  };
  $$('#leaveTabs .tab').forEach(t=>{
    t.classList.toggle('active', t.dataset.leaveFilter===state.leaveFilter);
    t.querySelector('span').textContent = counts[t.dataset.leaveFilter] || 0;
  });
  const list = data.leaves.filter(l=>state.leaveFilter==='Semua'||l.status===state.leaveFilter)
    .sort((a,b)=>String(b.start).localeCompare(String(a.start)));
  $('#leaveTableBody').innerHTML = list.length ? list.map(l=>{
    const e = data.employees.find(e=>e.id===l.employeeId);
    return `<tr>
      <td><div class="emp-cell">${avatarHTML(e?e.name:'?')}<div><strong>${esc(e?e.name:'Karyawan dihapus')}</strong><small>${esc(e?e.department:'-')}</small></div></div></td>
      <td>${esc(l.type)}</td><td>${fmtDate(l.start)} s.d. ${fmtDate(l.end)}</td>
      <td style="max-width:220px">${esc(l.reason)}</td><td>${statusBadge(l.status)}</td>
      <td class="right"><div class="row-actions">
        ${l.status==='Pending'?`<button class="action-btn approve" data-action="approve-leave" data-id="${l.id}" title="Setujui"><svg class="icon"><use href="#i-check"/></svg></button><button class="action-btn reject" data-action="reject-leave" data-id="${l.id}" title="Tolak"><svg class="icon"><use href="#i-x"/></svg></button>`:''}
        <button class="action-btn" data-action="open-leave-form" data-id="${l.id}" title="Edit"><svg class="icon"><use href="#i-edit"/></svg></button>
        <button class="action-btn delete" data-action="delete-leave" data-id="${l.id}" title="Hapus"><svg class="icon"><use href="#i-trash"/></svg></button>
      </div></td>
    </tr>`;
  }).join('') : `<tr><td colspan="6" class="empty-state"><svg class="icon"><use href="#i-calendar"/></svg><strong>Belum ada pengajuan</strong>Tambahkan pengajuan cuti baru.</td></tr>`;
  $('#leaveCount').textContent = `${list.length} pengajuan`;
}
const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const ATT_CODE_COLORS = { H:'var(--success)', A:'var(--danger)', I:'var(--info)', S:'var(--info)', W:'var(--primary)', D:'var(--warning)', C:'var(--warning)', L:'var(--primary)' };
function attEmployeeBank(e){ return e?.bank || 'BANK BCA'; }
function attFilteredEmployees(){
  return data.employees.filter(e=>!state.attBank || attEmployeeBank(e)===state.attBank)
    .sort((a,b)=>attEmployeeBank(a).localeCompare(attEmployeeBank(b)) || String(a.name).localeCompare(String(b.name)));
}
function attRecords(emps, period){
  const ids = new Set(emps.map(e=>e.id));
  const dates = new Set(period.dates);
  return data.attendance.filter(a=>ids.has(a.employeeId) && dates.has(a.date));
}
function attCodeMap(records){
  const map = new Map();
  records.forEach(a=>map.set(a.employeeId+'|'+a.date, a.code || 'H'));
  return map;
}
function attCounts(records, employeeId){
  const c = {};
  ATT_CODES.forEach(k=>c[k]=0);
  records.forEach(a=>{ if(a.employeeId===employeeId && c[a.code]!==undefined) c[a.code]++; });
  return c;
}
function attDayLabel(iso){
  const d = new Date(iso+'T00:00:00');
  return `${iso.slice(8)} ${isNaN(d)?'':DAY_NAMES[d.getDay()]}`;
}
function renderAttendance(){
  $('#attMonth').value = state.attMonth;
  const period = attPeriod(state.attMonth);
  $('#attDateLabel').textContent = `${fmtDate(period.start)} s.d. ${fmtDate(period.end)}`;
  const bankSel = $('#attBankFilter');
  const banks = [...new Set(data.employees.map(attEmployeeBank))].sort();
  bankSel.innerHTML = `<option value="">Semua Bank</option>` + banks.map(b=>`<option value="${esc(b)}" ${b===state.attBank?'selected':''}>${esc(b)}</option>`).join('');
  bankSel.value = state.attBank;
  const emps = attFilteredEmployees();
  const records = attRecords(emps, period);
  const codes = attCodeMap(records);
  const totalCounts = {};
  ATT_CODES.forEach(c=>totalCounts[c]=records.filter(a=>a.code===c).length);
  $('#attStats').innerHTML = ATT_CODES.map(c=>`<div class="mini-stat"><span class="mini-stat-dot" style="background:${ATT_CODE_COLORS[c]}"></span><div><strong>${totalCounts[c]}</strong><span>${c} · ${ATT_LABELS[c]}</span></div></div>`).join('');
  const colCount = 4 + period.dates.length + ATT_CODES.length + 2;
  let html = `<table class="table att-table"><thead><tr>
    <th>No</th><th>NIK</th><th>Nama Karyawan</th><th>Divisi</th>
    ${period.dates.map(d=>`<th class="att-day ${isWeekendISO(d)?'weekend':''}">${attDayLabel(d).replace(/(\d+) (\w+)/,'$1<span>$2</span>')}</th>`).join('')}
    ${ATT_CODES.map(c=>`<th class="att-total" style="color:${ATT_CODE_COLORS[c]}">${c}</th>`).join('')}
    <th>U. Makan</th><th>U. Transport</th></tr></thead><tbody>`;
  if(!emps.length){
    html += `<tr><td colspan="${colCount}" class="empty-state"><svg class="icon"><use href="#i-users"/></svg><strong>Belum ada karyawan.</strong>Tambahkan karyawan terlebih dahulu.</td></tr>`;
  }else{
    let no = 0;
    (state.attBank ? [state.attBank] : banks).forEach(bank=>{
      const members = emps.filter(e=>attEmployeeBank(e)===bank);
      if(!members.length) return;
      html += `<tr class="att-bank-row"><td colspan="${colCount}">${esc(bank)} (${members.length} karyawan)</td></tr>`;
      members.forEach(e=>{
        no++;
        const c = attCounts(records, e.id);
        const meal = (c.H||0) * (Number(e.mealRate)||0);
        const transport = (c.H||0) * (Number(e.transportRate)||0);
        html += `<tr><td>${no}</td><td>${esc(e.nip)}</td><td class="att-name">${esc(e.name)}</td><td>${esc(e.department||'-')}</td>
          ${period.dates.map(d=>{
            if(isWeekendISO(d)) return `<td class="att-cell weekend">-</td>`;
            const code = codes.get(e.id+'|'+d) || '';
            return `<td class="att-cell"><button class="att-code ${code?'code-'+code:''}" data-action="edit-att-cell" data-id="${e.id}" data-date="${d}" title="${code?ATT_LABELS[code]:'Isi absensi'}">${code||'·'}</button></td>`;
          }).join('')}
          ${ATT_CODES.map(k=>`<td class="att-total">${c[k]||''}</td>`).join('')}
          <td class="num-cell">${meal?new Intl.NumberFormat('id-ID').format(meal):'-'}</td>
          <td class="num-cell">${transport?new Intl.NumberFormat('id-ID').format(transport):'-'}</td></tr>`;
      });
      const bt = {}; ATT_CODES.forEach(k=>bt[k]=0);
      let bankMeal = 0, bankTransport = 0;
      members.forEach(e=>{
        const c = attCounts(records, e.id);
        ATT_CODES.forEach(k=>bt[k]+=c[k]);
        bankMeal += (c.H||0)*(Number(e.mealRate)||0);
        bankTransport += (c.H||0)*(Number(e.transportRate)||0);
      });
      html += `<tr class="att-sum-row"><td colspan="5">TOTAL ${esc(bank)}</td>
        ${period.dates.map(()=>`<td></td>`).join('')}
        ${ATT_CODES.map(k=>`<td class="att-total">${bt[k]||''}</td>`).join('')}
        <td class="num-cell">${bankMeal?new Intl.NumberFormat('id-ID').format(bankMeal):'-'}</td>
        <td class="num-cell">${bankTransport?new Intl.NumberFormat('id-ID').format(bankTransport):'-'}</td></tr>`;
    });
  }
  html += '</tbody></table>';
  $('#attTableWrap').innerHTML = html;
  $('#attCount').textContent = `${emps.length} karyawan · ${records.length} catatan · ${period.start} s.d. ${period.end}`;
  renderAttRecap(emps, records);
}
function renderAttRecap(emps, records){
  const banks = [...new Set(emps.map(attEmployeeBank))].sort();
  if(!banks.length){ $('#attRecap').innerHTML = '<p style="font-size:12px;color:var(--muted);padding:0 18px 18px">Belum ada data karyawan untuk direkap.</p>'; return; }
  let mealTotal = 0, transportTotal = 0, hTotal = 0;
  let html = `<div class="table-wrap"><table class="table att-recap-table"><thead><tr><th>Bank</th><th>Divisi</th><th>Karyawan</th><th>Hari Hadir</th><th>U. Makan</th><th>U. Transport</th></tr></thead><tbody>`;
  banks.forEach(bank=>{
    const members = emps.filter(e=>attEmployeeBank(e)===bank);
    const deps = [...new Set(members.map(e=>e.department||'-'))].sort();
    deps.forEach(dep=>{
      const group = members.filter(e=>(e.department||'-')===dep);
      const h = group.reduce((s,e)=>s+attCounts(records,e.id).H,0);
      const meal = group.reduce((s,e)=>s+attCounts(records,e.id).H*(Number(e.mealRate)||0),0);
      const transport = group.reduce((s,e)=>s+attCounts(records,e.id).H*(Number(e.transportRate)||0),0);
      hTotal += h; mealTotal += meal; transportTotal += transport;
      html += `<tr><td>${esc(bank)}</td><td>${esc(dep)}</td><td>${group.length}</td><td>${h}</td><td class="num-cell">${new Intl.NumberFormat('id-ID').format(meal)}</td><td class="num-cell">${new Intl.NumberFormat('id-ID').format(transport)}</td></tr>`;
    });
  });
  html += `<tr class="att-sum-row"><td colspan="3">GRAND TOTAL</td><td>${hTotal}</td><td class="num-cell">${new Intl.NumberFormat('id-ID').format(mealTotal)}</td><td class="num-cell">${new Intl.NumberFormat('id-ID').format(transportTotal)}</td></tr></tbody></table></div>`;
  $('#attRecap').innerHTML = html;
}
function openAttCellForm(employeeId, date){
  const e = data.employees.find(x=>x.id===employeeId);
  if(!e) return;
  const a = data.attendance.find(x=>x.employeeId===employeeId && x.date===date);
  const current = a?.code || '';
  openModal({
    title:`Absensi · ${e.name}`,
    subtitle:`${fmtDate(date)} · ${esc(e.nip)} · ${esc(e.department||'-')}`,
    body:`<div class="att-code-picker">
      ${ATT_CODES.map(c=>`<button class="att-code-option ${current===c?'selected':''}" data-action="set-att-code" data-id="${e.id}" data-date="${date}" data-code="${c}" style="--code-color:${ATT_CODE_COLORS[c]}"><strong>${c}</strong><span>${ATT_LABELS[c]}</span></button>`).join('')}
      <button class="att-code-option ${current?'':'selected'}" data-action="set-att-code" data-id="${e.id}" data-date="${date}" data-code="" style="--code-color:var(--muted)"><strong>—</strong><span>Kosong</span></button>
    </div>`,
    footer:`<button class="btn btn-secondary" data-action="close-modal">Tutup</button>`
  });
}
function setAttCode(employeeId, date, code){
  if(isWeekendISO(date)){ toast('Tanggal tersebut adalah akhir pekan.', 'warning'); return; }
  const idx = data.attendance.findIndex(a=>a.employeeId===employeeId && a.date===date);
  if(!code){
    if(idx>=0) data.attendance.splice(idx,1);
  }else if(idx>=0){
    data.attendance[idx] = { ...data.attendance[idx], code, note:data.attendance[idx].note||'' };
    delete data.attendance[idx].status; delete data.attendance[idx].checkIn; delete data.attendance[idx].checkOut;
  }else{
    data.attendance.unshift({ id:uid('a'), employeeId, date, code, note:'' });
  }
  closeModal(); saveData();
  toast(code ? `Absensi ${date} ditandai ${ATT_LABELS[code]||code}.` : 'Absensi tanggal ini dihapus.', 'success');
}
function renderSettings(){
  const s = data.settings;
  ['companyName','companyEmail','companyPhone','companyAddress'].forEach(k=>{
    const el = $('#'+k);
    if(el && document.activeElement!==el) el.value = s[k]||'';
  });
  const size = new Blob([JSON.stringify(data)]).size;
  $('#storageInfo').innerHTML = `
    <div class="storage-row"><span>Total karyawan</span><strong>${data.employees.length} orang</strong></div>
    <div class="storage-row"><span>Departemen</span><strong>${data.departments.length} unit</strong></div>
    <div class="storage-row"><span>Pengajuan cuti</span><strong>${data.leaves.length} pengajuan</strong></div>
    <div class="storage-row"><span>Catatan absensi</span><strong>${data.attendance.length} catatan</strong></div>
    <div class="storage-row"><span>Tunjangan</span><strong>${data.allowances.length} items</strong></div>
    <div class="storage-row"><span>Arsip dokumen</span><strong>${data.documents.length} file</strong></div>
    <div class="storage-row"><span>Training</span><strong>${data.trainings.length} pelatihan</strong></div>
    <div class="storage-row"><span>Riwayat &amp; evaluasi</span><strong>${data.histories.length} · ${data.evaluations.length}</strong></div>
    <div class="storage-row"><span>Ukuran data tersimpan</span><strong>${(size/1024).toFixed(1)} KB</strong></div>
    <div class="storage-row"><span>Terakhir diperbarui</span><strong>${fmtDateTime(data.updatedAt)}</strong></div>`;
}
function deptOptions(selected){
  return data.departments.map(d=>`<option value="${esc(d.name)}" ${d.name===selected?'selected':''}>${esc(d.name)}</option>`).join('');
}
function employeeOptions(selected){
  return sortEmployeesAZ(data.employees).map(e=>`<option value="${e.id}" ${e.id===selected?'selected':''}>${esc(e.name)} — ${esc(e.position)}</option>`).join('');
}

/* ---------- Form: Karyawan ---------- */
function openEmployeeForm(id){
  const e = id ? data.employees.find(x=>x.id===id) : null;
  const v = e || { nip:'', name:'', email:'', phone:'', department:data.departments[0]?.name||'', position:'', joinDate:todayISO(), status:'Aktif', salary:'', address:'', bank:'BANK BCA', mealRate:1250, transportRate:750, birthDate:'', religion:'', gender:'' };
  openModal({
    title:e?'Edit Data Karyawan':'Tambah Karyawan Baru',
    subtitle:e?'Perbarui informasi kepegawaian karyawan':'Lengkapi data karyawan di bawah ini',
    body:`<form id="employeeForm" class="form-grid">
      <input type="hidden" name="id" value="${e?e.id:''}" />
      <div class="field"><label>NIP / Nomor Induk *</label><input class="input" name="nip" value="${esc(v.nip)}" required placeholder="Contoh: EMP-013" /></div>
      <div class="field"><label>Nama Lengkap *</label><input class="input" name="name" value="${esc(v.name)}" required placeholder="Nama karyawan" /></div>
      <div class="field"><label>Email *</label><input class="input" type="email" name="email" value="${esc(v.email)}" required placeholder="nama@perusahaan.co.id" /></div>
      <div class="field"><label>Nomor Telepon</label><input class="input" name="phone" value="${esc(v.phone)}" placeholder="0812-xxxx-xxxx" /></div>
      <div class="field"><label>Departemen *</label><select class="select" name="department" required style="width:100%"><option value="">Pilih departemen</option>${deptOptions(v.department)}</select></div>
      <div class="field"><label>Jabatan / Posisi *</label><input class="input" name="position" value="${esc(v.position)}" required placeholder="Contoh: Staff Administrasi" /></div>
      <div class="field"><label>Pendidikan Akhir</label><select class="select" name="education" style="width:100%">${['SMA/SMK','D1','D2','D3','S1','S2','S3','Lainnya'].map(x=>`<option ${x===(v.education||'S1')?'selected':''}>${x}</option>`).join('')}</select></div>
      <div class="field"><label>Tanggal Lahir</label><input class="input" type="date" name="birthDate" value="${esc(v.birthDate||'')}" /></div>
      <div class="field"><label>Agama</label><select class="select" name="religion" style="width:100%"><option value="">Belum diisi</option>${['Islam','Kristen','Katolik','Hindu','Buddha','Khonghucu','Lainnya'].map(x=>`<option ${x===v.religion?'selected':''}>${x}</option>`).join('')}</select></div>
      <div class="field"><label>Jenis Kelamin</label><select class="select" name="gender" style="width:100%"><option value="">Belum diisi</option>${['Laki-laki','Perempuan'].map(x=>`<option ${x===v.gender?'selected':''}>${x}</option>`).join('')}</select></div>
      <div class="field"><label>Tanggal Bergabung *</label><input class="input" type="date" name="joinDate" value="${esc(v.joinDate)}" required /></div>
      <div class="field"><label>Status Kepegawaian</label><select class="select" name="status" style="width:100%">${['Aktif','Cuti','Tidak Aktif'].map(s=>`<option ${s===v.status?'selected':''}>${s}</option>`).join('')}</select></div>
      <div class="field"><label>Gaji Pokok (Rp)</label><input class="input" type="number" min="0" name="salary" value="${esc(v.salary)}" placeholder="0" /></div>
      <div class="field"><label>Bank Penggajian</label><input class="input" name="bank" value="${esc(attEmployeeBank(v))}" placeholder="BANK BCA" /></div>
      <div class="field"><label>U. Makan per Hari (Rp)</label><input class="input" type="number" min="0" name="mealRate" value="${esc(v.mealRate ?? 1250)}" placeholder="1250" /></div>
      <div class="field"><label>U. Transport per Hari (Rp)</label><input class="input" type="number" min="0" name="transportRate" value="${esc(v.transportRate ?? 750)}" placeholder="750" /></div>
      <div class="field"><label>Alamat</label><input class="input" name="address" value="${esc(v.address)}" placeholder="Alamat lengkap" /></div>
    </form>`,
    footer:`<button class="btn btn-secondary" data-action="close-modal">Batal</button><button type="submit" form="employeeForm" class="btn btn-primary"><svg class="icon"><use href="#i-check"/></svg> Simpan Data</button>`
  });
}
function saveEmployee(form){
  const f = new FormData(form);
  const id = f.get('id');
  const rec = {
    nip: String(f.get('nip')||'').trim(), name: String(f.get('name')||'').trim(),
    email: String(f.get('email')||'').trim(), phone: String(f.get('phone')||'').trim(),
    department: String(f.get('department')||''), position: String(f.get('position')||'').trim(),
    education: String(f.get('education')||'').trim(),
    birthDate: String(f.get('birthDate')||'').trim(),
    religion: String(f.get('religion')||'').trim(),
    gender: String(f.get('gender')||'').trim(),
    joinDate: String(f.get('joinDate')||''), status: String(f.get('status')||'Aktif'),
    salary: parseMoney(f.get('salary')), address: String(f.get('address')||'').trim(),
    bank: String(f.get('bank')||'BANK BCA').trim().toUpperCase() || 'BANK BCA',
    mealRate: parseMoney(f.get('mealRate')), transportRate: parseMoney(f.get('transportRate'))
  };
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rec.email)){ toast('Format email tidak valid.', 'error'); return; }
  if(data.employees.some(e=>e.nip.toLowerCase()===rec.nip.toLowerCase() && e.id!==id)){ toast('NIP sudah digunakan karyawan lain.', 'error'); return; }
  if(id){
    const idx = data.employees.findIndex(e=>e.id===id);
    if(idx<0) return;
    data.employees[idx] = { ...data.employees[idx], ...rec };
    toast('Data karyawan berhasil diperbarui.', 'success');
  }else{
    data.employees.unshift({ id:uid('e'), ...rec });
    toast('Karyawan baru berhasil ditambahkan.', 'success');
  }
  closeModal();
  saveData();
}
function locationHTML(loc){
  if(!loc) return '<span style="font-size:11.5px;color:var(--muted)">Lokasi belum diisi</span>';
  if(/^https?:\/\//i.test(loc)) return `<a class="doc-link" href="${esc(loc)}" target="_blank" rel="noopener"><svg class="icon"><use href="#i-link"/></svg>${esc(loc)}</a>`;
  return `<span style="display:inline-flex;align-items:center;gap:6px;max-width:100%"><span class="doc-path">${esc(loc)}</span><button class="action-btn" data-action="copy-location" data-location="${esc(loc)}" title="Salin lokasi"><svg class="icon"><use href="#i-copy"/></svg></button></span>`;
}
function entityRowActions(entity, item){
  return `<div class="detail-row-actions">
    <button class="action-btn" data-action="open-entity-form" data-entity="${entity}" data-id="${item.id}" data-from-profile="1" title="Edit"><svg class="icon"><use href="#i-edit"/></svg></button>
    <button class="action-btn delete" data-action="delete-entity" data-entity="${entity}" data-id="${item.id}" data-from-profile="1" title="Hapus"><svg class="icon"><use href="#i-trash"/></svg></button>
  </div>`;
}
function detailTabContent(tab, e){
  const id = e.id;
  if(tab==='dokumen'){
    const list = data.documents.filter(d=>d.employeeId===id).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    const pkwt = list.filter(d=>d.type==='PKWT').length, pkwtt = list.filter(d=>d.type==='PKWTT').length;
    return `<div class="detail-section-title"><h4>Arsip Dokumen <span style="font-size:11px;color:var(--muted);font-weight:500">(${pkwt} PKWT · ${pkwtt} PKWTT)</span></h4>
      <button class="btn btn-secondary btn-sm" data-action="open-entity-form" data-entity="documents" data-empid="${id}" data-from-profile="1"><svg class="icon"><use href="#i-plus"/></svg> Tambah Dokumen</button></div>
      ${list.length?`<div class="detail-list">${list.map(d=>`<div class="detail-row"><div class="detail-row-main">
        <strong><span class="badge ${d.type==='PKWT'?'info':d.type==='PKWTT'?'success':'secondary'}" style="margin-right:7px">${esc(d.type)}</span>${esc(d.name)}</strong>
        <div class="meta"><span style="font-size:11px;color:var(--muted)">${fmtDate(d.date)}</span></div>
        <p>${docFileHTML(d)}</p>${d.note?`<p>${esc(d.note)}</p>`:''}
      </div>${entityRowActions('documents',d)}</div>`).join('')}</div>`:'<p style="font-size:12px;color:var(--muted)">Belum ada dokumen. Klik "Tambah Dokumen" untuk mengarahkan lokasi file.</p>'}`;
  }
  if(tab==='tunjangan'){
    const list = data.allowances.filter(a=>a.employeeId===id).sort((a,b)=>String(b.start).localeCompare(String(a.start)));
    const total = list.filter(a=>a.status==='Aktif'&&a.period==='Bulanan').reduce((s,a)=>s+(Number(a.amount)||0),0);
    return `<div class="detail-section-title"><h4>Tunjangan <span style="font-size:11px;color:var(--muted);font-weight:500">· Total bulanan ${rp(total)}</span></h4>
      <button class="btn btn-secondary btn-sm" data-action="open-entity-form" data-entity="allowances" data-empid="${id}" data-from-profile="1"><svg class="icon"><use href="#i-plus"/></svg> Tambah Tunjangan</button></div>
      ${list.length?`<div class="detail-list">${list.map(a=>`<div class="detail-row"><div class="detail-row-main">
        <strong>${esc(a.type)} · ${rp(a.amount)}</strong><div class="meta">${statusBadge(a.status)}<span class="badge secondary">${esc(a.period)}</span><span style="font-size:11px;color:var(--muted)">Mulai ${fmtDate(a.start)}</span></div>
        ${a.note?`<p>${esc(a.note)}</p>`:''}</div>${entityRowActions('allowances',a)}</div>`).join('')}</div>`:'<p style="font-size:12px;color:var(--muted)">Belum ada tunjangan tercatat.</p>'}`;
  }
  if(tab==='training'){
    const list = data.trainings.filter(t=>t.employeeId===id).sort((a,b)=>String(b.start).localeCompare(String(a.start)));
    return `<div class="detail-section-title"><h4>Riwayat Training &amp; Sertifikasi</h4>
      <button class="btn btn-secondary btn-sm" data-action="open-entity-form" data-entity="trainings" data-empid="${id}" data-from-profile="1"><svg class="icon"><use href="#i-plus"/></svg> Tambah Training</button></div>
      ${list.length?`<div class="detail-list">${list.map(t=>`<div class="detail-row"><div class="detail-row-main">
        <strong>${esc(t.name)}</strong><p>${esc(t.provider)} · ${esc(t.category)} · ${t.hours?esc(t.hours)+' jam':'-'}</p>
        <div class="meta">${statusBadge(t.status)}<span style="font-size:11px;color:var(--muted)">${fmtDate(t.start)} – ${fmtDate(t.end)}</span></div>
        ${t.certificate?`<p>Sertifikat: ${locationHTML(t.certificate)}</p>`:''}${t.note?`<p>${esc(t.note)}</p>`:''}
      </div>${entityRowActions('trainings',t)}</div>`).join('')}</div>`:'<p style="font-size:12px;color:var(--muted)">Belum ada riwayat training.</p>'}`;
  }
  if(tab==='riwayat'){
    const list = data.histories.filter(h=>h.employeeId===id).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    return `<div class="detail-section-title"><h4>Riwayat Kepegawaian</h4>
      <button class="btn btn-secondary btn-sm" data-action="open-entity-form" data-entity="histories" data-empid="${id}" data-from-profile="1"><svg class="icon"><use href="#i-plus"/></svg> Tambah Riwayat</button></div>
      ${list.length?`<div class="timeline">${list.map(h=>`<div class="timeline-item"><div class="meta">${fmtDate(h.date)} · ${esc(h.type)}</div><strong>${esc(h.title)}</strong>${h.description?`<p>${esc(h.description)}</p>`:''}
        <div style="margin-top:5px">${entityRowActions('histories',h)}</div></div>`).join('')}</div>`:'<p style="font-size:12px;color:var(--muted)">Belum ada catatan riwayat.</p>'}`;
  }
  if(tab==='evaluasi'){
    const list = data.evaluations.filter(v=>v.employeeId===id).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    const scores = list.map(v=>Number(v.score)||0).filter(n=>n>0);
    const avg = scores.length ? Math.round(scores.reduce((a,b)=>a+b,0)/scores.length) : 0;
    return `<div class="detail-section-title"><h4>Evaluasi Kinerja <span style="font-size:11px;color:var(--muted);font-weight:500">· Rata-rata ${avg}</span></h4>
      <button class="btn btn-secondary btn-sm" data-action="open-entity-form" data-entity="evaluations" data-empid="${id}" data-from-profile="1"><svg class="icon"><use href="#i-plus"/></svg> Tambah Evaluasi</button></div>
      ${list.length?`<div class="detail-list">${list.map(v=>`<div class="detail-row"><div class="detail-row-main">
        <strong>${esc(v.period)} · ${esc(v.category)}</strong>
        <div class="meta"><div class="score-wrap"><div class="score-track"><div class="score-fill" style="width:${Math.min(100,Number(v.score)||0)}%"></div></div><span class="score-num">${esc(v.score)}</span></div>${statusBadge(v.status)}<span style="font-size:11px;color:var(--muted)">${fmtDate(v.date)}</span></div>
        <p><strong>Penilai:</strong> ${esc(v.evaluator||'-')}</p>${v.note?`<p>${esc(v.note)}</p>`:''}${v.recommendation?`<p><strong>Rekomendasi:</strong> ${esc(v.recommendation)}</p>`:''}
      </div>${entityRowActions('evaluations',v)}</div>`).join('')}</div>`:'<p style="font-size:12px;color:var(--muted)">Belum ada evaluasi.</p>'}`;
  }
  const leaves = data.leaves.filter(l=>l.employeeId===id).sort((a,b)=>String(b.start).localeCompare(String(a.start)));
  return `<div class="detail-grid">
      <div class="detail-item"><label>NIP</label><strong>${esc(e.nip)}</strong></div>
      <div class="detail-item"><label>Email</label><strong>${esc(e.email)}</strong></div>
      <div class="detail-item"><label>Telepon</label><strong>${esc(e.phone||'-')}</strong></div>
      <div class="detail-item"><label>Tanggal Bergabung</label><strong>${fmtDate(e.joinDate)}</strong></div>
      <div class="detail-item"><label>Pendidikan Akhir</label><strong>${esc(e.education||'-')}</strong></div>
      <div class="detail-item"><label>Tanggal Lahir</label><strong>${fmtDate(e.birthDate)||'-'}${window.HRMS&&window.HRMS.age(e.birthDate)!=null?' ('+window.HRMS.age(e.birthDate)+' tahun)':''}</strong></div>
      <div class="detail-item"><label>Agama</label><strong>${esc(e.religion||'-')}</strong></div>
      <div class="detail-item"><label>Jenis Kelamin</label><strong>${esc(e.gender||'-')}</strong></div>
      <div class="detail-item"><label>Gaji Pokok</label><strong>${rp(e.salary)}</strong></div>
      <div class="detail-item"><label>Bank Penggajian</label><strong>${esc(attEmployeeBank(e))}</strong></div>
      <div class="detail-item"><label>U. Makan / Hari</label><strong>${rp(e.mealRate ?? 1250)}</strong></div>
      <div class="detail-item"><label>U. Transport / Hari</label><strong>${rp(e.transportRate ?? 750)}</strong></div>
      <div class="detail-item"><label>Tunjangan Bulanan</label><strong>${rp(monthlyAllowance(id))}</strong></div>
      <div class="detail-item"><label>Alamat</label><strong>${esc(e.address||'-')}</strong></div>
      <div class="detail-item"><label>Dokumen Terarsip</label><strong>${data.documents.filter(d=>d.employeeId===id).length} file</strong></div>
    </div>
    <div style="margin-top:20px"><h4 style="font-size:13px;margin-bottom:10px">Riwayat Cuti & Izin</h4>
    ${leaves.length?`<div class="table-wrap"><table class="table"><thead><tr><th>Jenis</th><th>Periode</th><th>Alasan</th><th>Status</th></tr></thead><tbody>${leaves.map(l=>`<tr><td>${esc(l.type)}</td><td>${fmtDate(l.start)} – ${fmtDate(l.end)}</td><td>${esc(l.reason)}</td><td>${statusBadge(l.status)}</td></tr>`).join('')}</tbody></table></div>`:'<p style="font-size:12px;color:var(--muted)">Belum ada riwayat cuti.</p>'}</div>`;
}
function viewEmployee(id, tab){
  const e = data.employees.find(x=>x.id===id);
  if(!e) return;
  state.detailEmpId = id;
  state.detailTab = tab || 'profil';
  state.detailOpen = true;
  const tabs = [
    ['profil','Profil','i-users'], ['dokumen','Dokumen','i-folder'], ['tunjangan','Tunjangan','i-wallet'],
    ['training','Riwayat Training','i-graduation'], ['riwayat','Riwayat','i-list'], ['evaluasi','Evaluasi','i-award']
  ];
  const counts = {
    dokumen:data.documents.filter(d=>d.employeeId===id).length,
    tunjangan:data.allowances.filter(a=>a.employeeId===id).length,
    training:data.trainings.filter(t=>t.employeeId===id).length,
    riwayat:data.histories.filter(h=>h.employeeId===id).length,
    evaluasi:data.evaluations.filter(v=>v.employeeId===id).length
  };
  openModal({
    title:'Detail Karyawan', subtitle:'Profil lengkap dan arsip kepegawaian', size:'large',
    body:`<div class="detail-profile">${avatarHTML(e.name,'avatar-lg')}<div><h3>${esc(e.name)}</h3><p>${esc(e.position)} · ${esc(e.department||'-')}</p><div style="margin-top:8px">${statusBadge(e.status)}</div></div></div>
      <div class="detail-tabs">${tabs.map(([key,label,icon])=>`<button class="detail-tab ${state.detailTab===key?'active':''}" data-action="detail-tab" data-id="${id}" data-tab="${key}"><svg class="icon"><use href="#${icon}"/></svg>${label}${counts[key]?`<span>${counts[key]}</span>`:''}</button>`).join('')}</div>
      ${detailTabContent(state.detailTab, e)}`,
    footer:`<button class="btn btn-secondary" data-action="close-modal">Tutup</button><button class="btn btn-primary" data-action="open-employee-form" data-id="${e.id}"><svg class="icon"><use href="#i-edit"/></svg> Edit Karyawan</button>`
  });
}

/* ---------- Form: Departemen ---------- */
function openDepartmentForm(id){
  const d = id ? data.departments.find(x=>x.id===id) : null;
  const v = d || { name:'', head:'', description:'' };
  openModal({
    title:d?'Edit Departemen':'Tambah Departemen', subtitle:'Informasi unit kerja perusahaan',
    body:`<form id="departmentForm" class="form-grid">
      <input type="hidden" name="id" value="${d?d.id:''}" />
      <div class="field full"><label>Nama Departemen *</label><input class="input" name="name" value="${esc(v.name)}" required placeholder="Contoh: Teknologi" /></div>
      <div class="field full"><label>Kepala Departemen</label><input class="input" name="head" value="${esc(v.head)}" placeholder="Nama kepala departemen" /></div>
      <div class="field full"><label>Deskripsi</label><textarea class="input" name="description" rows="3" placeholder="Tugas dan tanggung jawab departemen">${esc(v.description)}</textarea></div>
    </form>`,
    footer:`<button class="btn btn-secondary" data-action="close-modal">Batal</button><button type="submit" form="departmentForm" class="btn btn-primary"><svg class="icon"><use href="#i-check"/></svg> Simpan</button>`
  });
}
function saveDepartment(form){
  const f = new FormData(form);
  const id = f.get('id');
  const rec = { name:String(f.get('name')||'').trim(), head:String(f.get('head')||'').trim(), description:String(f.get('description')||'').trim() };
  if(!rec.name){ toast('Nama departemen wajib diisi.', 'error'); return; }
  if(data.departments.some(d=>d.name.toLowerCase()===rec.name.toLowerCase() && d.id!==id)){ toast('Nama departemen sudah ada.', 'error'); return; }
  if(id){
    const old = data.departments.find(d=>d.id===id);
    const idx = data.departments.findIndex(d=>d.id===id);
    data.departments[idx] = { ...old, ...rec };
    if(old && old.name!==rec.name) data.employees.forEach(e=>{ if(e.department===old.name) e.department=rec.name; });
    toast('Departemen berhasil diperbarui.', 'success');
  }else{
    data.departments.push({ id:uid('d'), ...rec });
    toast('Departemen berhasil ditambahkan.', 'success');
  }
  closeModal(); saveData();
}

/* ---------- Form: Cuti ---------- */
function openLeaveForm(id){
  const l = id ? data.leaves.find(x=>x.id===id) : null;
  const v = l || { employeeId:data.employees[0]?.id||'', type:'Cuti Tahunan', start:todayISO(), end:todayISO(), reason:'', status:'Pending' };
  const types = ['Cuti Tahunan','Cuti Sakit','Izin Khusus','Cuti Melahirkan','Cuti Tanpa Gaji'];
  openModal({
    title:l?'Edit Pengajuan Cuti':'Tambah Pengajuan Cuti',
    body:`<form id="leaveForm" class="form-grid">
      <input type="hidden" name="id" value="${l?l.id:''}" />
      <div class="field full"><label>Karyawan *</label><select class="select" name="employeeId" required style="width:100%">${employeeOptions(v.employeeId)}</select></div>
      <div class="field"><label>Jenis Cuti</label><select class="select" name="type" style="width:100%">${types.map(t=>`<option ${t===v.type?'selected':''}>${t}</option>`).join('')}</select></div>
      <div class="field"><label>Status</label><input class="input" value="${esc(l?l.status:'Pending')}" disabled style="width:100%;background:var(--bg)" /><input type="hidden" name="status" value="${esc(l?l.status:'Pending')}" /></div>
      <div class="field"><label>Tanggal Mulai *</label><input class="input" type="date" name="start" value="${esc(v.start)}" required /></div>
      <div class="field"><label>Tanggal Selesai *</label><input class="input" type="date" name="end" value="${esc(v.end)}" required /></div>
      <div class="field full"><label>Alasan</label><textarea class="input" name="reason" rows="3" placeholder="Alasan pengajuan cuti">${esc(v.reason)}</textarea></div>
    </form>`,
    footer:`<button class="btn btn-secondary" data-action="close-modal">Batal</button><button type="submit" form="leaveForm" class="btn btn-primary"><svg class="icon"><use href="#i-check"/></svg> Simpan</button>`
  });
}
function saveLeave(form){
  const f = new FormData(form);
  const id = f.get('id');
  const rec = {
    employeeId:String(f.get('employeeId')), type:String(f.get('type')),
    status:id ? String(f.get('status')) : 'Pending',
    start:String(f.get('start')), end:String(f.get('end')), reason:String(f.get('reason')||'').trim()
  };
  if(!rec.employeeId){ toast('Pilih karyawan terlebih dahulu.', 'error'); return; }
  if(rec.end < rec.start){ toast('Tanggal selesai tidak boleh sebelum tanggal mulai.', 'error'); return; }
  if(id){
    const idx = data.leaves.findIndex(l=>l.id===id);
    data.leaves[idx] = { ...data.leaves[idx], ...rec };
    toast('Pengajuan cuti diperbarui.', 'success');
  }else{
    /* Status selalu diawali Pending; persetujuan hanya lewat workflow. */
    data.leaves.unshift({ id:uid('l'), ...rec, status:'Pending' });
    toast('Pengajuan cuti dibuat dan dikirim ke workflow persetujuan.', 'success');
  }
  closeModal(); saveData();
}

/* ---------- Entitas tambahan: Dokumen, Tunjangan, Training, Riwayat, Evaluasi ---------- */
const ENTITY_CONFIG = {
  documents:{
    label:'Dokumen', prefix:'doc', sheetName:'Dokumen', fileName:'Arsip_Dokumen',
    fields:[
      {name:'employeeId',label:'Karyawan *',type:'employee',required:true,full:true},
      {name:'type',label:'Jenis Dokumen *',type:'select',options:['PKWT','PKWTT','SK Pengangkatan','KTP','Ijazah','Dokumen Lainnya'],default:'PKWT',required:true},
      {name:'date',label:'Tanggal Dokumen',type:'date',default:todayISO()},
      {name:'name',label:'Nama / Nomor Dokumen *',required:true,placeholder:'Contoh: PKWT-2026/001'},
      {name:'file',label:'Upload File Dokumen (PDF / JPG / PNG, maks. 5 MB)',type:'file',full:true},
      {name:'note',label:'Keterangan',type:'textarea',full:true,placeholder:'Catatan tambahan (opsional)'}
    ],
    exportHeaders:['NIP','Nama Karyawan','Jenis Dokumen','Nama / Nomor','Tanggal','Nama File','Keterangan'],
    exportRow:r=>{const e=empOf(r);return {'NIP':e?e.nip:'-','Nama Karyawan':e?e.name:'-','Jenis Dokumen':r.type,'Nama / Nomor':r.name,'Tanggal':fmtDate(r.date),'Nama File':r.fileName||r.location||'-','Keterangan':r.note};}
  },
  allowances:{
    label:'Tunjangan', prefix:'al', sheetName:'Tunjangan', fileName:'Tunjangan',
    fields:[
      {name:'employeeId',label:'Karyawan *',type:'employee',required:true,full:true},
      {name:'type',label:'Jenis Tunjangan *',type:'select',options:['Tunjangan Jabatan','Tunjangan Makan','Tunjangan Transport','Tunjangan Kesehatan','Tunjangan Keluarga','Tunjangan Kinerja','Tunjangan Lembur','Tunjangan Lainnya'],required:true},
      {name:'amount',label:'Nominal (Rp) *',type:'number',required:true,placeholder:'0',min:0},
      {name:'period',label:'Periode',type:'select',options:['Bulanan','Sekali'],default:'Bulanan'},
      {name:'start',label:'Tanggal Mulai',type:'date',default:todayISO()},
      {name:'status',label:'Status',type:'select',options:['Aktif','Nonaktif'],default:'Aktif'},
      {name:'note',label:'Keterangan',type:'textarea',full:true,placeholder:'Catatan tunjangan (opsional)'}
    ],
    exportHeaders:['NIP','Nama Karyawan','Jenis Tunjangan','Nominal','Periode','Tanggal Mulai','Status','Keterangan'],
    exportRow:r=>{const e=empOf(r);return {'NIP':e?e.nip:'-','Nama Karyawan':e?e.name:'-','Jenis Tunjangan':r.type,'Nominal':Number(r.amount)||0,'Periode':r.period,'Tanggal Mulai':fmtDate(r.start),'Status':r.status,'Keterangan':r.note};}
  },
  trainings:{
    label:'Training', prefix:'tr', sheetName:'Training', fileName:'Training',
    fields:[
      {name:'employeeId',label:'Karyawan *',type:'employee',required:true,full:true},
      {name:'name',label:'Nama Training *',required:true,full:true,placeholder:'Contoh: Leadership Fundamentals'},
      {name:'provider',label:'Penyelenggara',placeholder:'Nama lembaga / vendor'},
      {name:'category',label:'Kategori',type:'select',options:['Teknis','Desain','Pemasaran','SDM','Keuangan','Manajemen','Lainnya']},
      {name:'start',label:'Tanggal Mulai',type:'date',default:todayISO()},
      {name:'end',label:'Tanggal Selesai',type:'date',default:todayISO()},
      {name:'hours',label:'Durasi (jam)',type:'number',placeholder:'0',min:0},
      {name:'status',label:'Status',type:'select',options:['Direncanakan','Berlangsung','Selesai'],default:'Selesai'},
      {name:'certificate',label:'Lokasi Sertifikat (path / URL)',full:true,placeholder:'Contoh: \\\\server\\arsip\\sertifikat\\nama.pdf'},
      {name:'note',label:'Catatan',type:'textarea',full:true,placeholder:'Catatan hasil training (opsional)'}
    ],
    exportHeaders:['NIP','Nama Karyawan','Nama Training','Penyelenggara','Kategori','Tanggal Mulai','Tanggal Selesai','Durasi (jam)','Status','Lokasi Sertifikat','Catatan'],
    exportRow:r=>{const e=empOf(r);return {'NIP':e?e.nip:'-','Nama Karyawan':e?e.name:'-','Nama Training':r.name,'Penyelenggara':r.provider,'Kategori':r.category,'Tanggal Mulai':fmtDate(r.start),'Tanggal Selesai':fmtDate(r.end),'Durasi (jam)':Number(r.hours)||0,'Status':r.status,'Lokasi Sertifikat':r.certificate,'Catatan':r.note};}
  },
  histories:{
    label:'Riwayat', prefix:'h', sheetName:'Riwayat', fileName:'Riwayat_Kepemimpinan',
    fields:[
      {name:'employeeId',label:'Karyawan *',type:'employee',required:true,full:true},
      {name:'date',label:'Tanggal Kejadian',type:'date',default:todayISO()},
      {name:'type',label:'Jenis Riwayat',type:'select',options:['Jabatan','Departemen','Status','Gaji','Promosi','Lainnya']},
      {name:'title',label:'Judul / Peristiwa *',required:true,full:true,placeholder:'Contoh: Promosi menjadi Supervisor'},
      {name:'description',label:'Keterangan',type:'textarea',full:true,placeholder:'Detail perubahan atau peristiwa'}
    ],
    exportHeaders:['NIP','Nama Karyawan','Tanggal','Jenis','Judul / Peristiwa','Keterangan'],
    exportRow:r=>{const e=empOf(r);return {'NIP':e?e.nip:'-','Nama Karyawan':e?e.name:'-','Tanggal':fmtDate(r.date),'Jenis':r.type,'Judul / Peristiwa':r.title,'Keterangan':r.description};}
  },
  evaluations:{
    label:'Evaluasi', prefix:'ev', sheetName:'Evaluasi', fileName:'Evaluasi_Karyawan',
    fields:[
      {name:'employeeId',label:'Karyawan *',type:'employee',required:true,full:true},
      {name:'period',label:'Periode Penilaian *',required:true,placeholder:'Contoh: 2026-Q4'},
      {name:'date',label:'Tanggal Evaluasi',type:'date',default:todayISO()},
      {name:'evaluator',label:'Nama Penilai',placeholder:'Atasan / HRD'},
      {name:'score',label:'Skor (0–100) *',type:'number',required:true,min:0,max:100,placeholder:'0'},
      {name:'category',label:'Kategori Penilaian',type:'select',options:['Kinerja','Kedisiplinan','Kerja Tim','Inisiatif','Kepemimpinan','Kreativitas','Lainnya']},
      {name:'status',label:'Status',type:'select',options:['Draft','Selesai'],default:'Selesai'},
      {name:'note',label:'Catatan Evaluasi',type:'textarea',full:true,placeholder:'Penilaian dan pencapaian karyawan'},
      {name:'recommendation',label:'Rekomendasi Pengembangan',type:'textarea',full:true,placeholder:'Saran tindak lanjut / pengembangan'}
    ],
    exportHeaders:['NIP','Nama Karyawan','Periode','Tanggal','Penilai','Skor','Kategori','Status','Catatan','Rekomendasi'],
    exportRow:r=>{const e=empOf(r);return {'NIP':e?e.nip:'-','Nama Karyawan':e?e.name:'-','Periode':r.period,'Tanggal':fmtDate(r.date),'Penilai':r.evaluator,'Skor':Number(r.score)||0,'Kategori':r.category,'Status':r.status,'Catatan':r.note,'Rekomendasi':r.recommendation};}
  }
};
function empOf(rec){
  return data.employees.find(e=>e.id===rec.employeeId);
}
function openEntityForm(entity, id, empId){
  const cfg = ENTITY_CONFIG[entity];
  if(!cfg) return;
  const rec = id ? data[entity].find(x=>x.id===id) : null;
  const vals = {};
  cfg.fields.forEach(f=>{ vals[f.name] = f.type==='file' ? (rec?(rec.fileName||''):'') : (rec ? (rec[f.name]??'') : (empId && f.name==='employeeId' ? empId : (f.default??''))); });
  const fieldsHTML = cfg.fields.map(f=>{
    const full = f.full?'full':'';
    const req = f.required?'required':'';
    const min = f.min!==undefined?`min="${f.min}"`:'';
    const max = f.max!==undefined?`max="${f.max}"`:'';
    const ph = f.placeholder?`placeholder="${esc(f.placeholder)}"`:'';
    let input;
    if(f.type==='select') input = `<select class="select" name="${f.name}" ${req} style="width:100%">${f.options.map(o=>`<option ${o===String(vals[f.name])?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
    else if(f.type==='employee') input = `<select class="select" name="${f.name}" ${req} style="width:100%"><option value="">Pilih karyawan</option>${employeeOptions(String(vals[f.name]))}</select>`;
    else if(f.type==='textarea') input = `<textarea class="input" name="${f.name}" rows="3" ${ph}>${esc(vals[f.name])}</textarea>`;
    else if(f.type==='file') input = `<div class="file-drop"><div class="file-drop-icon"><svg class="icon"><use href="#i-upload-file"/></svg></div><div class="file-drop-text"><strong>${f.label}</strong><span>${vals[f.name]?`File saat ini: ${esc(vals[f.name])} · pilih file lain untuk mengganti`:'Belum ada file dipilih'}</span></div><input type="file" name="${f.name}" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" /></div>`;
    else input = `<input class="input" type="${f.type||'text'}" name="${f.name}" value="${esc(vals[f.name])}" ${req} ${min} ${max} ${ph} />`;
    return `<div class="field ${full}"><label>${f.label}</label>${input}</div>`;
  }).join('');
  openModal({
    title:`${rec?'Edit':'Tambah'} ${cfg.label}`, subtitle:`Form data ${cfg.label.toLowerCase()} karyawan`,
    body:`<form id="entityForm" data-entity="${entity}" class="form-grid"><input type="hidden" name="id" value="${rec?rec.id:''}" />${fieldsHTML}</form>`,
    footer:`<button class="btn btn-secondary" data-action="close-modal">Batal</button><button type="submit" form="entityForm" class="btn btn-primary"><svg class="icon"><use href="#i-check"/></svg> Simpan</button>`
  });
}
async function saveEntity(form){
  const fromProfile = state.detailOpen;
  const entity = form.getAttribute('data-entity');
  const cfg = ENTITY_CONFIG[entity];
  if(!cfg) return;
  const fd = new FormData(form);
  const id = String(fd.get('id')||'');
  const rec = {};
  cfg.fields.forEach(f=>{
    let v = String(fd.get(f.name)||'').trim();
    if(f.type==='number') v = v===''?0:Number(v);
    rec[f.name] = v;
  });
  const missing = cfg.fields.find(f=>f.required && !rec[f.name]);
  if(missing){ toast(`${missing.label.replace(' *','')} wajib diisi.`, 'error'); return; }
  if(entity==='evaluations' && (rec.score<0 || rec.score>100)){ toast('Skor evaluasi harus antara 0–100.', 'error'); return; }
  if(entity==='trainings' && rec.end && rec.start && rec.end < rec.start){ toast('Tanggal selesai tidak boleh sebelum tanggal mulai.', 'error'); return; }
  const existing = id ? data[entity].find(x=>x.id===id) : null;
  if(entity==='documents'){
    const file = form.querySelector('input[name="file"]')?.files?.[0];
    if(!existing && !file){ toast('File dokumen wajib diunggah.', 'error'); return; }
    if(file){
      if(file.size > 5*1024*1024){ toast('Ukuran file maksimal 5 MB.', 'error'); return; }
      const fileId = existing?.fileId || uid('f');
      try{ await FileStore.save(fileId, file); }
      catch(err){ console.error(err); toast('Gagal menyimpan file dokumen.', 'error'); return; }
      rec.fileId = fileId;
      rec.fileName = file.name;
      rec.fileType = file.type;
      rec.fileSize = file.size;
      rec.location = file.name;
      rec.uploadedAt = new Date().toISOString();
    }
  }
  if(id){
    const idx = data[entity].findIndex(x=>x.id===id);
    if(idx<0) return;
    data[entity][idx] = { ...data[entity][idx], ...rec };
    toast(`${cfg.label} berhasil diperbarui.`, 'success');
  }else{
    data[entity].unshift({ id:uid(cfg.prefix), ...rec });
    toast(`${cfg.label} berhasil ditambahkan.`, 'success');
  }
  closeModal();
  saveData();
  if(fromProfile && state.detailEmpId && state.detailTab!=='profil') viewEmployee(state.detailEmpId, state.detailTab);
}
function deleteEntity(entity, id){
  const fromProfile = state.detailOpen;
  const cfg = ENTITY_CONFIG[entity];
  if(!cfg) return;
  confirmDialog(`Hapus ${cfg.label}`, `Yakin ingin menghapus data ${cfg.label.toLowerCase()} ini?${entity==='documents'?' File yang diunggah juga akan dihapus.':''}`, async ()=>{
    if(entity==='documents'){
      const doc = data.documents.find(x=>x.id===id);
      if(doc?.fileId){ try{ await FileStore.delete(doc.fileId); }catch(err){ console.warn(err); } }
    }
    data[entity] = data[entity].filter(x=>x.id!==id);
    saveData(); toast(`${cfg.label} dihapus.`, 'success');
    if(fromProfile && state.detailEmpId && state.detailTab!=='profil') viewEmployee(state.detailEmpId, state.detailTab);
  }, true);
}
function exportEntity(entity){
  const cfg = ENTITY_CONFIG[entity];
  if(!cfg) return;
  downloadExcel([{name:cfg.sheetName,headers:cfg.exportHeaders,rows:data[entity].map(r=>cfg.exportRow(r))}], `${cfg.fileName}_${todayISO()}.xlsx`);
}
function filteredEntity(entity, q, extra){
  return data[entity].filter(r=>{
    const e = empOf(r);
    const hay = [e?e.name:'', e?e.nip:'', e?e.department:'', r.name||'', r.type||'', r.title||'', r.period||'', r.provider||'', r.category||''].join(' ').toLowerCase();
    return (!q || hay.includes(q.toLowerCase())) && (!extra || extra(r));
  }).sort((a,b)=>String(b.date||b.start||'').localeCompare(String(a.date||a.start||'')));
}
function emptyRow(entity, cols){
  return `<tr><td colspan="${cols}" class="empty-state"><svg class="icon"><use href="#i-folder"/></svg><strong>Belum ada data ${ENTITY_CONFIG[entity].label.toLowerCase()}</strong>Tambahkan data baru untuk memulai.</td></tr>`;
}
function entityActions(entity, item){
  return `<div class="row-actions"><button class="action-btn" data-action="open-entity-form" data-entity="${entity}" data-id="${item.id}" title="Edit"><svg class="icon"><use href="#i-edit"/></svg></button><button class="action-btn delete" data-action="delete-entity" data-entity="${entity}" data-id="${item.id}" title="Hapus"><svg class="icon"><use href="#i-trash"/></svg></button></div>`;
}
function renderAllowances(){
  const sel = $('#allowanceStatusFilter'); sel.value = state.allowanceStatus;
  const list = filteredEntity('allowances', state.allowanceSearch, r=>!state.allowanceStatus||r.status===state.allowanceStatus);
  const active = list.filter(a=>a.status==='Aktif');
  const monthly = active.filter(a=>a.period==='Bulanan').reduce((s,a)=>s+(Number(a.amount)||0),0);
  $('#allowanceStats').innerHTML = `
    <div class="mini-stat"><span class="mini-stat-dot" style="background:var(--primary)"></span><div><strong>${rpShort(monthly)}</strong><span>Total tunjangan / bulan</span></div></div>
    <div class="mini-stat"><span class="mini-stat-dot" style="background:var(--success)"></span><div><strong>${data.allowances.filter(a=>a.status==='Aktif').length}</strong><span>Tunjangan aktif</span></div></div>
    <div class="mini-stat"><span class="mini-stat-dot" style="background:var(--info)"></span><div><strong>${data.employees.filter(e=>monthlyAllowance(e.id)>0).length}</strong><span>Karyawan menerima</span></div></div>
    <div class="mini-stat"><span class="mini-stat-dot" style="background:var(--warning)"></span><div><strong>${rpShort(active.filter(a=>a.period==='Sekali').reduce((s,a)=>s+(Number(a.amount)||0),0))}</strong><span>Tunjangan sekali bayar</span></div></div>`;
  $('#allowanceTableBody').innerHTML = list.length ? list.map(a=>{
    const e = empOf(a);
    return `<tr><td><div class="emp-cell">${avatarHTML(e?e.name:'?')}<div><strong>${esc(e?e.name:'Karyawan dihapus')}</strong><small>${esc(e?e.department:'-')}</small></div></div></td>
      <td>${esc(a.type)}</td><td>${rp(a.amount)}</td><td><span class="badge secondary">${esc(a.period)}</span></td><td>${fmtDate(a.start)}</td><td>${statusBadge(a.status)}</td><td class="right">${entityActions('allowances',a)}</td></tr>`;
  }).join('') : emptyRow('allowances',7);
  $('#allowanceCount').textContent = `${list.length} tunjangan`;
}
function renderDocuments(){
  const empSel = $('#docEmployeeFilter');
  const cur = state.docEmployee;
  empSel.innerHTML = '<option value="">Semua Karyawan</option>' + sortEmployeesAZ(data.employees).map(e=>`<option value="${e.id}">${esc(e.name)}</option>`).join('');
  empSel.value = cur;
  $('#docTypeFilter').value = state.docType;
  const list = filteredEntity('documents', state.docSearch, d=>(!state.docEmployee||d.employeeId===state.docEmployee)&&(!state.docType||d.type===state.docType));
  $('#docTableBody').innerHTML = list.length ? list.map(d=>{
    const e = empOf(d);
    return `<tr><td><div class="emp-cell">${avatarHTML(e?e.name:'?')}<div><strong>${esc(e?e.name:'Karyawan dihapus')}</strong><small>${esc(e?e.nip:'-')}</small></div></div></td>
      <td><span class="badge ${d.type==='PKWT'?'info':d.type==='PKWTT'?'success':'secondary'}">${esc(d.type)}</span></td><td>${esc(d.name)}</td>
      <td><div style="max-width:260px">${docFileHTML(d)}</div></td><td>${fmtDate(d.date)}</td><td class="right">${entityActions('documents',d)}</td></tr>`;
  }).join('') : emptyRow('documents',6);
  $('#docCount').textContent = `${list.length} dokumen · ${data.documents.filter(d=>d.type==='PKWT').length} PKWT · ${data.documents.filter(d=>d.type==='PKWTT').length} PKWTT`;
}
function renderTrainings(){
  $('#trainingStatusFilter').value = state.trainingStatus;
  const list = filteredEntity('trainings', state.trainingSearch, t=>!state.trainingStatus||t.status===state.trainingStatus);
  $('#trainingTableBody').innerHTML = list.length ? list.map(t=>{
    const e = empOf(t);
    return `<tr><td><div class="emp-cell">${avatarHTML(e?e.name:'?')}<div><strong>${esc(e?e.name:'Karyawan dihapus')}</strong><small>${esc(t.category||'-')}</small></div></div></td>
      <td>${esc(t.name)}</td><td>${esc(t.provider||'-')}</td><td>${fmtDate(t.start)} – ${fmtDate(t.end)}</td><td>${t.hours?esc(t.hours)+' jam':'-'}</td><td>${statusBadge(t.status)}</td><td class="right">${entityActions('trainings',t)}</td></tr>`;
  }).join('') : emptyRow('trainings',7);
  $('#trainingCount').textContent = `${list.length} training · ${data.trainings.filter(t=>t.status==='Selesai').length} selesai`;
}
function renderHistories(){
  $('#historyTypeFilter').value = state.historyType;
  const list = filteredEntity('histories', state.historySearch, h=>!state.historyType||h.type===state.historyType);
  $('#historyTableBody').innerHTML = list.length ? list.map(h=>{
    const e = empOf(h);
    return `<tr><td><div class="emp-cell">${avatarHTML(e?e.name:'?')}<div><strong>${esc(e?e.name:'Karyawan dihapus')}</strong><small>${esc(e?e.nip:'-')}</small></div></div></td>
      <td>${fmtDate(h.date)}</td><td><span class="badge info">${esc(h.type)}</span></td><td>${esc(h.title)}</td><td style="max-width:240px">${esc(h.description||'-')}</td><td class="right">${entityActions('histories',h)}</td></tr>`;
  }).join('') : emptyRow('histories',6);
  $('#historyCount').textContent = `${list.length} riwayat`;
}
function renderEvaluations(){
  $('#evalStatusFilter').value = state.evalStatus;
  const list = filteredEntity('evaluations', state.evalSearch, v=>!state.evalStatus||v.status===state.evalStatus);
  const scores = data.evaluations.map(v=>Number(v.score)||0).filter(n=>n>0);
  const avg = scores.length ? Math.round(scores.reduce((a,b)=>a+b,0)/scores.length) : 0;
  const best = [...data.evaluations].sort((a,b)=>(Number(b.score)||0)-(Number(a.score)||0))[0];
  const bestEmp = best?empOf(best):null;
  $('#evalStats').innerHTML = `
    <div class="mini-stat"><span class="mini-stat-dot" style="background:var(--primary)"></span><div><strong>${avg}</strong><span>Rata-rata skor</span></div></div>
    <div class="mini-stat"><span class="mini-stat-dot" style="background:var(--success)"></span><div><strong>${data.evaluations.filter(v=>v.status==='Selesai').length}</strong><span>Evaluasi selesai</span></div></div>
    <div class="mini-stat"><span class="mini-stat-dot" style="background:var(--warning)"></span><div><strong>${data.evaluations.filter(v=>v.status==='Draft').length}</strong><span>Masih draft</span></div></div>
    <div class="mini-stat"><span class="mini-stat-dot" style="background:var(--info)"></span><div><strong style="font-size:13px">${bestEmp?esc(bestEmp.name):'-'}</strong><span>Skor tertinggi (${best?esc(best.score):'-'})</span></div></div>`;
  $('#evalTableBody').innerHTML = list.length ? list.map(v=>{
    const e = empOf(v);
    return `<tr><td><div class="emp-cell">${avatarHTML(e?e.name:'?')}<div><strong>${esc(e?e.name:'Karyawan dihapus')}</strong><small>${esc(e?e.nip:'-')}</small></div></div></td>
      <td>${esc(v.period)}<br><span style="font-size:10.5px;color:var(--muted)">${fmtDate(v.date)}</span></td><td>${esc(v.evaluator||'-')}</td>
      <td><div class="score-wrap"><div class="score-track"><div class="score-fill" style="width:${Math.min(100,Number(v.score)||0)}%"></div></div><span class="score-num">${esc(v.score)}</span></div></td>
      <td>${esc(v.category||'-')}</td><td>${statusBadge(v.status)}</td><td class="right">${entityActions('evaluations',v)}</td></tr>`;
  }).join('') : emptyRow('evaluations',7);
  $('#evalCount').textContent = `${list.length} evaluasi`;
}

/* ---------- Excel / CSV ---------- */
const EMP_FIELDS = [
  { key:'nip', header:'NIP', aliases:['nip','no induk','nomor induk','nomor induk pegawai','employee id','id karyawan'] },
  { key:'name', header:'Nama Lengkap', aliases:['nama','nama lengkap','nama karyawan','name','nama pegawai'] },
  { key:'email', header:'Email', aliases:['email','e-mail','alamat email'] },
  { key:'phone', header:'Telepon', aliases:['telepon','telp','no telepon','nomor telepon','hp','no hp','phone'] },
  { key:'department', header:'Departemen', aliases:['departemen','department','dept','divisi','unit'] },
  { key:'position', header:'Jabatan', aliases:['jabatan','posisi','position','jabatan/posisi'] },
  { key:'education', header:'Pendidikan Akhir', aliases:['pendidikan','pendidikan akhir','pendidikan terakhir','education','jenjang pendidikan'] },
  { key:'birthDate', header:'Tanggal Lahir', aliases:['tanggal lahir','tgl lahir','birth date','birthdate','dob'] },
  { key:'religion', header:'Agama', aliases:['agama','religion'] },
  { key:'gender', header:'Jenis Kelamin', aliases:['jenis kelamin','gender','kelamin'] },
  { key:'joinDate', header:'Tanggal Bergabung', aliases:['tanggal bergabung','tgl bergabung','tanggal masuk','join date','hire date','tanggal mulai'] },
  { key:'status', header:'Status', aliases:['status','status karyawan','status kepegawaian'] },
  { key:'salary', header:'Gaji Pokok', aliases:['gaji pokok','gaji','salary','basic salary','upah'] },
  { key:'bank', header:'Bank', aliases:['bank','bank penggajian','bank payroll'] },
  { key:'mealRate', header:'U. Makan per Hari', aliases:['u makan per hari','u. makan','uang makan','meal rate'] },
  { key:'transportRate', header:'U. Transport per Hari', aliases:['u transport per hari','u. transport','uang transport','transport rate'] },
  { key:'address', header:'Alamat', aliases:['alamat','address'] }
];
function isValidISODate(s){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y,m,d] = s.split('-').map(Number);
  const dt = new Date(y, m-1, d);
  return dt.getFullYear()===y && dt.getMonth()===m-1 && dt.getDate()===d;
}
function findEmployeeByAtt(nip, name, department){
  const key = String(nip||'').trim().toLowerCase();
  if(key){
    const exact = data.employees.find(e=>String(e.nip||'').toLowerCase()===key);
    if(exact) return exact;
  }
  const nm = String(name||'').trim().toLowerCase();
  if(nm){
    const byName = data.employees.filter(e=>String(e.name||'').toLowerCase()===nm);
    if(byName.length===1) return byName[0];
    if(byName.length>1 && department){
      const dep = String(department).trim().toLowerCase();
      const inDep = byName.find(e=>String(e.department||'').toLowerCase()===dep);
      if(inDep) return inDep;
    }
  }
  return null;
}
function rowsForExport(list){
  return list.map(e=>({
    'NIP':e.nip, 'Nama Lengkap':e.name, 'Email':e.email, 'Telepon':e.phone,
    'Departemen':e.department, 'Jabatan':e.position, 'Pendidikan Akhir':e.education||'-',
    'Tanggal Lahir':fmtDate(e.birthDate)||'-', 'Agama':e.religion||'-', 'Jenis Kelamin':e.gender||'-',
    'Tanggal Bergabung':fmtDate(e.joinDate),
    'Status':e.status, 'Gaji Pokok':Number(e.salary)||0, 'Bank':attEmployeeBank(e),
    'U. Makan per Hari':e.mealRate ?? 1250, 'U. Transport per Hari':e.transportRate ?? 750, 'Alamat':e.address
  }));
}
function buildWorkbook(sheets){
  const wb = XLSX.utils.book_new();
  sheets.forEach(sh=>{
    const ws = XLSX.utils.aoa_to_sheet([...(sh.preRows||[]), sh.headers, ...sh.rows.map(r=>sh.headers.map(h=>r[h] ?? ''))]);
    ws['!cols'] = sh.headers.map(h=>({wch: Math.max(12, Math.min(38, h.length+6, ...sh.rows.slice(0,50).map(r=>String(r[h]??'').length+3)))}));
    XLSX.utils.book_append_sheet(wb, ws, sh.name.slice(0,31));
  });
  return wb;
}
function downloadExcel(sheets, filename){
  if(!window.XLSX){
    const first = sheets[0];
    downloadCSV(filename.replace('.xlsx','.csv'), first.headers, first.rows, first.preRows);
    toast('Library Excel tidak tersedia, file diekspor sebagai CSV.', 'warning');
    return;
  }
  XLSX.writeFile(buildWorkbook(sheets), filename);
  toast(`File ${filename} berhasil diunduh.`, 'success');
}
function downloadCSV(filename, headers, rows, preRows){
  const escCsv = v => { const s = String(v ?? ''); return /[",\r\n]/.test(s) ? '"'+s.replace(/"/g,'""')+'"' : s; };
  const text = '\uFEFF' + [...(preRows||[]), headers, ...rows.map(r=>headers.map(h=>r[h]??''))].map(r=>r.map(escCsv).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url; a.download = filename.replace('.xlsx','.csv'); a.click();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
}
function exportEmployees(){
  downloadExcel([{name:'Karyawan',headers:EMP_FIELDS.map(f=>f.header),rows:rowsForExport(sortEmployeesAZ(data.employees))}], `Karyawan_${todayISO()}.xlsx`);
}
function exportLeaves(){
  const headers = ['NIP','Nama Karyawan','Jenis Cuti','Tanggal Mulai','Tanggal Selesai','Alasan','Status'];
  const rows = data.leaves.map(l=>{
    const e = data.employees.find(e=>e.id===l.employeeId);
    return {'NIP':e?e.nip:'-','Nama Karyawan':e?e.name:'-','Jenis Cuti':l.type,'Tanggal Mulai':fmtDate(l.start),'Tanggal Selesai':fmtDate(l.end),'Alasan':l.reason,'Status':l.status};
  });
  downloadExcel([{name:'Cuti & Izin',headers,rows}], `Cuti_Izin_${todayISO()}.xlsx`);
}
function attMatrixHeaders(period){
  return ['No','NIK','Nama Karyawan','Divisi',...period.dates.map(attDayLabel),...ATT_CODES,'U. Makan','U. Transport'];
}
function attMatrixPreRows(period){
  return [
    [`${data.settings.companyName||'HRM Pro'}\nLAPORAN ABSENSI & KEHADIRAN KARYAWAN`],
    [`Periode: ${period.start} s/d ${period.end}   |   Tanggal Cetak: ${fmtDateTime(new Date().toISOString())} WIB`]
  ];
}
function attMatrixRows(emps, period, records){
  const map = attCodeMap(records);
  const rows = [];
  const banks = [...new Set(emps.map(attEmployeeBank))].sort();
  const num = n => Number(n||0).toLocaleString('id-ID');
  let no = 0;
  banks.forEach(bank=>{
    const members = emps.filter(e=>attEmployeeBank(e)===bank);
    if(!members.length) return;
    rows.push({'No':`${bank} (${members.length} karyawan)`});
    members.forEach(e=>{
      no++;
      const c = attCounts(records, e.id);
      const row = {'No':no,'NIK':e.nip,'Nama Karyawan':e.name,'Divisi':e.department||'-'};
      period.dates.forEach(d=>{ row[attDayLabel(d)] = isWeekendISO(d) ? '-' : (map.get(e.id+'|'+d) || ''); });
      ATT_CODES.forEach(k=>row[k] = c[k] || 0);
      row['U. Makan'] = (c.H||0)*(Number(e.mealRate)||0);
      row['U. Transport'] = (c.H||0)*(Number(e.transportRate)||0);
      rows.push(row);
    });
    const bt = {}; ATT_CODES.forEach(k=>bt[k]=0);
    let meal = 0, transport = 0;
    members.forEach(e=>{
      const c = attCounts(records, e.id);
      ATT_CODES.forEach(k=>bt[k]+=c[k]);
      meal += (c.H||0)*(Number(e.mealRate)||0);
      transport += (c.H||0)*(Number(e.transportRate)||0);
    });
    const total = {'No':`TOTAL ${bank}`,'NIK':'','Nama Karyawan':'','Divisi':''};
    period.dates.forEach(d=>total[attDayLabel(d)] = '');
    ATT_CODES.forEach(k=>total[k] = bt[k]);
    total['U. Makan'] = meal; total['U. Transport'] = transport;
    rows.push(total);
  });
  const grand = {'No':'GRAND TOTAL','NIK':'','Nama Karyawan':'','Divisi':''};
  period.dates.forEach(d=>grand[attDayLabel(d)] = '');
  ATT_CODES.forEach(k=>grand[k] = records.filter(a=>a.code===k).length);
  grand['U. Makan'] = emps.reduce((s,e)=>s+attCounts(records,e.id).H*(Number(e.mealRate)||0),0);
  grand['U. Transport'] = emps.reduce((s,e)=>s+attCounts(records,e.id).H*(Number(e.transportRate)||0),0);
  rows.push(grand);
  return rows.map(r=>({...r,'U. Makan':typeof r['U. Makan']==='number'?num(r['U. Makan']):r['U. Makan'],'U. Transport':typeof r['U. Transport']==='number'?num(r['U. Transport']):r['U. Transport']}));
}
function attAllowanceRecapRows(emps, records){
  const banks = [...new Set(emps.map(attEmployeeBank))].sort();
  const rows = [];
  banks.forEach(bank=>{
    const members = emps.filter(e=>attEmployeeBank(e)===bank);
    [...new Set(members.map(e=>e.department||'-'))].sort().forEach(dep=>{
      const group = members.filter(e=>(e.department||'-')===dep);
      const h = group.reduce((s,e)=>s+attCounts(records,e.id).H,0);
      rows.push({'No':rows.length+1,'Bank':bank,'Divisi':dep,'Karyawan':group.length,'Hari Hadir':h,
        'U. Makan':group.reduce((s,e)=>s+attCounts(records,e.id).H*(Number(e.mealRate)||0),0),
        'U. Transport':group.reduce((s,e)=>s+attCounts(records,e.id).H*(Number(e.transportRate)||0),0)});
    });
  });
  return rows;
}
function exportAttendance(){
  const period = attPeriod(state.attMonth);
  const emps = attFilteredEmployees();
  const records = attRecords(emps, period);
  downloadExcel([
    { name:'Laporan Absensi', headers:attMatrixHeaders(period), preRows:attMatrixPreRows(period), rows:attMatrixRows(emps,period,records) },
    { name:'Rekap Tunjangan', headers:['No','Bank','Divisi','Karyawan','Hari Hadir','U. Makan','U. Transport'], rows:attAllowanceRecapRows(emps,records) }
  ], `laporan_absensi_${period.end}.xlsx`);
}
function workbookSheets(){
  return [
    { name:'Karyawan', headers:EMP_FIELDS.map(f=>f.header), rows:rowsForExport(sortEmployeesAZ(data.employees)) },
    { name:'Departemen', headers:['Nama Departemen','Kepala','Deskripsi','Jumlah Karyawan'], rows:data.departments.map(d=>({'Nama Departemen':d.name,'Kepala':d.head,'Deskripsi':d.description,'Jumlah Karyawan':data.employees.filter(e=>e.department===d.name).length})) },
    { name:'Cuti & Izin', headers:['NIP','Nama Karyawan','Jenis Cuti','Tanggal Mulai','Tanggal Selesai','Alasan','Status'], rows:data.leaves.map(l=>{const e=data.employees.find(e=>e.id===l.employeeId);return {'NIP':e?e.nip:'-','Nama Karyawan':e?e.name:'-','Jenis Cuti':l.type,'Tanggal Mulai':fmtDate(l.start),'Tanggal Selesai':fmtDate(l.end),'Alasan':l.reason,'Status':l.status};}) },
    (()=>{ const p=attPeriod(state.attMonth); const recs=data.attendance.filter(a=>p.dates.includes(a.date)); return { name:'Laporan Absensi', headers:attMatrixHeaders(p), preRows:attMatrixPreRows(p), rows:attMatrixRows(data.employees,p,recs) }; })(),
    (()=>{ const p=attPeriod(state.attMonth); const recs=data.attendance.filter(a=>p.dates.includes(a.date)); return { name:'Rekap Tunjangan', headers:['No','Bank','Divisi','Karyawan','Hari Hadir','U. Makan','U. Transport'], rows:attAllowanceRecapRows(data.employees,recs) }; })(),
    ...['allowances','documents','trainings','histories','evaluations'].map(key=>({
      name:ENTITY_CONFIG[key].sheetName, headers:ENTITY_CONFIG[key].exportHeaders,
      rows:data[key].map(r=>ENTITY_CONFIG[key].exportRow(r))
    })),
    { name:'Ringkasan', headers:['Keterangan','Nilai'], rows:[
      {'Keterangan':'Nama Perusahaan','Nilai':data.settings.companyName},
      {'Keterangan':'Total Karyawan','Nilai':data.employees.length},
      {'Keterangan':'Karyawan Aktif','Nilai':data.employees.filter(e=>e.status==='Aktif').length},
      {'Keterangan':'Total Departemen','Nilai':data.departments.length},
      {'Keterangan':'Total Gaji Pokok per Bulan','Nilai':data.employees.reduce((s,e)=>s+(Number(e.salary)||0),0)},
      {'Keterangan':'Total Tunjangan per Bulan','Nilai':data.allowances.filter(a=>a.status==='Aktif'&&a.period==='Bulanan').reduce((s,a)=>s+(Number(a.amount)||0),0)},
      {'Keterangan':'Dokumen Terarsip','Nilai':data.documents.length},
      {'Keterangan':'Total Training','Nilai':data.trainings.length},
      {'Keterangan':'Total Evaluasi','Nilai':data.evaluations.length},
      {'Keterangan':'Sumber Data Karyawan','Nilai':loadSources()[EMP_SOURCE_ID]?.fileName || 'Data manual / demo'},
      {'Keterangan':'Sumber Data Absensi','Nilai':loadSources()[ATT_SOURCE_ID]?.fileName || 'Data manual / demo'},
      {'Keterangan':'Sumber Absensi Terakhir','Nilai':loadSources()[ATT_SOURCE_ID]?.importedAt ? fmtDateTime(loadSources()[ATT_SOURCE_ID].importedAt) : '-'},
      {'Keterangan':'Diekspor Pada','Nilai':fmtDateTime(new Date().toISOString())}
    ] }
  ];
}
function exportAll(){
  downloadExcel(workbookSheets(), `HRM_Pro_Data_${todayISO()}.xlsx`);
}
function exportTemplate(){
  const example = {
    'NIP':'EMP-013','Nama Lengkap':'Contoh Karyawan','Email':'contoh@perusahaan.co.id',
    'Telepon':'0812-0000-0000','Departemen':data.departments[0]?.name||'Teknologi',
    'Jabatan':'Staff','Pendidikan Akhir':'S1','Tanggal Lahir':'1990-01-01','Agama':'Islam','Jenis Kelamin':'Laki-laki',
    'Tanggal Bergabung':fmtDate(todayISO()),'Status':'Aktif','Gaji Pokok':5000000,
    'Bank':'BANK BCA','U. Makan per Hari':1250,'U. Transport per Hari':750,'Alamat':'Alamat contoh'
  };
  downloadExcel([{name:'Karyawan',headers:EMP_FIELDS.map(f=>f.header),rows:[example]}], 'Template_Import_Karyawan.xlsx');
}
function findColumn(header, aliases){
  for(let i=0;i<header.length;i++){
    const h = header[i].toLowerCase().replace(/[\s_\-\.\/]+/g,' ').trim();
    if(aliases.some(a=>h===a || h.includes(a))) return i;
  }
  return -1;
}
function parseEmployeeRows(matrix){
  if(!matrix || !matrix.length) return [];
  const header = matrix[0].map(v=>String(v ?? ''));
  const idx = {};
  EMP_FIELDS.forEach(f=> idx[f.key] = findColumn(header, f.aliases));
  const out = [];
  for(let i=1;i<matrix.length;i++){
    const row = matrix[i];
    if(!row || row.every(v=>String(v ?? '').trim()==='')) continue;
    const get = k => idx[k]>=0 ? row[idx[k]] : '';
    let status = String(get('status')||'Aktif').trim();
    if(/tidak/i.test(status)) status = 'Tidak Aktif';
    else if(/cuti/i.test(status)) status = 'Cuti';
    else if(/aktif/i.test(status)) status = 'Aktif';
    else status = 'Aktif';
    const dep = String(get('department')||'').trim();
    if(dep && !data.departments.some(d=>d.name.toLowerCase()===dep.toLowerCase())) data.departments.push({id:uid('d'),name:dep,head:'',description:'Departemen dibuat otomatis dari hasil impor.'});
    out.push({
      nip: String(get('nip')||'').trim(), name:String(get('name')||'').trim(),
      email:String(get('email')||'').trim(), phone:String(get('phone')||'').trim(),
      department:dep || data.departments[0]?.name || '', position:String(get('position')||'').trim(),
      education:String(get('education')||'').trim() || '-',
      birthDate:normalizeDateCell(get('birthDate')) || '',
      religion:String(get('religion')||'').trim(),
      gender:String(get('gender')||'').trim(),
      joinDate:normalizeDateCell(get('joinDate')) || todayISO(), status,
      salary:parseMoney(get('salary')), address:String(get('address')||'').trim(),
      bank:(String(get('bank')||'BANK BCA').trim().toUpperCase() || 'BANK BCA'),
      mealRate:parseMoney(get('mealRate') || 1250), transportRate:parseMoney(get('transportRate') || 750)
    });
  }
  return out;
}
function readWorkbookMatrix(file, preferredSheets){
  return new Promise((resolve,reject)=>{
    const reader = new FileReader();
    reader.onload = (ev)=>{
      try{
        const bytes = new Uint8Array(ev.target.result);
        const signature = fileSignature(file, hashBytes(bytes));
        const head = new TextDecoder().decode(bytes.slice(0,512)).trim();
        if(/^<(!doctype|html|table)/i.test(head)){
          resolve({ ...parseHtmlExcel(new TextDecoder().decode(bytes)), source:'html', signature });
          return;
        }
        if(window.XLSX){
          const wb = XLSX.read(bytes, {type:'array'});
          const sheetName = (preferredSheets||[]).find(s=>wb.SheetNames.includes(s)) || wb.SheetNames[0];
          resolve({ matrix:XLSX.utils.sheet_to_json(wb.Sheets[sheetName], {header:1, defval:''}), sheet:sheetName, source:'xlsx', signature });
          return;
        }
        const text = new TextDecoder().decode(bytes);
        resolve({ matrix:text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(l=>l.trim()).map(parseCSVLine), sheet:'CSV', source:'csv', signature });
      }catch(err){ reject(err); }
    };
    reader.onerror = ()=>reject(new Error('Gagal membaca file.'));
    reader.readAsArrayBuffer(file);
  });
}
async function handleImportFile(file){
  try{
    const { matrix, signature } = await readWorkbookMatrix(file, ['Karyawan']);
    const parsed = parseEmployeeRows(matrix);
    if(!parsed.length){ toast('Tidak ada data karyawan yang terbaca. Periksa format file.', 'error'); return; }
    const same = isSameSource(EMP_SOURCE_ID, signature);
    if(same){
      const src = loadSources()[EMP_SOURCE_ID];
      if(sourceStillApplied(EMP_SOURCE_ID, src)){
        renderSourceStatus(EMP_SOURCE_ID, $('#empSourceStatus'));
        toast(`File "${file.name}" sudah terhubung. ${src.rowCount||parsed.length} karyawan tetap dipakai, tidak perlu diimpor ulang.`, 'info');
        return;
      }
    }
    pendingImport = parsed;
    pendingImportFile = signature;
    openModal({
      title:'Impor Data Karyawan',
      subtitle:`${parsed.length} baris data berhasil dibaca dari file`,
      body:`${same?'<div class="note-box" style="border-color:var(--warning);background:rgba(245,158,11,.08)"><svg class="icon"><use href="#i-info"/></svg><span>File ini pernah diimpor, tetapi data di aplikasi sudah berubah. Proses untuk menyamakan kembali dengan file ini.</span></div>':''}
        <div class="note-box"><svg class="icon"><use href="#i-info"/></svg><span>Pastikan kolom sesuai dengan format: NIP, Nama Lengkap, Email, Departemen, Jabatan, dll. Departemen baru akan dibuat otomatis. Data yang diimpor tersimpan otomatis dan dipakai kembali saat aplikasi dibuka.</span></div>
        <div class="radio-group">
          <label class="radio-card"><input type="radio" name="importMode" value="append" checked /><strong>Tambahkan Data</strong><small>Lewati NIP yang sudah ada</small></label>
          <label class="radio-card"><input type="radio" name="importMode" value="replace" /><strong>Timpa Semua Data</strong><small>Hapus karyawan lama, ganti dengan file ini</small></label>
        </div>
        <div class="import-preview"><table><thead><tr><th>NIP</th><th>Nama</th><th>Departemen</th><th>Jabatan</th><th>Status</th></tr></thead><tbody>${parsed.slice(0,6).map(e=>`<tr><td>${esc(e.nip)}</td><td>${esc(e.name)}</td><td>${esc(e.department)}</td><td>${esc(e.position)}</td><td>${esc(e.status)}</td></tr>`).join('')}</tbody></table></div>
        <p style="font-size:11px;color:var(--muted);margin-top:9px">Menampilkan 6 dari ${parsed.length} baris.</p>`,
      footer:`<button class="btn btn-secondary" data-action="close-modal">Batal</button><button class="btn btn-primary" data-action="apply-import"><svg class="icon"><use href="#i-upload"/></svg> Proses Impor</button>`
    });
  }catch(err){
    console.error(err);
    toast('Gagal membaca file. Gunakan format .xlsx, .xls, atau .csv.', 'error');
  }
}
function parseCSVLine(line){
  const out = []; let cur='', quoted=false;
  for(let i=0;i<line.length;i++){
    const c = line[i];
    if(c==='"'){ if(quoted && line[i+1]==='"'){cur+='"';i++;} else quoted=!quoted; }
    else if(c===',' && !quoted){ out.push(cur); cur=''; }
    else cur+=c;
  }
  out.push(cur);
  return out;
}
function commitEmployees(parsed, mode, signature){
  const fresh = parsed.map(e=>({...e,id:uid('e')}));
  let added = 0, updated = 0, skipped = 0;
  if(mode==='replace'){
    data.employees = fresh;
    added = fresh.length;
  }else{
    fresh.forEach(e=>{
      const key = String(e.nip).toLowerCase();
      const idx = data.employees.findIndex(x=>String(x.nip).toLowerCase()===key);
      if(idx<0){ data.employees.push(e); added++; }
      else if(mode==='merge'){ data.employees[idx] = {...data.employees[idx],...e,id:data.employees[idx].id}; updated++; }
      else skipped++;
    });
  }
  saveSource(EMP_SOURCE_ID, {
    ...(signature||{}),
    live:!!signature?.live,
    rowCount:data.employees.length,
    parsedRows:fresh.length,
    mode,
    importedAt:new Date().toISOString(),
    sampleNips:fresh.slice(0,5).map(e=>e.nip)
  });
  return { added, updated, skipped, total:data.employees.length };
}
function applyImport(){
  if(!pendingImport) return;
  const mode = $('input[name="importMode"]:checked')?.value || 'append';
  const result = commitEmployees(pendingImport, mode, pendingImportFile);
  pendingImport = null;
  pendingImportFile = null;
  closeModal(); saveData();
  toast(mode==='replace'
    ? `${result.added} karyawan berhasil diimpor (data lama ditimpa). Data tersimpan otomatis.`
    : `${result.added} karyawan ditambahkan${result.skipped?`, ${result.skipped} dilewati (NIP duplikat)`:''}. Data tersimpan otomatis.`, 'success');
}

/* ---------- Impor absensi dari Excel / CSV ---------- */
function exportAttendanceTemplate(){
  const period = attPeriod(state.attMonth);
  const emps = data.employees.slice(0,2);
  const sample = [];
  emps.forEach((e,i)=>period.dates.forEach((d,j)=>{
    if(isWeekendISO(d)) return;
    sample.push({ id:'sample-'+e.id+'-'+d, employeeId:e.id, date:d, code:(j%9===0?'A':j%7===0?'I':'H'), note:'' });
  }));
  downloadExcel([
    { name:'Laporan Absensi', headers:attMatrixHeaders(period), preRows:attMatrixPreRows(period), rows:attMatrixRows(emps,period,sample) },
    { name:'Rekap Tunjangan', headers:['No','Bank','Divisi','Karyawan','Hari Hadir','U. Makan','U. Transport'], rows:attAllowanceRecapRows(emps,sample) }
  ], 'Template_Import_Absensi.xlsx');
}
const MONTH_NUMBERS = { jan:1,january:1, januari:1, feb:2,february:2, februari:2, mar:3,march:3, maret:3, apr:4,april:4, may:5,mei:5, jun:6,june:6,juni:6, jul:7,july:7,juli:7, aug:8,august:8,agustus:8, sep:9,sept:9,september:9, oct:10,okt:10,october:10,oktober:10, nov:11,november:11, dec:12,des:12,december:12,desember:12 };
function shiftMonth(month, delta){
  const [y,m] = String(month).split('-').map(Number);
  const d = new Date(y, m-1+delta, 1);
  return d.getFullYear()+'-'+pad(d.getMonth()+1);
}
function dateForReportDay(day, endMonth){
  const n = Number(day);
  if(!n || n<1 || n>31) return '';
  const month = n>=26 ? shiftMonth(endMonth,-1) : endMonth;
  return month+'-'+pad(n);
}
function matrixEndMonth(matrix){
  const text = matrix.slice(0,20).map(r=>r.map(v=>String(v??'')).join(' ')).join(' ');
  const iso = text.match(/(\d{4}-\d{2}-\d{2})\s*s?\s*\/?\s*d\s*(\d{4}-\d{2}-\d{2})/i);
  if(iso) return iso[2].slice(0,7);
  const range = text.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\s*s?\s*\/?\s*d\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/i);
  if(range){
    const m2 = MONTH_NUMBERS[range[5].toLowerCase()];
    if(m2) return range[6]+'-'+pad(m2);
  }
  const pairs = [...text.matchAll(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/g)];
  if(pairs.length>=2){
    const p = pairs[pairs.length-1];
    const mm = MONTH_NUMBERS[p[2].toLowerCase()];
    if(mm) return `${p[3]}-${pad(mm)}`;
  }
  return state.attMonth;
}
/* Periode laporan dibaca dari header: mendukung rentang satu bulan maupun beberapa bulan. */
function reportPeriodFromMatrix(matrix){
  const text = (matrix||[]).slice(0,20).map(r=>r.map(v=>String(v??'')).join(' ')).join(' ');
  let start = '', end = '';
  const iso = text.match(/(\d{4}-\d{1,2}-\d{1,2})\s*s?\s*\/?\s*d\s*(\d{4}-\d{1,2}-\d{1,2})/i);
  if(iso){
    start = normalizeDateCell(iso[1]);
    end = normalizeDateCell(iso[2]);
  }else{
    const range = text.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\s*s?\s*\/?\s*d\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/i);
    if(range){
      const m1 = MONTH_NUMBERS[range[2].toLowerCase()];
      const m2 = MONTH_NUMBERS[range[5].toLowerCase()];
      if(m1 && m2){
        start = range[3]+'-'+pad(m1)+'-'+pad(Number(range[1]));
        end = range[6]+'-'+pad(m2)+'-'+pad(Number(range[4]));
      }
    }
  }
  if(!isValidISODate(start) || !isValidISODate(end) || start>end) return null;
  const dates = [];
  const cur = new Date(start+'T00:00:00'), last = new Date(end+'T00:00:00');
  for(; cur<=last; cur.setDate(cur.getDate()+1)) dates.push(isoFromDate(cur));
  return { start, end, dates };
}
const MONTH_LABELS_ID = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
function monthLabel(month){
  const y = Number(String(month).slice(0,4)), m = Number(String(month).slice(5,7));
  return m>=1 && m<=12 ? `${MONTH_LABELS_ID[m-1]} ${y}` : String(month||'-');
}
function monthKeysBetween(start, end){
  const out = [];
  if(!isValidISODate(start) || !isValidISODate(end) || start>end) return out;
  const cur = new Date(start.slice(0,7)+'-01T00:00:00');
  const last = new Date(end.slice(0,7)+'-01T00:00:00');
  while(cur<=last){
    out.push(cur.getFullYear()+'-'+pad(cur.getMonth()+1));
    cur.setMonth(cur.getMonth()+1);
  }
  return out;
}
function monthBounds(month, start, end){
  const y = Number(String(month).slice(0,4)), m = Number(String(month).slice(5,7));
  if(!y || !m || m<1 || m>12) return null;
  const first = y+'-'+pad(m)+'-01';
  const lastDay = new Date(y, m, 0).getDate();
  const last = y+'-'+pad(m)+'-'+pad(lastDay);
  return { start: start && first<start ? start : first, end: end && last>end ? end : last };
}
const REPORT_DOW = { mon:1, tue:2, wed:3, thu:4, fri:5, sat:6, sun:0, sen:1, sel:2, rab:3, kam:4, jum:5, sab:6, min:0 };
/* Memetakan kolom tanggal di header ke tanggal IOC berdasarkan periode laporan, bukan tebakan 26–25. */
function dateColumnsFromHeader(header, period, fallbackMonth){
  const cols = [];
  let invalid = 0, cursor = 0;
  const used = new Set();
  (header||[]).forEach((raw, i) => {
    const text = String(raw ?? '').trim();
    let m = text.match(/^(\d{1,2})\s*([A-Za-z]{3})/);
    const slash = !m ? text.match(/^(\d{1,2})[/\-](\d{1,2})/) : null;
    let day = 0, monthNum = null, dow = null;
    if(m){ day = Number(m[1]); dow = REPORT_DOW[m[2].toLowerCase()] ?? null; }
    else if(slash){ day = Number(slash[1]); monthNum = Number(slash[2]); }
    if(!day || day<1 || day>31) return;
    let date = '';
    if(period){
      const pool = period.dates;
      let idx = -1;
      if(monthNum){
        idx = pool.findIndex(d=>d.slice(5,7)===pad(monthNum) && Number(d.slice(8))===day && !used.has(d));
      }else{
        for(let j=cursor;j<pool.length;j++){
          const d = pool[j];
          if(Number(d.slice(8))===day && !used.has(d) && (dow==null || new Date(d+'T00:00:00').getDay()===dow)){ idx=j; break; }
        }
        if(idx<0) idx = pool.findIndex(d=>Number(d.slice(8))===day && !used.has(d) && (dow==null || new Date(d+'T00:00:00').getDay()===dow));
        if(idx<0) idx = pool.findIndex(d=>Number(d.slice(8))===day && !used.has(d));
      }
      if(idx>=0){ date = pool[idx]; used.add(date); cursor = Math.max(cursor, idx+1); }
    }else{
      date = dateForReportDay(day, fallbackMonth);
    }
    if(isValidISODate(date)) cols.push({ i, date });
    else invalid++;
  });
  return { cols, invalid };
}
function findAttHeaderRow(matrix){
  for(let i=0;i<Math.min(20,matrix.length);i++){
    const h = (matrix[i]||[]).map(v=>String(v??'').trim().toLowerCase());
    if(h.some(v=>v==='nik'||v==='nip') && h.some(v=>v.includes('nama karyawan'))) return i;
  }
  return -1;
}
function parseMatrixAttendance(matrix){
  const report = reportPeriodFromMatrix(matrix);
  const result = {
    rows:[], unknown:0, invalidDate:0, duplicates:0, matrix:false,
    reportPeriod:report, months:report?monthKeysBetween(report.start,report.end):[],
    period:report ? (report.start.slice(0,7)===report.end.slice(0,7) ? report.end.slice(0,7) : report.start+' s/d '+report.end) : matrixEndMonth(matrix)
  };
  const hIdx = findAttHeaderRow(matrix);
  if(hIdx<0) return result;
  const header = (matrix[hIdx]||[]).map(v=>String(v??'').trim());
  const iNik = findColumn(header,['nik','nip','no induk','nomor induk pegawai']);
  const iName = findColumn(header,['nama karyawan','nama','nama lengkap']);
  const iDiv = findColumn(header,['divisi','departemen','department','unit']);
  if(iNik<0 || iName<0) return result;
  const codeStart = header.findIndex((h,i)=>i>Math.max(iNik,iName,iDiv) && /^[HASWDCL]$/i.test(h));
  const from = Math.max(iNik,iName,iDiv)+1;
  const until = codeStart>from ? codeStart : header.length;
  const mapped = dateColumnsFromHeader(header.slice(from,until), report, result.period);
  const dateCols = mapped.cols.map(c=>({ i:c.i+from, date:c.date }));
  result.invalidDate += mapped.invalid;
  if(!dateCols.length) return result;
  result.matrix = true;
  let bank = '';
  const seen = new Map();
  for(let r=hIdx+1;r<matrix.length;r++){
    const row = matrix[r]||[];
    const joined = row.map(v=>String(v??'').trim()).filter(Boolean).join(' ');
    if(/^BANK\s+/i.test(joined)){
      bank = (joined.match(/^(BANK\s+[A-Z0-9&\s]+?)(?:\s*\([^)]*\)|$)/i)||[])[1]?.trim() || joined;
      continue;
    }
    if(/REKAP|GRAND TOTAL|^TOTAL\s|^No\s+Divisi/i.test(joined)) continue;
    const nip = String(row[iNik]??'').trim();
    /* Baris rekap tunjangan memakai nama divisi pada kolom NIP; abaikan. */
    if(!nip || !/^[A-Z0-9._-]{3,20}$/i.test(nip) || !/\d/.test(nip)) continue;
    const name = String(row[iName]??'').trim();
    const dep = iDiv>=0 ? String(row[iDiv]??'').trim() : '';
    const emp = findEmployeeByAtt(nip, name, dep);
    if(!emp){ result.unknown++; continue; }
    dateCols.forEach(({i,date})=>{
      const code = normalizeAttCode(row[i]);
      if(!code) return;
      const key = emp.id+'|'+date;
      const rec = { employeeId:emp.id, nip:emp.nip, name:emp.name, department:emp.department||dep, date, code, bank:bank||attEmployeeBank(emp) };
      if(seen.has(key)) result.duplicates++;
      seen.set(key, rec);
    });
  }
  result.rows = [...seen.values()].sort((a,b)=>String(a.date).localeCompare(String(b.date)) || String(a.name).localeCompare(String(b.name)));
  return result;
}
function parseFlatAttendance(matrix){
  const report = reportPeriodFromMatrix(matrix);
  const result = {
    rows:[], unknown:0, invalidDate:0, duplicates:0, matrix:false,
    reportPeriod:report, months:report?monthKeysBetween(report.start,report.end):[],
    period:report ? (report.start.slice(0,7)===report.end.slice(0,7) ? report.end.slice(0,7) : report.start+' s/d '+report.end) : state.attMonth
  };
  if(!matrix || !matrix.length) return result;
  const header = matrix[0].map(v=>String(v??''));
  const idx = {
    nip:findColumn(header,['nip','nik','no induk','nomor induk pegawai','employee id','id karyawan']),
    name:findColumn(header,['nama karyawan','nama','nama lengkap','nama pegawai','name']),
    department:findColumn(header,['departemen','department','dept','divisi','unit']),
    date:findColumn(header,['tanggal','tgl','date','tanggal absensi','tanggal kehadiran']),
    status:findColumn(header,['status','status absensi','status kehadiran','keterangan','kode'])
  };
  const seen = new Map();
  for(let i=1;i<matrix.length;i++){
    const row = matrix[i];
    if(!row || row.every(v=>String(v??'').trim()==='')) continue;
    const get = k => idx[k]>=0 ? row[idx[k]] : '';
    const date = normalizeDateCell(get('date'));
    if(!isValidISODate(date)){ result.invalidDate++; continue; }
    const nip = String(get('nip')||'').trim();
    const name = String(get('name')||'').trim();
    const department = String(get('department')||'').trim();
    const emp = findEmployeeByAtt(nip, name, department);
    if(!emp){ result.unknown++; continue; }
    const status = String(get('status')||'').trim();
    const code = ATT_CODES.includes(normalizeAttCode(status)) ? normalizeAttCode(status) : legacyAttCode(status);
    const key = emp.id+'|'+date;
    const rec = { employeeId:emp.id, nip:emp.nip, name:emp.name, department:emp.department||department, date, code, bank:attEmployeeBank(emp) };
    if(seen.has(key)) result.duplicates++;
    seen.set(key, rec);
  }
  result.rows = [...seen.values()].sort((a,b)=>String(a.date).localeCompare(String(b.date)) || String(a.name).localeCompare(String(b.name)));
  return result;
}
function parseAttendanceRows(matrix){
  const matrixResult = parseMatrixAttendance(matrix);
  if(matrixResult.matrix && matrixResult.rows.length) return matrixResult;
  return parseFlatAttendance(matrix);
}
function parseHtmlExcel(text){
  const doc = new DOMParser().parseFromString(text, 'text/html');
  const tables = [...doc.querySelectorAll('table')];
  const sheet = (text.match(/<x:Name>([^<]+)<\/x:Name>/i)||[])[1] || 'HTML';
  let best = null, bestMatrix = [], metaRows = [];
  tables.forEach(table=>{
    const matrix = [...table.querySelectorAll('tr')].map(tr =>
      [...tr.querySelectorAll('th,td')].map(c=>c.textContent.replace(/\s+/g,' ').trim())
    );
    if(matrix.length && matrix.every(r=>r.length<=1) && /LAPORAN ABSENSI|Periode:/i.test(matrix.join(' '))) {
      metaRows = metaRows.concat(matrix);
      return;
    }
    if(findAttHeaderRow(matrix)>=0 && (!best || matrix.length>bestMatrix.length)){
      best = table; bestMatrix = matrix;
    }
  });
  if(!best && tables.length){
    best = tables.sort((a,b)=>b.querySelectorAll('tr').length-a.querySelectorAll('tr').length)[0];
    bestMatrix = [...best.querySelectorAll('tr')].map(tr =>
      [...tr.querySelectorAll('th,td')].map(c=>c.textContent.replace(/\s+/g,' ').trim())
    );
  }
  const alreadyHasPeriod = bestMatrix.slice(0,20).some(r=>r.join(' ').indexOf('Periode:')>=0);
  return { matrix: alreadyHasPeriod ? bestMatrix : metaRows.concat(bestMatrix), sheet };
}
function attImportSelection(){
  if(!pendingAttImport) return null;
  const fallback = pendingAttImport.range || { start:'', end:'' };
  const startEl = $('#attImportStart'), endEl = $('#attImportEnd');
  let start = String(startEl?.value || fallback.start || '');
  let end = String(endEl?.value || fallback.end || '');
  if(!isValidISODate(start) || !isValidISODate(end) || start>end){ start = fallback.start; end = fallback.end; }
  if(!start || !end) return null;
  const rows = pendingAttImport.rows.filter(r=>r.date>=start && r.date<=end);
  const dates = [...new Set(rows.map(r=>r.date))].sort();
  const scope = $('#attImportMonth')?.value || 'all';
  const period = scope==='all' ? (start.slice(0,7)===end.slice(0,7) ? end.slice(0,7) : start+' s/d '+end) : (scope==='custom' ? start+' s/d '+end : scope);
  return { start, end, scope, period, rows, dates };
}
function updateAttImportPreview(){
  const sel = attImportSelection();
  if(!sel) return;
  const info = $('#attImportPeriodInfo');
  if(info) info.textContent = `${sel.dates.length} tanggal · ${sel.rows.length} sel · ${sel.period}`;
  const label = $('#attImportFilePeriod');
  if(label && pendingAttImport?.reportPeriod) label.textContent = `${pendingAttImport.reportPeriod.start} s/d ${pendingAttImport.reportPeriod.end}`;
}
function applyAttImportMonth(){
  if(!pendingAttImport) return;
  const monthEl = $('#attImportMonth'), startEl = $('#attImportStart'), endEl = $('#attImportEnd');
  if(!monthEl || !startEl || !endEl) return;
  if(monthEl.value==='custom'){ updateAttImportPreview(); return; }
  const report = pendingAttImport.reportPeriod;
  const range = monthEl.value==='all'
    ? (report ? { start:report.start, end:report.end } : pendingAttImport.range)
    : (monthBounds(monthEl.value, report?.start, report?.end) || pendingAttImport.range);
  startEl.value = range.start || '';
  endEl.value = range.end || '';
  pendingAttImport.range = range;
  updateAttImportPreview();
}
async function handleAttImportFile(file){
  try{
    const { matrix, sheet, signature } = await readWorkbookMatrix(file, ['Laporan Absensi','Absensi']);
    const parsed = parseAttendanceRows(matrix);
    if(!parsed.rows.length){
      toast(`Tidak ada absensi yang dapat diimpor. Cek NIP/Nama karyawan dan kolom tanggal. (Tanggal invalid: ${parsed.invalidDate}, karyawan tidak ditemukan: ${parsed.unknown})`, 'error');
      return;
    }
    const same = isSameSource(ATT_SOURCE_ID, signature);
    const stored = loadSources()[ATT_SOURCE_ID] || {};
    const dates = [...new Set(parsed.rows.map(r=>r.date))].sort();
    const reportPeriod = parsed.reportPeriod || (dates.length ? { start:dates[0], end:dates[dates.length-1], dates } : null);
    const months = parsed.months && parsed.months.length ? parsed.months : monthKeysBetween(reportPeriod?.start, reportPeriod?.end);
    let scope = 'all';
    let range = reportPeriod ? { start:reportPeriod.start, end:reportPeriod.end } : { start:dates[0]||'', end:dates[dates.length-1]||'' };
    if(same){
      if(stored.scopeMonth && months.includes(stored.scopeMonth)){
        scope = stored.scopeMonth;
        range = monthBounds(scope, reportPeriod?.start, reportPeriod?.end) || range;
      }else if(stored.scopeStart && stored.scopeEnd){
        scope = 'custom';
        range = { start:stored.scopeStart, end:stored.scopeEnd };
      }
    }
    pendingAttImport = {
      rows:parsed.rows, period:parsed.period || dates[0]?.slice(0,7) || state.attMonth,
      dates, signature, reportPeriod, months, range
    };
    const warnings = [];
    if(parsed.unknown) warnings.push(`${parsed.unknown} baris dilewati karena karyawan tidak ditemukan`);
    if(parsed.invalidDate) warnings.push(`${parsed.invalidDate} kolom/baris tanggal tidak valid`);
    if(parsed.duplicates) warnings.push(`${parsed.duplicates} sel duplikat digabung (data terakhir dipakai)`);
    const grouped = new Map();
    parsed.rows.forEach(r=>{
      if(!grouped.has(r.employeeId)) grouped.set(r.employeeId,{ nip:r.nip, name:r.name, bank:r.bank, dates:0, codes:{} });
      const g = grouped.get(r.employeeId); g.dates++; g.codes[r.code]=(g.codes[r.code]||0)+1;
    });
    const previewEmployees = [...grouped.values()];
    const monthOptions = `<option value="all" ${scope==='all'?'selected':''}>Seluruh periode (${esc(reportPeriod?reportPeriod.start+' s/d '+reportPeriod.end:'-')})</option>` +
      months.map(m=>`<option value="${m}" ${scope===m?'selected':''}>${esc(monthLabel(m))}</option>`).join('') +
      `<option value="custom" ${scope==='custom'?'selected':''}>Rentang khusus</option>`;
    openModal({
      title:'Impor Laporan Absensi',
      subtitle:`${parsed.rows.length} sel · ${previewEmployees.length} karyawan · ${dates.length} tanggal · sheet "${sheet}"`,
      body:`${same?'<div class="note-box" style="border-color:var(--warning);background:rgba(245,158,11,.08)"><svg class="icon"><use href="#i-info"/></svg><span>File ini pernah dipakai. Pilih bulan atau rentang lain untuk menambah data; pilih <strong>Seluruh periode</strong> untuk menyamakan seluruh isi file.</span></div>':''}
        <div class="note-box"><svg class="icon"><use href="#i-info"/></svg><span><strong>Periode file:</strong> <span id="attImportFilePeriod">${esc(reportPeriod?reportPeriod.start+' s/d '+reportPeriod.end:'-')}</span>. Pilih bulan tertentu agar absensi dapat diunggah per bulan, atau seluruh periode sekaligus. Tanggal dibaca dari header laporan, termasuk file dengan rentang beberapa bulan.</span></div>
        <div class="filter-bar" style="margin:12px 0;flex-wrap:wrap">
          <div class="date-field"><label>Bulan:</label><select id="attImportMonth" class="select">${monthOptions}</select></div>
          <div class="date-field"><label>Mulai:</label><input id="attImportStart" class="input" type="date" value="${esc(range.start)}" /></div>
          <div class="date-field"><label>Sampai:</label><input id="attImportEnd" class="input" type="date" value="${esc(range.end)}" /></div>
          <span class="filter-spacer"></span><span id="attImportPeriodInfo" class="att-date-label"></span>
        </div>
        ${warnings.length?`<div class="note-box" style="border-color:var(--warning);background:rgba(245,158,11,.08)"><svg class="icon"><use href="#i-info"/></svg><span>${warnings.map(w=>esc(w)).join(' · ')}.</span></div>`:''}
        <div class="radio-group">
          <label class="radio-card"><input type="radio" name="attImportMode" value="merge" checked /><strong>Perbarui Periode Ini</strong><small>Timpa sel dengan karyawan + tanggal yang sama</small></label>
          <label class="radio-card"><input type="radio" name="attImportMode" value="append" /><strong>Tambahkan Saja</strong><small>Lewati sel yang sudah terisi</small></label>
          <label class="radio-card"><input type="radio" name="attImportMode" value="replace" /><strong>Timpa Periode Ini</strong><small>Hapus absensi pada tanggal tersebut, lalu ganti dari file</small></label>
        </div>
        <div class="import-preview"><table><thead><tr><th>NIP</th><th>Nama</th><th>Bank</th><th>Sel</th><th>Rekap Kode</th></tr></thead><tbody>${previewEmployees.slice(0,6).map(g=>`<tr><td>${esc(g.nip)}</td><td>${esc(g.name)}</td><td>${esc(g.bank)}</td><td>${g.dates}</td><td>${ATT_CODES.filter(c=>g.codes[c]).map(c=>c+g.codes[c]).join(' · ') || '-'}</td></tr>`).join('')}</tbody></table></div>
        <p style="font-size:11px;color:var(--muted);margin-top:9px">Menampilkan 6 dari ${previewEmployees.length} karyawan dalam file. Periode yang diproses mengikuti pilihan di atas.</p>`,
      footer:`<button class="btn btn-secondary" data-action="close-modal">Batal</button><button class="btn btn-primary" data-action="apply-att-import"><svg class="icon"><use href="#i-upload"/></svg> Proses Impor</button>`
    });
    updateAttImportPreview();
  }catch(err){
    console.error(err);
    toast('Gagal membaca file. Gunakan format .xlsx, .xls, atau .csv.', 'error');
  }
}
function commitAttendance(parsed, mode, signature){
  const { rows, dates, period } = parsed;
  let added = 0, updated = 0, skipped = 0;
  const dateSet = new Set(dates);
  if(mode==='replace'){
    data.attendance = data.attendance.filter(a=>!dateSet.has(a.date));
  }
  const banks = new Map();
  rows.forEach(r=>{ if(r.bank && !banks.has(r.employeeId)) banks.set(r.employeeId,r.bank); });
  banks.forEach((bank,employeeId)=>{
    const e = data.employees.find(x=>x.id===employeeId);
    if(e) e.bank = bank;
  });
  rows.forEach(r=>{
    const rec = { employeeId:r.employeeId, date:r.date, code:r.code, note:'' };
    const idx = data.attendance.findIndex(a=>a.employeeId===r.employeeId && a.date===r.date);
    if(idx<0){ data.attendance.unshift({id:uid('a'),...rec}); added++; }
    else if(mode==='append') skipped++;
    else { data.attendance[idx] = {...data.attendance[idx],...rec}; delete data.attendance[idx].status; delete data.attendance[idx].checkIn; delete data.attendance[idx].checkOut; updated++; }
  });
  const total = data.attendance.filter(a=>dateSet.has(a.date)).length;
  const viewMonth = /^\d{4}-\d{2}$/.test(String(period||''))
    ? period
    : String(signature?.scopeEnd || dates[dates.length-1] || '').slice(0,7);
  if(/^\d{4}-\d{2}$/.test(viewMonth)) state.attMonth = viewMonth;
  saveSource(ATT_SOURCE_ID, {
    ...(signature||{}),
    live:!!signature?.live,
    rowCount:total,
    parsedRows:rows.length,
    period,
    dates,
    banks:[...new Set(rows.map(r=>r.bank).filter(Boolean))],
    mode,
    scopeStart:signature?.scopeStart || dates[0] || '',
    scopeEnd:signature?.scopeEnd || dates[dates.length-1] || '',
    scopeMonth:/^\d{4}-\d{2}$/.test(String(period||'')) ? period : (signature?.scopeMonth || ''),
    reportPeriod:parsed.reportPeriod || signature?.reportPeriod || null,
    reportMonths:parsed.reportMonths || signature?.reportMonths || [],
    importedAt:new Date().toISOString(),
    sampleCells:rows.slice(0,5).map(r=>({ nip:r.nip, date:r.date })),
    bank:state.attBank
  });
  persistAttUI();
  return { added, updated, skipped, total };
}
function applyAttImport(){
  if(!pendingAttImport) return;
  const selection = attImportSelection();
  if(!selection || !selection.rows.length){
    toast('Tidak ada sel absensi pada rentang tanggal yang dipilih.', 'error');
    return;
  }
  const mode = $('input[name="attImportMode"]:checked')?.value || 'merge';
  const signature = {
    ...(pendingAttImport.signature||{}),
    scopeStart:selection.start,
    scopeEnd:selection.end,
    scopeMonth:/^\d{4}-\d{2}$/.test(selection.scope) ? selection.scope : '',
    reportPeriod:pendingAttImport.reportPeriod || null,
    reportMonths:pendingAttImport.months || []
  };
  const result = commitAttendance({
    rows:selection.rows, dates:selection.dates, period:selection.period,
    reportPeriod:pendingAttImport.reportPeriod, reportMonths:pendingAttImport.months
  }, mode, signature);
  pendingAttImport = null;
  closeModal(); saveData(); renderAttendance();
  toast(`${result.added} sel ditambahkan${result.updated?`, ${result.updated} diperbarui`:''}${result.skipped?`, ${result.skipped} dilewati`:''} · ${selection.start} s/d ${selection.end}. Data tersimpan otomatis.`, 'success');
}

/* ---------- Koneksi Excel langsung (File System Access API) ---------- */
function excelSupported(){
  return !!(window.showOpenFilePicker && window.showSaveFilePicker && window.indexedDB && window.XLSX);
}
function updateExcelUI(){
  const el = $('#excelLinkStatus');
  if(!el) return;
  const src = loadSources()[EXCEL_SOURCE_ID];
  if(!excelSupported()){
    el.className = 'source-status is-empty';
    el.innerHTML = `<svg class="icon"><use href="#i-alert"/></svg><span>Koneksi file langsung belum didukung browser ini. Gunakan browser Chromium terbaru (Chrome/Edge desktop). Impor Excel manual dan penyimpanan lokal tetap berfungsi.</span>`;
    return;
  }
  if(!excelHandle || !src){
    el.className = 'source-status is-empty';
    el.innerHTML = `<svg class="icon"><use href="#i-info"/></svg><span>Belum terhubung ke file Excel. Klik <strong>Hubungkan Excel</strong> untuk memilih workbook. Aplikasi akan menyimpan izin file tersebut dan memuat data terbaru otomatis.</span>`;
    return;
  }
  const needsPermission = excelPermission !== 'granted';
  el.className = 'source-status' + (needsPermission ? ' is-empty' : '');
  el.innerHTML = `<svg class="icon"><use href="#${needsPermission?'i-alert':'i-link'}"/></svg><span><strong>Terhubung:</strong> ${esc(src.fileName||'Excel')} · ${esc(fmtDateTime(src.connectedAt||src.updatedAt))}. ${needsPermission?'Izin file perlu diperbarui sekali klik pada <strong>Muat Terbaru</strong> atau <strong>Simpan ke Excel</strong>.':`Izin aktif · sinkron terakhir ${esc(src.syncedAt?fmtDateTime(src.syncedAt):'-')} · simpan terakhir ${esc(src.savedAt?fmtDateTime(src.savedAt):'-')}.`}</span>`;
}
async function initExcelLink(){
  if(!excelSupported()){ updateExcelUI(); return; }
  try{
    excelHandle = await HandleStore.get(EXCEL_HANDLE_ID);
    if(!excelHandle){ updateExcelUI(); return; }
    const file = await excelHandle.getFile();
    saveSource(EXCEL_SOURCE_ID, {
      fileName:file.name, fileSize:file.size, lastModified:file.lastModified,
      connectedAt:loadSources()[EXCEL_SOURCE_ID]?.connectedAt || new Date().toISOString()
    });
    if(excelHandle.queryPermission){
      excelPermission = await excelHandle.queryPermission({mode:'readwrite'});
    }
    if(excelPermission==='granted'){
      await syncFromExcel({ silent:true });
    }
    updateExcelUI();
  }catch(err){
    console.warn('Gagal memulihkan koneksi Excel:', err);
    excelHandle = null; updateExcelUI();
  }
}
async function ensureExcelPermission(mode){
  if(!excelHandle) return false;
  if(!excelHandle.queryPermission) return true;
  excelPermission = await excelHandle.queryPermission({mode});
  if(excelPermission==='granted') return true;
  if(!excelHandle.requestPermission) return false;
  excelPermission = await excelHandle.requestPermission({mode});
  return excelPermission==='granted';
}
async function readExcelHandleWorkbook(handle){
  const file = await handle.getFile();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const signature = { ...fileSignature(file, hashBytes(bytes)), live:true };
  const head = new TextDecoder().decode(bytes.slice(0,512)).trim();
  if(/^<(!doctype|html|table)/i.test(head)){
    return { ...parseHtmlExcel(new TextDecoder().decode(bytes)), file, signature };
  }
  if(window.XLSX){
    return { workbook:XLSX.read(bytes,{type:'array'}), file, signature };
  }
  return { matrix:new TextDecoder().decode(bytes).replace(/^\uFEFF/,'').split(/\r?\n/).filter(l=>l.trim()).map(parseCSVLine), sheet:'CSV', file, signature };
}
function pickSheetName(names, available){
  return (names||[]).find(n=>available.includes(n)) || '';
}
function matrixFromWorkbook(workbook, name){
  return name && workbook.Sheets[name] ? XLSX.utils.sheet_to_json(workbook.Sheets[name], {header:1, defval:''}) : [];
}
function looksLikeEmployeeMatrix(matrix){
  if(!matrix?.length) return false;
  const h = matrix[0].map(v=>String(v??''));
  return findColumn(h,['nip','nik','no induk','nomor induk pegawai'])>=0
    && findColumn(h,['nama karyawan','nama','nama lengkap'])>=0
    && (findColumn(h,['jabatan','position'])>=0 || findColumn(h,['departemen','department','dept'])>=0);
}
async function syncFromExcel(options){
  const opts = options || {};
  if(!excelHandle) throw new Error('Belum ada file Excel yang terhubung.');
  const source = await readExcelHandleWorkbook(excelHandle);
  let empParsed = null, attParsed = null, empSheet = '', attSheet = '';
  if(source.workbook){
    const names = source.workbook.SheetNames;
    empSheet = pickSheetName(['Karyawan','Pegawai','Employees','Data Karyawan'], names);
    attSheet = pickSheetName(['Laporan Absensi','Absensi','Attendance'], names);
    if(empSheet) empParsed = parseEmployeeRows(matrixFromWorkbook(source.workbook, empSheet));
    if(attSheet) attParsed = parseAttendanceRows(matrixFromWorkbook(source.workbook, attSheet));
  }else{
    if(looksLikeEmployeeMatrix(source.matrix)) empParsed = parseEmployeeRows(source.matrix);
    else attParsed = parseAttendanceRows(source.matrix);
  }
  if((!empParsed || !empParsed.length) && (!attParsed || !attParsed.rows.length)){
    throw new Error('Sheet Karyawan atau Laporan Absensi tidak ditemukan/terbaca pada file ini.');
  }
  const counts = {};
  if(empParsed?.length){
    counts.employees = commitEmployees(empParsed, 'merge', { ...source.signature, sheet:empSheet || source.sheet || 'HTML' });
  }
  if(attParsed?.rows.length){
    const dates = [...new Set(attParsed.rows.map(r=>r.date))].sort();
    counts.attendance = commitAttendance({ rows:attParsed.rows, dates, period:attParsed.period || dates[0]?.slice(0,7) || state.attMonth }, 'merge', { ...source.signature, sheet:attSheet || source.sheet || 'HTML' });
  }
  saveSource(EXCEL_SOURCE_ID, {
    fileName:source.file.name, fileSize:source.file.size, lastModified:source.file.lastModified,
    syncedAt:new Date().toISOString()
  });
  saveData();
  updateExcelUI();
  if(!opts.silent){
    const empText = counts.employees ? `${counts.employees.updated||counts.employees.added} karyawan` : '';
    const attText = counts.attendance ? `${counts.attendance.updated||counts.attendance.added} sel absensi` : '';
    toast(`Data terbaru dari "${source.file.name}" berhasil dimuat (${[empText,attText].filter(Boolean).join(' · ')}).`, 'success');
  }
  return counts;
}
async function connectExcel(){
  if(!excelSupported()){ toast('Browser ini tidak mendukung koneksi Excel langsung. Gunakan Chrome/Edge desktop terbaru.', 'warning'); return; }
  try{
    const [handle] = await window.showOpenFilePicker({
      multiple:false,
      types:[{ description:'Excel / CSV', accept:{
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':['.xlsx'],
        'application/vnd.ms-excel':['.xls'],
        'text/csv':['.csv']
      }}]
    });
    if(!handle) return;
    await HandleStore.save(EXCEL_HANDLE_ID, handle);
    excelHandle = handle;
    const file = await handle.getFile();
    saveSource(EXCEL_SOURCE_ID, {
      fileName:file.name, fileSize:file.size, lastModified:file.lastModified,
      connectedAt:new Date().toISOString(), syncedAt:null, savedAt:null
    });
    excelPermission = handle.queryPermission ? await handle.queryPermission({mode:'readwrite'}) : 'granted';
    updateExcelUI();
    await syncFromExcel({ silent:true });
    toast(`Terhubung ke "${file.name}". Data terbaru berhasil dimuat.`, 'success');
  }catch(err){
    if(err.name!=='AbortError'){ console.error(err); toast('Gagal menghubungkan file Excel.', 'error'); }
  }
}
async function refreshExcel(){
  if(!excelHandle){ await connectExcel(); return; }
  if(!await ensureExcelPermission('readwrite')){
    updateExcelUI(); toast('Izin akses Excel belum diberikan.', 'warning'); return;
  }
  try{ await syncFromExcel({}); }
  catch(err){ console.error(err); toast(err.message || 'Gagal memuat data terbaru dari Excel.', 'error'); }
}
function excelBytes(){
  return XLSX.write(buildWorkbook(workbookSheets()), { bookType:'xlsx', type:'array' });
}
async function writeExcelHandle(handle, fileName){
  const writable = await handle.createWritable();
  try{ await writable.write(excelBytes()); }
  finally{ await writable.close(); }
  const file = await handle.getFile();
  saveSource(EXCEL_SOURCE_ID, {
    fileName:file.name, fileSize:file.size, lastModified:file.lastModified,
    connectedAt:loadSources()[EXCEL_SOURCE_ID]?.connectedAt || new Date().toISOString(),
    savedAt:new Date().toISOString()
  });
  updateExcelUI();
  return file;
}
async function saveToExcel(){
  if(!excelSupported()){ toast('Browser ini tidak mendukung penyimpanan langsung ke Excel.', 'warning'); return; }
  const src = loadSources()[EXCEL_SOURCE_ID];
  if(!excelHandle || !src){ await saveExcelAs(); return; }
  if(!/\.xlsx$/i.test(src.fileName||'')){
    toast('File yang terhubung bukan .xlsx. Pilih format .xlsx saat menyimpan.', 'warning');
    await saveExcelAs(); return;
  }
  if(!await ensureExcelPermission('readwrite')){
    updateExcelUI(); toast('Izin tulis Excel belum diberikan.', 'warning'); return;
  }
  try{
    const file = await writeExcelHandle(excelHandle, src.fileName);
    toast(`Perubahan berhasil disimpan ke "${file.name}".`, 'success');
  }catch(err){
    console.error(err);
    toast('Gagal menyimpan ke Excel. Pastikan file tidak sedang dibuka di aplikasi lain.', 'error');
  }
}
async function saveExcelAs(){
  if(!excelSupported()){ toast('Browser ini tidak mendukung penyimpanan langsung ke Excel.', 'warning'); return; }
  try{
    const handle = await window.showSaveFilePicker({
      suggestedName:`HRM_Pro_Data_${todayISO()}.xlsx`,
      types:[{ description:'Excel workbook', accept:{'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':['.xlsx']} }]
    });
    if(!handle) return;
    await HandleStore.save(EXCEL_HANDLE_ID, handle);
    excelHandle = handle;
    excelPermission = handle.queryPermission ? await handle.queryPermission({mode:'readwrite'}) : 'granted';
    const file = await writeExcelHandle(handle, handle.name || 'Excel');
    saveSource(EXCEL_SOURCE_ID, { connectedAt:new Date().toISOString(), syncedAt:new Date().toISOString() });
    updateExcelUI();
    toast(`Data tersimpan sebagai "${file.name}" dan file tersebut sekarang terhubung.`, 'success');
  }catch(err){
    if(err.name!=='AbortError'){ console.error(err); toast('Gagal menyimpan Excel.', 'error'); }
  }
}
async function disconnectExcel(){
  try{ await HandleStore.delete(EXCEL_HANDLE_ID); }catch(err){ console.warn(err); }
  excelHandle = null; excelPermission = 'prompt';
  const sources = loadSources();
  delete sources[EXCEL_SOURCE_ID];
  if(sources[EMP_SOURCE_ID]) sources[EMP_SOURCE_ID].live = false;
  if(sources[ATT_SOURCE_ID]) sources[ATT_SOURCE_ID].live = false;
  saveSources(sources);
  updateExcelUI();
  renderSourceStatus(EMP_SOURCE_ID, $('#empSourceStatus'));
  renderSourceStatus(ATT_SOURCE_ID, $('#attSourceStatus'));
  toast('Koneksi Excel diputus. Data di aplikasi tetap tersimpan.', 'success');
}

/* ---------- Aksi ---------- */
async function handleAction(action, id, el){
  const adminActions = new Set(['add-employee','edit-employee','delete-employee','import-excel','export-excel','download-template','add-department','edit-department','delete-department','add-allowance','edit-allowance','delete-allowance','add-leave','edit-leave','delete-leave','approve-leave','reject-leave','pending-leave','add-document','edit-document','delete-document','download-document','add-training','edit-training','delete-training','add-history','edit-history','delete-history','add-evaluation','edit-evaluation','delete-evaluation','reset-demo','clear-data','connect-excel','excel-pull','excel-push','excel-push-as','disconnect-excel','print-recap']);
  if(!isAdmin() && adminActions.has(action)){
    toast('Aksi ini hanya tersedia untuk admin.', 'warning');
    return;
  }
  switch(action){
    case 'close-modal': state.detailOpen = false; closeModal(); break;
    case 'confirm-yes': { const cb = confirmCallback; closeModal(); if(cb) cb(); break; }
    case 'menu-toggle': $('#sidebar').classList.toggle('open'); $('#overlay').classList.toggle('show'); break;
    case 'open-employee-form': openEmployeeForm(id); break;
    case 'view-employee': viewEmployee(id); break;
    case 'delete-employee': {
      const e = data.employees.find(x=>x.id===id); if(!e) return;
      confirmDialog('Hapus Karyawan', `Yakin ingin menghapus data "${e.name}"? Seluruh riwayat terkait (cuti, absensi, dokumen, payroll, dan lain-lain) juga akan dihapus.`, ()=>{
        data.employees = data.employees.filter(x=>x.id!==id);
        ['leaves','attendance','documents','allowances','trainings','histories','evaluations',
         'payslips','loans','appraisals','competencies','pips','certifications','idps','talentPool',
         'discipline','grievances','investigations','terminations','exitInterviews','clearance',
         'documentRequests','careerMoves','succession','onboarding'].forEach(k=>{
          if(Array.isArray(data[k])) data[k] = data[k].filter(r=>r.employeeId!==id && r.candidateId!==id);
        });
        saveData(); toast('Data karyawan dan seluruh riwayat terkait dihapus.', 'success');
      }, true);
      break;
    }
    case 'reset-emp-filter':
      state.empSearch=''; state.empDept=''; state.empStatus=''; state.empSort='name'; state.empPage=1;
      $('#empSearch').value=''; renderEmployees(); break;
    case 'open-department-form': openDepartmentForm(id); break;
    case 'delete-department': {
      const d = data.departments.find(x=>x.id===id); if(!d) return;
      const members = data.employees.filter(e=>e.department===d.name).length;
      if(members){ toast(`Departemen "${d.name}" masih memiliki ${members} karyawan.`, 'warning'); return; }
      confirmDialog('Hapus Departemen', `Yakin ingin menghapus departemen "${d.name}"?`, ()=>{
        data.departments = data.departments.filter(x=>x.id!==id); saveData(); toast('Departemen dihapus.', 'success');
      }, true);
      break;
    }
    case 'open-leave-form': openLeaveForm(id); break;
    case 'approve-leave': case 'reject-leave': {
      const l = data.leaves.find(x=>x.id===id); if(!l) return;
      if(window.HRMS && l.approvalId){
        try{
          window.HRMS.workflow.decide(l.approvalId, action==='approve-leave'?'approve':'reject', 'Keputusan dari modul Cuti & Izin');
          window.HRMS.notifications.refresh(); saveData();
          const ap = window.HRMS.db.find('approvals', l.approvalId);
          toast(ap && ap.status !== 'Approved' ? `Tahap persetujuan berhasil; status: ${ap.status}.` : `Pengajuan ${l.status.toLowerCase()}.`, 'success'); break;
        }catch(err){ toast(err.message, 'error'); break; }
      }
      l.status = action==='approve-leave'?'Disetujui':'Ditolak';
      if(window.HRMS){ window.HRMS.log(action==='approve-leave'?'approve':'reject','leaves',id,'Keputusan langsung'); }
      saveData(); toast(`Pengajuan ${l.status.toLowerCase()}.`, 'success'); break;
    }
    case 'delete-leave':
      confirmDialog('Hapus Pengajuan', 'Yakin ingin menghapus pengajuan cuti ini?', ()=>{
        data.leaves = data.leaves.filter(x=>x.id!==id); saveData(); toast('Pengajuan dihapus.', 'success');
      }, true); break;
    case 'edit-att-cell': openAttCellForm(id, el?.dataset.date); break;
    case 'set-att-code': setAttCode(id, el?.dataset.date, el?.dataset.code); break;
    case 'export-employees': exportEmployees(); break;
    case 'export-leaves': exportLeaves(); break;
    case 'export-attendance': exportAttendance(); break;
    case 'att-template': exportAttendanceTemplate(); break;
    case 'import-attendance': $('#attFileInput').value = ''; $('#attFileInput').click(); break;
    case 'apply-att-import': applyAttImport(); break;
    case 'export-all': exportAll(); break;
    case 'export-template': exportTemplate(); break;
    case 'import-employees': $('#fileInput').value = ''; $('#fileInput').click(); break;
    case 'apply-import': applyImport(); break;
    case 'connect-excel': connectExcel(); break;
    case 'refresh-excel': refreshExcel(); break;
    case 'save-excel': saveToExcel(); break;
    case 'save-excel-as': saveExcelAs(); break;
    case 'disconnect-excel': disconnectExcel(); break;
    case 'detail-tab': viewEmployee(id, el?.dataset.tab); break;
    case 'open-entity-form':
      state.detailOpen = !!el?.dataset.fromProfile;
      openEntityForm(el?.dataset.entity, id, el?.dataset.empid);
      break;
    case 'delete-entity':
      state.detailOpen = !!el?.dataset.fromProfile;
      deleteEntity(el?.dataset.entity, id);
      break;
    case 'copy-location':
      if(navigator.clipboard?.writeText){
        navigator.clipboard.writeText(el.dataset.location).then(()=>toast('Lokasi dokumen disalin.', 'success')).catch(()=>toast('Gagal menyalin lokasi.', 'error'));
      }else toast('Browser tidak mendukung penyalinan otomatis.', 'warning');
      break;
    case 'open-doc': case 'download-doc': {
      const doc = data.documents.find(x=>x.id===id);
      if(!doc) return;
      if(!doc.fileId){ toast('Dokumen ini belum diunggah sebagai file.', 'warning'); return; }
      try{
        const stored = await FileStore.get(doc.fileId);
        if(!stored) throw new Error('File tidak ditemukan');
        const url = URL.createObjectURL(stored.blob);
        if(action==='open-doc') window.open(url, '_blank');
        else{
          const a = document.createElement('a');
          a.href = url; a.download = stored.name || doc.fileName || 'dokumen'; a.click();
        }
        setTimeout(()=>URL.revokeObjectURL(url), 60000);
      }catch(err){ console.error(err); toast('File dokumen tidak ditemukan di penyimpanan browser.', 'error'); }
      break;
    }
    case 'print-recap': printRecap(); break;
    case 'export-allowances': exportEntity('allowances'); break;
    case 'export-documents': exportEntity('documents'); break;
    case 'export-trainings': exportEntity('trainings'); break;
    case 'export-histories': exportEntity('histories'); break;
    case 'export-evaluations': exportEntity('evaluations'); break;
    case 'reset-data':
      confirmDialog('Hapus Semua Data', 'Seluruh data akan dikembalikan ke data contoh (demo) dan tautan file impor akan dilepas. Pastikan Anda sudah membuat cadangan Excel.', ()=>{
        data = clone(seed); data.updatedAt = new Date().toISOString();
        clearSources();
        HandleStore.delete(EXCEL_HANDLE_ID).catch(err=>console.warn(err));
        excelHandle = null; excelPermission = 'prompt';
        state.empPage = 1; state.empSearch=''; state.empDept=''; state.empStatus='';
        state.attMonth = todayISO().slice(0,7); state.attBank = '';
        saveData(); updateExcelUI(); toast('Data berhasil dikembalikan ke kondisi awal.', 'success');
      }, true); break;
  }
  if(el && el.dataset.page) navigate(el.dataset.page);
}

/* ---------- Cetak rekapitulasi ---------- */
function recapData(){
  const s = data.settings;
  const company = s.companyName || 'HRM Pro';
  const now = fmtDateTime(new Date().toISOString());
  const base = { company, date:now };
  const leaveList = data.leaves.filter(l=>state.leaveFilter==='Semua'||l.status===state.leaveFilter).sort((a,b)=>String(b.start).localeCompare(String(a.start)));
  const attPeriodNow = attPeriod(state.attMonth);
  const attEmployees = attFilteredEmployees();
  const attList = attRecords(attEmployees, attPeriodNow);
  const docList = filteredEntity('documents', state.docSearch, d=>(!state.docEmployee||d.employeeId===state.docEmployee)&&(!state.docType||d.type===state.docType));
  const allowanceList = filteredEntity('allowances', state.allowanceSearch, a=>!state.allowanceStatus||a.status===state.allowanceStatus);
  const trainingList = filteredEntity('trainings', state.trainingSearch, t=>!state.trainingStatus||t.status===state.trainingStatus);
  const historyList = filteredEntity('histories', state.historySearch, h=>!state.historyType||h.type===state.historyType);
  const evalList = filteredEntity('evaluations', state.evalSearch, v=>!state.evalStatus||v.status===state.evalStatus);
  const empName = id => { const e=empOf({employeeId:id}); return e?e.name:'-'; };
  const empNip = id => { const e=empOf({employeeId:id}); return e?e.nip:'-'; };
  const empDept = id => { const e=empOf({employeeId:id}); return e?e.department:'-'; };
  switch(state.page){
    case 'dashboard': return { ...base, title:'Rekapitulasi Dashboard', subtitle:'Ringkasan manajemen kepegawaian',
      summary:[['Total Karyawan',data.employees.length],['Karyawan Aktif',data.employees.filter(e=>e.status==='Aktif').length],['Departemen',data.departments.length],['Total Gaji/Bulan',rp(data.employees.reduce((s,e)=>s+(Number(e.salary)||0),0))],['Total Tunjangan/Bulan',rp(data.allowances.filter(a=>a.status==='Aktif'&&a.period==='Bulanan').reduce((s,a)=>s+(Number(a.amount)||0),0))],['Rata-rata Evaluasi',(()=>{const x=data.evaluations.map(v=>Number(v.score)||0).filter(Boolean);return x.length?Math.round(x.reduce((a,b)=>a+b,0)/x.length):0})()]],
      tableTitle:'Daftar Seluruh Karyawan', headers:['No','NIP','Nama','Departemen','Jabatan','Pendidikan','Status'],
      rows:sortEmployeesAZ(data.employees).map((e,i)=>[i+1,e.nip,e.name,e.department,e.position,e.education||'-',e.status]) };
    case 'employees': return { ...base, title:'Rekapitulasi Karyawan', subtitle:`Menampilkan ${filteredEmployees().length} karyawan sesuai filter`,
      summary:[['Total Ditampilkan',filteredEmployees().length],['Aktif',filteredEmployees().filter(e=>e.status==='Aktif').length],['Total Gaji',rp(filteredEmployees().reduce((s,e)=>s+(Number(e.salary)||0),0))],['Total Tunjangan',rp(filteredEmployees().reduce((s,e)=>s+monthlyAllowance(e.id),0))]],
      tableTitle:'Daftar Karyawan', headers:['No','NIP','Nama','Departemen','Jabatan','Pendidikan','Status','Gaji Pokok','Tunjangan/Bln'],
      rows:sortEmployeesAZ(filteredEmployees()).map((e,i)=>[i+1,e.nip,e.name,e.department,e.position,e.education||'-',e.status,rp(e.salary),rp(monthlyAllowance(e.id))]) };
    case 'departments': return { ...base, title:'Rekapitulasi Departemen', subtitle:`${data.departments.length} unit kerja`,
      summary:[['Total Departemen',data.departments.length],['Total Karyawan',data.employees.length],['Total Gaji',rp(data.employees.reduce((s,e)=>s+(Number(e.salary)||0),0))]],
      tableTitle:'Daftar Departemen', headers:['No','Nama Departemen','Kepala','Jumlah Karyawan','Total Gaji'],
      rows:data.departments.map((d,i)=>[i+1,d.name,d.head||'-',data.employees.filter(e=>e.department===d.name).length,rp(data.employees.filter(e=>e.department===d.name).reduce((s,e)=>s+(Number(e.salary)||0),0))]) };
    case 'allowances': return { ...base, title:'Rekapitulasi Tunjangan', subtitle:`${allowanceList.length} tunjangan sesuai filter`,
      summary:[['Jumlah Tunjangan',allowanceList.length],['Aktif',allowanceList.filter(a=>a.status==='Aktif').length],['Total Bulanan',rp(allowanceList.filter(a=>a.status==='Aktif'&&a.period==='Bulanan').reduce((s,a)=>s+(Number(a.amount)||0),0))]],
      tableTitle:'Daftar Tunjangan', headers:['No','Nama Karyawan','Jenis','Nominal','Periode','Status','Tanggal Mulai'],
      rows:allowanceList.map((a,i)=>[i+1,empName(a.employeeId),a.type,rp(a.amount),a.period,a.status,fmtDate(a.start)]) };
    case 'leaves': return { ...base, title:'Rekapitulasi Cuti & Izin', subtitle:`Status: ${state.leaveFilter} · ${leaveList.length} pengajuan`,
      summary:[['Total Pengajuan',leaveList.length],['Disetujui',leaveList.filter(l=>l.status==='Disetujui').length],['Pending',leaveList.filter(l=>l.status==='Pending').length],['Ditolak',leaveList.filter(l=>l.status==='Ditolak').length]],
      tableTitle:'Daftar Pengajuan', headers:['No','Nama Karyawan','Jenis Cuti','Periode','Alasan','Status'],
      rows:leaveList.map((l,i)=>[i+1,empName(l.employeeId),l.type,`${fmtDate(l.start)} – ${fmtDate(l.end)}`,l.reason,l.status]) };
    case 'attendance': {
      const counts = {};
      ATT_CODES.forEach(c=>counts[c]=attList.filter(a=>a.code===c).length);
      const codeMap = attCodeMap(attList);
      return { ...base, title:'Laporan Absensi & Kehadiran',
        subtitle:`${attEmployees.length} karyawan · ${attPeriodNow.start} s/d ${attPeriodNow.end} · ${state.attBank||'Semua Bank'}`,
        summary:ATT_CODES.map(c=>[`${c} · ${ATT_LABELS[c]}`,counts[c]]),
        tableTitle:'Rekap Kehadiran per Karyawan',
        headers:['No','NIK','Nama Karyawan','Divisi',...attPeriodNow.dates.map(d=>d.slice(8)),...ATT_CODES,'U. Makan','U. Transport'],
        rows:attEmployees.map((e,i)=>{
          const c = attCounts(attList,e.id);
          return [i+1,e.nip,e.name,e.department||'-',
            ...attPeriodNow.dates.map(d=>isWeekendISO(d)?'-':(codeMap.get(e.id+'|'+d)||'')),
            ...ATT_CODES.map(k=>c[k]||0),
            rp((c.H||0)*(Number(e.mealRate)||0)),rp((c.H||0)*(Number(e.transportRate)||0))];
        }) };
    }
    case 'documents': return { ...base, title:'Rekapitulasi Arsip Dokumen', subtitle:`${docList.length} dokumen kepegawaian`,
      summary:[['Total Dokumen',docList.length],['PKWT',docList.filter(d=>d.type==='PKWT').length],['PKWTT',docList.filter(d=>d.type==='PKWTT').length],['Sudah Diunggah',docList.filter(d=>d.fileId).length]],
      tableTitle:'Daftar Dokumen', headers:['No','Nama Karyawan','Jenis','Nama / Nomor','File','Tanggal'],
      rows:docList.map((d,i)=>[i+1,empName(d.employeeId),d.type,d.name,d.fileName||d.location||'-',fmtDate(d.date)]) };
    case 'trainings': return { ...base, title:'Rekapitulasi Riwayat Training', subtitle:`${trainingList.length} pelatihan`,
      summary:[['Total Training',trainingList.length],['Selesai',trainingList.filter(t=>t.status==='Selesai').length],['Berlangsung',trainingList.filter(t=>t.status==='Berlangsung').length],['Total Durasi',trainingList.reduce((s,t)=>s+(Number(t.hours)||0),0)+' jam']],
      tableTitle:'Daftar Training', headers:['No','Nama Karyawan','Nama Training','Penyelenggara','Periode','Durasi','Status'],
      rows:trainingList.map((t,i)=>[i+1,empName(t.employeeId),t.name,t.provider||'-',`${fmtDate(t.start)} – ${fmtDate(t.end)}`,t.hours?t.hours+' jam':'-',t.status]) };
    case 'histories': return { ...base, title:'Rekapitulasi Riwayat Kepegawaian', subtitle:`${historyList.length} catatan riwayat`,
      summary:[['Total Riwayat',historyList.length],['Tercatat',new Set(historyList.map(h=>h.employeeId)).size+' karyawan']],
      tableTitle:'Daftar Riwayat', headers:['No','Nama Karyawan','Tanggal','Jenis','Judul / Peristiwa','Keterangan'],
      rows:historyList.map((h,i)=>[i+1,empName(h.employeeId),fmtDate(h.date),h.type,h.title,h.description||'-']) };
    case 'evaluations': return { ...base, title:'Rekapitulasi Evaluasi Karyawan', subtitle:`${evalList.length} evaluasi`,
      summary:[['Total Evaluasi',evalList.length],['Selesai',evalList.filter(v=>v.status==='Selesai').length],['Draft',evalList.filter(v=>v.status==='Draft').length],['Rata-rata Skor',evalList.length?Math.round(evalList.reduce((s,v)=>s+(Number(v.score)||0),0)/evalList.length):0]],
      tableTitle:'Daftar Evaluasi', headers:['No','Nama Karyawan','Periode','Penilai','Skor','Kategori','Status'],
      rows:evalList.map((v,i)=>[i+1,empName(v.employeeId),v.period,v.evaluator||'-',v.score,v.category||'-',v.status]) };
    default: return { ...base, title:'Rekapitulasi Pengaturan & Data', subtitle:'Profil perusahaan dan ringkasan penyimpanan',
      summary:[['Karyawan',data.employees.length],['Departemen',data.departments.length],['Dokumen',data.documents.length],['Tunjangan',data.allowances.length],['Training',data.trainings.length],['Evaluasi',data.evaluations.length]],
      tableTitle:'Informasi Perusahaan & Sistem', headers:['Keterangan','Nilai'],
      rows:[['Nama Perusahaan',s.companyName],['Email',s.companyEmail],['Telepon',s.companyPhone],['Alamat',s.companyAddress],['Kunci Penyimpanan',STORAGE_KEY],['Terakhir Diperbarui',fmtDateTime(data.updatedAt)]] };
  }
}
function printRecap(){
  const r = recapData();
  const summary = r.summary.map(([label,value])=>`<div class="print-summary-item"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('');
  const head = r.headers.map(h=>`<th>${esc(h)}</th>`).join('');
  const body = r.rows.length ? r.rows.map(row=>`<tr>${row.map(cell=>`<td>${esc(cell)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${r.headers.length}" class="print-empty">Tidak ada data pada filter ini.</td></tr>`;
  $('#printArea').innerHTML = `
    <div class="print-head">
      <div><div class="print-logo">${esc(r.company)}</div><h1>${esc(r.title)}</h1><p>${esc(r.subtitle)}</p></div>
      <div class="print-meta">Dicetak: ${esc(r.date)}<br>Dibuat oleh: Admin HRD<br>HRM Pro</div>
    </div>
    <div class="print-summary">${summary}</div>
    <h2>${esc(r.tableTitle)}</h2>
    <table class="print-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
    <div class="print-footer"><span>${esc(r.company)} — ${esc(r.title)}</span><span>Dokumen ini dihasilkan otomatis oleh HRM Pro</span></div>`;
  window.print();
}

/* ---------- Event Listener ---------- */
document.addEventListener('click', e=>{
  const pageEl = e.target.closest('[data-page]');
  if(pageEl && !pageEl.classList.contains('nav-item')){ navigate(pageEl.dataset.page); return; }
  const navEl = e.target.closest('.nav-item');
  if(navEl){ navigate(navEl.dataset.page); return; }
  const tab = e.target.closest('[data-leave-filter]');
  if(tab){ state.leaveFilter = tab.dataset.leaveFilter; renderLeaves(); return; }
  const actionEl = e.target.closest('[data-action]');
  if(actionEl){ handleAction(actionEl.dataset.action, actionEl.dataset.id, actionEl); return; }
  if(e.target.dataset.backdrop){ closeModal(); }
  if(e.target.id==='overlay'){ $('#sidebar').classList.remove('open'); $('#overlay').classList.remove('show'); }
});
document.addEventListener('submit', e=>{
  const f = e.target;
  const formId = f.getAttribute('id');
  const ours = new Set(['loginForm','changePasswordForm','entityForm','employeeForm','departmentForm','leaveForm','settingsForm']);
  if(!ours.has(formId)) return; // let other modules (HRMS) handle their forms
  e.preventDefault();
  if(formId==='loginForm'){ handleLoginSubmit(f); return; }
  if(formId==='changePasswordForm'){ handleChangePasswordSubmit(f); return; }
  if(formId==='entityForm') saveEntity(f);
  else if(formId==='employeeForm') saveEmployee(f);
  else if(formId==='departmentForm') saveDepartment(f);
  else if(formId==='leaveForm') saveLeave(f);
  else if(formId==='settingsForm'){
    const fd = new FormData(f);
    data.settings = {
      companyName:String(fd.get('companyName')||'').trim(),
      companyEmail:String(fd.get('companyEmail')||'').trim(),
      companyPhone:String(fd.get('companyPhone')||'').trim(),
      companyAddress:String(fd.get('companyAddress')||'').trim()
    };
    saveData(); toast('Pengaturan perusahaan berhasil disimpan.', 'success');
  }
});
document.addEventListener('input', e=>{
  const id = e.target.id;
  if(id==='empSearch'){ state.empSearch = e.target.value; state.empPage=1; renderEmployees(); }
  else if(id==='allowanceSearch'){ state.allowanceSearch = e.target.value; renderAllowances(); }
  else if(id==='docSearch'){ state.docSearch = e.target.value; renderDocuments(); }
  else if(id==='trainingSearch'){ state.trainingSearch = e.target.value; renderTrainings(); }
  else if(id==='historySearch'){ state.historySearch = e.target.value; renderHistories(); }
  else if(id==='evalSearch'){ state.evalSearch = e.target.value; renderEvaluations(); }
  else if(id==='attImportStart' || id==='attImportEnd'){
    const startEl = $('#attImportStart'), endEl = $('#attImportEnd'), monthEl = $('#attImportMonth');
    const s = startEl?.value || '', en = endEl?.value || '';
    if(monthEl){
      const report = pendingAttImport?.reportPeriod;
      const exact = (pendingAttImport?.months||[]).find(m=>{
        const b = monthBounds(m, report?.start, report?.end);
        return b && b.start===s && b.end===en;
      });
      monthEl.value = exact || 'custom';
    }
    if(pendingAttImport) pendingAttImport.range = { start:s, end:en };
    updateAttImportPreview();
  }
});
document.addEventListener('change', e=>{
  const t = e.target;
  if(t.id==='empDeptFilter'){ state.empDept=t.value; state.empPage=1; renderEmployees(); }
  else if(t.id==='empStatusFilter'){ state.empStatus=t.value; state.empPage=1; renderEmployees(); }
  else if(t.id==='empSort'){ state.empSort=t.value; renderEmployees(); }
  else if(t.id==='attImportMonth'){ applyAttImportMonth(); }
  else if(t.id==='attMonth'){ state.attMonth=t.value||todayISO().slice(0,7); persistAttUI(); renderAttendance(); }
  else if(t.id==='attBankFilter'){ state.attBank=t.value; persistAttUI(); renderAttendance(); }
  else if(t.id==='allowanceStatusFilter'){ state.allowanceStatus=t.value; renderAllowances(); }
  else if(t.id==='docEmployeeFilter'){ state.docEmployee=t.value; renderDocuments(); }
  else if(t.id==='docTypeFilter'){ state.docType=t.value; renderDocuments(); }
  else if(t.id==='trainingStatusFilter'){ state.trainingStatus=t.value; renderTrainings(); }
  else if(t.id==='historyTypeFilter'){ state.historyType=t.value; renderHistories(); }
  else if(t.id==='evalStatusFilter'){ state.evalStatus=t.value; renderEvaluations(); }
  else if(t.id==='fileInput' && t.files[0]){ handleImportFile(t.files[0]); }
  else if(t.id==='attFileInput' && t.files[0]){ handleAttImportFile(t.files[0]); }
});
document.addEventListener('keydown', e=>{
  if(e.key==='Escape') closeModal();
  if(e.key==='Enter' && e.target.id==='globalSearch'){
    state.empSearch = e.target.value.trim(); state.empPage=1; navigate('employees'); renderEmployees();
  }
});
$('#btnEmpPrev').addEventListener('click', ()=>{ if(state.empPage>1){state.empPage--;renderEmployees();} });
$('#btnEmpNext').addEventListener('click', ()=>{ state.empPage++; renderEmployees(); });
$('#menuBtn').addEventListener('click', ()=>{ $('#sidebar').classList.toggle('open'); $('#overlay').classList.toggle('show'); });
$('#notifBtn').addEventListener('click', ()=>{
  const n = data.leaves.filter(l=>l.status==='Pending').length;
  toast(n ? `Ada ${n} pengajuan cuti menunggu persetujuan.` : 'Tidak ada notifikasi baru.', n?'warning':'info');
});
$('#btnLogout')?.addEventListener('click', ()=>{ logout(); toast('Anda telah keluar.', 'info'); });
$('#btnCancelPasswordChange')?.addEventListener('click', ()=>{ auth.pending=null; showAuth('login'); $('#loginForm')?.reset(); });

/* ---------- Init ---------- */
window.addEventListener('afterprint', ()=>{ $('#printArea').innerHTML = ''; });
if(isLoggedIn()){
  bootAfterAuth();
}else{
  showAuth(auth.pending ? 'change' : 'login');
}
