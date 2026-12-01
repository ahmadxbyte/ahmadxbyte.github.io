# PHP REST API + MySQL (`v2.0.0-beta.2`)

1. Copy `api/config.example.php` menjadi `api/config.php` di folder `htdocs/api/` pada hosting InfinityFree Anda.
2. Isi kredensial MySQL InfinityFree (`db_host`, `db_name`, `db_user`, `db_pass`) dan `hmac_secret` acak minimal 32 karakter.
3. Upload `api/index.php` dan `api/config.php` ke `htdocs/api/`.
4. Di browser console / pengaturan `v2.0.0-beta.2`, set `localStorage.setItem('mm_v2_mysql_api_url', 'https://domain-anda/api/index.php')` untuk menguji routing MySQL. Jika kosong atau gagal/terblokir CORS, `v2.0.0-beta.2` otomatis fallback ke Google Apps Script.
