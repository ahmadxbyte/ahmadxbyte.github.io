# Migrasi Google Sheets → MySQL (InfinityFree) — v2.0.0-beta.2

Paket ini **100% non-destruktif**: Google Sheets tidak pernah diubah/dihapus sehingga jika ada kegagalan di MySQL, aplikasi tetap bisa kembali ke GAS + Sheets kapan saja.

## Langkah Menjalankan Migrasi SQL

1. **Buat Struktur Tabel (`schema.sql`)**
   - Buka **phpMyAdmin** di panel InfinityFree, pilih database MySQL Anda.
   - Masuk ke tab **SQL** atau **Import**, lalu jalankan [schema.sql](file:///Users/macprom12020/Documents/managemoney/mysql/schema.sql).
   - Ini akan membuat 19 tabel (`users`, `wallets`, `transactions`, `budgets`, `goals`, `documents`, `assets`, `subscriptions`, dll.) secara idempotent (`CREATE TABLE IF NOT EXISTS`).

2. **Generate Data SQL dari Google Sheets (`export_to_mysql_sql.gs`)**
   - Buka editor Google Apps Script yang terhubung ke Spreadsheet Anda.
   - Tambahkan script baru (misal `ExportMysql.gs`) dan paste isi [export_to_mysql_sql.gs](file:///Users/macprom12020/Documents/managemoney/mysql/export_to_mysql_sql.gs).
   - Pilih fungsi `exportAllSheetsToMySqlSql` lalu klik **Run**.
   - File **`managemoney_mysql_migration.sql`** akan otomatis muncul di Google Drive Anda (berisi seluruh `INSERT INTO ... ON DUPLICATE KEY UPDATE` dalam `START TRANSACTION; ... COMMIT;` + query verifikasi `COUNT(*)`).

3. **Jalankan Data SQL di MySQL**
   - Download `managemoney_mysql_migration.sql` dari Google Drive.
   - Import / paste ke tab **SQL** di phpMyAdmin InfinityFree dan jalankan.
   - Cek hasil query `SELECT ... actual_rows, expected_rows` di bagian bawah output untuk memastikan **100% jumlah baris cocok**.
