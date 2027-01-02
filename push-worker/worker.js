/**
 * ManageMoney — Zero-dependency Cloudflare Worker for Web Push (RFC 8291 + RFC 8292)
 * Works on Android (FCM), iOS 16.4+ PWA (APNs), and Desktop browsers.
 */

const ENC = new TextEncoder();

function b64UrlToBytes(str) {
  const b64 = String(str || '').trim().replace(/-/g, '+').replace(/_/g, '/');
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(b64 + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToB64Url(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function concatBytes(...chunks) {
  let len = 0;
  for (const c of chunks) len += c.byteLength;
  const out = new Uint8Array(len);
  let offset = 0;
  for (const c of chunks) {
    out.set(c instanceof Uint8Array ? c : new Uint8Array(c), offset);
    offset += c.byteLength;
  }
  return out;
}

async function hkdfDerive(ikmBytes, saltBytes, infoBytes, lengthBytes) {
  const key = await crypto.subtle.importKey('raw', ikmBytes, 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt: saltBytes, info: infoBytes },
    key,
    lengthBytes * 8
  );
  return new Uint8Array(bits);
}

async function importVapidPrivateKey(publicKeyB64Url, privateKeyB64Url) {
  const pub = b64UrlToBytes(publicKeyB64Url);
  if (pub.length !== 65 || pub[0] !== 4) {
    throw new Error('VAPID_PUBLIC_KEY must be an uncompressed 65-byte P-256 key (base64url).');
  }
  const x = bytesToB64Url(pub.slice(1, 33));
  const y = bytesToB64Url(pub.slice(33, 65));
  const d = String(privateKeyB64Url || '').trim();
  return crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x, y, d, ext: true },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );
}

export async function createVapidAuthHeader(endpoint, subject, publicKeyB64Url, privateKeyB64Url) {
  const origin = new URL(endpoint).origin;
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const header = bytesToB64Url(ENC.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = bytesToB64Url(ENC.encode(JSON.stringify({ aud: origin, exp, sub: subject })));
  const signingInput = ENC.encode(`${header}.${claims}`);
  const key = await importVapidPrivateKey(publicKeyB64Url, privateKeyB64Url);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, signingInput));
  const jwt = `${header}.${claims}.${bytesToB64Url(sig)}`;
  return `vapid t=${jwt}, k=${publicKeyB64Url.trim()}`;
}

export async function encryptWebPushPayload(payloadJson, p256dhB64Url, authB64Url) {
  const uaPublicBytes = b64UrlToBytes(p256dhB64Url);
  const authSecret = b64UrlToBytes(authB64Url);
  if (uaPublicBytes.length !== 65 || uaPublicBytes[0] !== 4) {
    throw new Error('Invalid subscriber p256dh public key.');
  }

  const uaPublicKey = await crypto.subtle.importKey(
    'raw',
    uaPublicBytes,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );
  const localKeys = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublicBytes = new Uint8Array(await crypto.subtle.exportKey('raw', localKeys.publicKey));
  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: uaPublicKey }, localKeys.privateKey, 256)
  );

  // RFC 8291 §3.3 Key Derivation
  const keyInfo = concatBytes(ENC.encode('WebPush: info\0'), uaPublicBytes, asPublicBytes);
  const ikm = await hkdfDerive(ecdhSecret, authSecret, keyInfo, 32);

  // RFC 8188 aes128gcm Content Encryption
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cekBytes = await hkdfDerive(ikm, salt, ENC.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdfDerive(ikm, salt, ENC.encode('Content-Encoding: nonce\0'), 12);

  const cek = await crypto.subtle.importKey('raw', cekBytes, { name: 'AES-GCM' }, false, ['encrypt']);
  const plaintext = concatBytes(ENC.encode(payloadJson), new Uint8Array([0x02]));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, cek, plaintext));

  const rs = new Uint8Array(4);
  new DataView(rs.buffer).setUint32(0, 4096, false);
  const idlen = new Uint8Array([asPublicBytes.length]);
  return concatBytes(salt, rs, idlen, asPublicBytes, ciphertext);
}

async function sendWebPush(job, env) {
  const payload = JSON.stringify({
    title: job.title || 'ManageMoney',
    body: job.body || '',
    tag: job.tag || undefined,
    icon: './apple-touch-icon.png',
    badge: './assets/icon.svg',
    data: { url: job.url || './' },
  });
  const body = await encryptWebPushPayload(payload, job.p256dh, job.auth);
  const authorization = await createVapidAuthHeader(
    job.endpoint,
    env.VAPID_SUBJECT || 'mailto:admin@e-management.my.id',
    env.VAPID_PUBLIC_KEY,
    env.VAPID_PRIVATE_KEY
  );
  const res = await fetch(job.endpoint, {
    method: 'POST',
    headers: {
      Authorization: authorization,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '86400',
      Urgency: 'high',
    },
    body,
  });
  return { endpoint: job.endpoint, status: res.status, ok: res.ok };
}

async function callGas(env, action, payload = {}) {
  const res = await fetch(env.GAS_WEBAPP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action,
      payload: { ...payload, cron_secret: env.PUSH_CRON_SECRET },
    }),
    redirect: 'follow',
  });
  const json = await res.json();
  if (!json?.ok) throw new Error(json?.error || `GAS ${action} failed`);
  return json.data;
}

export async function runPushDispatch(env) {
  if (!env.GAS_WEBAPP_URL || !env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY || !env.PUSH_CRON_SECRET) {
    throw new Error('Missing required Worker env/secret variables.');
  }
  const data = await callGas(env, 'getDuePushJobs');
  const jobs = Array.isArray(data?.jobs) ? data.jobs : [];
  if (!jobs.length) return { date: data?.date || '', total: 0, sent: 0, failed: 0, pruned: 0 };

  let sent = 0;
  let failed = 0;
  const expiredEndpoints = new Set();
  const batchSize = 10;

  for (let i = 0; i < jobs.length; i += batchSize) {
    const chunk = jobs.slice(i, i + batchSize);
    const results = await Promise.allSettled(chunk.map((j) => sendWebPush(j, env)));
    for (let k = 0; k < results.length; k++) {
      const r = results[k];
      if (r.status === 'fulfilled' && r.value.ok) {
        sent++;
      } else {
        failed++;
        const st = r.status === 'fulfilled' ? r.value.status : 0;
        if (st === 404 || st === 410) {
          expiredEndpoints.add(chunk[k].endpoint);
        }
      }
    }
  }

  let pruned = 0;
  if (expiredEndpoints.size > 0) {
    const pr = await callGas(env, 'prunePushSubscriptions', { endpoints: Array.from(expiredEndpoints) }).catch(() => ({ removed: 0 }));
    pruned = Number(pr?.removed || 0);
  }
  return { date: data?.date || '', total: jobs.length, sent, failed, pruned };
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(runPushDispatch(env));
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/health') {
      return Response.json({ ok: true, service: 'managemoney-push' });
    }
    if (request.method === 'POST' && url.pathname === '/trigger') {
      const auth = request.headers.get('Authorization') || '';
      if (!env.PUSH_CRON_SECRET || auth !== `Bearer ${env.PUSH_CRON_SECRET}`) {
        return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
      }
      try {
        const result = await runPushDispatch(env);
        return Response.json({ ok: true, result });
      } catch (err) {
        return Response.json({ ok: false, error: err?.message || String(err) }, { status: 500 });
      }
    }
    return new Response('Not found', { status: 404 });
  },
};
