# HRM Pro

Aplikasi web HRM (manajemen karyawan) statis berbasis HTML, CSS, dan JavaScript.

## Fitur utama
- Dashboard, data karyawan, departemen, cuti/izin, absensi matriks, tunjangan, dokumen, training, riwayat, evaluasi.
- Penyimpanan lokal di browser (`localStorage` + IndexedDB untuk file dokumen).
- Impor/ekspor Excel/CSV.
- Cetak rekap per menu.
- **Koneksi Excel langsung** (Chrome/Edge desktop): hubungkan workbook, muat data terbaru, dan simpan perubahan kembali ke file Excel.
- **Login karyawan** memakai NIP. Password awal = NIP dan wajib diganti saat pertama masuk.
- **Akun otomatis di Akses & Keamanan**: setiap karyawan langsung memiliki akun (username = NIP) tanpa input manual.

## Login
- Admin demo: `admin` / `admin123`.
- Karyawan: username = NIP, password awal = NIP. Ganti password sebelum masuk dashboard.
- Akun karyawan muncul otomatis di menu **Akses & Keamanan** dan tersinkron dengan data karyawan.

## Jalankan secara lokal
Karena ini aplikasi statis, Anda bisa membuka `index.html` langsung. Untuk fitur koneksi Excel langsung (File System Access API), gunakan browser Chromium terbaru dan jalankan lewat server lokal/HTTPS.

Contoh server lokal (jika Python tersedia):

```bash
python -m http.server 8000
```

Lalu buka `http://localhost:8000/`.

## Hosting di GitHub Pages
Proyek ini sudah siap untuk GitHub Pages (static site).

### Opsi A - Upload lewat GitHub Web (tanpa Git)
1. Buat repository baru di GitHub (mis. `hrm-pro`).
2. Klik **Add file -> Upload files**.
3. Upload isi folder proyek ini (`index.html`, `app.js`, `styles.css`, `landing.html`, `dashboard.html`, `motion.css`, `motion.js`, dan folder `.github` bila ada).
4. Buka **Settings -> Pages**.
5. Pada **Build and deployment** pilih:
   - Source: **Deploy from a branch**
   - Branch: **main** (atau `master`) / folder **/(root)**
6. Simpan. URL akan muncul seperti `https://<username>.github.io/<repo>/`.

### Opsi B - Pakai Git (disarankan)
Di folder proyek:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<username>/<repo>.git
git push -u origin main
```

Lalu aktifkan GitHub Pages seperti langkah 4-6 di atas.

## Catatan penting
- Data aplikasi tersimpan di browser perangkat pengguna (bukan di server GitHub).
- Koneksi Excel langsung membutuhkan browser yang mendukung File System Access API (Chrome/Edge desktop) dan konteks aman (HTTPS/localhost).
- Untuk menyimpan kembali ke workbook yang sama, gunakan format `.xlsx`.
- Autentikasi berjalan di sisi klien untuk aplikasi statis ini. Untuk produksi multi-pengguna, gunakan backend/SSO.
