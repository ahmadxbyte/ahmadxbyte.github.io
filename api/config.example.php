<?php
// Copy file ini menjadi `api/config.php` di hosting InfinityFree Anda.
// JANGAN commit `api/config.php` ke GitHub (hanya `config.example.php`).

return [
    'db_host' => 'sqlXXX.infinityfree.com', // Ganti dengan MySQL Hostname dari panel InfinityFree
    'db_name' => 'if0_XXXXXXX_managemoney', // Ganti dengan nama database MySQL Anda
    'db_user' => 'if0_XXXXXXX',             // Ganti dengan MySQL Username Anda
    'db_pass' => 'PASSWORD_MYSQL_ANDA',     // Ganti dengan MySQL Password Anda
    'hmac_secret' => 'GANTI_DENGAN_SECRET_ACAK_PANJANG_MIN_32_KARAKTER',
    'allowed_origins' => [
        'https://e-management.my.id',
        'https://ahmadxbyte.github.io',
        'http://localhost:8080',
        'http://127.0.0.1:8080',
    ],
];
