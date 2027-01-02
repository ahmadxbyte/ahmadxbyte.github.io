# ManageMoney Web Push Worker (Cloudflare Free Tier)

Mengirim notifikasi **Web Push asli** (RFC 8291 `aes128gcm` + RFC 8292 VAPID ES256) saat browser/PWA tertutup untuk:
- **Android** (Chrome / Edge / Firefox via FCM)
- **iOS 16.4+** (PWA *Add to Home Screen* via APNs)
- **Desktop** (Chrome / Edge / Firefox)

Pengingat harian yang dikirim otomatis setiap **08:00 WIB**:
1. **H-1 sebelum Tanggal Awal Siklus** (`monthStartDay`) agar user siap membagi gaji ke Kantong & Investasi (jatah harian otomatis dikunci di **H+1**).
2. **Pengingat Kantong Tagihan** (H-1, hari jatuh tempo, dan lewat jatuh tempo selama belum dibayar di bulan berjalan).

## Langkah Aktivasi

### 1. Generate VAPID Keys & Secret
```bash
node push-worker/generate-vapid.mjs
```
Simpan outputnya (jangan commit `VAPID_PRIVATE_KEY` dan `PUSH_CRON_SECRET` ke git).

### 2. Pasang di Google Apps Script (GAS)
1. Copy isi `gas/Code.gs` terbaru ke project Apps Script lalu **Deploy → Manage deployments → Edit → New version**.
2. Buka **Project Settings → Script Properties**, tambahkan:
   - `VAPID_PUBLIC_KEY` = (dari langkah 1)
   - `PUSH_CRON_SECRET` = (dari langkah 1)

### 3. Deploy Cloudflare Worker (Gratis)
1. Edit `push-worker/wrangler.toml`:
   - `GAS_WEBAPP_URL` = URL `/exec` Web App GAS kamu
   - `VAPID_PUBLIC_KEY` = (dari langkah 1)
   - `VAPID_SUBJECT` = `mailto:emailmu@domain.com`
2. Masuk ke folder `push-worker` dan jalankan:
```bash
cd push-worker
npx wrangler login
npx wrangler secret put VAPID_PRIVATE_KEY
npx wrangler secret put PUSH_CRON_SECRET
npx wrangler deploy
```

### 4. Uji Coba Manual
```bash
curl -X POST https://managemoney-push.<subdomain>.workers.dev/trigger \
  -H "Authorization: Bearer <PUSH_CRON_SECRET>"
```

### 5. Aktivasi di HP User
- **Android**: buka web di Chrome / install PWA → Pengaturan → Aplikasi & Notifikasi → **Izinkan** Notifikasi Web Push.
- **iOS**: wajib *Share → Add to Home Screen* dulu → buka dari icon Home Screen → Pengaturan → Aplikasi & Notifikasi → **Izinkan**.
