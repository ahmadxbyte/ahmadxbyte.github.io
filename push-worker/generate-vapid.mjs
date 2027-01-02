import crypto from 'node:crypto';

const ecdh = crypto.createECDH('prime256v1');
ecdh.generateKeys();

const publicKey = ecdh.getPublicKey(null, 'uncompressed').toString('base64url');
const privateKey = ecdh.getPrivateKey().toString('base64url');
const cronSecret = crypto.randomBytes(32).toString('base64url');

console.log('=== Simpan di tempat aman (JANGAN di-commit ke Git) ===\n');
console.log('VAPID_PUBLIC_KEY  :', publicKey);
console.log('VAPID_PRIVATE_KEY :', privateKey);
console.log('PUSH_CRON_SECRET  :', cronSecret);
console.log('\nPaste VAPID_PUBLIC_KEY & PUSH_CRON_SECRET ke:');
console.log('  Google Apps Script -> Project Settings -> Script Properties');
console.log('Lalu set VAPID_PRIVATE_KEY & PUSH_CRON_SECRET ke Cloudflare Worker via:');
console.log('  npx wrangler secret put VAPID_PRIVATE_KEY');
console.log('  npx wrangler secret put PUSH_CRON_SECRET');
