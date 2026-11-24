# ManageMoney — Aplikasi Manajemen Keuangan & Arsip Bukti Kwitansi

Aplikasi web manajemen keuangan multi-user berbasis HTML/CSS/JS statis dengan backend **Google Apps Script**, database **Google Spreadsheet**, dan penyimpanan foto bukti kwitansi/dokumentasi ke **Google Drive**.

## Fitur Utama
- **Autentikasi Akun**: Daftar & Login per user (`SHA-256 + salt` dan token HMAC) dengan isolasi data per `user_id`.
- **Dashboard Ringkasan**: Total saldo aktif, pemasukan, pengeluaran, arus kas bersih, grafik tren 6 bulan, dan rincian per kategori.
- **Transaksi**: Catat pemasukan, pengeluaran, transfer antar dompet, status pembayaran (`Lunas`, `Pending`, `Cicilan`), filter, ekspor CSV, serta upload **foto bukti kwitansi** langsung saat mencatat transaksi.
- **Dompet & Rekening**: Kas tunai, rekening bank, e-wallet, kartu kredit dengan saldo terhitung otomatis.
- **Anggaran Bulanan**: Target batas pengeluaran per kategori lengkap dengan indikator progres.
- **Kwitansi & Dokumentasi**: Galeri arsip foto kwitansi dan dokumentasi keuangan yang tersimpan di Google Drive.
- **Mode Demo Lokal**: Jika URL Google Apps Script belum diisi, aplikasi berjalan otomatis menggunakan `localStorage` untuk uji coba lokal.

---

## Setup Google Sheet & Google Drive (`gas/Code.gs`)

1. Buka [Google Sheets](https://sheets.google.com) dan buat spreadsheet baru (misal: `ManageMoney DB`).
2. Buka **Extensions → Apps Script**.
3. Hapus kode default, lalu salin seluruh isi file `gas/Code.gs` ke editor Apps Script dan simpan (`Cmd+S` / `Ctrl+S`).
4. **Beri izin Google Drive**: Pilih fungsi `authorizeDrive` di toolbar editor Apps Script, lalu klik **Run** dan setujui akses (*Allow*) agar script bisa membuat folder & menyimpan file ke Google Drive.
5. Klik **Deploy → New deployment**:
   - **Select type**: `Web app`
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
6. Salin **Web app URL** (`https://script.google.com/macros/s/.../exec`).

> Tab Sheet (`users`, `wallets`, `transactions`, `budgets`, `documents`, `activity_logs`) dan folder Google Drive (`ManageMoney - Bukti & Dokumentasi`) akan dibuat otomatis pada penggunaan pertama.

---

## Menghubungkan ke Frontend
1. Buka `index.html` secara lokal (atau lewat server statis lokal seperti `python3 -m http.server`).
2. Klik **Konfigurasi URL Google Apps Script** di halaman login (atau di menu **Pengaturan** setelah masuk), lalu tempel Web App URL Anda.
3. Atau enkripsi (seal) URL Web App Anda agar aman di repository publik (`ahmadxbyte.github.io`):
   ```bash
   node scripts/vault.mjs seal "https://script.google.com/macros/s/.../exec" "<OWNER_KEY>"
   ```
   Lalu tempel `SEALED_API_HOST`, `SEALED_API_OWNER`, dan `OWNER_KEY_HASH` ke bagian atas `app.js`.

---

## Enkripsi Backend (`scripts/vault.mjs`)
File `gas/Code.gs` dikecualikan di `.gitignore` dan disimpan dalam bentuk terenkripsi AES-256-GCM (`gas/Code.gs.enc`):
- **Enkripsi (Lock)**:
  ```bash
  node scripts/vault.mjs lock "<OWNER_KEY>"
  ```
- **Dekripsi (Unlock)** (terproteksi batas 3x salah kunci / lock 15 menit):
  ```bash
  node scripts/vault.mjs unlock "<OWNER_KEY>"
  ```
