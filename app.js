/**
 * Manage My Money Frontend Controller
 * Mendukung Google Apps Script Web App (Google Sheet + Google Drive)
 * serta Mode Demo Lokal (localStorage) otomatis bila URL API belum diisi.
 */

const APP_VERSION = '5.0.0';
const BETA_APP_VERSION = '5.0.0';

// --- Origin Lock & Encrypted API Config ---
const SEALED_API_HOST = 'CAt0+XVs3/PKcCgXHkW9E+g38tHdgSxrS2fkQiGRvmVPDC/ITTCJv9tqADInQ/1C9Azv+PLBIkBjPv9BLdGIfhQvU/FeBMGxyWk+Bxd2pT3LIfvu6P8HQmExwRMLh4FhBRhYzUwQg5PoPD8GC1I=';
const SEALED_API_OWNER = 'jhdNgAs7m2hWzc2O4NcaeM5W/uLDNwu/AlGJtog1SzvJEBaxM2fNJEfX5avZ0Vop0m3jy+x3BZQqCJK1hHV9IJIzaoggU4UqVdTbnunkAlbtQPfd9kkgligHrOeiI3Q/gwRhtDJHxwh0gdqf9cA=';
const OWNER_KEY_HASH = 'e66339f07801b44725aebfe790a3341fa139998ea61968d06f7ee4d7eb472448';
const OWNER_KEY_STORAGE = 'managemoney_owner_key';

function sha256BytesSync(str) {
  const utf8 = unescape(encodeURIComponent(str));
  const words = [];
  for (let i = 0; i < utf8.length; i++) {
    words[i >> 2] |= (utf8.charCodeAt(i) & 0xff) << (24 - (i % 4) * 8);
  }
  const bitLen = utf8.length * 8;
  words[bitLen >> 5] |= 0x80 << (24 - (bitLen % 32));
  words[(((bitLen + 64) >> 9) << 4) + 15] = bitLen;

  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const rotr = (n, x) => (x >>> n) | (x << (32 - n));

  for (let i = 0; i < words.length; i += 16) {
    const w = new Array(64);
    for (let t = 0; t < 16; t++) w[t] = words[i + t] | 0;
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(7, w[t - 15]) ^ rotr(18, w[t - 15]) ^ (w[t - 15] >>> 3);
      const s1 = rotr(17, w[t - 2]) ^ rotr(19, w[t - 2]) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t] + w[t]) | 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + temp1) | 0;
      d = c; c = b; b = a; a = (temp1 + temp2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  const bytes = [];
  for (let i = 0; i < 8; i++) {
    bytes.push((H[i] >>> 24) & 0xff, (H[i] >>> 16) & 0xff, (H[i] >>> 8) & 0xff, H[i] & 0xff);
  }
  return bytes;
}

function sha256HexSync(str) {
  return sha256BytesSync(str).map((b) => ('0' + b.toString(16)).slice(-2)).join('');
}

function unsealTextSync(b64, pass) {
  try {
    if (!b64 || !pass) return '';
    const raw = atob(b64);
    const key = sha256BytesSync(pass);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i) ^ key[i % key.length];
    const decoded = new TextDecoder().decode(bytes);
    return decoded.startsWith('https://script.google.com/') ? decoded : '';
  } catch (e) {
    return '';
  }
}

function resolveAuthorizedApiUrl() {
  const host = (window.location.hostname || '').toLowerCase();
  if ((host === 'e-management.my.id' || host === 'www.e-management.my.id' || host === 'ahmadxbyte.github.io') && SEALED_API_HOST) {
    const url = unsealTextSync(SEALED_API_HOST, 'e-management.my.id');
    if (url) return url;
  }
  const savedOwnerKey = (localStorage.getItem(OWNER_KEY_STORAGE) || '').trim();
  if (savedOwnerKey && OWNER_KEY_HASH && sha256HexSync(savedOwnerKey) === OWNER_KEY_HASH) {
    const url = unsealTextSync(SEALED_API_OWNER, savedOwnerKey);
    if (url) return url;
  }
  return '';
}

const DEFAULT_API_URL = resolveAuthorizedApiUrl();
const STORAGE_KEYS = {
  apiUrl: 'mm_api_url',
  token: 'mm_auth_token',
  user: 'mm_auth_user',
  demoDb: 'mm_demo_db_v1',
};

const state = {
  apiUrl: localStorage.getItem(STORAGE_KEYS.apiUrl) || DEFAULT_API_URL,
  token: localStorage.getItem(STORAGE_KEYS.token) || '',
  user: JSON.parse(localStorage.getItem(STORAGE_KEYS.user) || 'null'),
  currentView: 'dashboard',
  selectedDate: new Date().toISOString().slice(0, 10),
  selectedMonth: new Date().toISOString().slice(0, 7),
  wallets: [],
  transactions: [],
  budgets: [],
  goals: [],
  documents: [],
  debts: [],
  quickTemplates: [],
  subscriptions: [],
  subscriptionPayments: [],
  subscriptionInvites: [],
  sharedGoals: [],
  sharedGoalDeposits: [],
  sharedGoalInvites: [],
  familyGroup: null,
  familyData: (() => { try { const c = JSON.parse(localStorage.getItem('mm_v4_family_cache_v1') || 'null'); return (c && typeof c === 'object') ? c : { group: null, wallets: [], transactions: [], bills: [] }; } catch { return { group: null, wallets: [], transactions: [], bills: [] }; } })(),
  v4Mode: localStorage.getItem('mm_v4_mode') || 'personal',
  notifications: [],
  assets: [],
  assetQuotes: JSON.parse(localStorage.getItem('mm_asset_quotes_v1') || '{}'),
  marketTab: 'idx',
  marketCache: JSON.parse(localStorage.getItem('mm_market_cache_v2') || '{}'),
  marketUpdatedAt: JSON.parse(localStorage.getItem('mm_market_times_v2') || '{}'),
  usdIdrRate: Number(localStorage.getItem('mm_usdidr_rate') || 16000),
  stocks: JSON.parse(localStorage.getItem('mm_stocks_cache') || '[]'),
  stocksUpdatedAt: localStorage.getItem('mm_stocks_time') || '',
  pendingTxFile: null,
  pendingDocFile: null,
  pendingSubFile: null,
  thumbCache: {},
  hideBalance: localStorage.getItem('mm_hide_balance') === '1',
  hideTransactions: localStorage.getItem('mm_hide_transactions') === '1',
  aiDailyAnalysis: JSON.parse(localStorage.getItem('mm_ai_daily_analysis') || 'null'),
  aiDailyAnalysisDate: localStorage.getItem('mm_ai_daily_analysis_date') || '',
};

function formatBalanceDisplay(amount) {
  const formatted = formatMoney(amount);
  return state.hideBalance ? formatted.replace(/\d/g, 'x') : formatted;
}

function formatTxAmountDisplay(amount) {
  const formatted = formatMoney(amount);
  return state.hideTransactions ? formatted.replace(/\d/g, 'x') : formatted;
}

function updateBalanceEyeIcon() {
  const btn = $('btn-toggle-balance');
  if (!btn) return;
  const eyeOpen = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  const eyeClosed = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
  btn.innerHTML = (state.hideBalance || state.hideTransactions) ? eyeClosed : eyeOpen;
}

function openHideAmountPopup() {
  const modalId = 'modal-hide-amount';
  let modal = $(modalId);
  if (!modal) {
    modal = document.createElement('div');
    modal.id = modalId;
    modal.className = 'modal hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML = `
      <div class="modal-card sm" style="max-width:340px;padding:22px 20px 18px">
        <div class="modal-header" style="justify-content:center;margin-bottom:14px">
          <h3 id="hide-amount-title" style="font-size:1.05rem;font-weight:700;margin:0"></h3>
        </div>
        <div id="hide-amount-options" style="display:flex;flex-direction:column;gap:8px"></div>
        <div style="display:flex;justify-content:flex-end;margin-top:14px">
          <button type="button" id="hide-amount-cancel" class="btn" style="width:auto;min-width:84px;padding:6px 16px;background:linear-gradient(135deg,#f43f5e,#e11d48);color:#ffffff;border:none">Batal</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeHideAmountPopup(); });
    $('hide-amount-cancel').addEventListener('click', closeHideAmountPopup);
  }

  const applyMask = (hideBal, hideTx) => {
    state.hideBalance = hideBal;
    state.hideTransactions = hideTx;
    localStorage.setItem('mm_hide_balance', hideBal ? '1' : '0');
    localStorage.setItem('mm_hide_transactions', hideTx ? '1' : '0');
    afterHideChange();
  };

  const { hideBalance, hideTransactions } = state;
  const bothHidden = hideBalance && hideTransactions;
  const noneHidden = !hideBalance && !hideTransactions;
  const optBox = $('hide-amount-options');
  const titleEl = $('hide-amount-title');
  optBox.innerHTML = '';

  const addOption = (label, primary, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = primary ? 'btn btn-primary' : 'btn';
    b.style.width = '100%';
    b.textContent = label;
    b.addEventListener('click', onClick);
    optBox.appendChild(b);
  };

  if (noneHidden) {
    titleEl.textContent = 'Sembunyikan Angka';
    addOption('Sembunyikan Saldo Saja', true, () => applyMask(true, false));
    addOption('Sembunyikan Semua Angka & Transaksi', false, () => applyMask(true, true));
  } else if (bothHidden) {
    titleEl.textContent = 'Tampilkan Angka';
    addOption('Tampilkan Saldo Saja', true, () => applyMask(false, true));
    addOption('Tampilkan Transaksinya Saja', false, () => applyMask(true, false));
    addOption('Tampilkan Semua', false, () => applyMask(false, false));
  } else if (hideBalance) {
    titleEl.textContent = 'Tampilkan / Sembunyikan Angka';
    addOption('Tampilkan Saldo', true, () => applyMask(false, false));
    addOption('Sembunyikan Semua Angka & Transaksi', false, () => applyMask(true, true));
  } else {
    titleEl.textContent = 'Tampilkan / Sembunyikan Angka';
    addOption('Tampilkan Transaksi', true, () => applyMask(false, false));
    addOption('Sembunyikan Semua Angka & Transaksi', false, () => applyMask(true, true));
  }

  openModal(modalId);
}

function closeHideAmountPopup() {
  closeModal('modal-hide-amount');
}

function afterHideChange() {
  closeHideAmountPopup();
  updateBalanceEyeIcon();
  renderDashboard();
  renderWallets();
  renderTransactions();
  renderPortfolioPanel();
}

// --- Utilities ---
const $ = (id) => document.getElementById(id);

let notifyTimer = null;

function showToast(message, type = 'info', options = {}) {
  const modal = $('modal-notify');
  const iconBox = $('notify-icon');
  const titleEl = $('notify-title');
  const msgEl = $('notify-message');
  const okBtn = $('btn-notify-ok');
  const copyBtn = $('btn-notify-copy');

  const icons = {
    success: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    error: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  };
  const kind = type === 'success' ? 'success' : type === 'error' ? 'error' : 'info';
  iconBox.className = `notify-icon ${kind}`;
  iconBox.innerHTML = icons[kind];
  const rawTitle = options.title || (kind === 'success' ? 'Berhasil' : kind === 'error' ? 'Gagal' : 'Informasi');
  titleEl.textContent = typeof window.mmT === 'function' ? window.mmT(rawTitle) : rawTitle;
  msgEl.textContent = typeof window.mmT === 'function' ? window.mmT(message) : message;

  if (copyBtn) {
    if (options.copyText) {
      copyBtn.classList.remove('hidden');
      copyBtn.textContent = 'Salin Kode';
      copyBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(options.copyText);
          copyBtn.textContent = 'Tersalin!';
        } catch {
          copyBtn.textContent = 'Gagal Salin';
        }
      };
    } else {
      copyBtn.classList.add('hidden');
      copyBtn.onclick = null;
    }
  }

  if (notifyTimer) clearTimeout(notifyTimer);
  const isSuccessV3 = kind === 'success' && !options.sticky && typeof isBeta300Active === 'function' && isBeta300Active();
  modal.classList.toggle('v3-notify-success-full', isSuccessV3);
  okBtn.classList.toggle('hidden', isSuccessV3);
  modal.classList.remove('hidden');
  okBtn.textContent = options.sticky ? 'Tutup' : 'OK';
  okBtn.onclick = () => {
    modal.classList.remove('hidden');
    modal.classList.add('hidden');
  };
  if (kind !== 'error' && !options.sticky) {
    notifyTimer = setTimeout(() => modal.classList.add('hidden'), isSuccessV3 ? 3000 : 2200);
  }
}

function confirmAction(title, text) {
  return new Promise((resolve) => {
    const modal = $('modal-confirm');
    const loadModal = $('modal-loading');
    const wasLoading = Boolean(loadModal && !loadModal.classList.contains('hidden'));
    if (wasLoading) {
      loadModal.classList.add('hidden');
    }
    const rawTitle = title || 'Konfirmasi';
    const rawText = text || '';
    $('confirm-title').textContent = typeof window.mmT === 'function' ? window.mmT(rawTitle) : rawTitle;
    $('confirm-message').textContent = typeof window.mmT === 'function' ? window.mmT(rawText) : rawText;
    modal.style.zIndex = '3200';
    modal.classList.remove('hidden');

    const cleanup = (result) => {
      modal.classList.add('hidden');
      $('btn-confirm-ok').onclick = null;
      $('btn-confirm-cancel').onclick = null;
      if (wasLoading && result && loadModal) {
        loadModal.classList.remove('hidden');
      }
      resolve(result);
    };

    $('btn-confirm-ok').onclick = () => cleanup(true);
    $('btn-confirm-cancel').onclick = () => cleanup(false);
  });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMoney(amount) {
  const num = Math.round(Number(amount || 0));
  const currency = (state.user && state.user.currency) || 'IDR';
  if (currency === 'IDR') {
    const sign = num < 0 ? '-' : '';
    return `${sign}Rp ${Math.abs(num).toLocaleString('id-ID')}`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'JPY' ? 0 : 2,
  }).format(Number(amount || 0));
}

function formatRupiahDigits(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
}

function parseRupiah(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

function bindRupiahInputs() {
  document.querySelectorAll('[data-rupiah-input]').forEach((input) => {
    input.addEventListener('input', () => {
      const formatted = formatRupiahDigits(input.value);
      input.value = formatted;
    });
  });
}

// --- Master Bank, Kategori & Cara Bayar (Dinamis dari Admin Panel) ---
const DEFAULT_MASTERS = {
  banks: ['BRI', 'BCA', 'JAGO', 'SEA BANK', 'DANA', 'GOPAY', 'OVO', 'CASH', 'RDPU', 'Lain-Lain'],
  categories: ['Gaji & Pendapatan', 'Bonus & Hadiah', 'Makan & Minum', 'Belanja Harian', 'Transportasi & BBM', 'Tagihan & Utilitas', 'Kesehatan', 'Hiburan', 'Tabungan & Investasi', 'Sosial / Hibah', 'Lainnya'],
  payment_methods: ['Transfer', 'QRIS', 'Tarik Tunai'],
};
let PAYMENT_METHODS_BANK = DEFAULT_MASTERS.payment_methods.slice();
const PAYMENT_METHODS_CASH = ['Tunai'];

function normalizeMasterItems(arr, fallback) {
  const src = Array.isArray(arr) && arr.length ? arr : (fallback || []);
  return src
    .map((x) => {
      if (x && typeof x === 'object') {
        const name = String(x.name || '').trim();
        return name ? { name, active: x.active !== false } : null;
      }
      const name = String(x || '').trim();
      return name ? { name, active: true } : null;
    })
    .filter(Boolean);
}

function getMasterEntries(key) {
  return normalizeMasterItems(currentPricing?.masters?.[key], DEFAULT_MASTERS[key]);
}

function getMasterList(key) {
  return getMasterEntries(key).filter((item) => item.active !== false).map((item) => item.name);
}

let activeAdminMasterTab = 'banks';

function renderAdminMastersTable() {
  const tbody = $('tbody-admin-masters');
  if (!tbody) return;
  const kindLabels = {
    banks: 'Bank / E-Wallet',
    categories: 'Kategori',
    payment_methods: 'Cara Bayar',
  };
  const activeKind = ['banks', 'categories', 'payment_methods'].includes(activeAdminMasterTab) ? activeAdminMasterTab : 'banks';
  document.querySelectorAll('[data-admin-master-tab]').forEach((b) => {
    b.classList.toggle('active', b.dataset.adminMasterTab === activeKind);
  });
  if ($('adm-master-kind')) $('adm-master-kind').value = activeKind;
  if ($('admin-master-table-title')) $('admin-master-table-title').textContent = `Daftar Master ${kindLabels[activeKind]}`;
  if ($('admin-master-form-title') && Number($('adm-master-edit-idx')?.value ?? -1) < 0) {
    $('admin-master-form-title').textContent = `Tambah Master ${kindLabels[activeKind]}`;
  }

  const rows = getMasterEntries(activeKind).map((item, idx) => ({ kind: activeKind, idx, item }));
  tbody.innerHTML = rows.length
    ? rows.map(({ kind, idx, item }) => {
        const active = item.active !== false;
        return `
          <tr>
            <td><strong>${escapeHtml(item.name)}</strong></td>
            <td><span class="badge ${active ? 'income' : 'expense'}">${active ? 'Active' : 'In-Active'}</span></td>
            <td class="text-right">
              <div class="tx-action-btns">
                <button type="button" class="icon-btn sm" data-master-edit="${kind}:${idx}" title="Edit" aria-label="Edit">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                </button>
                <button type="button" class="icon-btn sm ${active ? 'text-amber' : 'text-emerald'}" data-master-toggle="${kind}:${idx}" title="${active ? 'Nonaktifkan' : 'Aktifkan'}" aria-label="${active ? 'Nonaktifkan' : 'Aktifkan'}">
                  ${active
                    ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/></svg>'
                    : '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'}
                </button>
                <button type="button" class="icon-btn sm text-rose" data-master-del="${kind}:${idx}" title="Hapus" aria-label="Hapus">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('')
    : '<tr><td colspan="3" class="muted">Belum ada data master.</td></tr>';
}

function applyDynamicMasters() {
  const banks = getMasterList('banks');
  const categories = getMasterList('categories');
  PAYMENT_METHODS_BANK = getMasterList('payment_methods').filter((m) => !['tunai', 'cash'].includes(String(m || '').trim().toLowerCase()));
  if (!PAYMENT_METHODS_BANK.length) PAYMENT_METHODS_BANK = ['Transfer', 'QRIS'];

  const bankSel = $('wallet-bank');
  if (bankSel) {
    const prev = bankSel.value;
    bankSel.innerHTML = banks.map((b) => `<option value="${escapeHtml(b)}">${escapeHtml(b === 'CASH' ? 'Cash / Tunai' : b)}</option>`).join('');
    if (prev && banks.includes(prev)) bankSel.value = prev;
    syncSearchSelect(bankSel);
  }

  const visibleCategories = categories.filter((c) => {
    const low = String(c || '').trim().toLowerCase();
    return low && !low.includes('talang');
  });
  if (!visibleCategories.some((c) => c.toLowerCase() === 'sosial / hibah')) {
    visibleCategories.splice(Math.max(0, visibleCategories.length - 1), 0, 'Sosial / Hibah');
  }
  ['tx-category', 'budget-category', 'rec-category'].forEach((id) => {
    const sel = $(id);
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = visibleCategories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    if (prev && visibleCategories.includes(prev)) sel.value = prev;
    syncSearchSelect(sel);
  });

  renderAdminMastersTable();
}

function isCashWallet(wallet) {
  if (!wallet) return true;
  const t = String(wallet.type || '').toLowerCase();
  const b = String(wallet.bank_name || wallet.name || '').toLowerCase();
  return t === 'cash' || b === 'cash' || b === 'kas tunai' || b === 'tunai';
}

function updatePaymentMethodsByWallet(preferredValue = '') {
  const walletId = $('tx-wallet').value;
  const wallet = state.wallets.find((w) => w.id === walletId);
  const cashOnly = isCashWallet(wallet);
  const bankMethods = PAYMENT_METHODS_BANK.filter((m) => !['tunai', 'cash'].includes(String(m || '').trim().toLowerCase()));
  const methods = cashOnly ? PAYMENT_METHODS_CASH : (bankMethods.length ? bankMethods : ['Transfer', 'QRIS']);
  const select = $('tx-payment-method');
  select.innerHTML = methods.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');
  if (cashOnly) {
    select.value = 'Tunai';
    select.disabled = true;
  } else {
    select.disabled = false;
    const prefNorm = methods.find((m) => m.toLowerCase() === String(preferredValue || '').trim().toLowerCase());
    select.value = prefNorm || methods[0];
  }
  syncSearchSelect(select);
}

// --- Searchable Select Component ---
function enhanceSearchSelect(select) {
  if (!select || select.dataset.ssInit === '1') return;
  select.dataset.ssInit = '1';
  select.classList.add('ss-native');

  const wrap = document.createElement('div');
  wrap.className = 'ss-wrap';
  select.parentNode.insertBefore(wrap, select);
  wrap.appendChild(select);

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'ss-trigger';
  trigger.innerHTML = `<span class="ss-trigger-text"></span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;
  wrap.appendChild(trigger);

  const dropdown = document.createElement('div');
  dropdown.className = 'ss-dropdown hidden';
  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.className = 'ss-search';
  searchInput.placeholder = 'Cari pilihan...';
  const optionsBox = document.createElement('div');
  optionsBox.className = 'ss-options';
  dropdown.appendChild(searchInput);
  dropdown.appendChild(optionsBox);
  document.body.appendChild(dropdown);

  function positionDropdown() {
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    dropdown.style.width = `${rect.width}px`;
    dropdown.style.left = `${rect.left}px`;
    if (spaceBelow < 220 && spaceAbove > spaceBelow) {
      dropdown.style.top = 'auto';
      dropdown.style.bottom = `${window.innerHeight - rect.top + 6}px`;
    } else {
      dropdown.style.bottom = 'auto';
      dropdown.style.top = `${rect.bottom + 6}px`;
    }
  }

  function renderOptions(filter = '') {
    const q = filter.trim().toLowerCase();
    const opts = Array.from(select.options).filter((o) => !o.hidden && !o.disabled);
    const filtered = opts.filter((o) => o.text.toLowerCase().includes(q) || o.value.toLowerCase().includes(q));
    let html = filtered.length
      ? filtered.map((o) => `<button type="button" class="ss-option ${o.value === select.value ? 'selected' : ''}" data-ss-val="${escapeHtml(o.value)}">${escapeHtml(o.text)}</button>`).join('')
      : '';
    if (select.dataset.allowCustom === 'true' && q) {
      const customCode = filter.trim().toUpperCase();
      const exact = opts.some((o) => o.value.toUpperCase() === customCode);
      if (!exact) {
        html += `<button type="button" class="ss-option" data-ss-custom="${escapeHtml(customCode)}">+ Pakai kode "${escapeHtml(customCode)}"</button>`;
      }
    }
    optionsBox.innerHTML = html || '<div class="muted" style="padding:8px 10px">Tidak ditemukan</div>';
  }

  function updateTrigger() {
    const selectedOpt = select.options[select.selectedIndex];
    trigger.querySelector('.ss-trigger-text').textContent = selectedOpt ? selectedOpt.text : '-- Pilih --';
    trigger.disabled = Boolean(select.disabled);
    trigger.style.opacity = select.disabled ? '0.7' : '';
    trigger.style.cursor = select.disabled ? 'not-allowed' : '';
  }

  select._ssUpdate = () => {
    updateTrigger();
    renderOptions(searchInput.value);
  };

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    if (select.disabled) return;
    const wasOpen = !dropdown.classList.contains('hidden');
    document.querySelectorAll('.ss-dropdown').forEach((d) => d.classList.add('hidden'));
    if (!wasOpen) {
      renderOptions('');
      searchInput.value = '';
      positionDropdown();
      dropdown.classList.remove('hidden');
      if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
        searchInput.focus();
      }
    }
  });

  searchInput.addEventListener('click', (e) => e.stopPropagation());
  searchInput.addEventListener('input', () => renderOptions(searchInput.value));

  optionsBox.addEventListener('click', (e) => {
    const customBtn = e.target.closest('[data-ss-custom]');
    if (customBtn) {
      const val = customBtn.dataset.ssCustom;
      if (val && !Array.from(select.options).some((o) => o.value === val)) {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = val;
        select.appendChild(opt);
      }
      select.value = val;
      updateTrigger();
      dropdown.classList.add('hidden');
      select.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    const optBtn = e.target.closest('[data-ss-val]');
    if (!optBtn) return;
    select.value = optBtn.dataset.ssVal;
    updateTrigger();
    dropdown.classList.add('hidden');
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });

  updateTrigger();
}

function syncSearchSelect(select) {
  if (!select) return;
  if (select.dataset.ssInit !== '1') enhanceSearchSelect(select);
  else if (typeof select._ssUpdate === 'function') select._ssUpdate();
}

function initAllSearchSelects() {
  document.querySelectorAll('select[data-searchable="true"]').forEach(enhanceSearchSelect);
  document.addEventListener('click', (e) => {
    if (e.target && e.target.closest && (e.target.closest('.ss-dropdown') || e.target.closest('.ss-trigger'))) return;
    document.querySelectorAll('.ss-dropdown').forEach((d) => d.classList.add('hidden'));
  });
}

function formatDate(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  const locale = typeof getCurrentLocale === 'function' ? getCurrentLocale() : 'id-ID';
  return d.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDateTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 16);
  const locale = typeof getCurrentLocale === 'function' ? getCurrentLocale() : 'id-ID';
  const datePart = d.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' });
  const timePart = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${datePart}, ${timePart}`;
}

function isOnlineMode() {
  return Boolean(state.apiUrl && state.apiUrl.trim().startsWith('http'));
}

async function sha256Hex(str) {
  const data = new TextEncoder().encode(str);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function inferMimeType(file) {
  if (file.type) return file.type;
  const name = String(file.name || '').toLowerCase();
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  if (name.endsWith('.pdf')) return 'application/pdf';
  return 'image/jpeg';
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      const base64 = comma !== -1 ? result.slice(comma + 1) : result;
      if (!base64) {
        reject(new Error('File kosong atau gagal dibaca.'));
        return;
      }
      resolve({
        base64,
        mimeType: inferMimeType(file),
        filename: file.name || `bukti_${Date.now()}.jpg`,
      });
    };
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

const _preparedUploadCache = new WeakMap();
const _visionCompressCache = new WeakMap();

async function _decodeImageSource_(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file);
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => { try { bmp.close(); } catch (_) {} } };
    } catch (_) {}
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = () => rej(new Error('Gagal membaca file gambar.'));
      img.src = url;
    });
    return { source: img, width: img.naturalWidth || img.width, height: img.naturalHeight || img.height, close: () => URL.revokeObjectURL(url) };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

async function compressImageForVision(file) {
  if (!file) throw new Error('File gambar tidak ditemukan.');
  if (_visionCompressCache.has(file)) return _visionCompressCache.get(file);
  const job = (async () => {
    const decoded = await _decodeImageSource_(file);
    try {
      const maxDim = 768;
      let width = decoded.width;
      let height = decoded.height;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(decoded.source, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.62);
      const b64 = dataUrl.split(',')[1] || '';
      if (!b64) throw new Error('Gagal mengompres gambar struk.');
      return b64;
    } finally {
      decoded.close();
    }
  })();
  _visionCompressCache.set(file, job);
  job.catch(() => _visionCompressCache.delete(file));
  return job;
}

async function prepareUploadFile(file) {
  if (!file) return null;
  if (_preparedUploadCache.has(file)) return _preparedUploadCache.get(file);
  const job = (async () => {
    const mime = inferMimeType(file);
    if (mime.startsWith('image/') && file.size > 280 * 1024) {
      try {
        const decoded = await _decodeImageSource_(file);
        try {
          let width = decoded.width;
          let height = decoded.height;
          const maxDim = 1100;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.max(1, Math.round(width * ratio));
            height = Math.max(1, Math.round(height * ratio));
          }
          if (width > 0 && height > 0) {
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(decoded.source, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.76);
            const base64 = dataUrl.split(',')[1] || '';
            if (dataUrl.startsWith('data:image/') && base64.length > 100) {
              return {
                base64,
                mimeType: 'image/jpeg',
                filename: (file.name || 'kwitansi').replace(/\.[^.]+$/, '') + '.jpg',
              };
            }
          }
        } finally {
          decoded.close();
        }
      } catch {
        // Fallback ke file asli jika browser gagal mengompres
      }
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('Ukuran file maksimal 10 MB.');
    }
    return readFileAsBase64(file);
  })();
  _preparedUploadCache.set(file, job);
  job.catch(() => _preparedUploadCache.delete(file));
  return job;
}

// --- API Layer (Google Apps Script + Local Demo Fallback) ---
function getDemoDb() {
  const raw = localStorage.getItem(STORAGE_KEYS.demoDb);
  if (raw) {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.goals)) parsed.goals = [];
    return parsed;
  }
  const initial = { users: [], wallets: [], transactions: [], budgets: [], goals: [], documents: [] };
  localStorage.setItem(STORAGE_KEYS.demoDb, JSON.stringify(initial));
  return initial;
}

function saveDemoDb(db) {
  localStorage.setItem(STORAGE_KEYS.demoDb, JSON.stringify(db));
}

async function localDemoApi(action, payload = {}) {
  const db = getDemoDb();
  const now = new Date().toISOString();

  if (action === 'ping') return { status: 'running (demo lokal)' };

  if (action === 'register') {
    const email = String(payload.email || '').trim().toLowerCase();
    const password = String(payload.password || '');
    const name = String(payload.name || '').trim();
    if (!email || password.length < 6 || !name) {
      throw new Error('Nama, email valid, dan password minimal 6 karakter wajib diisi.');
    }
    if (db.users.some((u) => u.email === email)) {
      throw new Error('Email sudah terdaftar di mode lokal.');
    }
    const id = 'u_' + Math.random().toString(36).slice(2, 10);
    const salt = Math.random().toString(36).slice(2, 10);
    const password_hash = await sha256Hex(`${salt}:${password}`);
    const code = String(payload.license_code || '').trim().toUpperCase();
    const demoTier = code.startsWith('SML') ? 'small' : code.startsWith('MED') ? 'medium' : 'extra';
    const user = {
      id,
      email,
      name,
      business_name: String(payload.business_name || '').trim(),
      currency: String(payload.currency || 'IDR').toUpperCase(),
      drive_folder_id: '',
      tier: demoTier,
      expires_at: new Date(Date.now() + 720 * 86400000).toISOString(),
      license_code: code || 'DEMO-EXTRA',
      salt,
      password_hash,
      created_at: now,
    };
    db.users.push(user);
    const defaultWalletId = 'w_' + Math.random().toString(36).slice(2, 10);
    db.wallets.push({
      id: defaultWalletId,
      user_id: id,
      name: 'Kas Tunai',
      type: 'cash',
      initial_balance: 1000000,
      account_number: '',
      notes: 'Dompet awal mode demo',
      created_at: now,
      updated_at: now,
    });
    saveDemoDb(db);
    const { password_hash: _, salt: __, ...safeUser } = user;
    return { token: `demo_${id}`, user: safeUser };
  }

  if (action === 'login') {
    const email = String(payload.email || '').trim().toLowerCase();
    const password = String(payload.password || '');
    const user = db.users.find((u) => u.email === email);
    if (!user) throw new Error('Email atau password salah.');
    const fails = Number(user.login_fails || 0);
    if (fails >= 3) {
      throw new Error('FORCE_RESET: Akun dikunci sementara setelah 3x salah password. Wajib reset password melalui email.');
    }
    const hash = await sha256Hex(`${user.salt}:${password}`);
    if (hash !== user.password_hash) {
      user.login_fails = fails + 1;
      saveDemoDb(db);
      if (user.login_fails >= 3) {
        throw new Error('FORCE_RESET: Anda telah salah memasukkan password 3 kali. Demi keamanan, wajib reset password melalui email.');
      }
      throw new Error(`Password salah. Sisa percobaan: ${3 - user.login_fails}x lagi.`);
    }
    if (fails > 0) {
      user.login_fails = 0;
      saveDemoDb(db);
    }
    const { password_hash: _, salt: __, ...safeUser } = user;
    return { token: `demo_${user.id}`, user: safeUser };
  }

  if (action === 'requestPasswordReset') {
    const email = String(payload.email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email === email);
    if (!user) throw new Error('Email tersebut tidak terdaftar di mode lokal.');
    return { sent: true, demoOtp: '123456' };
  }

  if (action === 'confirmPasswordReset') {
    const email = String(payload.email || '').trim().toLowerCase();
    const otp = String(payload.otp || '').trim();
    const newPassword = String(payload.new_password || '');
    if (otp !== '123456' || newPassword.length < 6) {
      throw new Error('Kode OTP demo harus 123456 dan password minimal 6 karakter.');
    }
    const idx = db.users.findIndex((u) => u.email === email);
    if (idx === -1) throw new Error('User tidak ditemukan.');
    const newSalt = Math.random().toString(36).slice(2, 10);
    db.users[idx].salt = newSalt;
    db.users[idx].password_hash = await sha256Hex(`${newSalt}:${newPassword}`);
    db.users[idx].login_fails = 0;
    saveDemoDb(db);
    return { reset: true };
  }

  const userId = state.token.replace('demo_', '');
  if (!userId) throw new Error('Sesi tidak valid.');

  if (action === 'updateProfile') {
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User tidak ditemukan.');
    db.users[idx] = { ...db.users[idx], ...payload, updated_at: now };
    saveDemoDb(db);
    const { password_hash: _, salt: __, ...safeUser } = db.users[idx];
    return { user: safeUser };
  }

  if (action === 'changePassword') {
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User tidak ditemukan.');
    const currentPassword = String(payload.currentPassword || '');
    const newPassword = String(payload.newPassword || '');
    if (!currentPassword || newPassword.length < 6) {
      throw new Error('Password saat ini wajib diisi dan password baru minimal 6 karakter.');
    }
    const oldHash = await sha256Hex(`${db.users[idx].salt}:${currentPassword}`);
    if (oldHash !== db.users[idx].password_hash) {
      throw new Error('Password saat ini salah.');
    }
    const newSalt = Math.random().toString(36).slice(2, 10);
    db.users[idx].salt = newSalt;
    db.users[idx].password_hash = await sha256Hex(`${newSalt}:${newPassword}`);
    db.users[idx].updated_at = now;
    saveDemoDb(db);
    return { updated: true };
  }

  if (action === 'redeemLicense') {
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User tidak ditemukan.');
    const code = String(payload.license_code || '').trim().toUpperCase();
    if (!code) throw new Error('Masukkan Kode Lisensi.');
    const newTier = code.startsWith('SML') ? 'small' : code.startsWith('MED') ? 'medium' : code.startsWith('EXT') ? 'extra' : '';
    if (!newTier) throw new Error('Kode demo harus diawali SML-, MED-, atau EXT-.');
    db.users[idx].tier = newTier;
    db.users[idx].license_code = code;
    db.users[idx].expires_at = new Date(Date.now() + 720 * 86400000).toISOString();
    saveDemoDb(db);
    const { password_hash: _, salt: __, ...safeUser } = db.users[idx];
    return { user: safeUser };
  }

  if (action === 'getAll') {
    return {
      wallets: db.wallets.filter((r) => r.user_id === userId),
      transactions: db.transactions.filter((r) => r.user_id === userId),
      budgets: db.budgets.filter((r) => r.user_id === userId),
      goals: (db.goals || []).filter((r) => r.user_id === userId),
      documents: db.documents.filter((r) => r.user_id === userId),
      debts: (db.debts || []).filter((r) => r.user_id === userId),
      quick_templates: (db.quick_templates || []).filter((r) => r.user_id === userId),
    };
  }

  if (action === 'upsertItem') {
    const mod = payload.module;
    const item = payload.item || {};
    if ((mod === 'goals' || mod === 'debts' || mod === 'quick_templates') && !Array.isArray(db[mod])) db[mod] = [];
    const list = db[mod];
    if (!Array.isArray(list)) throw new Error('Module tidak dikenal.');
    if (item.id) {
      const idx = list.findIndex((r) => r.id === item.id && r.user_id === userId);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...item, user_id: userId, updated_at: now };
        saveDemoDb(db);
        return { item: list[idx] };
      }
    }
    const created = {
      ...item,
      id: item.id || `${mod.slice(0, 3)}_${Math.random().toString(36).slice(2, 10)}`,
      user_id: userId,
      created_at: now,
      updated_at: now,
    };
    list.push(created);
    saveDemoDb(db);
    return { item: created };
  }

  if (action === 'deleteItem') {
    const { module: mod, id } = payload;
    db[mod] = (db[mod] || []).filter((r) => !(r.id === id && r.user_id === userId));
    saveDemoDb(db);
    return { deleted: id };
  }

  if (action === 'uploadDocument') {
    const doc = {
      id: 'doc_' + Math.random().toString(36).slice(2, 10),
      user_id: userId,
      doc_type: payload.doc_type || 'kwitansi',
      title: payload.title || payload.filename,
      transaction_id: payload.transaction_id || '',
      file_name: payload.filename,
      mime_type: payload.mimeType,
      drive_url: `data:${payload.mimeType};base64,${payload.base64}`,
      drive_file_id: 'local',
      notes: payload.notes || '',
      uploaded_by: state.user?.email || 'local',
      uploaded_at: now,
      created_at: now,
    };
    db.documents.push(doc);
    saveDemoDb(db);
    return { url: doc.drive_url, uploaded_at: now, document: doc };
  }

  if (action === 'analyzeStocks') {
    const symbols = Array.isArray(payload.symbols) ? payload.symbols : [];
    const results = symbols.map((sym, idx) => {
      const seed = sym.split('').reduce((a, c) => a + c.charCodeAt(0), 0) + idx;
      const base = 1200 + (seed % 75) * 100;
      const deltaPct = Number((((seed % 11) - 5) * 0.65).toFixed(2));
      const ma20 = Math.round(base * (1 - deltaPct / 200));
      const ma50 = Math.round(base * (1 - deltaPct / 120));
      const rsi14 = Number((35 + (seed % 42)).toFixed(1));
      const volRatio = Number((0.75 + ((seed % 12) * 0.12)).toFixed(2));
      const signal = deltaPct >= 1.2 || (base > ma20 && rsi14 < 70) ? 'naik' : (deltaPct <= -1.2 || rsi14 > 70 ? 'turun' : 'netral');
      const sparkline = Array.from({ length: 14 }, (_, i) => Math.round(base * (0.97 + ((i * (seed % 5 + 1)) % 7) * 0.008)));
      return {
        symbol: sym,
        price: base,
        changePct: deltaPct,
        ma20,
        ma50,
        rsi14,
        volRatio,
        signal,
        reason: signal === 'naik' ? 'Harga di atas MA20 & momentum positif' : (signal === 'turun' ? 'Tekanan jual / jenuh beli jangka pendek' : 'Konsolidasi mendekati area rata-rata'),
        sparkline,
      };
    });
    return { stocks: results, source: 'demo' };
  }

  throw new Error('Action tidak dikenal.');
}

function isDemoPreview() {
  return state.token === 'demo_preview_extra' || state.token === 'demo_preview_small' || Boolean(state.user && state.user.is_demo_readonly);
}

function getDemoPreviewData() {
  const today = new Date();
  const ym = (offsetMonths = 0) => {
    const d = new Date(today.getFullYear(), today.getMonth() + offsetMonths, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };
  const dStr = (offsetDays = 0) => new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);
  const startMonth = `${ym(0)}-01`;
  const endMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().slice(0, 10);
  return {
    user: {
      id: 'demo_extra',
      email: 'demo.extra@e-management.my.id',
      name: 'Akun Demo Extra (Preview)',
      currency: 'IDR',
      tier: 'extra',
      is_demo_readonly: true,
    },
    wallets: [
      { id: 'dw_1', user_id: 'demo_extra', name: 'BCA Pribadi', type: 'bank', bank_name: 'BCA', initial_balance: 8500000, account_number: '88201234', notes: 'Rekening utama' },
      { id: 'dw_2', user_id: 'demo_extra', name: 'Mandiri Bisnis', type: 'bank', bank_name: 'MANDIRI', initial_balance: 4200000, account_number: '13700891', notes: 'Operasional' },
      { id: 'dw_3', user_id: 'demo_extra', name: 'SEA BANK', type: 'bank', bank_name: 'SEA BANK', initial_balance: 2750000, account_number: '90124455', notes: 'Dana cair' },
      { id: 'dw_4', user_id: 'demo_extra', name: 'Bank Jago', type: 'bank', bank_name: 'JAGO', initial_balance: 1900000, account_number: '50219988', notes: 'Kantong investasi' },
      { id: 'dw_5', user_id: 'demo_extra', name: 'Kas Dompet', type: 'cash', bank_name: 'CASH', initial_balance: 450000, account_number: '', notes: 'Uang tunai' },
      { id: 'dw_6', user_id: 'demo_extra', name: 'Bibit RDPU', type: 'bank', bank_name: 'RDPU', initial_balance: 5500000, account_number: 'BIBIT-01', notes: 'Dana darurat cair' },
      { id: 'dw_7', user_id: 'demo_extra', name: 'Stockbit IDX', type: 'bank', bank_name: 'STOCKBIT', initial_balance: 12500000, account_number: 'SB-8821', notes: 'Saham Blue Chip' },
      { id: 'dw_8', user_id: 'demo_extra', name: 'Crypto Portfolio', type: 'bank', bank_name: 'CRYPTOCURRENCY', initial_balance: 3500000, account_number: 'BTC-ETH', notes: 'DCA bulanan' },
    ],
    transactions: [
      { id: 'dt_1', type: 'income', date: `${ym(0)}-01`, title: 'Gaji & Tunjangan', category: 'Gaji & Pendapatan', wallet_id: 'dw_1', payment_method: 'Transfer', amount: 14500000, status: 'Lunas', notes: 'Pemasukan utama' },
      { id: 'dt_2', type: 'income', date: dStr(-5), title: 'Project Freelance UI', category: 'Bonus & Hadiah', wallet_id: 'dw_2', payment_method: 'Transfer', amount: 3800000, status: 'Lunas', notes: 'Klien web' },
      { id: 'dt_15', type: 'income', date: dStr(0), title: 'Dividen Saham BBCA', category: 'Bonus & Hadiah', wallet_id: 'dw_7', payment_method: 'Transfer', amount: 650000, status: 'Lunas', notes: 'Dividen interim' },
      { id: 'dt_16', type: 'income', date: dStr(-2), title: 'Cashback & Bunga SeaBank', category: 'Bonus & Hadiah', wallet_id: 'dw_3', payment_method: 'Transfer', amount: 125000, status: 'Lunas', notes: 'Bunga harian' },
      { id: 'dt_17', type: 'income', date: dStr(-6), title: 'Jual Barang Preloved', category: 'Lainnya', wallet_id: 'dw_4', payment_method: 'QRIS', amount: 950000, status: 'Lunas', notes: 'Keyboard mekanikal' },
      { id: 'dt_3', type: 'expense', date: dStr(0), title: 'Makan Siang & Kopi', category: 'Makan & Minum', wallet_id: 'dw_5', payment_method: 'Tunai', amount: 85000, status: 'Lunas', notes: '' },
      { id: 'dt_18', type: 'expense', date: dStr(0), title: 'Isi BBM Pertamax', category: 'Transportasi & BBM', wallet_id: 'dw_3', payment_method: 'QRIS', amount: 150000, status: 'Lunas', notes: '' },
      { id: 'dt_19', type: 'expense', date: dStr(0), title: 'Vitamin & Apotek', category: 'Kesehatan', wallet_id: 'dw_1', payment_method: 'QRIS', amount: 175000, status: 'Lunas', receipt_url: './apple-touch-icon.png', receipt_name: 'struk_apotek.png', notes: '' },
      { id: 'dt_4', type: 'expense', date: dStr(-1), title: 'Bensin & Tol', category: 'Transportasi & BBM', wallet_id: 'dw_3', payment_method: 'QRIS', amount: 180000, status: 'Lunas', notes: '' },
      { id: 'dt_20', type: 'expense', date: dStr(-1), title: 'Langganan Cloud & AI', category: 'Hiburan', wallet_id: 'dw_4', payment_method: 'Transfer', amount: 310000, status: 'Lunas', notes: 'Tagihan bulanan' },
      { id: 'dt_5', type: 'expense', date: dStr(-2), title: 'Belanja Bulanan', category: 'Belanja Harian', wallet_id: 'dw_1', payment_method: 'Transfer', amount: 740000, status: 'Lunas', receipt_url: './apple-touch-icon.png', receipt_name: 'struk_belanja.png', notes: 'Dengan bukti kwitansi' },
      { id: 'dt_6', type: 'expense', date: dStr(-4), title: 'Listrik, Air & Internet', category: 'Tagihan & Utilitas', wallet_id: 'dw_1', payment_method: 'Transfer', amount: 890000, status: 'Lunas', notes: '' },
      { id: 'dt_21', type: 'expense', date: dStr(-5), title: 'Nonton Bioskop & Dinner', category: 'Hiburan', wallet_id: 'dw_3', payment_method: 'QRIS', amount: 280000, status: 'Lunas', notes: 'Akhir pekan' },
      { id: 'dt_7', type: 'transfer', date: dStr(-3), title: 'Topup Bibit RDPU', category: 'Tabungan & Investasi', wallet_id: 'dw_1', target_wallet_id: 'dw_6', payment_method: 'Transfer', amount: 1500000, status: 'Lunas', notes: 'Alokasi dana darurat' },
      { id: 'dt_8', type: 'income', date: `${ym(-1)}-01`, title: 'Gaji Bulan Lalu', category: 'Gaji & Pendapatan', wallet_id: 'dw_1', payment_method: 'Transfer', amount: 13200000, status: 'Lunas', notes: '' },
      { id: 'dt_9', type: 'expense', date: `${ym(-1)}-15`, title: 'Makan & Nongkrong', category: 'Makan & Minum', wallet_id: 'dw_3', payment_method: 'QRIS', amount: 1650000, status: 'Lunas', notes: '' },
      { id: 'dt_10', type: 'expense', date: `${ym(-1)}-20`, title: 'Tagihan & Utilitas', category: 'Tagihan & Utilitas', wallet_id: 'dw_1', payment_method: 'Transfer', amount: 980000, status: 'Lunas', notes: '' },
      { id: 'dt_11', type: 'income', date: `${ym(-2)}-01`, title: 'Gaji 2 Bulan Lalu', category: 'Gaji & Pendapatan', wallet_id: 'dw_1', payment_method: 'Transfer', amount: 12800000, status: 'Lunas', notes: '' },
      { id: 'dt_12', type: 'expense', date: `${ym(-2)}-12`, title: 'Belanja & Transport', category: 'Belanja Harian', wallet_id: 'dw_2', payment_method: 'Transfer', amount: 2850000, status: 'Lunas', notes: '' },
      { id: 'dt_13', type: 'income', date: `${ym(-3)}-01`, title: 'Gaji 3 Bulan Lalu', category: 'Gaji & Pendapatan', wallet_id: 'dw_1', payment_method: 'Transfer', amount: 12500000, status: 'Lunas', notes: '' },
      { id: 'dt_14', type: 'expense', date: `${ym(-3)}-18`, title: 'Kebutuhan Rumah', category: 'Belanja Harian', wallet_id: 'dw_1', payment_method: 'Transfer', amount: 3100000, status: 'Lunas', notes: '' },
    ],
    budgets: [
      { id: 'db_1', category: 'Makan & Minum', month: ym(0), start_date: startMonth, end_date: endMonth, limit_amount: 2000000, notes: 'Jatah makan bulanan' },
      { id: 'db_2', category: 'Belanja Harian', month: ym(0), start_date: startMonth, end_date: endMonth, limit_amount: 1500000, notes: 'Kebutuhan rumah' },
      { id: 'db_3', category: 'Tagihan & Utilitas', month: ym(0), start_date: startMonth, end_date: endMonth, limit_amount: 1000000, notes: 'Listrik & WiFi' },
    ],
    goals: [
      { id: 'dg_1', title: 'Dana Darurat (6x Biaya)', target_amount: 30000000, current_amount: 21500000, target_date: dStr(180), wallet_id: 'dw_6', notes: 'Disimpan di RDPU Pasar Uang' },
      { id: 'dg_2', title: 'Upgrade MacBook Pro M4', target_amount: 22000000, current_amount: 11200000, target_date: dStr(120), wallet_id: 'dw_4', notes: 'Setor rutin bulanan' },
    ],
    shared_goals: [
      {
        id: 'sgl_demo1',
        owner_user_id: 'demo_extra',
        owner_email: 'demo.extra@e-management.my.id',
        title: 'Liburan Keluarga Bali',
        target_amount: 12000000,
        paid_amount: 5500000,
        due_date: dStr(90),
        member_ids: JSON.stringify(['demo_extra', 'u_partner1']),
        member_emails: JSON.stringify(['demo.extra@e-management.my.id', 'partner@e-management.my.id']),
        pending_removals: '[]',
        status: 'berjalan',
        notes: 'Tabungan bersama tiket & hotel',
      },
      {
        id: 'sgl_demo2',
        owner_user_id: 'demo_extra',
        owner_email: 'demo.extra@e-management.my.id',
        title: 'Tabungan Kurban / Amal',
        target_amount: 4000000,
        paid_amount: 4000000,
        due_date: dStr(30),
        member_ids: JSON.stringify(['demo_extra', 'u_partner1', 'u_partner2']),
        member_emails: JSON.stringify(['demo.extra@e-management.my.id', 'partner@e-management.my.id', 'keluarga@e-management.my.id']),
        pending_removals: '[]',
        status: 'tercapai',
        notes: 'Target tercapai bersama',
      },
    ],
    shared_goal_deposits: [
      { id: 'sgd_1', subscription_id: 'sgl_demo1', payer_user_id: 'demo_extra', payer_name: 'Akun Demo Extra', payer_email: 'demo.extra@e-management.my.id', amount: 3000000, notes: 'Setoran awal', paid_at: dStr(-10) },
      { id: 'sgd_2', subscription_id: 'sgl_demo1', payer_user_id: 'u_partner1', payer_name: 'Partner', payer_email: 'partner@e-management.my.id', amount: 2500000, notes: 'Transfer SeaBank', paid_at: dStr(-2) },
      { id: 'sgd_3', subscription_id: 'sgl_demo2', payer_user_id: 'demo_extra', payer_name: 'Akun Demo Extra', payer_email: 'demo.extra@e-management.my.id', amount: 2000000, notes: 'Bagian saya', paid_at: dStr(-14) },
      { id: 'sgd_4', subscription_id: 'sgl_demo2', payer_user_id: 'u_partner1', payer_name: 'Partner', payer_email: 'partner@e-management.my.id', amount: 2000000, notes: 'Lunas bersama', paid_at: dStr(-5) },
    ],
    shared_goal_invites: [{ code: 'TRG88X', subscription_id: 'sgl_demo1', status: 'unused' }],
    documents: [
      { id: 'dd_1', doc_type: 'kwitansi', title: 'Struk Belanja Bulanan', file_name: 'struk_belanja.jpg', mime_type: 'image/jpeg', drive_url: './apple-touch-icon.png', drive_file_id: 'local', uploaded_by: 'demo.extra@e-management.my.id', uploaded_at: dStr(-2), notes: 'Contoh arsip kwitansi' },
      { id: 'dd_2', doc_type: 'dokumentasi', title: 'Bukti Topup RDPU Bibit', file_name: 'topup_rdpu.png', mime_type: 'image/png', drive_url: './apple-touch-icon.png', drive_file_id: 'local', uploaded_by: 'demo.extra@e-management.my.id', uploaded_at: dStr(-3), notes: 'Arsip investasi bulanan' },
    ],
    subscriptions: [
      {
        id: 'sub_demo1',
        owner_user_id: 'demo_extra',
        owner_email: 'demo.extra@e-management.my.id',
        title: 'Cicilan WiFi & Streaming',
        target_amount: 600000,
        paid_amount: 300000,
        due_date: dStr(15),
        member_ids: JSON.stringify(['demo_extra', 'u_partner1']),
        member_emails: JSON.stringify(['demo.extra@e-management.my.id', 'partner@e-management.my.id']),
        pending_removals: '[]',
        status: 'cicilan',
        notes: 'Patungan bulanan',
      },
      {
        id: 'sub_demo2',
        owner_user_id: 'demo_extra',
        owner_email: 'demo.extra@e-management.my.id',
        title: 'Spotify & YouTube Family',
        target_amount: 240000,
        paid_amount: 240000,
        due_date: dStr(5),
        member_ids: JSON.stringify(['demo_extra', 'u_partner1', 'u_partner2']),
        member_emails: JSON.stringify(['demo.extra@e-management.my.id', 'partner@e-management.my.id', 'adik@e-management.my.id']),
        pending_removals: '[]',
        status: 'lunas',
        notes: 'Sudah lunas bulan ini',
      },
    ],
    subscription_payments: [
      { id: 'sp_1', subscription_id: 'sub_demo1', payer_user_id: 'u_partner1', payer_name: 'Partner', payer_email: 'partner@e-management.my.id', amount: 300000, notes: 'Cicilan ke-1', paid_at: dStr(-3) },
      { id: 'sp_2', subscription_id: 'sub_demo2', payer_user_id: 'demo_extra', payer_name: 'Akun Demo Extra', payer_email: 'demo.extra@e-management.my.id', amount: 240000, notes: 'Bayar full', paid_at: dStr(-6) },
    ],
    subscription_invites: [{ code: 'SUB92K', subscription_id: 'sub_demo1', status: 'unused' }],
    notifications: [],
  };
}

const OFFLINE_SNAPSHOT_KEY = 'mm_offline_snapshot_v1';
const OFFLINE_QUEUE_KEY = 'mm_offline_sync_queue_v1';

function isNetworkOfflineError(err) {
  if (!navigator.onLine) return true;
  const msg = String(err?.message || '');
  return err?.name === 'TypeError' || /failed to fetch|network|load failed|offline/i.test(msg);
}

function getOfflineSyncQueue() {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveOfflineSyncQueue(queue) {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(Array.isArray(queue) ? queue : []));
  } catch {}
  updateOfflineUiIndicators();
}

function saveOfflineSnapshot(data) {
  const uid = state.user?.id || state.user?.email || '';
  if (!uid || !data) return;
  const hasRealData = (Array.isArray(data.wallets) && data.wallets.length > 0)
    || (Array.isArray(data.transactions) && data.transactions.length > 0)
    || (Array.isArray(data.assets) && data.assets.length > 0);
  if (!hasRealData && loadOfflineSnapshot()) return;
  const key = `${OFFLINE_SNAPSHOT_KEY}_${uid}`;
  if (typeof window.mmSaveIdbSnapshot === 'function') {
    window.mmSaveIdbSnapshot(key, data);
  }
  try {
    localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    try {
      localStorage.removeItem('mm_market_cache_v2');
      localStorage.removeItem('mm_stocks_cache');
      const compact = {
        wallets: data.wallets || [],
        transactions: data.transactions || [],
        budgets: data.budgets || [],
        goals: data.goals || [],
        assets: data.assets || [],
        subscriptions: data.subscriptions || [],
        shared_goals: data.shared_goals || [],
      };
      localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data: compact }));
    } catch {}
  }
}

function loadOfflineSnapshot() {
  const uid = state.user?.id || state.user?.email || '';
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(`${OFFLINE_SNAPSHOT_KEY}_${uid}`);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && parsed.data ? parsed.data : null;
  } catch {
    return null;
  }
}

function applyOptimisticOfflineMutation(action, payload) {
  const mod = String(payload?.module || '');
  const validMods = ['wallets', 'transactions', 'budgets', 'goals', 'documents', 'assets'];
  if (!validMods.includes(mod)) return { ok: true };
  if (!Array.isArray(state[mod])) state[mod] = [];
  if (action === 'upsertItem') {
    const item = { ...(payload.item || {}) };
    if (!item.id) item.id = `${mod.slice(0, 3)}_off_${Date.now().toString(36)}`;
    const idx = state[mod].findIndex((x) => x.id === item.id);
    if (idx >= 0) {
      state[mod][idx] = { ...state[mod][idx], ...item };
    } else {
      state[mod].unshift(item);
    }
    const snap = loadOfflineSnapshot() || {};
    snap[mod] = state[mod];
    saveOfflineSnapshot(snap);
    return { item };
  }
  if (action === 'deleteItem') {
    const id = String(payload.id || '');
    state[mod] = state[mod].filter((x) => x.id !== id);
    const snap = loadOfflineSnapshot() || {};
    snap[mod] = state[mod];
    saveOfflineSnapshot(snap);
    return { deleted: true, id };
  }
  return { ok: true };
}

function enqueueOfflineMutation(action, payload) {
  const q = getOfflineSyncQueue();
  const nextPayload = action === 'upsertItem'
    ? { ...payload, item: { ...(payload.item || {}) } }
    : { ...(payload || {}) };
  q.push({
    id: `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    userId: state.user?.id || '',
    action,
    payload: nextPayload,
    createdAt: Date.now(),
  });
  saveOfflineSyncQueue(q);
}

let _isFlushingOfflineQueue = false;

async function flushOfflineSyncQueue() {
  const offlineEnabled = isBeta102Active() && getTierRank() >= 2;
  if (!offlineEnabled || _isFlushingOfflineQueue || !navigator.onLine || !state.token || !isOnlineMode()) return 0;
  const all = getOfflineSyncQueue();
  const mine = all.filter((q) => !q.userId || q.userId === state.user?.id);
  if (!mine.length) return 0;
  _isFlushingOfflineQueue = true;
  let synced = 0;
  const remaining = all.filter((q) => q.userId && q.userId !== state.user?.id);
  try {
    if (isBeta202Active() && mine.length >= 2) {
      const batchable = mine.filter((q) => q.action === 'upsertItem' && q.payload);
      const others = mine.filter((q) => q.action !== 'upsertItem' || !q.payload);
      if (batchable.length >= 2) {
        try {
          for (let start = 0; start < batchable.length; start += 50) {
            const chunk = batchable.slice(start, start + 50);
            const bRes = await fetch(state.apiUrl.trim(), {
              method: 'POST',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify({
                action: 'batchUpsertItems',
                token: state.token,
                payload: { items: chunk.map((q) => q.payload) },
              }),
            });
            const bJson = await bRes.json();
            if (bJson && bJson.ok) {
              synced += chunk.length;
            } else {
              throw new Error((bJson && bJson.error) || 'Batch fallback');
            }
          }
          mine.length = 0;
          mine.push(...others);
        } catch {
          // Fallback ke pengiriman satu per satu jika backend belum mendukung batchUpsertItems
        }
      }
    }
    for (let i = 0; i < mine.length; i++) {
      const entry = mine[i];
      try {
        const res = await fetch(state.apiUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: entry.action, token: state.token, payload: entry.payload }),
        });
        const json = await res.json();
        if (!json.ok) {
          if (json.code === 'ACCOUNT_FROZEN') {
            remaining.push(...mine.slice(i));
            const frozenEmail = json.email || state.user?.email || '';
            logout();
            openFrozenRedeemModal(frozenEmail, '', json.error || '');
            break;
          }
          if (json.code === 'ACCOUNT_PURGED') {
            logout();
            break;
          }
          if (json.code === 'ACCOUNT_READONLY') {
            showToast(json.error || 'Akun dalam mode Read-Only, antrean tidak dapat disimpan.', 'error');
            continue;
          }
          throw new Error(json.error || 'Gagal sinkronisasi item.');
        }
        synced++;
      } catch (err) {
        if (isNetworkOfflineError(err)) {
          remaining.push(...mine.slice(i));
          break;
        }
        showToast(String(err.message || 'Sebagian data gagal disinkronkan.'), 'error');
      }
    }
    saveOfflineSyncQueue(remaining);
    if (synced > 0) {
      showToast(`${synced} data offline berhasil disinkronkan.`, 'success');
      await loadAllData(false);
    }
  } finally {
    _isFlushingOfflineQueue = false;
    updateOfflineUiIndicators();
  }
  return synced;
}

function updateOfflineUiIndicators() {
  const betaEnabled = isBeta102Active() && getTierRank() >= 2;
  const offline = !navigator.onLine;
  const queueCount = betaEnabled ? getOfflineSyncQueue().filter((q) => !q.userId || q.userId === state.user?.id).length : 0;

  const appBanner = $('offline-status-banner');
  if (appBanner) {
    if (betaEnabled && (offline || queueCount > 0)) {
      appBanner.hidden = false;
      appBanner.classList.remove('hidden');
      if (offline) {
        appBanner.innerHTML = `<span><strong>Mode Offline aktif:</strong> Perubahan dicatat ke antrean lokal${queueCount ? ` (<strong>${queueCount} antrean</strong> menunggu sinkron)` : ''}.</span>`;
      } else {
        appBanner.innerHTML = `<span><strong>${queueCount} perubahan offline</strong> menunggu disinkronkan ke server.</span><button type="button" id="btn-flush-offline-now" class="btn btn-sm btn-primary">Sinkron Sekarang</button>`;
        $('btn-flush-offline-now')?.addEventListener('click', () => flushOfflineSyncQueue());
      }
    } else {
      appBanner.hidden = true;
      appBanner.classList.add('hidden');
      appBanner.innerHTML = '';
    }
  }

  const authBanner = $('auth-offline-banner');
  if (authBanner) {
    const showAuthOff = betaEnabled && offline;
    authBanner.hidden = !showAuthOff;
    authBanner.classList.toggle('hidden', !showAuthOff);
  }

  const badge = $('sync-badge');
  if (badge && betaEnabled && !isDemoPreview() && isOnlineMode()) {
    if (offline) {
      badge.className = 'sync-badge offline';
      badge.textContent = queueCount > 0 ? `Offline • ${queueCount} Antrean` : 'Mode Offline';
    } else if (queueCount > 0) {
      badge.className = 'sync-badge offline';
      badge.textContent = `${queueCount} Menunggu Sinkron`;
    } else {
      badge.className = 'sync-badge online';
      badge.textContent = typeof t === 'function' ? t('sync.online') : 'Cloud Sync Aktif';
    }
  }
}

function handleOfflineApiFallback(action, payload) {
  if (action === 'getAll') {
    const snap = loadOfflineSnapshot();
    if (snap) return snap;
    throw new Error('Anda sedang offline dan belum ada data tersimpan di perangkat ini.');
  }
  if (action === 'upsertItem' || action === 'deleteItem') {
    const res = applyOptimisticOfflineMutation(action, payload);
    enqueueOfflineMutation(action, payload);
    showToast('Offline: perubahan disimpan ke antrean sinkron.', 'info');
    return res;
  }
  throw new Error('Anda sedang offline. Fitur ini membutuhkan koneksi internet.');
}

const _v5InflightReads = new Map();
const _V5_DEDUP_READ_ACTIONS = new Set(['getAll', 'familyGet', 'supportList', 'getAppConfig', 'publicPricing']);

async function apiCall(action, payload = {}) {
  if (typeof isBeta500Active === 'function' && isBeta500Active() && _V5_DEDUP_READ_ACTIONS.has(action)) {
    const dedupKey = `${action}:${JSON.stringify(payload || {})}`;
    if (_v5InflightReads.has(dedupKey)) return _v5InflightReads.get(dedupKey);
    const p = _apiCallImpl(action, payload).finally(() => _v5InflightReads.delete(dedupKey));
    _v5InflightReads.set(dedupKey, p);
    return p;
  }
  return _apiCallImpl(action, payload);
}

async function _apiCallImpl(action, payload = {}) {
  if (isDemoPreview()) {
    if (action === 'getAll') return getDemoPreviewData();
    if (action === 'ping') return { status: 'demo preview readonly' };
    if (action === 'publicPricing') return { pricing: DEFAULT_PRICING };
    if (action === 'analyzeStocks') return localDemoApi('analyzeStocks', payload);
    if (action === 'aiAssist') return simulateDemoAiAssist(payload);
    throw new Error('Mode Demo Preview (Readonly): Daftar paket untuk menyimpan atau mengubah data.');
  }
  if (!isOnlineMode()) {
    return localDemoApi(action, payload);
  }
  if (isBeta202Active() && state.token && (typeof state.token !== 'string' || /[\s<>'"]/.test(state.token))) {
    logout();
    throw new Error('Token sesi tidak valid. Silakan login kembali.');
  }
  if (isBeta102Active() && getTierRank() >= 2 && !navigator.onLine && state.token) {
    updateOfflineUiIndicators();
    return handleOfflineApiFallback(action, payload);
  }
  let res;
  const isHeavyAction = action === 'uploadDocument' || action === 'sendReportEmail' || action === 'aiAssist' || action === 'aiAnalyzeReceipt' || action === 'getAll' || action === 'upsertItem' || action === 'batchUpsertItems';
  const timeoutMs = isHeavyAction ? 65000 : 45000;
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timerId = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    res = await fetch(state.apiUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, token: state.token, payload }),
      ...(ctrl ? { signal: ctrl.signal } : {}),
    });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      throw new Error('Koneksi ke server terlalu lama (timeout). Silakan coba lagi.');
    }
    if (isBeta102Active() && getTierRank() >= 2 && state.token && isNetworkOfflineError(err)) {
      updateOfflineUiIndicators();
      return handleOfflineApiFallback(action, payload);
    }
    throw err;
  } finally {
    if (timerId) clearTimeout(timerId);
  }
  const json = await res.json();
  if (!json.ok) {
    if (json.code === 'ACCOUNT_FROZEN') {
      const frozenEmail = json.email || state.user?.email || '';
      if (state.token) logout();
      openFrozenRedeemModal(frozenEmail, '', json.error || '');
    } else if (json.code === 'ACCOUNT_PURGED') {
      if (state.token) logout();
    }
    throw new Error(json.error || 'Terjadi kesalahan server.');
  }
  if (action === 'getAll' && isBeta102Active()) {
    saveOfflineSnapshot(json.data);
  }
  return json.data;
}

// --- Auth & Session ---
function updateModeIndicators() {
  const online = isOnlineMode();
  const banner = $('mode-banner');
  if (online) {
    banner.className = 'mode-banner online';
    banner.textContent = 'Terhubung ke Cloud Database & Storage.';
  } else {
    banner.className = 'mode-banner';
    banner.textContent = 'Mode Demo Lokal aktif (data di browser). Isi URL Server untuk sinkronisasi online.';
  }
  const badge = $('sync-badge');
  if (isDemoPreview()) {
    badge.className = 'sync-badge';
    badge.textContent = typeof t === 'function' ? t('sync.demo_preview') : 'Demo Extra (Preview Only)';
  } else {
    badge.className = online ? 'sync-badge online' : 'sync-badge';
    badge.textContent = typeof t === 'function'
      ? (online ? t('sync.online') : t('sync.local'))
      : (online ? 'Cloud Sync Aktif' : 'Mode Demo Lokal');
  }
  updateOfflineUiIndicators();
}

function setSession(token, user) {
  state.token = token;
  state.user = user;
  localStorage.setItem(STORAGE_KEYS.token, token);
  localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
  syncBiometricVaultSession(token, user);
}

function logout() {
  state.token = '';
  state.user = null;
  state.wallets = [];
  state.transactions = [];
  state.budgets = [];
  state.documents = [];
  state.assets = [];
  localStorage.removeItem(STORAGE_KEYS.token);
  localStorage.removeItem(STORAGE_KEYS.user);
  document.documentElement.classList.remove('mm-has-session');
  $('app-view').classList.add('hidden');
  $('auth-view').classList.remove('hidden');
  if (typeof applyI18n === 'function') applyI18n();
  applyTheme(localStorage.getItem(THEME_KEY) || 'light');
}

const ACTIVE_VIEW_KEY = 'mm_active_view';

function restoreSavedSubtabs() {
  const rank = getTierRank();
  const mTab = localStorage.getItem('mm_market_tab');
  if (mTab && ['idx', 'global', 'crypto'].includes(mTab)) {
    document.querySelector(`[data-market-tab="${mTab}"]`)?.click();
  }
  const bTab = localStorage.getItem('mm_budget_tab');
  if (bTab === 'goals' && rank >= 2) {
    document.querySelector('[data-budget-tab="goals"]')?.click();
  }
  const gTab = localStorage.getItem('mm_goals_tab');
  if (gTab === 'bersama' && rank >= 3) {
    document.querySelector('[data-goals-tab="bersama"]')?.click();
  }
  const docTab = localStorage.getItem('mm_doc_tab');
  if (docTab === 'subs' && rank >= 2) {
    document.querySelector('[data-doc-tab="subs"]')?.click();
  }
  const wTab = localStorage.getItem('mm_wallets_tab');
  if ((wTab === 'portfolio' || wTab === 'market') && rank >= 3) {
    document.querySelector(`[data-wallets-tab="${wTab}"]`)?.click();
  }
  const txSub = localStorage.getItem('mm_tx_subtab');
  if (txSub === 'talangan' && typeof setTxSubtab === 'function') {
    setTxSubtab('talangan');
  }
}

let _isEnteringApp = false;

async function enterApp() {
  _isEnteringApp = true;
  if (typeof syncBetaUiClass === 'function') syncBetaUiClass();
  if (typeof initV2LayoutGrouping_ === 'function' && isBeta200Active() && !isBeta300Active()) initV2LayoutGrouping_();
  $('auth-view').classList.add('hidden');
  $('app-view').classList.remove('hidden');
  const hashView = String(window.location.hash || '').replace(/^#/, '').trim();
  const savedView = localStorage.getItem(ACTIVE_VIEW_KEY);
  const validViews = ['dashboard', 'transactions', 'wallets', 'budgets', 'reports', 'documents', 'settings'];
  const targetView = validViews.includes(hashView) ? hashView : (validViews.includes(savedView) ? savedView : 'dashboard');
  renderUserProfile();
  renderTrialBanner();
  if (typeof applyI18n === 'function') applyI18n();
  applyTheme(localStorage.getItem(THEME_KEY) || 'light');
  switchView(targetView);
  restoreSavedSubtabs();

  let cachedSnap = isBeta103Active() ? loadOfflineSnapshot() : null;
  if (!cachedSnap && isBeta103Active() && typeof window.mmLoadIdbSnapshot === 'function') {
    const uid = state.user?.id || state.user?.email || '';
    if (uid) cachedSnap = await window.mmLoadIdbSnapshot(`${OFFLINE_SNAPSHOT_KEY}_${uid}`);
  }
  const hasValidSnap = Boolean(
    cachedSnap && (
      (Array.isArray(cachedSnap.wallets) && cachedSnap.wallets.length > 0)
      || (Array.isArray(cachedSnap.transactions) && cachedSnap.transactions.length > 0)
      || (Array.isArray(cachedSnap.assets) && cachedSnap.assets.length > 0)
    )
  );
  if (hasValidSnap) {
    applyAllData_(cachedSnap, false);
    renderTrialBanner();
    renderBiometricUi();
    updateOfflineUiIndicators();
    requestAnimationFrame(() => updateLiquidDockPill('.mobile-bottom-nav:not(.admin-bottom-nav)', false));
    _isEnteringApp = false;
    (async () => {
      try {
        if (isBeta102Active() && navigator.onLine && getOfflineSyncQueue().length > 0) {
          await flushOfflineSyncQueue();
        }
        await loadAllData(false, true);
        renderTrialBanner();
        renderBiometricUi();
        updateOfflineUiIndicators();
      } catch (err) {
        if (err && err.code === 'UNAUTHORIZED') {
          logout();
        }
      }
    })();
    return;
  }

  showLoading(typeof t === 'function' ? t('common.processing') : 'Memuat data...');
  try {
    await loadAllData();
    renderTrialBanner();
    renderBiometricUi();
    updateOfflineUiIndicators();
    if (isBeta102Active() && navigator.onLine && getOfflineSyncQueue().length > 0) {
      flushOfflineSyncQueue();
    }
  } finally {
    _isEnteringApp = false;
    hideLoading();
  }
}

function maybeShowLifecycleWarningModal(stage, daysCount, tierLabel) {
  if (!state.user || isDemoPreview()) return;
  const key = `mm_lc_warn_${state.user.id || 'u'}_${stage}_${new Date().toISOString().slice(0, 10)}`;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, '1');
  const titleEl = $('lifecycle-warn-title');
  const descEl = $('lifecycle-warn-desc');
  if (!titleEl || !descEl) return;
  if (stage === 'readonly') {
    titleEl.textContent = 'Masa Aktif Berakhir (Minggu 1 — Read-Only)';
    const leftFreeze = Math.max(1, 8 - Number(daysCount || 1));
    descEl.innerHTML = `Masa aktif <strong>${escapeHtml(tierLabel)}</strong> telah berakhir. Akun Anda dalam mode <strong>Lihat Saja</strong> selama Minggu ke-1 (tersisa <strong>${leftFreeze} hari</strong> sebelum akun dibekukan di Minggu ke-2).`;
  } else {
    titleEl.textContent = `Peringatan: Paket Tersisa ${daysCount} Hari`;
    descEl.innerHTML = `Masa aktif <strong>${escapeHtml(tierLabel)}</strong> tinggal <strong>${daysCount} hari</strong> lagi. Segera perpanjang agar akun tidak masuk mode Read-Only, dibekukan, atau dihapus permanen.`;
  }
  openModal('modal-lifecycle-warning');
}

function openFrozenRedeemModal(email = '', password = '', message = '') {
  const emailEl = $('frozen-email');
  const passEl = $('frozen-password');
  const codeEl = $('frozen-license-code');
  const descEl = $('frozen-redeem-desc');
  if (emailEl) emailEl.value = email || '';
  if (passEl) passEl.value = password || '';
  if (codeEl) codeEl.value = '';
  if (descEl && message) {
    descEl.textContent = String(message).replace(/^ACCOUNT_FROZEN:\s*/i, '');
  }
  openModal('modal-frozen-redeem');
}

function renderTrialBanner() {
  const el = $('trial-status-banner');
  if (!el || !state.user) return;
  const u = state.user;
  const expMs = u.expires_at ? new Date(u.expires_at).getTime() : NaN;
  const hasExp = Number.isFinite(expMs);
  const nowMs = Date.now();
  const isExpired = Boolean(u.is_expired) || (hasExp && expMs < nowMs);
  const isTrial = String(u.license_code || '').toUpperCase() === 'TRIAL-7D';
  const tierLabel = TIER_LIMITS[getUserTier()]?.label || 'PAKET';

  let daysRemaining = null;
  let daysPast = 0;
  if (hasExp) {
    if (!isExpired) {
      daysRemaining = Math.max(1, Math.ceil((expMs - nowMs) / 86400000));
    } else {
      daysPast = Math.floor((nowMs - expMs) / 86400000) + 1;
    }
  }
  const isWarning7d = !isExpired && daysRemaining !== null && daysRemaining <= 7;

  if (!isExpired && !isTrial && !isWarning7d) {
    el.classList.add('hidden');
    el.innerHTML = '';
    return;
  }

  el.classList.remove('hidden');
  el.classList.toggle('expired', isExpired);
  if (isExpired) {
    const daysToFreeze = Math.max(1, 8 - daysPast);
    el.innerHTML = `
      <span><strong>Minggu 1 (Mode Lihat Saja):</strong> Masa aktif ${escapeHtml(tierLabel)} berakhir. Tersisa <strong>${daysToFreeze} hari</strong> sebelum akun dibekukan (Minggu 2) &amp; data dihapus di Minggu 3.</span>
      <span class="trial-banner-actions">
        <button type="button" class="btn btn-sm btn-primary" data-jump-view="settings">Aktivasi Lisensi</button>
      </span>
    `;
    maybeShowLifecycleWarningModal('readonly', daysPast, tierLabel);
  } else {
    const label = isTrial ? 'Free Trial <strong>Paket Medium</strong>' : `Masa aktif <strong>${escapeHtml(tierLabel)}</strong>`;
    el.innerHTML = `
      <span>${label}: tersisa <strong>${daysRemaining} hari</strong>. Perpanjang sebelum habis agar tidak masuk Mode Lihat Saja (Minggu 1), Beku (Minggu 2), hingga Hapus Data (Minggu 3).</span>
      <span class="trial-banner-actions">
        <button type="button" class="btn btn-sm btn-outline" data-jump-view="settings">Aktivasi Lisensi</button>
      </span>
    `;
    if (isWarning7d) {
      maybeShowLifecycleWarningModal('expiring_soon', daysRemaining, isTrial ? 'Free Trial Paket Medium' : tierLabel);
    }
  }
}

const TIER_LIMITS = {
  small: { rank: 1, maxWallets: 3, label: 'PAKET SMALL' },
  medium: { rank: 2, maxWallets: 5, label: 'PAKET MEDIUM' },
  extra: { rank: 3, maxWallets: 10, label: 'PAKET EXTRA' },
  family: { rank: 4, maxWallets: 15, label: 'PAKET FAMILY' },
};

function getUserTier() {
  const raw = String(state.user?.tier || '').trim().toLowerCase();
  return TIER_LIMITS[raw] ? raw : 'extra';
}

function getTierRank() {
  return TIER_LIMITS[getUserTier()].rank;
}

const DEFAULT_PRICING = {
  promo_banner: '',
  small: { price: 79000, promo_price: 0, promo_label: '', max_wallets: 3 },
  medium: { price: 149000, promo_price: 0, promo_label: 'POPULER', max_wallets: 5 },
  extra: { price: 249000, promo_price: 0, promo_label: 'LENGKAP', max_wallets: 10 },
  family: { price: 399000, promo_price: 0, promo_label: 'KELUARGA', max_wallets: 15 },
};

let currentPricing = JSON.parse(localStorage.getItem('mm_pricing_cache') || 'null') || DEFAULT_PRICING;

function getPricingForTier(tier) {
  return currentPricing[tier] || DEFAULT_PRICING[tier] || DEFAULT_PRICING.small;
}

function renderPricingShowcase() {
  const grid = $('pricing-grid');
  const banner = $('pricing-promo-banner');
  if (!grid) return;

  if (banner) {
    const bText = String(currentPricing.promo_banner || '').trim();
    banner.textContent = bText;
    banner.classList.toggle('hidden', !bText);
  }

  const tiers = [
    {
      key: 'small',
      name: 'Paket Small',
      duration: '9 + 3 Bulan (12 Bulan)',
      features: [
        'Tampilan v6 Modern (Mode Terang & Gelap + Motif Batik)',
        'Ringkasan Saldo Total & Arus Kas (Kartu Pemasukan/Pengeluaran Berwarna)',
        'Catat Pemasukan, Pengeluaran, Transfer & Filter Mutasi',
        'Dompet Tumpuk Interaktif (Pilih Dompet Utama & Pisah Saldo Investasi RDPU)',
        `Maksimal ${getPricingForTier('small').max_wallets} Dompet / Rekening`,
        'Sembunyikan / Tampilkan Saldo Animasi Per Angka',
        'Program Referral & Lupa Password OTP Email',
      ],
    },
    {
      key: 'medium',
      name: 'Paket Medium',
      duration: '12 + 3 Bulan (15 Bulan)',
      features: [
        'Semua fitur Paket Small',
        `Maksimal ${getPricingForTier('medium').max_wallets} Dompet / Rekening`,
        'Aman Belanja Hari Ini (Otomatis sesuai Tanggal Awal Bulan)',
        'Mode Offline-First + Cache Thumbnail Instan',
        'Kunci & Masuk Cepat dengan Face ID / Sidik Jari',
        'Anggaran Bulanan, Target Tabungan & Pengingat Tagihan',
        'Simpan Lampiran Struk ke Google Drive & Ekspor Laporan Excel/PDF',
        'Foto Profil Tersinkron di Semua Perangkat',
        'Notifikasi HP (Web Push) & Dynamic Island',
        'Patungan / Langganan Bersama (Undang 1 teman)',
      ],
    },
    {
      key: 'extra',
      name: 'Paket Extra',
      duration: '12 + 6 Bulan (18 Bulan)',
      isExtra: true,
      features: [
        'Semua fitur Paket Medium',
        `Maksimal ${getPricingForTier('extra').max_wallets} Dompet / Rekening`,
        'Asisten Keuangan AI Clown (GPT-6 Luna) + Scan Struk Kamera Langsung',
        'Analisa Portofolio & Grafik Performa Aset Modern (Reksa Dana, Saham & Kripto)',
        'Analisa 50 Saham Indonesia, 50 Saham Global & 50 Kripto',
        'Skor Kesehatan Keuangan (0–100), Dana Darurat & Rasio Utang',
        'Multi-Bahasa Lengkap (Indonesia, English, 日本語)',
        'Patungan & Tabungan Bersama (Hingga 10 teman + Notifikasi HP)',
      ],
    },
    ...(typeof isBeta400Active === 'function' && isBeta400Active() ? [{
      key: 'family',
      name: 'Paket Family',
      duration: '12 + 6 Bulan (18 Bulan) • Maks 5 User',
      isExtra: true,
      features: [
        'Semua fitur lengkap Paket Extra di Mode Pribadi',
        `Maksimal ${getPricingForTier('family').max_wallets} Dompet / Rekening`,
        'Mode Family (Sinkronisasi Pasutri / Keluarga hingga 5 User)',
        'Dompet Bersama & Catatan Kas Keluarga Real-time',
        'Tagihan Keluarga Anti Double-Bayar (Status Lunas oleh Siapa)',
        'Notifikasi Otomatis ke Anggota saat Tagihan / Transaksi Dicatat',
      ],
    }] : []),
  ];

  grid.innerHTML = tiers.map((t) => {
    const cfg = getPricingForTier(t.key);
    const hasPromo = Number(cfg.promo_price) > 0 && Number(cfg.promo_price) < Number(cfg.price);
    const finalPrice = hasPromo ? Number(cfg.promo_price) : Number(cfg.price);
    const waMsg = encodeURIComponent(`Halo Admin, saya ingin membeli ${t.name} E-Management Money (${formatMoney(finalPrice)}).`);
    return `
      <article class="pricing-card ${t.isExtra ? 'is-extra' : ''}">
        ${cfg.promo_label ? `<span class="pricing-ribbon">${escapeHtml(cfg.promo_label)}</span>` : ''}
        <div class="pricing-card-head">
          <h4>${escapeHtml(t.name)}</h4>
          <span class="pricing-sub">${escapeHtml(t.duration)}</span>
        </div>
        <div class="price-block">
          ${hasPromo ? `<span class="price-strike mono">${formatMoney(cfg.price)}</span>` : ''}
          <strong class="price-tag mono ${hasPromo ? 'is-promo' : ''}">${formatMoney(finalPrice)}</strong>
        </div>
        <ul class="pricing-features">
          ${t.features.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
        </ul>
        <a href="https://t.me/managemoney_support_bot?start=beli_${escapeHtml(t.key)}" target="_blank" rel="noopener noreferrer" class="btn ${t.isExtra ? 'btn-primary' : 'btn-outline'} btn-block pricing-cta">Beli via Telegram</a>
      </article>
    `;
  }).join('');
}

async function loadPublicPricing() {
  renderPricingShowcase();
  if (!isOnlineMode()) return;
  try {
    const res = await apiCall('publicPricing');
    if (res && res.pricing) {
      currentPricing = res.pricing;
      localStorage.setItem('mm_pricing_cache', JSON.stringify(currentPricing));
      applyDynamicMasters();
      renderPricingShowcase();
      applyTierVisibility();
    }
  } catch {
    // Gunakan cache/default jika offline
  }
}

function getMaxWallets() {
  const tier = getUserTier();
  return Number(getPricingForTier(tier).max_wallets || TIER_LIMITS[tier].maxWallets);
}

function applyTierVisibility() {
  const tier = getUserTier();
  const rank = getTierRank();
  const info = TIER_LIMITS[tier];

  // Nav & bottom-nav: Anggaran + Kwitansi hanya mulai Medium (rank >= 2)
  document.querySelectorAll('[data-view="budgets"], [data-view="documents"]').forEach((el) => {
    el.classList.toggle('hidden', rank < 2);
  });
  const txSubtabs = $('tx-subtabs');
  if (txSubtabs) txSubtabs.classList.toggle('hidden', rank < 2);
  if (rank < 2 && activeTxSubtab === 'talangan' && typeof setTxSubtab === 'function') {
    setTxSubtab('riwayat');
  }

  const docSubtabs = $('doc-subtabs');
  if (docSubtabs) {
    docSubtabs.classList.toggle('hidden', rank < 2);
    if (rank < 2) {
      const archBtn = document.querySelector('[data-doc-tab="archive"]');
      if (archBtn) archBtn.click();
    }
  }
  const goalsSubtabs = $('goals-subtabs');
  if (goalsSubtabs) {
    goalsSubtabs.classList.toggle('hidden', rank < 3);
    if (rank < 3) {
      const pribBtn = document.querySelector('[data-goals-tab="pribadi"]');
      if (pribBtn) pribBtn.click();
    }
  }
  const walletsSubtabs = $('wallets-subtabs');
  if (walletsSubtabs) {
    walletsSubtabs.classList.toggle('hidden', rank < 3);
    if (rank < 3) {
      const listBtn = document.querySelector('[data-wallets-tab="list"]');
      if (listBtn) listBtn.click();
    }
  }
  if (typeof syncIhsgCards_ === 'function') syncIhsgCards_();
  updateNotifButtonVisibility();

  const beta102 = isBeta102Active();
  // Export Excel/PDF, Custom Drive Folder, Tema lengkap, Insight & Pengingat Rutin hanya Medium+ (rank >= 2)
  ['btn-export-excel', 'btn-export-pdf', 'settings-drive-wrap', 'settings-backup-wrap', 'dash-insights-row', 'insight-monthly-panel', 'recurring-panel'].forEach((id) => {
    const el = $(id);
    if (el) el.classList.toggle('hidden', rank < 2);
  });

  // Pengaturan Mata Uang, Bahasa, Financial Health Score & Insight Mingguan hanya Paket Extra (rank >= 3)
  ['settings-currency-wrap', 'settings-language-wrap', 'insight-health-panel'].forEach((id) => {
    const el = $(id);
    if (el) el.classList.toggle('hidden', rank < 3);
  });

  const talAllowed = beta102 && rank >= 2;
  const talSearch = $('talangan-search');
  if (talSearch) {
    talSearch.hidden = !talAllowed;
    talSearch.classList.toggle('hidden', !talAllowed);
  }

  // Fitur AI analisa/scan Extra (rank >= 3) & Voice AI Medium+Extra (rank >= 2), non-demo
  const aiAllowed = rank >= 3 && !isDemoPreview();
  const voiceAllowed = rank >= 2 && !isDemoPreview();
  ['settings-ai-provider-wrap', 'ai-finance-panel', 'ai-portfolio-wrap', 'btn-open-ai-modal'].forEach((id) => {
    const el = $(id);
    if (el) el.classList.toggle('hidden', !aiAllowed);
  });
  if ($('btn-tx-scan-ai')) $('btn-tx-scan-ai').classList.toggle('hidden', !aiAllowed);
  if ($('btn-tx-voice-ai')) $('btn-tx-voice-ai').classList.toggle('hidden', !voiceAllowed);
  if ($('tx-ai-bar')) $('tx-ai-bar').classList.toggle('hidden', !(aiAllowed || voiceAllowed));

  const uiStyleSelect = $('set-ui-style');
  const v101On = isV101Active();
  const gtaAllowed = v101On && rank >= 3;
  const auroraAllowed = isBeta200Active() && rank >= 3;
  const handdrawnAllowed = !isBeta200Active();
  document.querySelectorAll('select option[value="gtavi"]').forEach((opt) => {
    opt.hidden = !gtaAllowed;
    opt.disabled = !gtaAllowed;
  });
  document.querySelectorAll('select option[value="handdrawn"]').forEach((opt) => {
    opt.hidden = !handdrawnAllowed;
    opt.disabled = !handdrawnAllowed;
  });
  document.querySelectorAll('select option[value="aurora"]').forEach((opt) => {
    opt.hidden = !auroraAllowed;
    opt.disabled = !auroraAllowed;
  });
  if (isBeta200Active() && !localStorage.getItem('mm_v2_theme_init')) {
    if (!localStorage.getItem('mm_user_picked_theme')) {
      applyUiStyle(rank >= 3 ? 'aurora' : 'neumorphism');
    }
    try { localStorage.setItem('mm_v2_theme_init', '1'); } catch {}
  }
  if (uiStyleSelect && uiStyleSelect.closest('.field')) {
    uiStyleSelect.closest('.field').classList.toggle('hidden', rank < 2);
    const curUi = localStorage.getItem(UI_STYLE_KEY);
    if ((rank < 2 && curUi !== 'neumorphism') || (!gtaAllowed && curUi === 'gtavi') || (!handdrawnAllowed && curUi === 'handdrawn') || (!auroraAllowed && (curUi === 'aurora' || curUi === 'galaxy'))) {
      applyUiStyle('neumorphism');
    }
    syncSearchSelect(uiStyleSelect);
  }

  // Update badge Paket di Pengaturan
  const badge = $('set-plan-badge');
  const meta = $('set-plan-meta');
  if (badge) {
    badge.textContent = info.label;
    badge.className = `badge ${tier === 'extra' ? 'income' : tier === 'medium' ? 'transfer' : 'neutral'}`;
  }
  if (meta) {
    const expText = state.user?.expires_at ? ` • Aktif s/d ${formatDate(String(state.user.expires_at).slice(0, 10))}` : '';
    meta.textContent = `Maks. ${info.maxWallets} Dompet${expText}`;
  }
  const cfg = getPricingForTier(tier);
  const basePrice = (Number(cfg.promo_price) > 0 && Number(cfg.promo_price) < Number(cfg.price))
    ? Number(cfg.promo_price)
    : Number(cfg.price);
  const showRefRow = isBeta102b2Active() && !isDemoPreview() && !!state.user;
  const qCount = Math.min(10, Number(state.referral?.qualified_count || 0));
  const discPct = showRefRow ? Math.min(30, Number(state.referral?.discount_pct ?? (qCount * 3))) : 0;
  const nextPrice = discPct > 0 ? Math.max(0, Math.round(basePrice * (100 - discPct) / 100)) : basePrice;
  if ($('set-plan-next-price')) {
    $('set-plan-next-price').textContent = discPct > 0
      ? `${formatMoney(nextPrice)} (hemat ${discPct}%)`
      : formatMoney(nextPrice);
  }
  if ($('set-plan-used-code')) {
    $('set-plan-used-code').textContent = String(state.user?.license_code || '').trim() || (isDemoPreview() ? 'DEMO' : '-');
  }
  const refRow = $('set-plan-ref-row');
  if (refRow) {
    refRow.hidden = !showRefRow;
    refRow.classList.toggle('hidden', !showRefRow);
  }
  if ($('set-plan-ref-count')) {
    $('set-plan-ref-count').textContent = `${qCount} / 10 teman (Diskon ${discPct}%)`;
  }
}

const DEFAULT_AVATAR_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';

function getAvatarUrl() {
  if (!state.user || getTierRank() < 2) return '';
  const fid = String(state.user.avatar_file_id || '').trim();
  if (fid) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fid)}&sz=w400`;
  return String(state.user.avatar_url || '').trim();
}

function renderAvatarInto(el, sizePx) {
  if (!el) return;
  const url = getAvatarUrl();
  const uid = state.user?.id || state.user?.email || 'u';
  const cacheKey = `mm_avatar_offline_v1_${uid}`;
  const fidKey = `mm_avatar_fid_v1_${uid}`;
  const fid = String(state.user?.avatar_file_id || '').trim();
  let cachedOffline = '';
  let cachedFid = '';
  try {
    cachedOffline = localStorage.getItem(cacheKey) || '';
    cachedFid = localStorage.getItem(fidKey) || '';
  } catch {}
  if (fid && cachedFid && fid !== cachedFid) {
    cachedOffline = '';
    try { localStorage.removeItem(cacheKey); } catch {}
  }
  const fallbackSvg = DEFAULT_AVATAR_SVG.replace(/width="20" height="20"/, `width="${sizePx}" height="${sizePx}"`);
  if (url || cachedOffline) {
    const img = document.createElement('img');
    img.src = cachedOffline ? cachedOffline : url;
    img.alt = 'Profil';
    img.referrerPolicy = 'no-referrer';
    if (navigator.onLine && fid && !cachedOffline && typeof fetchDriveThumb === 'function' && el.dataset.warmedAvatarFid !== fid) {
      el.dataset.warmedAvatarFid = fid;
      fetchDriveThumb(fid).then((dataUrl) => {
        if (dataUrl) {
          try {
            localStorage.setItem(cacheKey, dataUrl);
            localStorage.setItem(fidKey, fid);
          } catch {}
          if (img.isConnected) img.src = dataUrl;
        }
      }).catch(() => {});
    }
    img.onload = () => {
      if (img.src.startsWith('data:')) return;
      try {
        const c = document.createElement('canvas');
        c.width = 96; c.height = 96;
        c.getContext('2d')?.drawImage(img, 0, 0, 96, 96);
        localStorage.setItem(cacheKey, c.toDataURL('image/jpeg', 0.82));
        if (fid) localStorage.setItem(fidKey, fid);
      } catch {}
    };
    img.onerror = async () => {
      if (cachedOffline && img.src !== cachedOffline) {
        img.src = cachedOffline;
        return;
      }
      if (fid && navigator.onLine && typeof fetchDriveThumb === 'function' && !img.dataset.retried) {
        img.dataset.retried = '1';
        const dataUrl = await fetchDriveThumb(fid);
        if (dataUrl) {
          try {
            localStorage.setItem(cacheKey, dataUrl);
            localStorage.setItem(fidKey, fid);
          } catch {}
          img.src = dataUrl;
          return;
        }
      }
      el.innerHTML = fallbackSvg;
    };
    el.innerHTML = '';
    el.appendChild(img);
  } else {
    el.innerHTML = fallbackSvg;
  }
}

function resizeAvatarImage(file, size = 180) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const side = Math.min(img.width, img.height);
      const sx = Math.max(0, (img.width - side) / 2);
      const sy = Math.max(0, (img.height - side) / 2);
      canvas.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, size, size);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.76);
      resolve(dataUrl.split(',')[1] || '');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gagal membaca file gambar.'));
    };
    img.src = url;
  });
}

function renderUserProfile() {
  if (!state.user) return;
  $('user-display-name').textContent = state.user.name || 'User';
  $('user-display-email').textContent = state.user.email || '';
  if (getAvatarUrl()) {
    renderAvatarInto($('user-avatar'), 22);
  } else {
    $('user-avatar').textContent = (state.user.name || 'U').charAt(0).toUpperCase();
  }
  $('sidebar-business').textContent = 'Keuangan Pribadi';

  const canAvatar = getTierRank() >= 2 && !isDemoPreview();
  const avatarWrap = $('settings-avatar-wrap');
  if (avatarWrap) avatarWrap.classList.toggle('hidden', !canAvatar);

  renderAvatarInto($('btn-topbar-avatar'), 20);
  renderAvatarInto($('settings-avatar-preview'), 26);
  if (typeof window.mmSyncV6Avatar === 'function') window.mmSyncV6Avatar();
  const heroAvatar = $('v3-hero-avatar');
  if (heroAvatar) {
    const uid = state.user?.id || state.user?.email || 'u';
    let hasCachedAvatar = false;
    try { hasCachedAvatar = Boolean(localStorage.getItem(`mm_avatar_offline_v1_${uid}`)); } catch {}
    if (getAvatarUrl() || hasCachedAvatar) {
      renderAvatarInto(heroAvatar, 24);
    } else {
      heroAvatar.textContent = (state.user.name || 'U').charAt(0).toUpperCase();
    }
  }

  const delAvatarBtn = $('btn-delete-avatar');
  if (delAvatarBtn) delAvatarBtn.classList.toggle('hidden', !getAvatarUrl());

  $('set-name').value = state.user.name || '';
  $('set-currency').value = state.user.currency || 'IDR';
  syncSearchSelect($('set-currency'));
  if ($('set-language')) {
    $('set-language').value = typeof getEffectiveLang === 'function' ? getEffectiveLang() : 'id';
    syncSearchSelect($('set-language'));
  }
  $('set-drive-folder').value = state.user.drive_folder_id || '';
  if ($('set-ai-provider')) {
    $('set-ai-provider').value = getAiProvider();
    syncSearchSelect($('set-ai-provider'));
  }
  syncAiProviderLabels();
  $('set-ui-style').value = localStorage.getItem(UI_STYLE_KEY) || 'neumorphism';
  syncSearchSelect($('set-ui-style'));
  $('set-api-url').value = state.apiUrl || '';
  applyTierVisibility();
  if (typeof applyI18n === 'function') applyI18n();
}

const AI_PROVIDER_KEY = 'mm_ai_provider';
function getAiProvider() {
  return 'gemini';
}
function getAiProviderLabel() {
  return 'Clown';
}
function getAiPersonaParam_() {
  return 'clown';
}
function syncAiProviderLabels() {
  const label = getAiProviderLabel();
  const v3 = typeof isBeta300Active === 'function' && isBeta300Active();
  const badge = $('ai-provider-badge');
  if (badge) badge.textContent = label;
  const aiTitle = document.querySelector('#modal-ai-finance .modal-header h3');
  if (aiTitle) {
    if (v3) {
      aiTitle.innerHTML = '<span style="display:inline-flex;align-items:center;gap:8px"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--v3-primary, #6c6ee6)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 3l.7 1.8L21.5 5.5l-1.8.7L19 8l-.7-1.8L16.5 5.5l1.8-.7L19 3z"/><path d="M5 16l.6 1.4L7 18l-1.4.6L5 20l-.6-1.4L3 18l1.4-.6L5 16z"/></svg><span>Asisten Keuangan</span></span>';
    } else {
      aiTitle.textContent = typeof t === 'function' ? t('ai.finance.title') : 'Asisten Keuangan Pintar';
    }
  }
  document.querySelectorAll('[data-i18n="rep.include_ai"]').forEach((el) => {
    el.textContent = v3 ? 'Sertakan Roasting & Analisa AI Clown untuk Bulan Berikutnya' : (typeof t === 'function' ? t('rep.include_ai') : el.textContent);
  });
}
const WALLET_ORDER_KEY = 'mm_wallet_order';

function applyWalletOrder() {
  try {
    const saved = JSON.parse(localStorage.getItem(WALLET_ORDER_KEY) || '[]');
    if (!Array.isArray(saved) || !saved.length) return;
    const rank = new Map(saved.map((id, idx) => [id, idx]));
    state.wallets.sort((a, b) => {
      const ra = rank.has(a.id) ? rank.get(a.id) : 9999;
      const rb = rank.has(b.id) ? rank.get(b.id) : 9999;
      return ra - rb;
    });
  } catch {
    // Abaikan jika order tidak valid
  }
}

function saveWalletOrder() {
  localStorage.setItem(WALLET_ORDER_KEY, JSON.stringify(state.wallets.map((w) => w.id)));
}

function rotateWalletOrder(dir = 1) {
  if (state.wallets.length <= 1) return;
  if (dir > 0) {
    const first = state.wallets.shift();
    state.wallets.push(first);
  } else {
    const last = state.wallets.pop();
    state.wallets.unshift(last);
  }
  saveWalletOrder();
  populateWalletSelects();
  renderWallets();
}

function promoteWalletToPrimary(walletId) {
  const idx = state.wallets.findIndex((w) => w.id === walletId);
  if (idx <= 0) return;
  const [picked] = state.wallets.splice(idx, 1);
  state.wallets.unshift(picked);
  saveWalletOrder();
  populateWalletSelects();
  renderWallets();
}

function applyAllData_(data, persistProfile = true) {
  if (!data || typeof data !== 'object') return;
  if (isBeta202Active()) {
    data = stripDangerousKeys_(data);
    if (data.user && data.user.avatar_url) data.user.avatar_url = sanitizeSafeUrl_(data.user.avatar_url);
    if (Array.isArray(data.transactions)) {
      data.transactions.forEach((tx) => {
        if (tx && tx.receipt_url) tx.receipt_url = sanitizeSafeUrl_(tx.receipt_url);
      });
    }
    if (Array.isArray(data.documents)) {
      data.documents.forEach((doc) => {
        if (doc && doc.drive_url) doc.drive_url = sanitizeSafeUrl_(doc.drive_url);
      });
    }
  }
  state.wallets = data.wallets || [];
  applyWalletOrder();
  state.transactions = data.transactions || [];
  state.budgets = data.budgets || [];
  state.goals = data.goals || [];
  const rawDocs = data.documents || [];
  const avatarDocs = rawDocs
    .filter((d) => d && (String(d.doc_type || '').toLowerCase() === '__profile_avatar__' || String(d.title || '') === '__PROFILE_AVATAR__'))
    .sort((a, b) => new Date(b.uploaded_at || b.created_at || 0).getTime() - new Date(a.uploaded_at || a.created_at || 0).getTime());
  state._avatarDocs = avatarDocs;
  state.documents = rawDocs.filter((d) => !avatarDocs.includes(d));
  const latestAvatarDoc = avatarDocs[0] || null;
  state.assets = data.assets || [];
  state.debts = data.debts || [];
  state.quickTemplates = data.quick_templates || [];
  state.subscriptions = data.subscriptions || [];
  state.subscriptionPayments = data.subscription_payments || [];
  state.subscriptionInvites = data.subscription_invites || [];
  state.sharedGoals = data.shared_goals || [];
  state.sharedGoalDeposits = data.shared_goal_deposits || [];
  state.sharedGoalInvites = data.shared_goal_invites || [];
  state.familyGroup = data.family_group || null;
  if (data.family_data && typeof data.family_data === 'object') {
    state.familyData = data.family_data;
    try { localStorage.setItem('mm_v4_family_cache_v1', JSON.stringify(state.familyData)); } catch {}
  } else if (!state.familyGroup) {
    state.familyData = { group: null, wallets: [], transactions: [], bills: [] };
    try { localStorage.removeItem('mm_v4_family_cache_v1'); } catch {}
  }
  state.notifications = data.notifications || [];
  if (typeof syncV4ModeSwitcher_ === 'function') syncV4ModeSwitcher_();
  updateSupportUnreadBadges(Number(data.unread_support_count || 0));
  state.referral = data.referral || state.referral || null;
  if (persistProfile && data.user) {
    const merged = { ...state.user, ...data.user };
    if (!data.user.avatar_url && !data.user.avatar_file_id) {
      if (latestAvatarDoc) {
        const docUrl = String(latestAvatarDoc.drive_url || '').trim();
        const urlMatch = docUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
        const docFid = String(latestAvatarDoc.drive_file_id || (urlMatch && urlMatch[1]) || '').trim();
        merged.avatar_file_id = docFid;
        merged.avatar_url = docUrl;
      } else if (state.user?.avatar_url || state.user?.avatar_file_id) {
        merged.avatar_url = state.user.avatar_url || '';
        merged.avatar_file_id = state.user.avatar_file_id || '';
      }
    }
    state.user = merged;
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(state.user));
    syncMonthStartDayFromUser_(state.user);
    renderUserProfile();
    if (typeof window.mmSyncV6Avatar === 'function') window.mmSyncV6Avatar();
  }
  renderReferralCard();
  if (persistProfile && isBeta102Active()) {
    saveOfflineSnapshot(data);
  }
  renderAll();
}

const V2_SYNC_COOLDOWN_MS = 5 * 60 * 1000;
const V2_LAST_SYNC_KEY = 'mm_v2_last_sync_at';
let _inflightGetAllPromise = null;
let _lastGetAllDigest = '';
let _v4SyncQueue = Promise.resolve();

function makeV4ClientId_(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function persistV4Snapshot_() {
  if (!(typeof isBeta400Active === 'function' && isBeta400Active()) || isDemoPreview()) return;
  try {
    saveOfflineSnapshot({
      user: state.user,
      wallets: state.wallets,
      transactions: state.transactions,
      budgets: state.budgets,
      goals: state.goals,
      documents: state.documents,
      assets: state.assets,
      subscriptions: state.subscriptions,
      subscription_payments: state.subscriptionPayments,
      subscription_invites: state.subscriptionInvites,
      shared_goals: state.sharedGoals,
      shared_goal_deposits: state.sharedGoalDeposits,
      shared_goal_invites: state.sharedGoalInvites,
      family_group: state.familyGroup,
      family_data: state.familyData,
      notifications: state.notifications,
      referral: state.referral,
    });
    if (state.familyData) {
      localStorage.setItem('mm_v4_family_cache_v1', JSON.stringify(state.familyData));
    }
    localStorage.setItem(V2_LAST_SYNC_KEY, String(Date.now()));
  } catch {}
}

function enqueueV4Sync_(taskFn, rollbackFn, opts = {}) {
  _v4SyncQueue = _v4SyncQueue.then(async () => {
    try {
      await taskFn();
    } catch (err) {
      if (typeof rollbackFn === 'function') {
        try { rollbackFn(); } catch {}
        persistV4Snapshot_();
        if (opts.onRollbackRender) opts.onRollbackRender();
        else renderAll();
      }
      showToast(err?.message || 'Gagal sinkron ke server, perubahan dibatalkan.', 'error');
    }
  });
}

async function loadAllData(rethrow = false, silent = false, force = false) {
  if (isBeta202Active() && _inflightGetAllPromise) {
    return _inflightGetAllPromise;
  }
  const run = async () => {
    try {
      if (isBeta200Active() && silent && !force) {
        const lastSyncAt = Number(localStorage.getItem(V2_LAST_SYNC_KEY) || 0);
        const hasData = (state.wallets && state.wallets.length > 0)
          || (state.transactions && state.transactions.length > 0)
          || (state.assets && state.assets.length > 0);
        if (hasData && lastSyncAt > 0 && (Date.now() - lastSyncAt) < V2_SYNC_COOLDOWN_MS) {
          return;
        }
      }
      const data = await apiCall('getAll');
      if (isBeta202Active()) {
        const digest = JSON.stringify(data || {});
        if (digest === _lastGetAllDigest && (state.wallets.length || state.transactions.length || state.assets.length)) {
          try { localStorage.setItem(V2_LAST_SYNC_KEY, String(Date.now())); } catch {}
          return;
        }
        _lastGetAllDigest = digest;
      }
      applyAllData_(data, true);
      try { localStorage.setItem(V2_LAST_SYNC_KEY, String(Date.now())); } catch {}
    } catch (err) {
      if (rethrow) throw err;
      if (!silent) showToast(err.message, 'error');
    }
  };
  if (isBeta202Active()) {
    _inflightGetAllPromise = run().finally(() => { _inflightGetAllPromise = null; });
    return _inflightGetAllPromise;
  }
  return run();
}

// --- Calculations ---
const TALANGAN_CATS = ['Talangan', 'Pengembalian Talangan'];

function isTalanganTx(tx) {
  return Boolean(tx && TALANGAN_CATS.includes(String(tx.category || '')));
}

function extractTalanganFriend(tx) {
  const m = String(tx?.notes || '').match(/\[Teman:\s*([^\]]+)\]/i);
  if (m && m[1]) return m[1].trim();
  const t = String(tx?.title || '');
  const tm = t.match(/^Talangan\s*:\s*(.+)$/i);
  return tm && tm[1] ? tm[1].trim() : '';
}

function getTalanganRepaidAmount(tx) {
  if (!tx) return 0;
  if (tx.status === 'Lunas') return Number(tx.amount || 0);
  const m = String(tx.notes || '').match(/\[Terbayar:\s*([0-9]+)\]/i);
  return m ? Math.min(Number(tx.amount || 0), Number(m[1] || 0)) : 0;
}

function getTalanganForgivenAmount(tx) {
  if (!tx) return 0;
  const m = String(tx.notes || '').match(/\[Ikhlaskan:\s*([0-9]+)\]/i);
  return m ? Number(m[1] || 0) : 0;
}

function getPersonalExpenseAmount(tx) {
  if (!tx || tx.type !== 'expense') return 0;
  if (tx.category === 'Talangan') return getTalanganForgivenAmount(tx);
  if (tx.category === 'Pengembalian Talangan') return 0;
  return Number(tx.amount || 0);
}

function updateTalanganBadges(count) {
  ['nav-talangan-badge-side', 'nav-talangan-badge-dock', 'talangan-tab-badge'].forEach((id) => {
    const el = $(id);
    if (!el) return;
    el.textContent = count > 99 ? '99+' : String(count);
    el.hidden = count <= 0;
    el.classList.toggle('hidden', count <= 0);
  });
}

function computeWalletBalances() {
  const balances = {};
  state.wallets.forEach((w) => {
    balances[w.id] = Number(w.initial_balance || 0);
  });
  state.transactions.forEach((tx) => {
    const amt = Number(tx.amount || 0);
    if (tx.type === 'income' && balances[tx.wallet_id] !== undefined) {
      balances[tx.wallet_id] += amt;
    } else if (tx.type === 'expense' && balances[tx.wallet_id] !== undefined) {
      balances[tx.wallet_id] -= amt;
    } else if (tx.type === 'transfer') {
      if (balances[tx.wallet_id] !== undefined) balances[tx.wallet_id] -= amt;
      if (balances[tx.target_wallet_id] !== undefined) balances[tx.target_wallet_id] += amt;
    }
  });
  return balances;
}

function getWalletName(id) {
  const w = state.wallets.find((item) => item.id === id);
  return w ? w.name : '-';
}

// --- Rendering ---
function safeRender_(fn, label) {
  try {
    fn();
  } catch (err) {
    console.error('[renderAll]', label, err);
  }
}

function renderAll() {
  state._mutRev = (state._mutRev || 0) + 1;
  safeRender_(updateModeIndicators, 'updateModeIndicators');
  safeRender_(populateWalletSelects, 'populateWalletSelects');
  safeRender_(renderDashboard, 'renderDashboard');
  safeRender_(renderDashboardInsights, 'renderDashboardInsights');
  safeRender_(renderTransactions, 'renderTransactions');
  safeRender_(renderWallets, 'renderWallets');
  safeRender_(renderPortfolioPanel, 'renderPortfolioPanel');
  safeRender_(renderBudgets, 'renderBudgets');
  safeRender_(renderRecurringReminders, 'renderRecurringReminders');
  safeRender_(renderGoals, 'renderGoals');
  safeRender_(renderStocks, 'renderStocks');
  safeRender_(renderDocuments, 'renderDocuments');
  safeRender_(renderSubscriptions, 'renderSubscriptions');
  safeRender_(() => renderCollabList('goal'), 'renderCollabList');
  safeRender_(() => { if (typeof window.mmRenderV6Beta === 'function') window.mmRenderV6Beta(); }, 'v6Beta');
  if (typeof _viewLastSig === 'object') {
    ['dashboard', 'wallets', 'budgets', 'transactions', 'reports', 'settings'].forEach((v) => {
      _viewLastSig[v] = _getViewDataSig(v);
    });
  }
}

function populateWalletSelects() {
  const options = state.wallets.map((w) => `<option value="${escapeHtml(w.id)}">${escapeHtml(w.name)}${w.bank_name ? ` (${escapeHtml(w.bank_name)})` : ''}</option>`).join('');
  $('tx-wallet').innerHTML = options || '<option value="">Belum ada dompet</option>';
  $('tx-target-wallet').innerHTML = options || '<option value="">Belum ada dompet</option>';
  if ($('rec-wallet')) {
    $('rec-wallet').innerHTML = options || '<option value="">Belum ada dompet</option>';
    syncSearchSelect($('rec-wallet'));
  }
  if ($('goal-wallet')) {
    $('goal-wallet').innerHTML = '<option value="">-- Bebas / Semua Dompet --</option>' + options;
  }
  const currentFilter = $('tx-filter-wallet').value || 'all';
  $('tx-filter-wallet').innerHTML = '<option value="all">Semua Dompet</option>' + options;
  const hasMatch = [...$('tx-filter-wallet').options].some((opt) => opt.value === currentFilter);
  $('tx-filter-wallet').value = hasMatch ? currentFilter : 'all';
  if ($('repay-wallet')) {
    $('repay-wallet').innerHTML = options || '<option value="">Belum ada dompet</option>';
    syncSearchSelect($('repay-wallet'));
  }
  syncSearchSelect($('tx-wallet'));
  syncSearchSelect($('tx-target-wallet'));
  syncSearchSelect($('tx-filter-wallet'));
  if ($('goal-wallet')) syncSearchSelect($('goal-wallet'));
}

function toLocalDateKey(iso) {
  if (!iso) return '';
  const s = String(iso);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s.slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toLocalTimeKey(iso) {
  if (!iso) return '';
  const s = String(iso);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return '';
  const d = iso instanceof Date ? iso : new Date(s);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function getTxEffectiveTimeKey(tx) {
  let tm = toLocalTimeKey(tx?.date);
  if ((!tm || tm === '00:00') && tx?.created_at && toLocalDateKey(tx.created_at) === toLocalDateKey(tx?.date)) {
    tm = toLocalTimeKey(tx.created_at);
  }
  return tm;
}

function compareTxDesc(a, b) {
  const keyA = `${toLocalDateKey(a?.date)} ${getTxEffectiveTimeKey(a) || '00:00'}`;
  const keyB = `${toLocalDateKey(b?.date)} ${getTxEffectiveTimeKey(b) || '00:00'}`;
  if (keyB !== keyA) return keyB.localeCompare(keyA);
  const tsA = new Date(a?.created_at || a?.updated_at || 0).getTime() || 0;
  const tsB = new Date(b?.created_at || b?.updated_at || 0).getTime() || 0;
  return tsB - tsA;
}

function formatTxDateCell(iso, createdAt) {
  const dateHtml = escapeHtml(formatDate(iso));
  const tm = getTxEffectiveTimeKey({ date: iso, created_at: createdAt });
  return tm ? `${dateHtml}<div class="muted">${escapeHtml(tm)}</div>` : dateHtml;
}

function formatTxExportDate(iso) {
  const dk = toLocalDateKey(iso);
  const tm = toLocalTimeKey(iso);
  return tm && tm !== '00:00' ? `${dk} ${tm}` : dk;
}

function openKpiDetailModal(kind) {
  const titleEl = $('kpi-detail-title');
  const bodyEl = $('kpi-detail-body');
  if (!titleEl || !bodyEl) return;

  if (kind === 'asset_current' || kind === 'asset_modal' || kind === 'asset_pnl') {
    const marketFilter = $('asset-filter-market')?.value || 'all';
    const balances = computeWalletBalances();
    const savedVals = getPortfolioValues();
    const rdpuRows = (marketFilter === 'all' || marketFilter === 'rdpu')
      ? state.wallets
          .filter((w) => ['RDPU', 'RDPU PASAR UANG'].includes(String(w.bank_name || '').toUpperCase()))
          .map((w) => {
            const modal = Number(balances[w.id] || 0);
            const cur = savedVals[w.id] !== undefined ? Number(savedVals[w.id]) : modal;
            return { label: w.name, market: 'rdpu', modal, cur, pnl: cur - modal };
          })
      : [];
    const assetRows = state.assets
      .filter((a) => (a.kind || 'holding') === 'holding' && (marketFilter === 'all' || a.market === marketFilter))
      .map((a) => {
        const m = computeAssetMetrics(a);
        const ticker = String(a.symbol || '').replace('.JK', '').replace('-USD', '');
        return { label: `${ticker}${a.name ? ` — ${a.name}` : ''}`, market: m.market, modal: m.modalIdr, cur: m.currentIdr, pnl: m.pnlIdr };
      });
    const allItems = [...rdpuRows, ...assetRows];
    const totModal = allItems.reduce((s, r) => s + r.modal, 0);
    const totCur = allItems.reduce((s, r) => s + r.cur, 0);
    const totPnl = totCur - totModal;
    const totPct = totModal > 0 ? ((totPnl / totModal) * 100).toFixed(2) : '0.00';
    titleEl.textContent = kind === 'asset_current'
      ? 'Rincian Nilai Aset Sekarang'
      : kind === 'asset_modal'
        ? 'Rincian Total Modal Aset'
        : 'Rincian Total Untung / Rugi Aset';

    const mLabels = { rdpu: 'RDPU', idx: 'Saham IDX', global: 'Saham Luar (US)', crypto: 'Crypto' };
    const mColors = { rdpu: '#0284c7', idx: '#10b981', global: '#6366f1', crypto: '#f59e0b' };
    const byMarket = ['rdpu', 'idx', 'global', 'crypto']
      .map((k) => {
        const sub = allItems.filter((r) => r.market === k);
        const mod = sub.reduce((s, r) => s + r.modal, 0);
        const cur = sub.reduce((s, r) => s + r.cur, 0);
        return { key: k, label: mLabels[k], color: mColors[k], count: sub.length, mod, cur, pnl: cur - mod };
      })
      .filter((g) => g.count > 0);
    const basePct = Math.max(1, kind === 'asset_modal' ? totModal : totCur);

    bodyEl.innerHTML = `
      <div class="kpi-detail-summary">
        <div class="kpi-detail-stat"><span>Nilai Sekarang</span><strong class="mono">${formatBalanceDisplay(totCur)}</strong></div>
        <div class="kpi-detail-stat"><span>Total Modal</span><strong class="mono">${formatBalanceDisplay(totModal)}</strong></div>
        <div class="kpi-detail-stat"><span>Untung / Rugi</span><strong class="mono ${totPnl >= 0 ? 'text-emerald' : 'text-rose'}">${totPnl >= 0 ? '+' : ''}${formatBalanceDisplay(totPnl)} (${totPnl >= 0 ? '+' : ''}${totPct}%)</strong></div>
      </div>
      ${byMarket.length ? `
        <div>
          <div class="muted" style="font-size:0.78rem;font-weight:700;margin-bottom:6px">Ringkasan per Kategori</div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${byMarket.map((g) => {
              const val = kind === 'asset_modal' ? g.mod : (kind === 'asset_pnl' ? g.pnl : g.cur);
              const pct = kind === 'asset_pnl'
                ? (g.mod > 0 ? ((g.pnl / g.mod) * 100).toFixed(2) : '0.00')
                : Math.round((Math.max(0, val) / basePct) * 100);
              const barPct = kind === 'asset_pnl'
                ? Math.min(100, Math.max(4, Math.abs(Number(pct))))
                : Math.max(4, Number(pct));
              return `
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:3px">
                    <span>${escapeHtml(g.label)} (${g.count}) <span class="muted">(${kind === 'asset_pnl' ? `${g.pnl >= 0 ? '+' : ''}${pct}%` : `${pct}%`})</span></span>
                    <strong class="mono ${kind === 'asset_pnl' ? (g.pnl >= 0 ? 'text-emerald' : 'text-rose') : ''}">${kind === 'asset_pnl' && g.pnl >= 0 ? '+' : ''}${formatBalanceDisplay(val)}</strong>
                  </div>
                  <div class="progress-track kpi-progress-track">
                    <div class="progress-fill" style="width:${barPct}%;background:${kind === 'asset_pnl' ? (g.pnl >= 0 ? '#10b981' : '#f43f5e') : g.color}"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}
      ${allItems.length ? `
        <div>
          <div class="muted" style="font-size:0.78rem;font-weight:700;margin-bottom:6px">Daftar Aset (${allItems.length})</div>
          <div style="display:flex;flex-direction:column;gap:8px;max-height:260px;overflow-y:auto">
            ${allItems.map((r) => {
              const rPct = r.modal > 0 ? ((r.pnl / r.modal) * 100).toFixed(2) : '0.00';
              return `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;background:var(--surface-alt)">
                  <div style="min-width:0">
                    <div style="font-weight:700;font-size:0.84rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(r.label)}</div>
                    <div class="muted" style="font-size:0.74rem">${escapeHtml(mLabels[r.market] || r.market)} • Modal: ${formatBalanceDisplay(r.modal)}</div>
                  </div>
                  <div class="text-right" style="flex-shrink:0">
                    <div class="mono" style="font-weight:700;font-size:0.82rem">${formatBalanceDisplay(r.cur)}</div>
                    <div class="mono ${r.pnl >= 0 ? 'text-emerald' : 'text-rose'}" style="font-size:0.74rem">${r.pnl >= 0 ? '+' : ''}${formatBalanceDisplay(r.pnl)} (${r.pnl >= 0 ? '+' : ''}${rPct}%)</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : '<p class="muted" style="font-size:0.84rem">Belum ada aset dimiliki.</p>'}
    `;
    openModal('modal-kpi-detail');
    return;
  }

  const selDate = state.selectedDate;
  const selMonth = selDate ? selDate.slice(0, 7) : state.selectedMonth;
  const cyc = getMonthStartDay_() > 1 ? getCycleRangeForDate_(selDate || `${selMonth}-01`) : null;
  const monthTxs = cyc
    ? state.transactions.filter((tx) => {
        const dk = toLocalDateKey(tx.date);
        return dk && dk >= cyc.startKey && dk <= (selDate || cyc.endKey);
      })
    : (selDate
      ? state.transactions.filter((tx) => {
          const dk = toLocalDateKey(tx.date);
          return dk && dk.slice(0, 7) === selMonth && dk <= selDate;
        })
      : state.transactions.filter((tx) => toLocalDateKey(tx.date).slice(0, 7) === selMonth));

  const incomes = monthTxs.filter((tx) => tx.type === 'income' && !isTalanganTx(tx));
  const expenses = monthTxs.filter((tx) => tx.type === 'expense' && !isTalanganTx(tx));
  const totalInc = incomes.reduce((s, tx) => s + Number(tx.amount || 0), 0);
  const totalExp = expenses.reduce((s, tx) => s + Number(tx.amount || 0), 0);
  const net = totalInc - totalExp;

  if (kind === 'cashflow') {
    titleEl.textContent = 'Rincian Tren Arus Kas (6 Bulan Terakhir)';
    const months = [];
    const base = new Date(`${state.selectedMonth}-01T00:00:00`);
    const locale = typeof getCurrentLocale === 'function' ? getCurrentLocale() : 'id-ID';
    for (let i = 5; i >= 0; i--) {
      const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
      const txs = state.transactions.filter((tx) => toLocalDateKey(tx.date).startsWith(key));
      const inc = txs.filter((tx) => tx.type === 'income' && !isTalanganTx(tx)).reduce((s, tx) => s + Number(tx.amount || 0), 0);
      const exp = txs.filter((tx) => tx.type === 'expense' && !isTalanganTx(tx)).reduce((s, tx) => s + Number(tx.amount || 0), 0);
      months.push({ label, inc, exp, net: inc - exp, count: txs.length });
    }
    const tot6Inc = months.reduce((s, m) => s + m.inc, 0);
    const tot6Exp = months.reduce((s, m) => s + m.exp, 0);
    const tot6Net = tot6Inc - tot6Exp;
    bodyEl.innerHTML = `
      <div class="kpi-detail-summary">
        <div class="kpi-detail-stat"><span>Total Masuk (6 Bln)</span><strong class="mono text-emerald">${formatTxAmountDisplay(tot6Inc)}</strong></div>
        <div class="kpi-detail-stat"><span>Total Keluar (6 Bln)</span><strong class="mono text-rose">${formatTxAmountDisplay(tot6Exp)}</strong></div>
        <div class="kpi-detail-stat"><span>Selisih Bersih</span><strong class="mono ${tot6Net >= 0 ? 'text-emerald' : 'text-rose'}">${tot6Net >= 0 ? '+' : ''}${formatTxAmountDisplay(tot6Net)}</strong></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;max-height:320px;overflow-y:auto">
        ${months.slice().reverse().map((m) => `
          <div style="padding:10px 12px;border-radius:10px;background:var(--surface-alt);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div>
              <strong style="font-size:0.86rem">${escapeHtml(m.label)}</strong>
              <div class="muted" style="font-size:0.74rem">${m.count} transaksi • Masuk: <span class="text-emerald mono">${formatTxAmountDisplay(m.inc)}</span> • Keluar: <span class="text-rose mono">${formatTxAmountDisplay(m.exp)}</span></div>
            </div>
            <strong class="mono ${m.net >= 0 ? 'text-emerald' : 'text-rose'}" style="font-size:0.86rem">${m.net >= 0 ? '+' : ''}${formatTxAmountDisplay(m.net)}</strong>
          </div>
        `).join('')}
      </div>
    `;
    openModal('modal-kpi-detail');
    return;
  }

  let list = [];
  if (kind === 'daily') {
    const targetDay = selDate || toLocalDateKey(new Date());
    const dailyExps = state.transactions
      .filter((tx) => tx.type === 'expense' && toLocalDateKey(tx.date) === targetDay)
      .sort(compareTxDesc);
    const totalDay = dailyExps.reduce((s, tx) => s + Number(tx.amount || 0), 0);
    const statusText = $('kpi-daily-status')?.textContent || 'Hemat';
    const subText = $('kpi-daily-status-sub')?.textContent || '';
    titleEl.textContent = `Analisa Harian (${typeof formatV3IndoDate_ === 'function' ? formatV3IndoDate_(targetDay) : targetDay})`;
    bodyEl.innerHTML = `
      <div class="kpi-detail-summary">
        <div class="kpi-detail-stat"><span>Status</span><strong>${escapeHtml(statusText)}</strong></div>
        <div class="kpi-detail-stat"><span>Total Keluar Hari Ini</span><strong class="mono text-rose">${formatTxAmountDisplay(totalDay)}</strong></div>
        <div class="kpi-detail-stat"><span>Catatan AI</span><strong style="font-size:0.82rem">${escapeHtml(subText)}</strong></div>
      </div>
      ${dailyExps.length ? `
        <div class="kpi-detail-section">
          <h4>Pengeluaran Hari Ini (${dailyExps.length})</h4>
          <div class="kpi-detail-tx-list">
            ${dailyExps.slice(0, 20).map((tx) => `
              <div class="kpi-detail-tx-item">
                <div>
                  <strong>${escapeHtml(tx.title || tx.category || 'Transaksi')}</strong>
                  <div class="muted" style="font-size:0.74rem">${escapeHtml(tx.category || 'Lainnya')} • ${escapeHtml(getWalletName(tx.wallet_id))}</div>
                </div>
                <strong class="mono text-rose">-${formatTxAmountDisplay(tx.amount)}</strong>
              </div>
            `).join('')}
          </div>
        </div>
      ` : '<p class="muted" style="font-size:0.84rem">Belum ada pengeluaran tercatat hari ini.</p>'}
    `;
    openModal('modal-kpi-detail');
    return;
  }
  if (kind === 'income') {
    titleEl.textContent = `Rincian Pemasukan (${selMonth})`;
    list = [...incomes].sort(compareTxDesc);
  } else if (kind === 'expense' || kind === 'category') {
    titleEl.textContent = kind === 'category' ? `Rincian Pengeluaran per Kategori (${selMonth})` : `Rincian Pengeluaran (${selMonth})`;
    list = [...expenses].sort(compareTxDesc);
  } else {
    titleEl.textContent = `Rincian Arus Kas Bersih (${selMonth})`;
    list = [...incomes, ...expenses].sort(compareTxDesc);
  }

  const byCat = {};
  list.forEach((tx) => {
    const cat = tx.category || 'Lainnya';
    const key = kind === 'net' ? `${tx.type === 'income' ? '+' : '−'} ${cat}` : cat;
    byCat[key] = (byCat[key] || 0) + Number(tx.amount || 0);
  });
  const catEntries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const totalForPct = Math.max(1, list.reduce((s, tx) => s + Number(tx.amount || 0), 0));

  const summaryHtml = kind === 'net'
    ? `
      <div class="kpi-detail-summary">
        <div class="kpi-detail-stat"><span>Pemasukan</span><strong class="mono text-emerald">${formatTxAmountDisplay(totalInc)}</strong></div>
        <div class="kpi-detail-stat"><span>Pengeluaran</span><strong class="mono text-rose">${formatTxAmountDisplay(totalExp)}</strong></div>
        <div class="kpi-detail-stat"><span>Arus Kas Bersih</span><strong class="mono ${net >= 0 ? 'text-emerald' : 'text-rose'}">${net >= 0 ? '+' : ''}${formatTxAmountDisplay(net)}</strong></div>
      </div>
    `
    : `
      <div class="kpi-detail-stat" style="display:flex;justify-content:space-between;align-items:center">
        <span>Total (${list.length} transaksi s/d ${escapeHtml(selDate || selMonth)})</span>
        <strong class="mono ${kind === 'income' ? 'text-emerald' : 'text-rose'}" style="font-size:1rem">${formatTxAmountDisplay(kind === 'income' ? totalInc : totalExp)}</strong>
      </div>
    `;

  const catHtml = catEntries.length
    ? `
      <div>
        <div class="muted" style="font-size:0.78rem;font-weight:700;margin-bottom:6px">Ringkasan per Kategori</div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${catEntries.map(([cat, amt]) => {
            const pct = Math.round((amt / totalForPct) * 100);
            const isInc = kind === 'income' || (kind === 'net' && cat.startsWith('+'));
            return `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:3px">
                  <span>${escapeHtml(cat)} <span class="muted">(${pct}%)</span></span>
                  <strong class="mono">${formatTxAmountDisplay(amt)}</strong>
                </div>
                <div class="progress-track kpi-progress-track">
                  <div class="progress-fill" style="width:${pct}%;background:${isInc ? '#10b981' : '#f43f5e'}"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `
    : '';

  const listHtml = list.length
    ? `
      <div>
        <div class="muted" style="font-size:0.78rem;font-weight:700;margin-bottom:6px">Daftar Transaksi (${list.length})</div>
        <div style="display:flex;flex-direction:column;gap:8px;max-height:280px;overflow-y:auto">
          ${list.map((tx) => {
            const isInc = tx.type === 'income';
            const tm = getTxEffectiveTimeKey(tx);
            return `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;background:var(--surface-alt)">
                <div style="min-width:0">
                  <div style="font-weight:700;font-size:0.84rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(tx.title || '-')}</div>
                  <div class="muted" style="font-size:0.74rem">${escapeHtml(formatDate(tx.date))}${tm ? ` • ${escapeHtml(tm)}` : ''} • ${escapeHtml(tx.category || '-')} • ${escapeHtml(getWalletName(tx.wallet_id))}</div>
                </div>
                <strong class="mono ${isInc ? 'text-emerald' : 'text-rose'}" style="flex-shrink:0;font-size:0.84rem">${isInc ? '+' : '-'}${formatTxAmountDisplay(tx.amount)}</strong>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `
    : '<p class="muted" style="font-size:0.84rem">Belum ada transaksi pada periode ini.</p>';

  bodyEl.innerHTML = summaryHtml + catHtml + listHtml;
  openModal('modal-kpi-detail');
}

function syncMonthStartDayFromUser_(u) {
  const srv = parseInt(String(u?.month_start_day ?? ''), 10);
  if (!Number.isFinite(srv) || srv < 1 || srv > 31) return;
  try { localStorage.setItem('mm_month_start_day', String(srv)); } catch {}
  const sel = $('set-month-start-day');
  if (sel && sel.value !== String(srv)) {
    sel.value = String(srv);
    if (typeof syncSearchSelect === 'function') syncSearchSelect(sel);
  }
}

function getMonthStartDay_() {
  try {
    if (typeof isBeta300Active === 'function' && !isBeta300Active()) return 1;
    const srv = parseInt(String(state?.user?.month_start_day ?? ''), 10);
    if (Number.isFinite(srv) && srv >= 1 && srv <= 31) return srv;
    const v = parseInt(localStorage.getItem('mm_month_start_day') || '1', 10);
    return Number.isFinite(v) ? Math.max(1, Math.min(31, v)) : 1;
  } catch { return 1; }
}

function getCycleRangeForDate_(refDateStr) {
  const sDay = getMonthStartDay_();
  const baseStr = String(refDateStr || toLocalDateKey(new Date())).slice(0, 10);
  const parts = baseStr.split('-').map(Number);
  const y = parts[0] || new Date().getFullYear();
  const m = parts[1] || (new Date().getMonth() + 1);
  const d = parts[2] || new Date().getDate();
  const pad2 = (n) => String(n).padStart(2, '0');
  const lastDayOf = (yr, mo) => new Date(yr, mo, 0).getDate();
  const clampDay = (yr, mo, target) => Math.min(target, lastDayOf(yr, mo));
  if (sDay <= 1) {
    return { startKey: `${y}-${pad2(m)}-01`, endKey: `${y}-${pad2(m)}-${pad2(lastDayOf(y, m))}` };
  }
  let sy = y, sm = m, ey = y, em = m;
  if (d >= clampDay(y, m, sDay)) {
    sm = m; sy = y;
    em = m === 12 ? 1 : m + 1;
    ey = m === 12 ? y + 1 : y;
  } else {
    em = m; ey = y;
    sm = m === 1 ? 12 : m - 1;
    sy = m === 1 ? y - 1 : y;
  }
  const startDayActual = clampDay(sy, sm, sDay);
  const endTarget = clampDay(ey, em, sDay) - 1;
  let endKey;
  if (endTarget >= 1) {
    endKey = `${ey}-${pad2(em)}-${pad2(endTarget)}`;
  } else {
    endKey = `${sy}-${pad2(sm)}-${pad2(lastDayOf(sy, sm))}`;
  }
  return { startKey: `${sy}-${pad2(sm)}-${pad2(startDayActual)}`, endKey };
}

function renderDashboard() {
  const balances = computeWalletBalances();
  const isRdpuWallet = (w) => {
    const hay = `${w?.type || ''} ${w?.name || ''} ${w?.bank_name || ''}`;
    return /\brdpu\b|reksadana|reksa\s*dana|saham|investasi|bibit|obligasi|deposito/i.test(hay);
  };
  const activeCashWallets = state.wallets.filter((w) => !isRdpuWallet(w));
  const totalBalance = activeCashWallets.reduce((sum, w) => sum + Number(balances[w.id] || 0), 0);
  const selDate = state.selectedDate;

  // dateTxs = only the selected date (for recent tx list, doc count, daily status)
  const dateTxs = selDate
    ? state.transactions.filter((t) => toLocalDateKey(t.date) === selDate)
    : state.transactions;
  const dateDocs = selDate
    ? state.documents.filter((d) => toLocalDateKey(d.uploaded_at || d.created_at) === selDate)
    : state.documents;

  // monthTxs = cumulative from start-of-month up to and including selDate
  // "Pemasukan/Pengeluaran Bulan Ini" shows running monthly total
  const selMonth = selDate ? selDate.slice(0, 7) : state.selectedMonth;
  const cyc = getMonthStartDay_() > 1 ? getCycleRangeForDate_(selDate || toLocalDateKey(new Date())) : null;
  const monthTxs = cyc
    ? state.transactions.filter((t) => {
        const dk = toLocalDateKey(t.date);
        return dk && dk >= cyc.startKey && dk <= (selDate || cyc.endKey);
      })
    : (selDate
      ? state.transactions.filter((t) => {
          const dk = toLocalDateKey(t.date);
          return dk && dk.slice(0, 7) === selMonth && dk <= selDate;
        })
      : state.transactions.filter((t) => String(t.date || '').startsWith(selMonth)));

  const incomes = monthTxs.filter((t) => t.type === 'income' && !isTalanganTx(t));
  const expenses = monthTxs.filter((t) => t.type === 'expense' && getPersonalExpenseAmount(t) > 0);
  const totalIncome = incomes.reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalExpense = expenses.reduce((s, t) => s + getPersonalExpenseAmount(t), 0);
  const net = totalIncome - totalExpense;

  $('kpi-total-balance').textContent = formatBalanceDisplay(totalBalance);
  updateBalanceEyeIcon();
  $('kpi-wallet-count').textContent = typeof t === 'function' ? t('dash.kpi.wallets_count', { count: activeCashWallets.length }) : `${activeCashWallets.length} dompet aktif`;
  $('kpi-income').textContent = formatTxAmountDisplay(totalIncome);
  $('kpi-income-count').textContent = typeof t === 'function' ? t('dash.kpi.tx_count', { count: incomes.length }) : `${incomes.length} transaksi`;
  $('kpi-expense').textContent = formatTxAmountDisplay(totalExpense);
  $('kpi-expense-count').textContent = typeof t === 'function' ? t('dash.kpi.tx_count', { count: expenses.length }) : `${expenses.length} transaksi`;
  $('kpi-net').textContent = formatTxAmountDisplay(net);
  $('kpi-net').className = `kpi-value mono ${net >= 0 ? 'text-emerald' : 'text-rose'}`;
  $('kpi-doc-count').textContent = typeof t === 'function' ? t('dash.kpi.doc_count', { count: dateDocs.length }) : `${dateDocs.length} bukti di arsip`;

  const statusEl = $('kpi-daily-status');
  const statusSubEl = $('kpi-daily-status-sub');
  if (statusEl && statusSubEl) {
    // Daily analysis uses ONLY today's (or selected date's) expenses, not monthly cumulative
    const todayKey = selDate || new Date().toISOString().slice(0, 10);
    const todayExpense = state.transactions
      .filter((tx) => tx.type === 'expense' && toLocalDateKey(tx.date) === todayKey)
      .reduce((s, tx) => s + Number(tx.amount || 0), 0);

    const dayTotals = Object.create(null);
    for (let i = 0; i < state.transactions.length; i++) {
      const tx = state.transactions[i];
      if (tx.type === 'expense') {
        const k = toLocalDateKey(tx.date);
        if (k) dayTotals[k] = (dayTotals[k] || 0) + Number(tx.amount || 0);
      }
    }
    const dayVals = Object.values(dayTotals).filter((v) => v > 0);
    const avgDailyExp = dayVals.length
      ? dayVals.reduce((s, v) => s + v, 0) / dayVals.length
      : 150000;
    const curMonth = (selDate || state.selectedMonth || '').slice(0, 7);
    const monthlyBudget = state.budgets
      .filter((b) => !b.month || b.month === curMonth)
      .reduce((s, b) => s + Number(b.limit_amount || 0), 0);
    const dailyRef = monthlyBudget > 0 ? Math.max(50000, monthlyBudget / 30) : Math.max(50000, avgDailyExp);

    // Check if AI analysis result is available, valid, and not stale (same date)
    const aiAnalysis = normalizeAiDailyAnalysis(state.aiDailyAnalysis);
    if (state.aiDailyAnalysis && !aiAnalysis) {
      state.aiDailyAnalysis = null;
      state.aiDailyAnalysisDate = '';
      localStorage.removeItem('mm_ai_daily_analysis');
      localStorage.removeItem('mm_ai_daily_analysis_date');
      localStorage.removeItem('mm_ai_daily_slot');
    }
    const aiDate = state.aiDailyAnalysisDate;
    const useAi = Boolean(aiAnalysis && aiDate === todayKey);
    let statusKey = 'dash.status.hemat';
    let cardCls = 'status-hemat';
    if (useAi) {
      const lbl = String(aiAnalysis.label).toLowerCase();
      if (lbl.includes('boros')) cardCls = 'status-boros';
      else if (lbl.includes('normal')) cardCls = 'status-normal';
      else cardCls = 'status-hemat';
    } else if (todayExpense > 0) {
      const ratio = todayExpense / dailyRef;
      if (ratio > 1.25) {
        statusKey = 'dash.status.boros';
        cardCls = 'status-boros';
      } else if (ratio > 0.75) {
        statusKey = 'dash.status.normal';
        cardCls = 'status-normal';
      }
    }
    const statusCard = $('kpi-daily-card');
    if (statusCard) statusCard.className = `kpi-card ${cardCls}`;
    statusEl.textContent = useAi
      ? aiAnalysis.label
      : (typeof t === 'function' ? t(statusKey) : statusKey.split('.').pop());
    statusEl.className = 'kpi-value';
    statusSubEl.textContent = useAi
      ? aiAnalysis.sub
      : (todayExpense === 0
        ? (typeof t === 'function' ? t('dash.status.no_exp') : '0 pengeluaran')
        : (typeof t === 'function' ? t('dash.status.vs_avg', { avg: formatMoney(Math.round(dailyRef)) }) : `Rata-rata ${formatMoney(Math.round(dailyRef))}/hr`));
    const v3Pill = $('v3-daily-ai-pill');
    const v3PillLbl = $('v3-daily-ai-label');
    if (v3Pill) {
      v3Pill.className = `v3-daily-ai-pill v3-only-inline-flex ${cardCls}`;
      v3Pill.title = `${statusEl.textContent}: ${statusSubEl.textContent}`;
    }
    if (v3PillLbl) {
      v3PillLbl.textContent = statusEl.textContent;
    }
  }

  renderCashflowChart();
  renderCategoryBreakdown(expenses, totalExpense);
  renderRecentTransactions();

  const v3GaugeRing = $('v3-gauge-ring');
  const v3GaugePct = $('v3-gauge-pct');
  const v3GaugeSub = $('v3-gauge-sub');
  const v3GaugeNet = $('v3-gauge-net');
  const v3GaugeDaily = $('v3-gauge-daily');
  if (v3GaugeRing && v3GaugePct) {
    const ratio = totalIncome > 0
      ? Math.min(100, Math.max(0, Math.round((totalExpense / totalIncome) * 100)))
      : (totalExpense > 0 ? 100 : 0);
    v3GaugeRing.style.setProperty('--pct', String(ratio));
    v3GaugePct.textContent = `${ratio}%`;
    if (v3GaugeSub) v3GaugeSub.textContent = totalIncome > 0 ? 'Rasio Pengeluaran' : 'Arus Kas';
    if (v3GaugeNet) v3GaugeNet.textContent = formatTxAmountDisplay(net);
    if (v3GaugeDaily && statusEl) v3GaugeDaily.textContent = statusEl.textContent || 'Hemat';
  }
}

// --- AI Daily Analysis Scheduler (runs at 17:00 and 23:00, plus on-open catchup) ---
let _aiDailySchedulerTimer = null;
let _aiDailyRunning = false;

function normalizeAiDailyAnalysis(item) {
  if (!item || typeof item !== 'object') return null;
  const rawLabel = String(item.label || '').trim();
  const rawSub = String(item.sub || '').trim();
  if (!rawLabel || !rawSub || /[|/]/.test(rawLabel)) return null;
  const lower = rawLabel.toLowerCase();
  let label = '';
  if (lower === 'hemat') label = 'Hemat';
  else if (lower === 'normal') label = 'Normal';
  else if (lower === 'boros') label = 'Boros';
  else return null;
  if (rawSub.length > 140) return null;
  if (/kalimat singkat|maksimal \d+ kata|hemat\|normal\|boros|placeholder/i.test(rawSub)) return null;
  return { label, sub: rawSub };
}

function parseAiDailyAnalysisReply(rawText) {
  const raw = String(rawText || '').trim();
  if (!raw) return null;
  const candidates = [];
  const fenced = raw.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
  candidates.push(fenced);
  const matches = fenced.match(/\{[^{}]*\}/g);
  if (matches) {
    for (let i = matches.length - 1; i >= 0; i--) candidates.push(matches[i]);
  }
  const greedy = fenced.match(/\{[\s\S]*\}/);
  if (greedy) candidates.push(greedy[0]);
  for (const cand of candidates) {
    try {
      const parsed = JSON.parse(cand);
      const valid = normalizeAiDailyAnalysis(parsed);
      if (valid) return valid;
    } catch (_) {
      // try next candidate
    }
  }
  return null;
}

async function runAiDailyAnalysis(force = false) {
  if (_aiDailyRunning || !isOnlineMode() || isDemoPreview() || getTierRank() < 3) return;
  const provider = getAiProvider();
  const todayKey = toLocalDateKey(new Date());
  const nowHour = new Date().getHours();
  const slot = nowHour >= 23 ? '23' : nowHour >= 17 ? '17' : 'day';

  const cachedValid = normalizeAiDailyAnalysis(state.aiDailyAnalysis);
  if (!force && cachedValid && state.aiDailyAnalysisDate === todayKey && localStorage.getItem('mm_ai_daily_slot') === `${todayKey}_${slot}_${provider}`) {
    return;
  }

  // Collect today's expenses
  const todayTxs = state.transactions.filter(
    (tx) => tx.type === 'expense' && toLocalDateKey(tx.date) === todayKey
  );
  if (todayTxs.length === 0) return;

  const totalToday = todayTxs.reduce((s, tx) => s + Number(tx.amount || 0), 0);
  const cats = Object.create(null);
  todayTxs.forEach((tx) => {
    const c = tx.category || 'Lainnya';
    cats[c] = (cats[c] || 0) + Number(tx.amount || 0);
  });
  const catList = Object.entries(cats).sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k}: Rp ${v.toLocaleString('id-ID')}`).join(', ');

  const curMonth = todayKey.slice(0, 7);
  const monthlyBudget = state.budgets
    .filter((b) => !b.month || b.month === curMonth)
    .reduce((s, b) => s + Number(b.limit_amount || 0), 0);
  const dailyBudget = monthlyBudget > 0 ? Math.round(monthlyBudget / 30) : 150000;

  const prompt = `Analisa pengeluaran hari ini (${todayKey}): total Rp ${totalToday.toLocaleString('id-ID')} (${catList}), patokan harian Rp ${dailyBudget.toLocaleString('id-ID')}. Balas HANYA 1 objek JSON valid tanpa markdown atau teks lain. Isi "label" dengan tepat satu kata (Hemat, Normal, atau Boros) dan "sub" dengan 1 komentar singkat santai maksimal 8 kata sesuai data pengeluaran hari ini. Contoh format: {"label":"Normal","sub":"Pengeluaran hari ini masih aman terkendali."}`;

  _aiDailyRunning = true;
  try {
    const res = await apiCall('aiAssist', {
      provider,
      persona: getAiPersonaParam_(),
      mode: 'finance_chat',
      lang: 'id',
      question: prompt,
      context: buildAiFinanceContext(),
    });
    const result = parseAiDailyAnalysisReply(res?.reply);
    if (result) {
      state.aiDailyAnalysis = result;
      state.aiDailyAnalysisDate = todayKey;
      localStorage.setItem('mm_ai_daily_analysis', JSON.stringify(result));
      localStorage.setItem('mm_ai_daily_analysis_date', todayKey);
      localStorage.setItem('mm_ai_daily_slot', `${todayKey}_${slot}_${provider}`);
      renderDashboard();
    }
  } catch (_) {
    // silent fallback to formula
  } finally {
    _aiDailyRunning = false;
  }
}

function scheduleAiDailyAnalysis() {
  if (_aiDailySchedulerTimer) clearTimeout(_aiDailySchedulerTimer);
  runAiDailyAnalysis();
  const now = new Date();
  const targets = [17, 23]; // 17:00 dan 23:00
  let next = null;
  for (const h of targets) {
    const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, 0, 0, 0);
    if (candidate > now) { next = candidate; break; }
  }
  if (!next) {
    next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 17, 0, 0, 0);
  }
  const delay = next.getTime() - now.getTime();
  _aiDailySchedulerTimer = setTimeout(async () => {
    await runAiDailyAnalysis(true);
    scheduleAiDailyAnalysis();
  }, delay);
}

// Also clear stale AI analysis on new day
function clearStaleAiDailyAnalysis() {
  const todayKey = toLocalDateKey(new Date());
  if (state.aiDailyAnalysisDate && state.aiDailyAnalysisDate !== todayKey) {
    state.aiDailyAnalysis = null;
    state.aiDailyAnalysisDate = '';
    localStorage.removeItem('mm_ai_daily_analysis');
    localStorage.removeItem('mm_ai_daily_analysis_date');
  }
}

function renderCashflowChart() {
  const container = $('cashflow-chart');
  if (!container) return;
  const months = [];
  const rawMonth = String(state.selectedMonth || '').trim();
  const safeMonth = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : new Date().toISOString().slice(0, 7);
  const base = new Date(`${safeMonth}-01T00:00:00`);
  const locale = typeof getCurrentLocale === 'function' ? getCurrentLocale() : 'id-ID';
  for (let i = 5; i >= 0; i--) {
    const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString(locale, { month: 'short' });
    const txs = state.transactions.filter((t) => String(t.date || '').startsWith(key));
    const inc = txs.filter((t) => t.type === 'income' && !isTalanganTx(t)).reduce((s, t) => s + Number(t.amount || 0), 0);
    const exp = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + getPersonalExpenseAmount(t), 0);
    months.push({ label, inc, exp });
  }
  const maxVal = Math.max(1, ...months.flatMap((m) => [m.inc, m.exp]));
  if (isBeta200Active()) {
    const cfMode = localStorage.getItem('mm_cashflow_chart_mode') === 'candle' ? 'candle' : 'wave';
    const isV3 = typeof isBeta300Active === 'function' && isBeta300Active();
    const measuredW = Number(container.clientWidth || 0);
    const fallbackW = (typeof window !== 'undefined' && window.innerWidth >= 900) ? 720 : 340;
    const W = isV3 ? Math.max(300, Math.min(920, Math.round((measuredW || fallbackW) - 24))) : 360;
    const H = isV3 ? (W >= 480 ? 250 : 185) : 156;
    const padX = isV3 ? 18 : 14;
    const padTop = isV3 ? 18 : 14;
    const padBot = isV3 ? 14 : 10;
    const plotW = W - padX * 2;
    const plotH = H - padTop - padBot;
    const stepX = plotW / Math.max(1, months.length - 1);
    const waveIcon = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 15c2.5-6 5-6 7.5 0s5 6 7.5 0 3.5-4 5-4"/></svg>';
    const candleIcon = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v3m0 10v3M17 3v4m0 9v5"/><rect x="5" y="7" width="4" height="10" rx="1"/><rect x="15" y="7" width="4" height="9" rx="1"/></svg>';
    const modeSwitchHtml = `
      <div class="v2-ihsg-mode-switch" style="margin-bottom:8px;justify-content:flex-end" role="tablist" aria-label="Mode Grafik Arus Kas">
        <button type="button" class="v2-ihsg-mode-btn ${cfMode === 'wave' ? 'active' : ''}" data-cashflow-mode="wave">${waveIcon}<span>Garis</span></button>
        <button type="button" class="v2-ihsg-mode-btn ${cfMode === 'candle' ? 'active' : ''}" data-cashflow-mode="candle">${candleIcon}<span>Lilin</span></button>
      </div>
    `;
    const gridLines = [0.25, 0.55, 0.85].map((r) => `<line x1="${padX}" y1="${(padTop + plotH * r).toFixed(1)}" x2="${W - padX}" y2="${(padTop + plotH * r).toFixed(1)}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="4 4"/>`).join('');

    if (cfMode === 'candle') {
      const slotW = plotW / Math.max(1, months.length);
      const stickW = Math.max(6, Math.min(13, slotW * 0.24));
      const toY = (v) => padTop + plotH - (v / maxVal) * plotH;
      const sticksHtml = months.map((m, idx) => {
        const cx = padX + slotW * idx + slotW / 2;
        const xInc = cx - stickW * 0.72;
        const xExp = cx + stickW * 0.72;
        const yInc = toY(m.inc);
        const yExp = toY(m.exp);
        const baseY = padTop + plotH;
        const hInc = Math.max(3, baseY - yInc);
        const hExp = Math.max(3, baseY - yExp);
        return `
          <line x1="${xInc.toFixed(1)}" y1="${Math.max(padTop, yInc - 6).toFixed(1)}" x2="${xInc.toFixed(1)}" y2="${baseY.toFixed(1)}" stroke="#10b981" stroke-width="1.6" stroke-linecap="round"/>
          <rect x="${(xInc - stickW / 2).toFixed(1)}" y="${yInc.toFixed(1)}" width="${stickW.toFixed(1)}" height="${hInc.toFixed(1)}" rx="2.5" fill="#10b981"><title>${escapeHtml(m.label)} Masuk: ${escapeHtml(formatMoney(m.inc))}</title></rect>
          <line x1="${xExp.toFixed(1)}" y1="${Math.max(padTop, yExp - 6).toFixed(1)}" x2="${xExp.toFixed(1)}" y2="${baseY.toFixed(1)}" stroke="#f43f5e" stroke-width="1.6" stroke-linecap="round"/>
          <rect x="${(xExp - stickW / 2).toFixed(1)}" y="${yExp.toFixed(1)}" width="${stickW.toFixed(1)}" height="${hExp.toFixed(1)}" rx="2.5" fill="#f43f5e"><title>${escapeHtml(m.label)} Keluar: ${escapeHtml(formatMoney(m.exp))}</title></rect>
        `;
      }).join('');
      container.innerHTML = `
        <div class="v2-wave-chart-wrap">
          ${modeSwitchHtml}
          <svg class="v2-wave-svg" width="100%" height="${H}" viewBox="0 0 ${W} ${H}" ${isV3 ? '' : 'preserveAspectRatio="none"'} aria-label="Grafik Lilin Tren Arus Kas">
            ${gridLines}
            ${sticksHtml}
          </svg>
          <div class="v2-wave-labels">${months.map((m) => `<span>${escapeHtml(m.label)}</span>`).join('')}</div>
        </div>
      `;
      return;
    }

    const toPts = (key) => months.map((m, idx) => ({
      x: +(padX + idx * stepX).toFixed(1),
      y: +(padTop + plotH - (m[key] / maxVal) * plotH).toFixed(1),
      val: m[key],
      label: m.label,
    }));
    const buildSmoothPath = (pts) => {
      if (!pts.length) return '';
      let d = `M ${pts[0].x} ${pts[0].y}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const cx = ((p0.x + p1.x) / 2).toFixed(1);
        d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
      }
      return d;
    };
    const incPts = toPts('inc');
    const expPts = toPts('exp');
    const incPath = buildSmoothPath(incPts);
    const expPath = buildSmoothPath(expPts);
    const incArea = `${incPath} L ${incPts[incPts.length - 1].x} ${H} L ${incPts[0].x} ${H} Z`;
    const expArea = `${expPath} L ${expPts[expPts.length - 1].x} ${H} L ${expPts[0].x} ${H} Z`;
    container.innerHTML = `
      <div class="v2-wave-chart-wrap">
        ${modeSwitchHtml}
        <svg class="v2-wave-svg" width="100%" height="${H}" viewBox="0 0 ${W} ${H}" ${isV3 ? '' : 'preserveAspectRatio="none"'} aria-label="Grafik Gelombang Tren Arus Kas">
          <defs>
            <linearGradient id="v2WaveIncGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#10b981" stop-opacity="0.34"/>
              <stop offset="100%" stop-color="#10b981" stop-opacity="0.02"/>
            </linearGradient>
            <linearGradient id="v2WaveExpGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#f43f5e" stop-opacity="0.28"/>
              <stop offset="100%" stop-color="#f43f5e" stop-opacity="0.02"/>
            </linearGradient>
          </defs>
          ${gridLines}
          <path d="${incArea}" fill="url(#v2WaveIncGrad)"/>
          <path d="${expArea}" fill="url(#v2WaveExpGrad)"/>
          <path d="${incPath}" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round"/>
          <path d="${expPath}" fill="none" stroke="#f43f5e" stroke-width="3" stroke-linecap="round"/>
          ${incPts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="3.6" fill="#10b981"><title>${escapeHtml(p.label)} Masuk: ${escapeHtml(formatMoney(p.val))}</title></circle>`).join('')}
          ${expPts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="3.6" fill="#f43f5e"><title>${escapeHtml(p.label)} Keluar: ${escapeHtml(formatMoney(p.val))}</title></circle>`).join('')}
        </svg>
        <div class="v2-wave-labels">${months.map((m) => `<span>${escapeHtml(m.label)}</span>`).join('')}</div>
      </div>
    `;
    return;
  }
  container.innerHTML = months
    .map((m) => {
      const incH = Math.max(4, Math.round((m.inc / maxVal) * 140));
      const expH = Math.max(4, Math.round((m.exp / maxVal) * 140));
      return `
        <div class="chart-col" title="${m.label}: Masuk ${formatMoney(m.inc)} | Keluar ${formatMoney(m.exp)}">
          <div class="bar-pair">
            <div class="bar income" style="height:${incH}px"></div>
            <div class="bar expense" style="height:${expH}px"></div>
          </div>
          <span class="chart-label">${escapeHtml(m.label)}</span>
        </div>
      `;
    })
    .join('');
}

function renderCategoryBreakdown(expenses, totalExpense) {
  const container = $('category-breakdown');
  if (!expenses.length) {
    container.innerHTML = '<p class="muted">Belum ada pengeluaran pada bulan ini.</p>';
    return;
  }
  const grouped = {};
  expenses.forEach((t) => {
    const cat = t.category || 'Lainnya';
    grouped[cat] = (grouped[cat] || 0) + Number(t.amount || 0);
  });
  const sorted = Object.entries(grouped).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const colors = ['#10b981', '#6366f1', '#f59e0b', '#f43f5e', '#0ea5e9', '#8b5cf6'];
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const segments = sorted.map(([cat, amt], i) => {
    const ratio = totalExpense > 0 ? amt / totalExpense : 0;
    const dash = ratio * circumference;
    const seg = `<circle cx="85" cy="85" r="${radius}" fill="transparent" stroke="${colors[i % colors.length]}" stroke-width="22" stroke-dasharray="${dash.toFixed(2)} ${(circumference - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 85 85)" />`;
    offset += dash;
    return seg;
  }).join('');

  const legend = sorted.map(([cat, amt], i) => {
    const pct = totalExpense > 0 ? Math.round((amt / totalExpense) * 100) : 0;
    return `
      <div class="donut-legend-item">
        <div class="donut-legend-left">
          <span class="donut-swatch" style="background:${colors[i % colors.length]}"></span>
          <span>${escapeHtml(cat)}</span>
        </div>
        <span class="mono">${formatMoney(amt)} (${pct}%)</span>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="donut-svg-wrap">
      <svg viewBox="0 0 170 170" width="170" height="170" aria-label="Diagram Pengeluaran">
        ${segments}
      </svg>
      <div class="donut-center">
        <span>Total Keluar</span>
        <strong class="mono">${formatMoney(totalExpense)}</strong>
      </div>
    </div>
    <div class="donut-legend">${legend}</div>
  `;
}

function renderTxReceiptCell(tx) {
  if (!tx.receipt_url) return '<span class="muted">-</span>';
  const url = String(tx.receipt_url);
  const urlMatch = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  const fileId = urlMatch ? urlMatch[1] : '';
  const isPdf = /\.pdf(\?|$)/i.test(String(tx.receipt_name || url));
  if (isPdf) {
    return `<button type="button" class="btn-link" data-preview-url="${escapeHtml(url)}" data-preview-title="${escapeHtml(tx.title)}">${escapeHtml(t('common.receipt'))}</button>`;
  }
  const fallbackIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.7"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>';
  let imgHtml = fallbackIcon;
  if (url.startsWith('data:image/')) {
    imgHtml = `<img src="${escapeHtml(url)}" alt="Bukti" />`;
  } else if (fileId) {
    const cached = state.thumbCache[fileId];
    if (cached) {
      imgHtml = `<img src="${cached}" alt="Bukti" />`;
    } else {
      const thumbUrl = `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w200`;
      imgHtml = `<img src="${thumbUrl}" data-drive-thumb="${escapeHtml(fileId)}" alt="Bukti" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';" /><span style="display:none">${fallbackIcon}</span>`;
    }
  } else {
    imgHtml = `<img src="${escapeHtml(url)}" alt="Bukti" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';" /><span style="display:none">${fallbackIcon}</span>`;
  }
  return `<button type="button" class="tx-receipt-thumb-btn" data-preview-url="${escapeHtml(url)}" data-preview-title="${escapeHtml(tx.title)}" title="Lihat Bukti">${imgHtml}</button>`;
}

function renderV5TxCardRow_(tx, opts = {}) {
  const colspan = opts.colspan || 7;
  const sign = tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '';
  const amtCls = tx.type === 'income' ? 'text-emerald' : tx.type === 'expense' ? 'text-rose' : '';
  const walletLabel = tx.type === 'transfer'
    ? `${escapeHtml(getWalletName(tx.wallet_id))} → ${escapeHtml(getWalletName(tx.target_wallet_id))}`
    : escapeHtml(getWalletName(tx.wallet_id));
  const subParts = [walletLabel];
  if (tx.category) subParts.push(escapeHtml(tx.category));
  const stRaw = tx.status || 'Lunas';
  const stLabel = stRaw === 'Pending' ? t('tx.status.pending') : stRaw === 'Cicilan' ? t('tx.status.installment') : t('tx.status.paid');
  const stCls = stRaw === 'Pending' ? 'pending' : stRaw === 'Cicilan' ? 'cicilan' : 'paid';
  const noteText = tx.notes || tx.payment_method || tx.category || (tx.type === 'income' ? 'Pemasukan' : tx.type === 'transfer' ? 'Transfer' : 'Pengeluaran');
  // Ikon arah: uang masuk = arrow down, uang keluar = arrow up
  const iconSvg = tx.type === 'income'
    ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>'
    : tx.type === 'transfer'
      ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l4 4-4 4"/><path d="M3 7h18"/><path d="M7 21l-4-4 4-4"/><path d="M21 17H3"/></svg>'
      : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  const iconCls = tx.type === 'income' ? 'is-income' : tx.type === 'transfer' ? 'is-transfer' : 'is-expense';
  const isTalanganOut = tx.type === 'expense' && tx.category === 'Talangan';
  const repayBtnHtml = opts.showActions && isTalanganOut && stRaw !== 'Lunas'
    ? `<button type="button" class="icon-btn sm text-emerald" data-repay-talangan="${escapeHtml(tx.id)}" title="Tandai Sudah Diganti" aria-label="Sudah Diganti"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></button>`
    : '';
  const actionsHtml = opts.showActions
    ? `<div class="v5-tx-actions">
        ${repayBtnHtml}
        <button type="button" class="icon-btn sm" data-edit-tx="${escapeHtml(tx.id)}" title="${escapeHtml(t('common.edit'))}" aria-label="${escapeHtml(t('common.edit'))}">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
        </button>
        <button type="button" class="icon-btn sm text-rose" data-del-tx="${escapeHtml(tx.id)}" title="${escapeHtml(t('common.delete'))}" aria-label="${escapeHtml(t('common.delete'))}">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>`
    : '';
  const receiptUrl = tx.receipt_url ? String(tx.receipt_url) : '';
  const isImgUrl = receiptUrl && (receiptUrl.startsWith('data:image/') || /\.(png|jpe?g|webp|gif)(\?|$)/i.test(receiptUrl) || receiptUrl.startsWith('./apple-touch-icon'));
  const driveMatch = receiptUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (typeof _ensureThumbLsHydrated === 'function') _ensureThumbLsHydrated();
  const cachedDriveThumb = driveMatch && state.thumbCache ? state.thumbCache[driveMatch[1]] : '';
  const cashLogoMiniSvg = '<svg viewBox="0 0 64 64" width="24" height="24" aria-hidden="true"><path d="M16 18 C8 18 4 22 4 28 L4 36 C4 30 8 26 16 26 Z" fill="#FDBA74"/><path d="M4 28 C4 36 10 40 20 40 L25 40 L25 48 L18 48 C8 48 4 42 4 36 Z" fill="#FFFFFF"/><circle cx="12" cy="37" r="4.5" fill="#EA580C"/><text x="12" y="39.2" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="6.5" fill="#FFFFFF">$</text><text x="27" y="45" font-family="system-ui,sans-serif" font-weight="900" font-size="22" letter-spacing="-0.8" fill="#FFFFFF">ash</text></svg>';
  const docThumbSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';
  const thumbHtml = receiptUrl
    ? `<button type="button" class="v5-tx-thumb has-doc" data-preview-tx-doc="${escapeHtml(tx.id)}" title="Lihat Dokumen / Foto" aria-label="Lihat Dokumen">${
        isImgUrl
          ? `<img src="${escapeHtml(receiptUrl)}" alt="${escapeHtml(tx.receipt_name || tx.title)}" loading="lazy" decoding="async" />`
          : driveMatch
            ? (cachedDriveThumb
                ? `<img src="${cachedDriveThumb}" alt="${escapeHtml(tx.receipt_name || tx.title)}" decoding="async" />`
                : `<img src="https://drive.google.com/thumbnail?id=${encodeURIComponent(driveMatch[1])}&sz=w120" data-drive-thumb="${escapeHtml(driveMatch[1])}" alt="${escapeHtml(tx.receipt_name || tx.title)}" loading="lazy" decoding="async" onload="this.dataset.thumbLoaded='1';if(this.nextElementSibling)this.nextElementSibling.style.display='none';window._onDriveThumbCdnOk&&window._onDriveThumbCdnOk('${escapeHtml(driveMatch[1])}',this)" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex';window._queueDriveThumbFallback&&window._queueDriveThumbFallback(this)" /><span class="v5-tx-thumb-fb">${docThumbSvg}</span>`)
            : `<span class="v5-tx-thumb-fb">${docThumbSvg}</span>`
      }</button>`
    : `<div class="v5-tx-thumb is-app-logo" aria-hidden="true">${cashLogoMiniSvg}</div>`;
  return `
    <tr class="v5-tx-card-row">
      <td colspan="${colspan}" class="v5-tx-card-cell">
        <div class="v5-tx-card ${iconCls}">
          <div class="v5-tx-card-main">
            ${thumbHtml}
            <div class="v5-tx-icon ${iconCls}">${iconSvg}</div>
            <div class="v5-tx-info">
              <div class="v5-tx-title">${escapeHtml(tx.title)}</div>
              <div class="v5-tx-sub">${subParts.join(' • ')}</div>
            </div>
            <div class="v5-tx-right">
              <div class="v5-tx-amount mono ${amtCls}">${sign}${formatTxAmountDisplay(tx.amount)}</div>
              <div class="v5-tx-date">${formatTxDateCell(tx.date, tx.created_at)}</div>
            </div>
          </div>
          <div class="v5-tx-card-foot">
            <span class="v5-tx-note">${escapeHtml(noteText)}</span>
            <div class="v5-tx-foot-right">
              <span class="v5-tx-status ${stCls}">${escapeHtml(stLabel)}</span>
              ${actionsHtml}
            </div>
          </div>
        </div>
      </td>
    </tr>
  `;
}

function renderRecentTransactions() {
  const body = $('recent-tx-body');
  const selDate = state.selectedDate;
  const baseList = selDate
    ? state.transactions.filter((t) => toLocalDateKey(t.date) === selDate)
    : state.transactions;
  const recent = [...baseList]
    .sort(compareTxDesc)
    .slice(0, typeof isBeta300Active === 'function' && isBeta300Active() ? 10 : 5);
  if (!recent.length) {
    body.innerHTML = `<tr><td colspan="7" class="muted">${escapeHtml(t('common.no_tx'))}</td></tr>`;
    return;
  }
  const useV5Card = typeof isBeta500Active === 'function' && isBeta500Active();
  body.innerHTML = recent
    .map((tx) => {
      if (useV5Card) return renderV5TxCardRow_(tx, { colspan: 7, showActions: false });
      const sign = tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '';
      const cls = tx.type === 'income' ? 'text-emerald' : tx.type === 'expense' ? 'text-rose' : '';
      const receipt = renderTxReceiptCell(tx);
      return `
        <tr>
          <td>${formatTxDateCell(tx.date, tx.created_at)}</td>
          <td><strong>${escapeHtml(tx.title)}</strong></td>
          <td>${escapeHtml(tx.category || '-')}</td>
          <td>${escapeHtml(getWalletName(tx.wallet_id))}</td>
          <td><span class="badge ${tx.status === 'Pending' ? 'pending' : 'neutral'}">${escapeHtml(tx.status || 'Lunas')}</span></td>
          <td>${receipt}</td>
          <td class="text-right mono ${cls}">${sign}${formatTxAmountDisplay(tx.amount)}</td>
        </tr>
      `;
    })
    .join('');
  hydrateDriveThumbs();
}

document.addEventListener('click', (e) => {
  const btn = e.target && e.target.closest ? e.target.closest('[data-preview-tx-doc]') : null;
  if (!btn) return;
  const txId = btn.getAttribute('data-preview-tx-doc');
  const tx = state.transactions.find((t) => String(t.id) === String(txId));
  if (!tx || !tx.receipt_url) return;
  if (typeof openPreviewModal === 'function') {
    openPreviewModal(tx.receipt_url, tx.receipt_name || tx.title, {
      drive_url: tx.receipt_url,
      title: tx.receipt_name || tx.title,
      file_name: tx.receipt_name || '',
    });
  }
});

function getFilteredTransactions() {
  const q = ($('tx-search').value || '').trim().toLowerCase();
  const type = $('tx-filter-type').value;
  const wallet = $('tx-filter-wallet').value;
  const status = $('tx-filter-status').value;
  const selDate = state.selectedDate;
  const beta102 = isBeta102Active();
  const walletNameMap = beta102
    ? Object.fromEntries(state.wallets.map((w) => [w.id, `${w.name || ''} ${w.bank_name || ''}`.toLowerCase()]))
    : null;

  const list = state.transactions
    .filter((tx) => {
      if (beta102 && isTalanganTx(tx)) return false;
      if (selDate && toLocalDateKey(tx.date) !== selDate) return false;
      if (type && type !== 'all' && tx.type !== type) return false;
      if (wallet && wallet !== 'all' && tx.wallet_id !== wallet && tx.target_wallet_id !== wallet) return false;
      if (status && status !== 'all' && (tx.status || 'Lunas') !== status) return false;
      if (q) {
        if (beta102) {
          const w1 = walletNameMap[tx.wallet_id] || '';
          const w2 = walletNameMap[tx.target_wallet_id] || '';
          const hay = `${tx.title} ${tx.category} ${tx.notes} ${tx.amount} ${tx.date} ${tx.payment_method || ''} ${tx.status || ''} ${w1} ${w2}`.toLowerCase();
          if (!hay.includes(q)) return false;
        } else {
          const hay = `${tx.title} ${tx.category} ${tx.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
      }
      return true;
    })
    .sort(compareTxDesc);

  const countEl = $('tx-search-count');
  if (countEl) {
    if (beta102 && q) {
      countEl.hidden = false;
      countEl.classList.remove('hidden');
      countEl.textContent = `Ditemukan ${list.length} transaksi cocok untuk "${$('tx-search').value.trim()}"`;
    } else {
      countEl.hidden = true;
      countEl.classList.add('hidden');
    }
  }
  return list;
}

function renderTalanganPendingCard() {
  const card = $('talangan-pending-card');
  const listEl = $('talangan-pending-list');
  const totalEl = $('talangan-pending-total');

  const pending = state.transactions
    .filter((tx) => tx.type === 'expense' && tx.category === 'Talangan' && tx.status !== 'Lunas')
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  updateTalanganBadges(pending.length);
  if (!card || !listEl || !totalEl) return;

  if (!pending.length) {
    card.classList.add('hidden');
    listEl.innerHTML = '';
    return;
  }

  let totalRemaining = 0;
  listEl.innerHTML = pending.map((tx) => {
    const totalAmt = Number(tx.amount || 0);
    const repaid = getTalanganRepaidAmount(tx);
    const remaining = Math.max(0, totalAmt - repaid);
    totalRemaining += remaining;
    const friend = extractTalanganFriend(tx);
    const titleText = friend ? `${friend} — ${tx.title}` : tx.title;
    const paidMeta = repaid > 0 ? ` • Terbayar ${formatMoney(repaid)} dari ${formatMoney(totalAmt)}` : '';
    return `
      <div class="goal-item" style="display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:12px;background:var(--surface-alt)">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
          <div style="font-weight:700;font-size:0.92rem;line-height:1.35;word-break:break-word;flex:1;min-width:0">${escapeHtml(titleText)}</div>
          <span class="mono text-rose" style="font-weight:800;font-size:0.88rem;white-space:nowrap;flex-shrink:0">Kurang ${formatMoney(remaining)}</span>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <div class="muted" style="font-size:0.76rem;line-height:1.35">${formatTxDateCell(tx.date, tx.created_at)} • ${escapeHtml(getWalletName(tx.wallet_id))}${paidMeta}</div>
          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;margin-left:auto">
            <button type="button" class="btn btn-outline" style="padding:6px 10px;font-size:0.76rem" data-forgive-talangan="${escapeHtml(tx.id)}">Ikhlaskan</button>
            <button type="button" class="btn btn-primary" style="padding:6px 10px;font-size:0.76rem" data-repay-talangan="${escapeHtml(tx.id)}">Sudah Diganti</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  totalEl.textContent = `Total: ${formatMoney(totalRemaining)}`;
  card.classList.remove('hidden');
}

let activeTxSubtab = 'riwayat';

function setTxSubtab(tab = 'riwayat') {
  const v3On = typeof isBeta300Active === 'function' && isBeta300Active();
  const v6On = typeof isBeta600Active === 'function' && isBeta600Active();
  if (v3On) {
    const talanganOk = getTierRank() >= 2;
    const allowed = v6On
      ? (talanganOk ? ['riwayat', 'talangan', 'receipts'] : ['riwayat', 'receipts'])
      : (talanganOk ? ['riwayat', 'talangan', 'subs', 'receipts'] : ['riwayat', 'subs', 'receipts']);
    const nextTab = allowed.includes(tab) ? tab : 'riwayat';
    activeTxSubtab = nextTab;
    try { localStorage.setItem('mm_tx_subtab', nextTab); } catch {}
    const subtabsEl = $('tx-subtabs');
    const v3TalBtn = $('btn-tab-talangan');
    if (v3TalBtn) {
      v3TalBtn.hidden = !talanganOk;
      v3TalBtn.classList.toggle('hidden', !talanganOk);
    }
    if (subtabsEl) {
      subtabsEl.style.gridTemplateColumns = '';
      subtabsEl.querySelectorAll('[data-tx-subtab]').forEach((b) => {
        b.classList.toggle('active', b.dataset.txSubtab === nextTab);
      });
    }
    const host = $('v3-tx-extra-host');
    const subsPanel = $('doc-panel-subs');
    const archPanel = $('doc-panel-archive');
    if (!v6On && host && subsPanel && subsPanel.parentNode !== host) host.appendChild(subsPanel);
    if (host && archPanel && archPanel.parentNode !== host) host.appendChild(archPanel);
    if ($('tx-riwayat-toolbar')) {
      $('tx-riwayat-toolbar').hidden = nextTab !== 'riwayat';
      $('tx-riwayat-toolbar').classList.toggle('hidden', nextTab !== 'riwayat');
    }
    if ($('tx-table-panel')) {
      $('tx-table-panel').hidden = nextTab !== 'riwayat';
      $('tx-table-panel').classList.toggle('hidden', nextTab !== 'riwayat');
    }
    if (!v6On && subsPanel) subsPanel.classList.toggle('hidden', nextTab !== 'subs');
    if (archPanel) archPanel.classList.toggle('hidden', nextTab !== 'receipts');
    const isTal = nextTab === 'talangan';
    const talTb = $('tx-talangan-toolbar-panel');
    const talHist = $('tx-talangan-history-panel');
    if (talTb) { talTb.hidden = !isTal; talTb.classList.toggle('hidden', !isTal); }
    if (talHist) { talHist.hidden = !isTal; talHist.classList.toggle('hidden', !isTal); }
    if (isTal) {
      renderTalanganPendingCard();
      if (typeof renderTalanganHistoryTable === 'function') renderTalanganHistoryTable();
    } else if ($('talangan-pending-card')) {
      $('talangan-pending-card').classList.add('hidden');
    }
    if (nextTab === 'receipts' && typeof renderDocuments === 'function') renderDocuments();
    if (!v6On && nextTab === 'subs' && typeof renderSubscriptions === 'function') renderSubscriptions();
    if (v6On && typeof window.mmOnV6TxSubtab === 'function') window.mmOnV6TxSubtab(nextTab);
    return;
  }
  const betaOn = isBeta102Active() && getTierRank() >= 2;
  const nextTab = betaOn && tab === 'talangan' ? 'talangan' : 'riwayat';
  activeTxSubtab = nextTab;
  try { localStorage.setItem('mm_tx_subtab', nextTab); } catch {}

  const subtabsEl = $('tx-subtabs');
  const talanganTabBtn = $('btn-tab-talangan');
  if (talanganTabBtn) {
    talanganTabBtn.hidden = !betaOn;
    talanganTabBtn.classList.toggle('hidden', !betaOn);
  }
  if (subtabsEl) {
    subtabsEl.style.gridTemplateColumns = betaOn ? 'repeat(3, 1fr)' : '';
    subtabsEl.querySelectorAll('[data-tx-subtab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.txSubtab === nextTab);
    });
  }

  const showTalanganOnly = betaOn && nextTab === 'talangan';
  const riwayatToolbar = $('tx-riwayat-toolbar');
  const txTablePanel = $('tx-table-panel');
  const talanganToolbar = $('tx-talangan-toolbar-panel');
  const talanganHistoryPanel = $('tx-talangan-history-panel');
  if (riwayatToolbar) {
    riwayatToolbar.hidden = showTalanganOnly;
    riwayatToolbar.classList.toggle('hidden', showTalanganOnly);
  }
  if (txTablePanel) {
    txTablePanel.hidden = showTalanganOnly;
    txTablePanel.classList.toggle('hidden', showTalanganOnly);
  }
  if (talanganToolbar) {
    talanganToolbar.hidden = !showTalanganOnly;
    talanganToolbar.classList.toggle('hidden', !showTalanganOnly);
  }
  if (talanganHistoryPanel) {
    talanganHistoryPanel.hidden = !showTalanganOnly;
    talanganHistoryPanel.classList.toggle('hidden', !showTalanganOnly);
  }

  const pendingCard = $('talangan-pending-card');
  if (showTalanganOnly) {
    renderTalanganPendingCard();
  } else if (pendingCard && betaOn) {
    pendingCard.classList.add('hidden');
  }
}

function renderTalanganHistoryTable() {
  const body = $('talangan-history-body');
  if (!body) return;
  const tq = isBeta102Active() ? ($('talangan-search')?.value || '').trim().toLowerCase() : '';
  const rows = state.transactions
    .filter((tx) => {
      if (!isTalanganTx(tx)) return false;
      if (tq) {
        const hay = `${tx.title} ${tx.notes} ${tx.amount} ${tx.date} ${tx.status || ''}`.toLowerCase();
        if (!hay.includes(tq)) return false;
      }
      return true;
    })
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  if (!rows.length) {
    body.innerHTML = '<tr><td colspan="7" class="muted">Belum ada catatan talangan atau pengembalian.</td></tr>';
    return;
  }
  body.innerHTML = rows.map((tx) => {
    const isOut = tx.type === 'expense' && tx.category === 'Talangan';
    const typeText = isOut ? 'Talangan' : 'Pengembalian';
    const typeCls = isOut ? 'pending' : 'income';
    const sign = isOut ? '-' : '+';
    const amtCls = isOut ? 'text-rose' : 'text-emerald';
    const stRaw = tx.status || 'Lunas';
    const stLabel = stRaw === 'Pending' ? t('tx.status.pending') : stRaw === 'Cicilan' ? t('tx.status.installment') : t('tx.status.paid');
    const repayBtn = isOut && stRaw !== 'Lunas'
      ? `<button type="button" class="icon-btn sm text-emerald" data-repay-talangan="${escapeHtml(tx.id)}" title="Sudah Diganti" aria-label="Sudah Diganti"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></button><button type="button" class="icon-btn sm" data-forgive-talangan="${escapeHtml(tx.id)}" title="Ikhlaskan" aria-label="Ikhlaskan"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg></button>`
      : '';
    return `
      <tr>
        <td>${formatTxDateCell(tx.date, tx.created_at)}</td>
        <td><span class="badge ${typeCls}">${typeText}</span></td>
        <td>
          <strong>${escapeHtml(tx.title)}</strong>
          ${tx.notes ? `<div class="muted">${escapeHtml(tx.notes)}</div>` : ''}
        </td>
        <td>${escapeHtml(getWalletName(tx.wallet_id))}</td>
        <td><span class="badge ${stRaw === 'Pending' ? 'pending' : 'neutral'}">${escapeHtml(stLabel)}</span></td>
        <td class="text-right mono ${amtCls}">${sign}${formatTxAmountDisplay(tx.amount)}</td>
        <td class="text-right">
          <div class="tx-action-btns">
            ${repayBtn}
            <button type="button" class="icon-btn sm" data-edit-tx="${escapeHtml(tx.id)}" title="${escapeHtml(t('common.edit'))}" aria-label="${escapeHtml(t('common.edit'))}">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
            </button>
            <button type="button" class="icon-btn sm text-rose" data-del-tx="${escapeHtml(tx.id)}" title="${escapeHtml(t('common.delete'))}" aria-label="${escapeHtml(t('common.delete'))}">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function renderTransactions() {
  renderTalanganPendingCard();
  renderTalanganHistoryTable();
  setTxSubtab(activeTxSubtab);
  const body = $('tx-table-body');
  const list = getFilteredTransactions();
  if (!list.length) {
    body.innerHTML = `<tr><td colspan="9" class="muted">${escapeHtml(t('common.no_tx_filter'))}</td></tr>`;
    return;
  }
  const typeLabels = {
    income: t('tx.filter.income'),
    expense: t('tx.filter.expense'),
    transfer: t('tx.filter.transfer'),
  };
  const useV5Card = typeof isBeta500Active === 'function' && isBeta500Active();
  body.innerHTML = list
    .map((tx) => {
      if (useV5Card) return renderV5TxCardRow_(tx, { colspan: 9, showActions: true });
      const sign = tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '';
      const cls = tx.type === 'income' ? 'text-emerald' : tx.type === 'expense' ? 'text-rose' : '';
      const walletLabel = tx.type === 'transfer'
        ? `${escapeHtml(getWalletName(tx.wallet_id))} <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin:0 2px"><path d="M5 12h14M13 5l7 7-7 7"/></svg> ${escapeHtml(getWalletName(tx.target_wallet_id))}`
        : escapeHtml(getWalletName(tx.wallet_id));
      const receipt = renderTxReceiptCell(tx);
      const stRaw = tx.status || 'Lunas';
      const stLabel = stRaw === 'Pending' ? t('tx.status.pending') : stRaw === 'Cicilan' ? t('tx.status.installment') : t('tx.status.paid');
      const isTalanganOut = tx.type === 'expense' && tx.category === 'Talangan';
      const isTalanganIn = tx.type === 'income' && tx.category === 'Pengembalian Talangan';
      const typeText = isTalanganOut ? 'Talangan' : isTalanganIn ? 'Pengembalian' : (typeLabels[tx.type] || tx.type);
      const typeBadgeCls = isTalanganOut ? 'pending' : isTalanganIn ? 'income' : escapeHtml(tx.type);
      const repayBtnHtml = isTalanganOut && stRaw !== 'Lunas'
        ? `<button type="button" class="icon-btn sm text-emerald" data-repay-talangan="${escapeHtml(tx.id)}" title="Tandai Sudah Diganti" aria-label="Sudah Diganti"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></button>`
        : '';
      return `
        <tr>
          <td>${formatTxDateCell(tx.date, tx.created_at)}</td>
          <td><span class="badge ${typeBadgeCls}">${escapeHtml(typeText)}</span></td>
          <td>
            <strong>${escapeHtml(tx.title)}</strong>
            ${tx.notes ? `<div class="muted">${escapeHtml(tx.notes)}</div>` : ''}
          </td>
          <td>${escapeHtml(tx.category || '-')}</td>
          <td>${walletLabel}${tx.payment_method ? `<div class="muted">${escapeHtml(tx.payment_method)}</div>` : ''}</td>
          <td><span class="badge ${tx.status === 'Pending' ? 'pending' : 'neutral'}">${escapeHtml(stLabel)}</span></td>
          <td>${receipt}</td>
          <td class="text-right mono ${cls}">${sign}${formatTxAmountDisplay(tx.amount)}</td>
          <td class="text-right">
            <div class="tx-action-btns">
              ${repayBtnHtml}
              <button type="button" class="icon-btn sm" data-edit-tx="${escapeHtml(tx.id)}" title="${escapeHtml(t('common.edit'))}" aria-label="${escapeHtml(t('common.edit'))}">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              </button>
              <button type="button" class="icon-btn sm text-rose" data-del-tx="${escapeHtml(tx.id)}" title="${escapeHtml(t('common.delete'))}" aria-label="${escapeHtml(t('common.delete'))}">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
  hydrateDriveThumbs();
}

document.addEventListener('click', (e) => {
  const btn = e.target && e.target.closest ? e.target.closest('[data-preview-tx-doc]') : null;
  if (!btn) return;
  const txId = btn.getAttribute('data-preview-tx-doc');
  const tx = state.transactions.find((t) => String(t.id) === String(txId));
  if (!tx || !tx.receipt_url) return;
  if (typeof openPreviewModal === 'function') {
    openPreviewModal(tx.receipt_url, tx.receipt_name || tx.title, {
      drive_url: tx.receipt_url,
      title: tx.receipt_name || tx.title,
      file_name: tx.receipt_name || '',
    });
  }
});

function getV5PrimaryWalletId_() {
  const saved = localStorage.getItem('mm_v5_primary_wallet') || '';
  if (saved && state.wallets.some((w) => w.id === saved)) return saved;
  return state.wallets[0]?.id || '';
}

function renderV5Wallets_(grid, balances) {
  grid.className = 'v5-wallets-wrap';
  const primaryId = getV5PrimaryWalletId_();
  if (!state.v5SelectedWalletId || !state.wallets.some((w) => w.id === state.v5SelectedWalletId)) {
    state.v5SelectedWalletId = primaryId;
  }
  if (!state.v5WalletMonth) {
    const now = new Date();
    state.v5WalletMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }
  if (typeof state.v5WalletSearch !== 'string') state.v5WalletSearch = '';

  const [selYear, selMonth] = state.v5WalletMonth.split('-').map(Number);
  const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const monthLabel = `${monthNames[(selMonth || 1) - 1] || ''} ${selYear || ''}`.trim();

  const tuneSvg = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="8" x2="20" y2="8"/><circle cx="9" cy="8" r="2.2" fill="currentColor"/><line x1="4" y1="16" x2="20" y2="16"/><circle cx="15" cy="16" r="2.2" fill="currentColor"/></svg>';
  const editSvg = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const delSvg = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>';
  const starSvg = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

  const cardsHtml = state.wallets.map((w) => {
    const bal = balances[w.id] ?? Number(w.balance || 0);
    const isPrimary = w.id === primaryId;
    const isSelected = w.id === state.v5SelectedWalletId;
    let wIncome = 0;
    let wExpense = 0;
    state.transactions.forEach((tx) => {
      if (tx.wallet_id !== w.id && tx.target_wallet_id !== w.id) return;
      const amt = Number(tx.amount || 0);
      if (tx.type === 'income' && tx.wallet_id === w.id) wIncome += amt;
      else if (tx.type === 'expense' && tx.wallet_id === w.id) wExpense += amt;
      else if (tx.type === 'transfer') {
        if (tx.target_wallet_id === w.id) wIncome += amt;
        if (tx.wallet_id === w.id) wExpense += amt;
      }
    });
    const typeIcon = String(w.type || '').toLowerCase().includes('cash') || String(w.name || '').toLowerCase().includes('tunai')
      ? '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.66 3.13 3 7 3s7-1.34 7-3V6"/><path d="M5 12v6c0 1.66 3.13 3 7 3s7-1.34 7-3v-6"/></svg>'
      : '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>';

    return `
      <div class="v5-wallet-slide ${isSelected ? 'is-selected' : ''} ${isPrimary ? 'is-primary' : ''}" data-v5-select-wallet="${escapeHtml(w.id)}">
        <div class="v5-wallet-card">
          <div class="v5-wallet-top">
            <span class="v5-wallet-icon">${typeIcon}</span>
            <span class="v5-wallet-name">${escapeHtml(w.name)}${isPrimary ? '<span class="v5-primary-dot" title="Dompet Utama">★</span>' : ''}</span>
          </div>
          <div class="v5-wallet-balance mono">${formatTxAmountDisplay(bal)}</div>
          <div class="v5-wallet-stats">
            <div class="v5-wallet-stat">
              <span class="v5-ws-label"><span class="v5-ws-arrow in">↓</span> Pemasukan</span>
              <span class="v5-ws-val mono">${formatTxAmountDisplay(wIncome)}</span>
            </div>
            <div class="v5-wallet-stat">
              <span class="v5-ws-label"><span class="v5-ws-arrow out">↑</span> Pengeluaran</span>
              <span class="v5-ws-val mono">${formatTxAmountDisplay(wExpense)}</span>
            </div>
          </div>
          <div class="v5-wallet-nfc-strip" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M8.5 16.5a6 6 0 0 0 0-9M12 19a9.5 9.5 0 0 0 0-14M5 14a3 3 0 0 0 0-4"/></svg>
          </div>
        </div>
        <div class="v5-wallet-corner">
          <button type="button" class="v5-wallet-menu-btn" data-v5-wallet-menu="${escapeHtml(w.id)}" aria-label="Action">
            <span class="v5-wmb-icon">${tuneSvg}</span>
            <span class="v5-wmb-label">Action</span>
          </button>
          <div class="v5-wallet-dropdown" role="menu">
            <button type="button" class="v5-wd-btn" data-edit-wallet="${escapeHtml(w.id)}" title="Edit" aria-label="Edit">${editSvg}</button>
            <button type="button" class="v5-wd-btn is-danger" data-del-wallet="${escapeHtml(w.id)}" title="Hapus" aria-label="Hapus">${delSvg}</button>
            <button type="button" class="v5-wd-btn ${isPrimary ? 'is-active' : ''}" data-v5-primary-wallet="${escapeHtml(w.id)}" title="Jadikan Dompet Utama" aria-label="Jadikan Dompet Utama">${starSvg}</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  const renderTxSection = () => {
    const selWallet = state.wallets.find((w) => w.id === state.v5SelectedWalletId);
    const [sy, sm] = state.v5WalletMonth.split('-').map(Number);
    const mLabel = `${monthNames[(sm || 1) - 1] || ''} ${sy || ''}`.trim();
    const q = state.v5WalletSearch.trim().toLowerCase();
    const walletTxs = state.transactions
      .filter((tx) => {
        if (tx.wallet_id !== state.v5SelectedWalletId && tx.target_wallet_id !== state.v5SelectedWalletId) return false;
        const dk = toLocalDateKey(tx.date);
        if (!dk || !dk.startsWith(state.v5WalletMonth)) return false;
        if (q) {
          const hay = `${tx.title || ''} ${tx.category || ''} ${tx.notes || ''} ${tx.amount || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(compareTxDesc);

    const titleEl = grid.querySelector('.v5-wallet-tx-title');
    if (titleEl) titleEl.textContent = `Riwayat: ${selWallet?.name || ''}`;
    const labelEl = grid.querySelector('.v5-month-label');
    if (labelEl) labelEl.textContent = mLabel;
    const tbodyEl = grid.querySelector('.v5-wallet-tx-table tbody');
    if (tbodyEl) {
      tbodyEl.innerHTML = walletTxs.length
        ? walletTxs.map((tx) => renderV5TxCardRow_(tx, { colspan: 1, showActions: false })).join('')
        : `<tr><td class="muted" style="padding:18px;text-align:center">Tidak ada transaksi di ${escapeHtml(selWallet?.name || 'dompet ini')} pada ${escapeHtml(mLabel)}.</td></tr>`;
    }
  };

  const dotsHtml = state.wallets.length > 1
    ? `<div class="v5-wallet-dots">${state.wallets.map((w) => `<button type="button" class="v5-wallet-dot ${w.id === state.v5SelectedWalletId ? 'is-active' : ''}" data-v5-dot-wallet="${escapeHtml(w.id)}" aria-label="${escapeHtml(w.name)}"></button>`).join('')}</div>`
    : '';

  grid.innerHTML = `
    <div class="v5-wallets-slider">${cardsHtml}</div>
    ${dotsHtml}
    <div class="v5-wallet-tx-section">
      <div class="v5-wallet-tx-head">
        <h3 class="v5-wallet-tx-title">Riwayat:</h3>
        <div class="v5-wallet-tx-filters">
          <input type="search" id="v5-wallet-tx-search" class="v5-wallet-search" placeholder="Cari transaksi..." value="${escapeHtml(state.v5WalletSearch)}"/>
          <div class="v5-month-stepper">
            <button type="button" id="v5-wallet-month-prev" class="v5-month-btn" aria-label="Bulan Sebelumnya">&lt;</button>
            <span class="v5-month-label">${escapeHtml(monthLabel)}</span>
            <button type="button" id="v5-wallet-month-next" class="v5-month-btn" aria-label="Bulan Berikutnya">&gt;</button>
          </div>
          <button type="button" id="btn-v5-add-wallet" class="v5-add-wallet-circle" title="Tambah Dompet" aria-label="Tambah Dompet">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/><path d="M12 10v4M10 12h4"/></svg>
          </button>
        </div>
      </div>
      <div class="table-wrap">
        <table class="v5-wallet-tx-table"><tbody></tbody></table>
      </div>
    </div>
  `;
  renderTxSection();

  grid.querySelectorAll('[data-v5-wallet-menu]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const slide = btn.closest('.v5-wallet-slide');
      const wasOpen = slide?.classList.contains('is-menu-open');
      grid.querySelectorAll('.v5-wallet-slide.is-menu-open').forEach((s) => s.classList.remove('is-menu-open'));
      if (slide && !wasOpen) slide.classList.add('is-menu-open');
    });
  });
  grid.querySelectorAll('[data-v5-primary-wallet]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-v5-primary-wallet');
      if (id) {
        localStorage.setItem('mm_v5_primary_wallet', id);
        renderWallets();
      }
    });
  });
  const selectWallet = (id) => {
    if (!id || id === state.v5SelectedWalletId) return;
    state.v5SelectedWalletId = id;
    grid.querySelectorAll('.v5-wallet-slide').forEach((s) => s.classList.toggle('is-selected', s.getAttribute('data-v5-select-wallet') === id));
    grid.querySelectorAll('.v5-wallet-dot').forEach((d) => d.classList.toggle('is-active', d.getAttribute('data-v5-dot-wallet') === id));
    renderTxSection();
  };
  grid.querySelectorAll('[data-v5-select-wallet]').forEach((slide) => {
    slide.addEventListener('click', (e) => {
      if (e.target.closest('.v5-wallet-corner')) return;
      selectWallet(slide.getAttribute('data-v5-select-wallet'));
    });
  });
  grid.querySelectorAll('[data-v5-dot-wallet]').forEach((dot) => {
    dot.addEventListener('click', () => {
      const id = dot.getAttribute('data-v5-dot-wallet');
      selectWallet(id);
      const slide = grid.querySelector(`.v5-wallet-slide[data-v5-select-wallet="${CSS.escape(id)}"]`);
      slide?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });
  });
  const searchEl = $('v5-wallet-tx-search');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      state.v5WalletSearch = e.target.value || '';
      renderTxSection();
    });
  }
  const stepMonth = (delta) => {
    const [y, m] = state.v5WalletMonth.split('-').map(Number);
    const d = new Date(y, (m || 1) - 1 + delta, 1);
    state.v5WalletMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    renderTxSection();
  };
  $('v5-wallet-month-prev')?.addEventListener('click', () => stepMonth(-1));
  $('v5-wallet-month-next')?.addEventListener('click', () => stepMonth(1));
  $('btn-v5-add-wallet')?.addEventListener('click', () => $('btn-add-wallet')?.click());
}

function renderWallets() {
  const grid = $('wallets-grid');
  const balances = computeWalletBalances();
  if (!state.wallets.length) {
    if (typeof isBeta500Active === 'function' && isBeta500Active()) {
      grid.className = 'v5-wallets-empty';
      grid.innerHTML = `
        <p class="muted" style="margin:0 0 12px">${escapeHtml(t('common.no_wallets'))}</p>
        <button type="button" id="btn-v5-empty-add-wallet" class="btn btn-primary">${escapeHtml(t('wallets.add'))}</button>
      `;
      $('btn-v5-empty-add-wallet')?.addEventListener('click', () => $('btn-add-wallet')?.click());
      return;
    }
    grid.innerHTML = `<p class="muted">${escapeHtml(t('common.no_wallets'))}</p>`;
    return;
  }
  if (typeof isBeta500Active === 'function' && isBeta500Active()) {
    renderV5Wallets_(grid, balances);
    return;
  }
  grid.className = 'atm-stack-wrap';
  const chipSvg = '<svg viewBox="0 0 36 26" width="34" height="24" fill="none"><rect x="1" y="1" width="34" height="24" rx="5" fill="#fbbf24" fill-opacity="0.9" stroke="#fde68a"/><path d="M12 1v24M24 1v24M1 13h11M24 13h11" stroke="#b45309" stroke-width="1.3"/></svg>';
  const waveSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="2" stroke-linecap="round"><path d="M8.5 16.5a6 6 0 0 0 0-9M12 19a9.5 9.5 0 0 0 0-14M5 14a3 3 0 0 0 0-4"/></svg>';
  const editSvg = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
  const delSvg = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>';

  const isV3Stack = typeof isBeta300Active === 'function' && isBeta300Active();
  const sideStack = typeof isBeta200Active === 'function' && isBeta200Active() && !isV3Stack;
  // Render back-to-front on v1 (vertical staircase), 3D angled fan deck on v2
  const displayOrder = sideStack ? [...state.wallets] : [...state.wallets].reverse();
  const count = displayOrder.length;
  const stepPx = isV3Stack ? (count > 6 ? 30 : 38) : 54;
  const stepX = count > 1 ? Math.min(34, Math.floor(88 / (count - 1))) : 0;
  const cardHeight = 190;
  const stackHeight = sideStack ? 214 : (cardHeight + (count - 1) * stepPx);

  const cardsHtml = displayOrder
    .map((w, stackIdx) => {
      const isPrimary = sideStack ? (stackIdx === 0) : (stackIdx === count - 1);
      const distFromFront = sideStack ? stackIdx : (count - 1 - stackIdx);
      const scale = Math.max(0.76, 1 - distFromFront * (sideStack ? 0.055 : 0.032));
      const topOffset = stackIdx * stepPx;
      const leftOffset = stackIdx * stepX;
      const bal = balances[w.id] ?? 0;
      const bankRaw = String(w.bank_name || (w.type === 'cash' ? 'CASH' : 'BANK')).toUpperCase();
      const bankSlug = bankRaw.replace(/[^a-z0-9]/gi, '').toLowerCase();
      const bankClass = ['bri', 'bca', 'jago', 'seabank', 'dana', 'gopay', 'ovo', 'cash', 'rdpu', 'rdpupasaruang', 'stockbit', 'cryptocurrency'].includes(bankSlug) ? `bank-${bankSlug}` : '';
      const accNum = w.account_number ? escapeHtml(w.account_number) : '•••• ••••';
      const cardClass = sideStack ? 'v2-wallet-card' : 'is-stacked';
      const cardStyle = sideStack
        ? `left:${leftOffset}px;width:calc(100% - ${(count - 1) * stepX}px);z-index:${count - stackIdx};transform:perspective(1000px) translateY(${stackIdx * 3}px) scale(${scale}) rotateY(${stackIdx === 0 ? 0 : -5}deg);transform-origin:right center;`
        : `top:${topOffset}px;z-index:${stackIdx + 1};transform:scale(${scale});transform-origin:top center;`;
      return `
        <article class="atm-card ${cardClass} ${bankClass}"
          data-wallet-card="${escapeHtml(w.id)}"
          data-is-primary="${isPrimary ? '1' : '0'}"
          style="${cardStyle}">
          <div class="atm-top">
            <div class="atm-peek-info">
              <span class="atm-bank-badge">${escapeHtml(bankRaw === 'RDPU PASAR UANG' ? 'RDPU' : bankRaw)}</span>
              ${isPrimary ? `<span class="atm-primary-pill">${escapeHtml(t('wallet.primary_pill'))}</span>` : `<span class="atm-peek-label mono">${formatBalanceDisplay(bal)}</span>`}
            </div>
            <div class="atm-actions">
              <button type="button" class="atm-icon-btn" data-edit-wallet="${escapeHtml(w.id)}" aria-label="${escapeHtml(t('common.edit'))}">${editSvg}</button>
              <button type="button" class="atm-icon-btn" data-del-wallet="${escapeHtml(w.id)}" aria-label="${escapeHtml(t('common.delete'))}">${delSvg}</button>
            </div>
          </div>
          <div class="atm-chip-row">
            ${chipSvg}
            ${waveSvg}
          </div>
          <div class="atm-balance mono">${formatBalanceDisplay(bal)}</div>
          <div class="atm-bottom">
            <div>
              <div class="atm-name">${escapeHtml(w.name)}</div>
              <div class="mono" style="font-size:0.74rem;opacity:0.85">${accNum}</div>
            </div>
            <div style="font-size:0.72rem;opacity:0.8;text-align:right">${w.notes ? escapeHtml(w.notes) : escapeHtml(w.type === 'cash' ? t('wallet.cash_label') : t('wallet.account_label'))}</div>
          </div>
        </article>
      `;
    })
    .join('');

  const prevSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>';
  const nextSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';

  const isV3Wallet = typeof isBeta300Active === 'function' && isBeta300Active();
  const totalWalletBal = displayOrder.reduce((sum, w) => sum + Number(balances[w.id] ?? 0), 0);
  const v2SummaryHtml = isV3Wallet ? `
    <div class="v3-wallet-summary">
      <div>
        <span class="v3-ws-label">Total Saldo Dompet</span>
        <strong class="v3-ws-val mono">${formatBalanceDisplay(totalWalletBal)}</strong>
      </div>
      <button type="button" class="btn btn-sm v3-ws-add-btn" onclick="document.getElementById('btn-add-wallet')?.click()">+ Tambah Dompet</button>
    </div>
  ` : (sideStack ? `
    <div class="v2-wallet-summary">
      <div>
        <span class="v2-ws-label">Total Saldo Dompet</span>
        <strong class="v2-ws-val mono">${formatBalanceDisplay(totalWalletBal)}</strong>
      </div>
      <span class="v2-ws-count">${count} Dompet</span>
    </div>
  ` : '');

  const pocketFrontHtml = isV3Wallet ? `
    <div class="v3-pocket-front">
      <svg class="v3-pocket-svg" viewBox="0 0 360 190" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="v3PocketGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="var(--v3-primary, #1e40af)"/>
            <stop offset="100%" stop-color="var(--v3-primary-dark, #172554)"/>
          </linearGradient>
        </defs>
        <path d="M0,16 Q180,44 360,16 L360,162 Q360,190 332,190 L28,190 Q0,190 0,162 Z" fill="url(#v3PocketGrad)"/>
        <path d="M7,24 Q180,51 353,24 L353,160 Q353,183 330,183 L30,183 Q7,183 7,160 Z" fill="none" stroke="rgba(255,255,255,0.46)" stroke-width="1.6" stroke-dasharray="4 4"/>
      </svg>
      <div class="v3-pocket-front-body">
        <span class="v3-pocket-lbl">Total Saldo Dompet</span>
        <strong class="v3-pocket-val mono">${formatBalanceDisplay(totalWalletBal)}</strong>
        <div class="v3-pocket-actions">
          <button type="button" class="v3-pocket-add-btn" onclick="document.getElementById('btn-add-wallet')?.click()">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>Tambah Dompet</span>
          </button>
          <div class="v3-pocket-icon-group">
            ${count > 1 ? `<button type="button" id="btn-v3-pocket-cycle" class="v3-pocket-circle-btn" aria-label="Ganti Kartu" title="Ganti Kartu"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg></button>` : ''}
            <button type="button" class="v3-pocket-circle-btn" onclick="document.getElementById('btn-toggle-balance')?.click()" aria-label="Sembunyikan / Tampilkan Saldo" title="Sembunyikan / Tampilkan Saldo">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  ` : '';

  grid.innerHTML = `
    ${v2SummaryHtml}
    ${isV3Wallet ? '<div class="v3-pocket-frame"><div class="v3-pocket-back" aria-hidden="true"></div>' : ''}
    <div class="atm-stack ${sideStack ? 'v2-fan-deck' : ''}" style="height:${stackHeight}px">${cardsHtml}</div>
    ${pocketFrontHtml}
    ${isV3Wallet ? '</div>' : ''}
    ${count > 1 ? `
      <div class="atm-stack-controls">
        <button type="button" class="icon-btn" id="btn-wallet-prev" aria-label="Kartu Sebelumnya">${prevSvg}</button>
        <span>${escapeHtml(t('wallet.swipe_hint'))}</span>
        <button type="button" class="icon-btn" id="btn-wallet-next" aria-label="Kartu Berikutnya">${nextSvg}</button>
      </div>
    ` : ''}
  `;
  $('btn-v3-pocket-cycle')?.addEventListener('click', () => rotateWalletOrder(1));

  if (count > 1) {
    const prevBtn = $('btn-wallet-prev');
    const nextBtn = $('btn-wallet-next');
    if (prevBtn) prevBtn.onclick = () => rotateWalletOrder(-1);
    if (nextBtn) nextBtn.onclick = () => rotateWalletOrder(1);

    const primaryCard = grid.querySelector('.atm-card[data-is-primary="1"]');
    if (primaryCard) {
      let startX = 0;
      let deltaX = 0;
      let dragging = false;

      const onStart = (clientX) => {
        startX = clientX;
        deltaX = 0;
        dragging = true;
        primaryCard.classList.add('is-dragging');
      };
      const onMove = (clientX) => {
        if (!dragging) return;
        deltaX = clientX - startX;
        const rot = Math.max(-10, Math.min(10, deltaX * 0.04));
        primaryCard.style.transform = `translateX(${deltaX}px) rotate(${rot}deg)`;
      };
      const onEnd = () => {
        if (!dragging) return;
        dragging = false;
        primaryCard.classList.remove('is-dragging');
        if (Math.abs(deltaX) > 48) {
          const dir = deltaX < 0 ? 1 : -1;
          primaryCard.style.transform = `translateX(${deltaX < 0 ? -120 : 120}px) rotate(${deltaX < 0 ? -6 : 6}deg)`;
          primaryCard.style.opacity = '0.45';
          setTimeout(() => rotateWalletOrder(dir), 110);
        } else {
          primaryCard.style.transform = 'scale(1)';
        }
      };

      primaryCard.addEventListener('touchstart', (ev) => {
        if (ev.target.closest('button')) return;
        onStart(ev.touches[0].clientX);
      }, { passive: true });
      primaryCard.addEventListener('touchmove', (ev) => {
        if (dragging) onMove(ev.touches[0].clientX);
      }, { passive: true });
      primaryCard.addEventListener('touchend', onEnd);

      primaryCard.addEventListener('mousedown', (ev) => {
        if (ev.target.closest('button')) return;
        onStart(ev.clientX);
      });
      window.addEventListener('mousemove', (ev) => onMove(ev.clientX));
      window.addEventListener('mouseup', onEnd, { once: true });
    }

    grid.querySelectorAll('.atm-card[data-is-primary="0"]').forEach((card) => {
      card.addEventListener('click', (ev) => {
        if (ev.target.closest('button')) return;
        promoteWalletToPrimary(card.dataset.walletCard);
      });
    });
  }
}

function renderBudgets() {
  const grid = $('budgets-grid');
  const budgetEntries = state.budgets
    .map((b) => {
      const start = b.start_date || `${b.month || state.selectedMonth}-01`;
      const end = b.end_date || `${b.month || state.selectedMonth}-31`;
      const spent = state.transactions
        .filter((t) => {
          const d = String(t.date || '');
          const effCat = t.category === 'Talangan' && getTalanganForgivenAmount(t) > 0 ? 'Sosial / Hibah' : (t.category || '');
          return t.type === 'expense' && getPersonalExpenseAmount(t) > 0 && d >= start && d <= end && effCat.toLowerCase() === (b.category || '').toLowerCase();
        })
        .reduce((s, t) => s + getPersonalExpenseAmount(t), 0);
      const limit = Number(b.limit_amount || 0);
      const inPeriod = (b.start_date && b.end_date)
        ? (state.selectedDate >= b.start_date && state.selectedDate <= b.end_date)
        : (!b.month || b.month === state.selectedMonth);
      const isUnpaid = spent < limit;
      return { b, spent, limit, visible: inPeriod || isUnpaid };
    })
    .filter((entry) => entry.visible);

  if (!budgetEntries.length) {
    grid.innerHTML = `<p class="muted">${escapeHtml(t('common.no_budgets'))}</p>`;
    return;
  }
  grid.innerHTML = budgetEntries
    .map(({ b, spent, limit }) => {
      const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
      const fillCls = spent > limit ? 'danger' : pct >= 80 ? 'warn' : '';
      const periodLabel = (b.start_date && b.end_date)
        ? `${formatDate(b.start_date)} – ${formatDate(b.end_date)}`
        : (b.month || state.selectedMonth);
      return `
        <article class="entity-card">
          <div class="entity-head">
            <div>
              <span class="badge neutral">${escapeHtml(periodLabel)}</span>
              <h4 style="margin-top:6px">${escapeHtml(b.category)}</h4>
            </div>
            <div class="btn-row">
              <button type="button" class="btn-link" data-edit-budget="${escapeHtml(b.id)}">${escapeHtml(t('common.edit'))}</button>
              <button type="button" class="btn-link text-rose" data-del-budget="${escapeHtml(b.id)}">${escapeHtml(t('common.delete'))}</button>
            </div>
          </div>
          <div class="breakdown-top">
            <span>${escapeHtml(t('budget.used'))} <strong class="mono">${formatMoney(spent)}</strong></span>
            <span class="mono">${escapeHtml(t('budget.limit'))} ${formatMoney(limit)}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${fillCls}" style="width:${pct}%"></div>
          </div>
          <div class="muted">${spent > limit ? escapeHtml(t('budget.exceeded')) : escapeHtml(t('budget.remaining', { amount: formatMoney(limit - spent), pct: 100 - pct }))}</div>
        </article>
      `;
    })
    .join('');
}

function getMonthlyNetCashflow() {
  const monthTx = state.transactions.filter((t) => String(t.date || '').startsWith(state.selectedMonth));
  const income = monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
  const expense = monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
  return { income, expense, net: income - expense };
}

function computeGoalAnalysis(goal, monthlyNet) {
  const target = Math.max(0, Number(goal.target_amount || 0));
  const current = Math.max(0, Number(goal.current_amount || 0));
  const remaining = Math.max(0, target - current);
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  const now = new Date();
  const targetDate = goal.target_date ? new Date(`${goal.target_date}T00:00:00`) : null;
  const msPerDay = 86400000;
  const daysLeft = targetDate && !Number.isNaN(targetDate.getTime())
    ? Math.max(1, Math.ceil((targetDate.getTime() - now.getTime()) / msPerDay))
    : 30;
  const monthsLeft = Math.max(1, Math.ceil(daysLeft / 30));
  const perDay = remaining > 0 ? Math.ceil(remaining / daysLeft) : 0;
  const perMonth = remaining > 0 ? Math.ceil(remaining / monthsLeft) : 0;

  let statusLabel = 'On Track';
  let statusCls = 'income';
  let insight = `Butuh ${formatMoney(perMonth)}/bln (${formatMoney(perDay)}/hari) selama ${monthsLeft} bln.`;
  if (remaining === 0 && target > 0) {
    statusLabel = 'Tercapai';
    statusCls = 'income';
    insight = 'Target tabungan sudah terpenuhi 100%.';
  } else if (monthlyNet <= 0) {
    statusLabel = 'Perlu Surplus Kas';
    statusCls = 'expense';
    insight = `Arus kas bersih bulan ini ${formatMoney(monthlyNet)}. Butuh ${formatMoney(perMonth)}/bln agar tepat waktu.`;
  } else if (perMonth > monthlyNet) {
    const estMonths = Math.ceil(remaining / monthlyNet);
    statusLabel = 'Kurang Agresif';
    statusCls = 'expense';
    insight = `Butuh ${formatMoney(perMonth)}/bln, sedangkan surplus kas ${formatMoney(monthlyNet)}/bln (estimasi selesai ~${estMonths} bln).`;
  } else {
    const estMonths = Math.max(1, Math.ceil(remaining / monthlyNet));
    insight = `Ideal! Surplus kas (${formatMoney(monthlyNet)}/bln) mencukupi kebutuhan ${formatMoney(perMonth)}/bln (estimasi ~${estMonths} bln).`;
  }

  return { target, current, remaining, pct, daysLeft, monthsLeft, perDay, perMonth, statusLabel, statusCls, insight };
}

function renderGoals() {
  const grid = $('goals-grid');
  const summaryEl = $('goals-summary');
  if (!grid || !summaryEl) return;

  const { net: monthlyNet } = getMonthlyNetCashflow();
  const totalTarget = state.goals.reduce((s, g) => s + Number(g.target_amount || 0), 0);
  const totalSaved = state.goals.reduce((s, g) => s + Number(g.current_amount || 0), 0);
  const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

  summaryEl.innerHTML = `
    <article class="kpi-card highlight">
      <span class="kpi-label">Total Terkumpul</span>
      <strong class="kpi-value mono">${formatMoney(totalSaved)}</strong>
      <span class="kpi-sub">${overallPct}% dari total target ${formatMoney(totalTarget)}</span>
    </article>
    <article class="kpi-card">
      <span class="kpi-label">Sisa Kebutuhan Target</span>
      <strong class="kpi-value mono">${formatMoney(Math.max(0, totalTarget - totalSaved))}</strong>
      <span class="kpi-sub">${state.goals.length} target aktif</span>
    </article>
    <article class="kpi-card">
      <span class="kpi-label">${escapeHtml(t('goal.capacity'))}</span>
      <strong class="kpi-value mono ${monthlyNet >= 0 ? 'text-emerald' : 'text-rose'}">${formatMoney(monthlyNet)}</strong>
      <span class="kpi-sub">${escapeHtml(t('goal.based_on', { month: state.selectedMonth }))}</span>
    </article>
  `;

  grid.innerHTML = state.goals
    .map((g) => {
      const a = computeGoalAnalysis(g, monthlyNet);
      const wallet = state.wallets.find((w) => w.id === g.wallet_id);
      return `
        <article class="entity-card">
          <div class="entity-head" style="align-items:center">
            <span class="badge ${a.statusCls}">${escapeHtml(a.statusLabel)}</span>
            <div class="btn-row" style="flex-wrap:nowrap;white-space:nowrap;gap:10px">
              <button type="button" class="btn-link" data-deposit-goal="${escapeHtml(g.id)}">${escapeHtml(t('common.deposit'))}</button>
              <button type="button" class="btn-link" data-edit-goal="${escapeHtml(g.id)}">${escapeHtml(t('common.edit'))}</button>
              <button type="button" class="btn-link text-rose" data-del-goal="${escapeHtml(g.id)}">${escapeHtml(t('common.delete'))}</button>
            </div>
          </div>
          <div>
            <h4 style="margin-top:2px">${escapeHtml(g.title)}</h4>
            <p class="muted" style="font-size:0.78rem;margin-top:2px">${g.target_date ? `${formatDate(g.target_date)} (${a.daysLeft}d)` : escapeHtml(t('goal.no_deadline'))}${wallet ? ` • ${escapeHtml(wallet.name)}` : ''}</p>
          </div>
          <div class="breakdown-top">
            <span>${escapeHtml(t('goal.collected'))} <strong class="mono">${formatMoney(a.current)}</strong></span>
            <span class="mono">${a.pct}% / ${formatMoney(a.target)}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${a.pct}%"></div>
          </div>
          <div class="goal-analysis-box">
            <strong>${escapeHtml(t('goal.analysis_title'))}</strong> ${escapeHtml(a.insight)}
            ${g.notes ? `<div class="muted" style="margin-top:4px">${escapeHtml(g.notes)}</div>` : ''}
          </div>
        </article>
      `;
    })
    .join('');
}

const IDX_50_STOCKS = [
  { symbol: 'BBCA.JK', name: 'Bank Central Asia', sector: 'Blue Chip' },
  { symbol: 'BBRI.JK', name: 'Bank Rakyat Indonesia', sector: 'Blue Chip' },
  { symbol: 'BMRI.JK', name: 'Bank Mandiri', sector: 'Blue Chip' },
  { symbol: 'BBNI.JK', name: 'Bank Negara Indonesia', sector: 'Blue Chip' },
  { symbol: 'BRIS.JK', name: 'Bank Syariah Indonesia', sector: 'Blue Chip' },
  { symbol: 'BBTN.JK', name: 'Bank Tabungan Negara', sector: 'Blue Chip' },
  { symbol: 'BNGA.JK', name: 'Bank CIMB Niaga', sector: 'Blue Chip' },
  { symbol: 'NISP.JK', name: 'Bank OCBC NISP', sector: 'Blue Chip' },
  { symbol: 'ASII.JK', name: 'Astra International', sector: 'Blue Chip' },
  { symbol: 'UNTR.JK', name: 'United Tractors', sector: 'Blue Chip' },
  { symbol: 'TLKM.JK', name: 'Telkom Indonesia', sector: 'Konsumer' },
  { symbol: 'ISAT.JK', name: 'Indosat Ooredoo Hutchison', sector: 'Konsumer' },
  { symbol: 'EXCL.JK', name: 'XL Axiata', sector: 'Konsumer' },
  { symbol: 'ANTM.JK', name: 'Aneka Tambang', sector: 'Tambang' },
  { symbol: 'MDKA.JK', name: 'Merdeka Copper Gold', sector: 'Tambang' },
  { symbol: 'INCO.JK', name: 'Vale Indonesia', sector: 'Tambang' },
  { symbol: 'TINS.JK', name: 'Timah Tbk', sector: 'Tambang' },
  { symbol: 'PTBA.JK', name: 'Bukit Asam', sector: 'Tambang' },
  { symbol: 'ADRO.JK', name: 'Alamtri Resources', sector: 'Tambang' },
  { symbol: 'ITMG.JK', name: 'Indo Tambangraya Megah', sector: 'Tambang' },
  { symbol: 'HRUM.JK', name: 'Harum Energy', sector: 'Tambang' },
  { symbol: 'MBMA.JK', name: 'Merdeka Battery Materials', sector: 'Tambang' },
  { symbol: 'NCKL.JK', name: 'Trimegah Bangun Persada', sector: 'Tambang' },
  { symbol: 'AMMN.JK', name: 'Amman Mineral Internasional', sector: 'Tambang' },
  { symbol: 'MEDC.JK', name: 'Medco Energi Internasional', sector: 'Tambang' },
  { symbol: 'PGAS.JK', name: 'Perusahaan Gas Negara', sector: 'Tambang' },
  { symbol: 'AKRA.JK', name: 'AKR Corporindo', sector: 'Tambang' },
  { symbol: 'BREN.JK', name: 'Barito Renewables Energy', sector: 'Tambang' },
  { symbol: 'BRPT.JK', name: 'Barito Pacific', sector: 'Tambang' },
  { symbol: 'PGEO.JK', name: 'Pertamina Geothermal', sector: 'Tambang' },
  { symbol: 'ICBP.JK', name: 'Indofood CBP', sector: 'Konsumer' },
  { symbol: 'INDF.JK', name: 'Indofood Sukses Makmur', sector: 'Konsumer' },
  { symbol: 'UNVR.JK', name: 'Unilever Indonesia', sector: 'Konsumer' },
  { symbol: 'KLBF.JK', name: 'Kalbe Farma', sector: 'Konsumer' },
  { symbol: 'MYOR.JK', name: 'Mayora Indah', sector: 'Konsumer' },
  { symbol: 'AMRT.JK', name: 'Sumber Alfaria Trijaya', sector: 'Konsumer' },
  { symbol: 'MAPI.JK', name: 'Mitra Adiperkasa', sector: 'Konsumer' },
  { symbol: 'ACES.JK', name: 'Aspirasi Hidup Indonesia', sector: 'Konsumer' },
  { symbol: 'CPIN.JK', name: 'Charoen Pokphand Indonesia', sector: 'Konsumer' },
  { symbol: 'JPFA.JK', name: 'Japfa Comfeed Indonesia', sector: 'Konsumer' },
  { symbol: 'GOTO.JK', name: 'GoTo Gojek Tokopedia', sector: 'Lainnya' },
  { symbol: 'BUKA.JK', name: 'Bukalapak.com', sector: 'Lainnya' },
  { symbol: 'EMTK.JK', name: 'Elang Mahkota Teknologi', sector: 'Lainnya' },
  { symbol: 'SCMA.JK', name: 'Surya Citra Media', sector: 'Lainnya' },
  { symbol: 'SMGR.JK', name: 'Semen Indonesia', sector: 'Lainnya' },
  { symbol: 'INTP.JK', name: 'Indocement Tunggal Prakarsa', sector: 'Lainnya' },
  { symbol: 'JSMR.JK', name: 'Jasa Marga', sector: 'Lainnya' },
  { symbol: 'CTRA.JK', name: 'Ciputra Development', sector: 'Lainnya' },
  { symbol: 'BSDE.JK', name: 'Bumi Serpong Damai', sector: 'Lainnya' },
  { symbol: 'PWON.JK', name: 'Pakuwon Jati', sector: 'Lainnya' },
];

const GLOBAL_50_STOCKS = [
  { symbol: 'AAPL', name: 'Apple Inc.', sector: 'Tech' },
  { symbol: 'MSFT', name: 'Microsoft Corp.', sector: 'Tech' },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', sector: 'Tech' },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', sector: 'Tech' },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', sector: 'Tech' },
  { symbol: 'META', name: 'Meta Platforms', sector: 'Tech' },
  { symbol: 'TSLA', name: 'Tesla Inc.', sector: 'Auto & EV' },
  { symbol: 'AVGO', name: 'Broadcom Inc.', sector: 'Tech' },
  { symbol: 'BRK-B', name: 'Berkshire Hathaway', sector: 'Finance' },
  { symbol: 'JPM', name: 'JPMorgan Chase', sector: 'Finance' },
  { symbol: 'V', name: 'Visa Inc.', sector: 'Finance' },
  { symbol: 'MA', name: 'Mastercard Inc.', sector: 'Finance' },
  { symbol: 'BAC', name: 'Bank of America', sector: 'Finance' },
  { symbol: 'GS', name: 'Goldman Sachs', sector: 'Finance' },
  { symbol: 'LLY', name: 'Eli Lilly', sector: 'Healthcare' },
  { symbol: 'UNH', name: 'UnitedHealth Group', sector: 'Healthcare' },
  { symbol: 'JNJ', name: 'Johnson & Johnson', sector: 'Healthcare' },
  { symbol: 'PFE', name: 'Pfizer Inc.', sector: 'Healthcare' },
  { symbol: 'ABBV', name: 'AbbVie Inc.', sector: 'Healthcare' },
  { symbol: 'TMO', name: 'Thermo Fisher', sector: 'Healthcare' },
  { symbol: 'XOM', name: 'Exxon Mobil', sector: 'Energy' },
  { symbol: 'CVX', name: 'Chevron Corp.', sector: 'Energy' },
  { symbol: 'COST', name: 'Costco Wholesale', sector: 'Consumer' },
  { symbol: 'WMT', name: 'Walmart Inc.', sector: 'Consumer' },
  { symbol: 'HD', name: 'Home Depot', sector: 'Consumer' },
  { symbol: 'PG', name: 'Procter & Gamble', sector: 'Consumer' },
  { symbol: 'KO', name: 'Coca-Cola Co.', sector: 'Consumer' },
  { symbol: 'PEP', name: 'PepsiCo Inc.', sector: 'Consumer' },
  { symbol: 'MCD', name: 'McDonald\'s Corp.', sector: 'Consumer' },
  { symbol: 'NKE', name: 'Nike Inc.', sector: 'Consumer' },
  { symbol: 'SBUX', name: 'Starbucks Corp.', sector: 'Consumer' },
  { symbol: 'DIS', name: 'Walt Disney Co.', sector: 'Media' },
  { symbol: 'NFLX', name: 'Netflix Inc.', sector: 'Media' },
  { symbol: 'CRM', name: 'Salesforce Inc.', sector: 'Tech' },
  { symbol: 'AMD', name: 'Advanced Micro Devices', sector: 'Tech' },
  { symbol: 'ADBE', name: 'Adobe Inc.', sector: 'Tech' },
  { symbol: 'ORCL', name: 'Oracle Corp.', sector: 'Tech' },
  { symbol: 'INTC', name: 'Intel Corp.', sector: 'Tech' },
  { symbol: 'CSCO', name: 'Cisco Systems', sector: 'Tech' },
  { symbol: 'QCOM', name: 'Qualcomm Inc.', sector: 'Tech' },
  { symbol: 'AMAT', name: 'Applied Materials', sector: 'Tech' },
  { symbol: 'INTU', name: 'Intuit Inc.', sector: 'Tech' },
  { symbol: 'IBM', name: 'IBM Corp.', sector: 'Tech' },
  { symbol: 'ACN', name: 'Accenture plc', sector: 'Tech' },
  { symbol: 'TXN', name: 'Texas Instruments', sector: 'Tech' },
  { symbol: 'PLTR', name: 'Palantir Tech', sector: 'Tech' },
  { symbol: 'UBER', name: 'Uber Technologies', sector: 'Tech' },
  { symbol: 'PYPL', name: 'PayPal Holdings', sector: 'Finance' },
  { symbol: 'CAT', name: 'Caterpillar Inc.', sector: 'Industrial' },
  { symbol: 'BA', name: 'Boeing Co.', sector: 'Industrial' },
];

const CRYPTO_50_COINS = [
  { symbol: 'BTC-USD', name: 'Bitcoin', sector: 'Layer 1' },
  { symbol: 'ETH-USD', name: 'Ethereum', sector: 'Layer 1' },
  { symbol: 'BNB-USD', name: 'BNB', sector: 'Exchange' },
  { symbol: 'SOL-USD', name: 'Solana', sector: 'Layer 1' },
  { symbol: 'XRP-USD', name: 'XRP', sector: 'Payment' },
  { symbol: 'DOGE-USD', name: 'Dogecoin', sector: 'Meme' },
  { symbol: 'ADA-USD', name: 'Cardano', sector: 'Layer 1' },
  { symbol: 'TRX-USD', name: 'TRON', sector: 'Layer 1' },
  { symbol: 'AVAX-USD', name: 'Avalanche', sector: 'Layer 1' },
  { symbol: 'SHIB-USD', name: 'Shiba Inu', sector: 'Meme' },
  { symbol: 'DOT-USD', name: 'Polkadot', sector: 'Layer 1' },
  { symbol: 'LINK-USD', name: 'Chainlink', sector: 'Oracle' },
  { symbol: 'BCH-USD', name: 'Bitcoin Cash', sector: 'Payment' },
  { symbol: 'NEAR-USD', name: 'NEAR Protocol', sector: 'Layer 1' },
  { symbol: 'LTC-USD', name: 'Litecoin', sector: 'Payment' },
  { symbol: 'ICP-USD', name: 'Internet Computer', sector: 'Layer 1' },
  { symbol: 'ETC-USD', name: 'Ethereum Classic', sector: 'Layer 1' },
  { symbol: 'FIL-USD', name: 'Filecoin', sector: 'Storage' },
  { symbol: 'ATOM-USD', name: 'Cosmos', sector: 'Layer 1' },
  { symbol: 'XLM-USD', name: 'Stellar', sector: 'Payment' },
  { symbol: 'OP-USD', name: 'Optimism', sector: 'Layer 2' },
  { symbol: 'VET-USD', name: 'VeChain', sector: 'Enterprise' },
  { symbol: 'HBAR-USD', name: 'Hedera', sector: 'Layer 1' },
  { symbol: 'MKR-USD', name: 'Maker', sector: 'DeFi' },
  { symbol: 'INJ-USD', name: 'Injective', sector: 'DeFi' },
  { symbol: 'RUNE-USD', name: 'THORChain', sector: 'DeFi' },
  { symbol: 'AAVE-USD', name: 'Aave', sector: 'DeFi' },
  { symbol: 'ALGO-USD', name: 'Algorand', sector: 'Layer 1' },
  { symbol: 'SEI-USD', name: 'Sei Network', sector: 'Layer 1' },
  { symbol: 'THETA-USD', name: 'Theta Network', sector: 'Media' },
  { symbol: 'SAND-USD', name: 'The Sandbox', sector: 'Metaverse' },
  { symbol: 'MANA-USD', name: 'Decentraland', sector: 'Metaverse' },
  { symbol: 'AXS-USD', name: 'Axie Infinity', sector: 'Gaming' },
  { symbol: 'EGLD-USD', name: 'MultiversX', sector: 'Layer 1' },
  { symbol: 'FLOW-USD', name: 'Flow', sector: 'Layer 1' },
  { symbol: 'XTZ-USD', name: 'Tezos', sector: 'Layer 1' },
  { symbol: 'EOS-USD', name: 'EOS', sector: 'Layer 1' },
  { symbol: 'CHZ-USD', name: 'Chiliz', sector: 'Gaming' },
  { symbol: 'KAVA-USD', name: 'Kava', sector: 'DeFi' },
  { symbol: 'CRV-USD', name: 'Curve DAO', sector: 'DeFi' },
  { symbol: 'COMP-USD', name: 'Compound', sector: 'DeFi' },
  { symbol: 'SNX-USD', name: 'Synthetix', sector: 'DeFi' },
  { symbol: 'SUSHI-USD', name: 'SushiSwap', sector: 'DeFi' },
  { symbol: 'YFI-USD', name: 'yearn.finance', sector: 'DeFi' },
  { symbol: 'ZEC-USD', name: 'Zcash', sector: 'Privacy' },
  { symbol: 'DASH-USD', name: 'Dash', sector: 'Payment' },
  { symbol: 'ENJ-USD', name: 'Enjin Coin', sector: 'Gaming' },
  { symbol: 'BAT-USD', name: 'Basic Attention', sector: 'Media' },
  { symbol: 'ZIL-USD', name: 'Zilliqa', sector: 'Layer 1' },
  { symbol: 'QTUM-USD', name: 'Qtum', sector: 'Layer 1' },
];

const MARKET_DATASETS = {
  idx: { label: 'Pasar IDX (50 Emiten + ANTM)', items: IDX_50_STOCKS, isUsd: false },
  global: { label: 'Saham Luar / US (50 Emiten)', items: GLOBAL_50_STOCKS, isUsd: true },
  crypto: { label: 'Coin Crypto (50 Coin)', items: CRYPTO_50_COINS, isUsd: true },
};

function convertToUserCurrency(amount, sourceIsUsd) {
  const cur = String(state.user?.currency || 'IDR').toUpperCase();
  const fx = state.usdIdrRate || 16000;
  let val = Number(amount || 0);
  if (sourceIsUsd) {
    if (cur === 'IDR') val = val * fx;
    else if (cur === 'SGD') val = val * 1.34;
    else if (cur === 'MYR') val = val * 4.45;
    else if (cur === 'JPY') val = val * 150;
  } else {
    if (cur === 'USD') val = val / fx;
    else if (cur === 'SGD') val = (val / fx) * 1.34;
    else if (cur === 'MYR') val = (val / fx) * 4.45;
    else if (cur === 'JPY') val = (val / fx) * 150;
  }
  if (cur === 'IDR') return `Rp ${Math.round(val).toLocaleString('id-ID')}`;
  if (cur === 'JPY') return `¥ ${Math.round(val).toLocaleString('en-US')}`;
  const sym = cur === 'USD' ? '$' : cur === 'SGD' ? 'S$' : 'RM';
  return `${sym} ${val.toLocaleString('en-US', { minimumFractionDigits: val < 10 ? 2 : 0, maximumFractionDigits: val < 1 ? 4 : 2 })}`;
}

function buildSparklineSvg(closes, isUp) {
  if (!Array.isArray(closes) || closes.length < 2) return '';
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const span = max - min || 1;
  const w = 120;
  const h = 32;
  if (typeof isBeta200Active === 'function' && isBeta200Active() && localStorage.getItem('mm_ihsg_chart_mode') === 'candle') {
    const step = w / closes.length;
    const bw = Math.max(2.5, Math.min(6, step * 0.56));
    const toY = (v) => Math.round(h - ((v - min) / span) * (h - 6) - 3);
    const bars = closes.map((c, i) => {
      const prev = i > 0 ? closes[i - 1] : c;
      const cx = step * i + step / 2;
      const yO = toY(prev);
      const yC = toY(c);
      const bull = c >= prev;
      const col = bull ? '#10b981' : '#f43f5e';
      const top = Math.min(yO, yC);
      const bh = Math.max(2, Math.abs(yC - yO));
      return `<line x1="${cx.toFixed(1)}" y1="${Math.max(1, top - 2).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${Math.min(h - 1, top + bh + 2).toFixed(1)}" stroke="${col}" stroke-width="1.1"/><rect x="${(cx - bw / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="1" fill="${col}"/>`;
    }).join('');
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="32" preserveAspectRatio="none" aria-hidden="true">${bars}</svg>`;
  }
  const pts = closes.map((v, i) => {
    const x = Math.round((i / (closes.length - 1)) * w);
    const y = Math.round(h - ((v - min) / span) * (h - 6) - 3);
    return `${x},${y}`;
  }).join(' ');
  const color = isUp ? '#10b981' : '#f43f5e';
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="32" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/></svg>`;
}

function normalizeAssetSymbol(raw, market) {
  let sym = String(raw || '').trim().toUpperCase();
  if (!sym) return '';
  if (market === 'idx' && !sym.includes('.')) sym += '.JK';
  if (market === 'crypto' && !sym.includes('-')) sym += '-USD';
  return sym;
}

function findBuiltInAssetMeta(sym) {
  const clean = String(sym || '').trim().toUpperCase();
  for (const mKey of ['idx', 'global', 'crypto']) {
    const found = (MARKET_DATASETS[mKey]?.items || []).find((i) => i.symbol === clean);
    if (found) return { ...found, market: mKey };
  }
  return null;
}

function populateMarketSuggestions(filterMarket = 'all', targetEl = null) {
  const keys = filterMarket && filterMarket !== 'all' && MARKET_DATASETS[filterMarket]
    ? [filterMarket]
    : ['idx', 'global', 'crypto'];
  const optionsHtml = '<option value="">-- Pilih / Cari Ticker --</option>' + keys
    .flatMap((k) => (MARKET_DATASETS[k]?.items || []).map((item) => {
      const shortSym = item.symbol.replace('.JK', '').replace('-USD', '');
      return `<option value="${escapeHtml(item.symbol)}">${escapeHtml(shortSym)} — ${escapeHtml(item.name)}</option>`;
    }))
    .join('');
  const targets = targetEl ? [targetEl] : [$('asset-symbol'), $('watch-symbol-input')];
  targets.forEach((sel) => {
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = optionsHtml;
    if (prev && Array.from(sel.options).some((o) => o.value === prev)) sel.value = prev;
    syncSearchSelect(sel);
  });
}

function ensureSelectOption(sel, value, label = '') {
  if (!sel || !value) return;
  if (!Array.from(sel.options).some((o) => o.value === value)) {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = label || value;
    sel.appendChild(opt);
  }
  sel.value = value;
  syncSearchSelect(sel);
}

function computeAssetMetrics(asset) {
  const market = asset.market || 'idx';
  const isIdx = market === 'idx';
  const isUsd = !isIdx;
  const qty = Number(asset.qty || 0);
  let buyPrice = Number(asset.buy_price || 0);
  const units = isIdx ? qty * 100 : qty;
  const rate = isUsd ? (Number(state.usdIdrRate) || 16000) : 1;
  const quote = state.assetQuotes[asset.symbol] || null;
  const hasLive = Boolean(quote && Number(quote.price) > 0);
  const livePrice = hasLive ? Number(quote.price) : buyPrice;
  if (isUsd && hasLive && qty > 0 && qty < 1 && buyPrice > 0) {
    const unitVsLive = livePrice / buyPrice;
    const totalVsModal = (qty * livePrice) / buyPrice;
    if (unitVsLive >= 5 && totalVsModal >= 0.1 && totalVsModal <= 5) {
      buyPrice = buyPrice / qty;
    }
  }
  const modalIdr = units * buyPrice * rate;
  const currentIdr = units * livePrice * rate;
  const pnlIdr = currentIdr - modalIdr;
  const pnlPct = modalIdr > 0 ? (pnlIdr / modalIdr) * 100 : 0;
  return { market, isIdx, isUsd, qty, buyPrice, units, rate, modalIdr, quote, hasLive, livePrice, currentIdr, pnlIdr, pnlPct };
}

async function refreshAssetQuotes(symbols = null, btn = null) {
  const targetSyms = [...new Set(
    (Array.isArray(symbols) && symbols.length ? symbols : state.assets.map((a) => a.symbol))
      .map((s) => String(s || '').trim().toUpperCase())
      .filter(Boolean)
  )];
  if (!targetSyms.length) {
    showToast('Belum ada aset atau pantauan untuk diperbarui.', 'info');
    return;
  }
  const run = async () => {
    try {
      for (let i = 0; i < targetSyms.length; i += 20) {
        const chunk = targetSyms.slice(i, i + 20);
        const res = await apiCall('analyzeStocks', { symbols: chunk, force: true });
        if (res && res.usdIdrRate) {
          state.usdIdrRate = Number(res.usdIdrRate) || 16000;
          localStorage.setItem('mm_usdidr_rate', String(state.usdIdrRate));
        }
        if (res && Array.isArray(res.stocks)) {
          res.stocks.forEach((s) => {
            if (s && s.symbol) state.assetQuotes[String(s.symbol).toUpperCase()] = s;
          });
        }
      }
      localStorage.setItem('mm_asset_quotes_v1', JSON.stringify(state.assetQuotes));
      renderPortfolioPanel();
      renderStocks();
      if (typeof window.mmRenderV6AssetAi === 'function') window.mmRenderV6AssetAi(true);
      showToast(`Harga live ${targetSyms.length} aset diperbarui.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
  if (btn) await withSubmitLock(btn, 'Memuat...', run);
  else await run();
}

function updateAssetModalLabelsAndPreview() {
  const market = $('asset-market')?.value || 'idx';
  const isIdx = market === 'idx';
  const modeWrap = $('asset-buy-mode-wrap');
  const buyModeEl = $('asset-buy-mode');
  if (modeWrap) modeWrap.classList.toggle('hidden', isIdx);
  const isTotalUsd = !isIdx && buyModeEl?.value === 'total';
  if ($('asset-qty-label')) $('asset-qty-label').textContent = isIdx ? 'Jumlah Lot (1 Lot = 100 lbr)' : 'Jumlah Unit / Koin';
  if ($('asset-buy-price-label')) {
    $('asset-buy-price-label').textContent = isIdx
      ? 'Harga Beli / Lembar (Rp)'
      : (isTotalUsd ? 'Total Modal Beli (USD)' : 'Harga Beli / Unit (USD)');
  }
  const qty = Number($('asset-qty')?.value || 0);
  const buy = Number($('asset-buy-price')?.value || 0);
  const rate = isIdx ? 1 : (Number(state.usdIdrRate) || 16000);
  const units = isIdx ? qty * 100 : qty;
  const totalUsd = isTotalUsd ? buy : (units * buy);
  const perUnitUsd = isTotalUsd && qty > 0 ? (buy / qty) : buy;
  const estIdr = isIdx ? (units * buy) : (totalUsd * rate);
  if ($('asset-modal-preview')) {
    $('asset-modal-preview').textContent = isIdx
      ? `Estimasi Modal: ${formatMoney(estIdr)} (${units.toLocaleString('id-ID')} lembar)`
      : `Estimasi Modal: ${formatMoney(estIdr)} ($${totalUsd.toLocaleString('en-US', { maximumFractionDigits: 2 })} • ~$${perUnitUsd.toLocaleString('en-US', { maximumFractionDigits: 2 })}/unit • Kurs ${formatMoney(rate)})`;
  }
}

function openAssetModal(existingOrPreset = null) {
  $('asset-form')?.reset();
  const isEdit = Boolean(existingOrPreset && existingOrPreset.id);
  $('asset-id').value = isEdit ? existingOrPreset.id : '';
  $('modal-asset-title').textContent = isEdit ? 'Edit Aset' : 'Tambah Aset';
  const market = existingOrPreset?.market || 'idx';
  $('asset-market').value = market;
  syncSearchSelect($('asset-market'));
  populateMarketSuggestions(market, $('asset-symbol'));
  const sym = existingOrPreset?.symbol || '';
  if (sym) ensureSelectOption($('asset-symbol'), sym, existingOrPreset?.name ? `${sym.replace('.JK', '').replace('-USD', '')} — ${existingOrPreset.name}` : sym);
  else {
    $('asset-symbol').value = '';
    syncSearchSelect($('asset-symbol'));
  }
  $('asset-name').value = existingOrPreset?.name || '';
  $('asset-qty').value = existingOrPreset?.qty ? String(existingOrPreset.qty) : '';
  if ($('asset-buy-mode')) $('asset-buy-mode').value = 'unit';
  const normalizedBuy = isEdit ? computeAssetMetrics(existingOrPreset).buyPrice : Number(existingOrPreset?.buy_price || 0);
  $('asset-buy-price').value = normalizedBuy ? String(Number(normalizedBuy.toFixed(4))) : '';
  $('asset-notes').value = existingOrPreset?.notes || '';
  updateAssetModalLabelsAndPreview();
  openModal('modal-asset');
}

function renderStocks() {
  const grid = $('stocks-grid');
  if (!grid) return;
  const watchSel = $('watch-symbol-input');
  if (watchSel && !watchSel.options.length) {
    populateMarketSuggestions($('watch-market')?.value || 'idx', watchSel);
  }

  const q = ($('stock-search')?.value || '').trim().toLowerCase();
  const watchlist = state.assets.filter((a) => a.kind === 'watchlist').filter((a) => {
    if (!q) return true;
    return String(a.symbol || '').toLowerCase().includes(q) || String(a.name || '').toLowerCase().includes(q);
  });

  if (!watchlist.length) {
    grid.innerHTML = '<p class="muted">Belum ada saham/crypto yang dipantau. Ketik atau pilih kode ticker di atas lalu klik <strong>+ Pantau</strong>.</p>';
    return;
  }

  grid.innerHTML = watchlist
    .map((a) => {
      const s = state.assetQuotes[a.symbol] || {};
      const isUsd = a.market !== 'idx';
      const meta = findBuiltInAssetMeta(a.symbol);
      const displayName = a.name || meta?.name || a.symbol;
      const ticker = String(a.symbol || '').replace('.JK', '').replace('-USD', '');
      const sig = s.signal || 'netral';
      const sigBadge = sig === 'naik' ? 'income' : sig === 'turun' ? 'expense' : 'neutral';
      const sigText = sig === 'naik' ? 'Naik' : sig === 'turun' ? 'Turun' : 'Netral';
      const isUp = Number(s.changePct || 0) >= 0;
      const chgCls = isUp ? 'text-emerald' : 'text-rose';
      const chgSign = isUp ? '+' : '';
      return `
        <article class="stock-card">
          <div class="stock-head">
            <div style="min-width:0">
              <strong class="mono" style="font-size:1.02rem">${escapeHtml(ticker)}</strong>
              <div class="muted" style="font-size:0.74rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(displayName)} • ${escapeHtml((a.market || 'idx').toUpperCase())}</div>
            </div>
            <span class="badge ${sigBadge}" style="flex-shrink:0">${sigText}</span>
          </div>
          <div class="stock-price-row">
            <strong class="mono stock-price">${s.price ? convertToUserCurrency(s.price, isUsd) : 'Belum dimuat'}</strong>
            ${s.price ? `<span class="mono ${chgCls} stock-chg">${chgSign}${Number(s.changePct || 0).toFixed(2)}%</span>` : ''}
          </div>
          ${s.sparkline ? buildSparklineSvg(s.sparkline, isUp) : ''}
          ${s.price ? `
            <div class="stock-metrics">
              <div class="stock-metric-box"><span>MA20/MA50</span><strong class="mono">${Number(s.ma20 || 0).toLocaleString('id-ID')}/${Number(s.ma50 || 0).toLocaleString('id-ID')}</strong></div>
              <div class="stock-metric-box"><span>RSI(14)</span><strong class="mono">${s.rsi14 ?? s.rsi ?? '-'}</strong></div>
              <div class="stock-metric-box"><span>Vol Ratio</span><strong class="mono">${s.volRatio ?? '-'}x</strong></div>
            </div>
          ` : ''}
          <div class="v2-stock-actions" style="display:flex;gap:8px;margin-top:10px">
            ${typeof isBeta300Active === 'function' && isBeta300Active()
              ? `<button type="button" class="btn btn-sm btn-primary" style="flex:1;justify-content:center" data-buy-watch="${escapeHtml(a.id)}" aria-label="Beli / Pindah ke Aset" title="Beli / Pindah ke Aset"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg></button>
            <button type="button" class="btn btn-sm btn-danger-outline" style="min-width:42px;justify-content:center" data-del-asset="${escapeHtml(a.id)}" aria-label="Hapus Pantauan" title="Hapus"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg></button>`
              : `<button type="button" class="btn btn-sm btn-primary" style="flex:1" data-buy-watch="${escapeHtml(a.id)}">Beli / Pindah ke Aset</button>
            <button type="button" class="btn btn-sm btn-danger-outline" data-del-asset="${escapeHtml(a.id)}">Hapus</button>`}
          </div>
        </article>
      `;
    })
    .join('');
}

function renderSubscriptions() {
  renderCollabList('sub');
}

function renderCollabList(kind = 'sub') {
  const isGoal = kind === 'goal';
  const grid = $(isGoal ? 'shared-goals-grid' : 'subs-grid');
  if (!grid) return;
  const items = isGoal ? (state.sharedGoals || []) : (state.subscriptions || []);
  const invites = isGoal ? (state.sharedGoalInvites || []) : (state.subscriptionInvites || []);
  const allPayments = isGoal ? (state.sharedGoalDeposits || []) : (state.subscriptionPayments || []);

  if (!items.length) {
    grid.innerHTML = isGoal
      ? '<p class="muted">Belum ada tabungan target bersama. Klik "+ Buat Tabungan Bersama" atau "Gabung Kode".</p>'
      : '<p class="muted">Belum ada tagihan langganan bersama. Klik "+ Buat Langganan" atau "Gabung Kode".</p>';
    return;
  }
  const myId = state.user?.id;
  const myEmail = String(state.user?.email || '').trim().toLowerCase();
  grid.innerHTML = items.map((s) => {
    const isOwner = (myId && s.owner_user_id === myId) || (myEmail && String(s.owner_email || '').trim().toLowerCase() === myEmail);
    const target = Number(s.target_amount || 0);
    const paid = Number(s.paid_amount || 0);
    const pct = target > 0 ? Math.min(100, Math.round((paid / target) * 100)) : 0;

    let memberIds = [];
    let memberEmails = [];
    let pendingRemovals = [];
    try { memberIds = JSON.parse(s.member_ids || '[]'); } catch { memberIds = [s.owner_user_id]; }
    try { memberEmails = JSON.parse(s.member_emails || '[]'); } catch { memberEmails = [s.owner_email]; }
    try { pendingRemovals = JSON.parse(s.pending_removals || '[]'); } catch { pendingRemovals = []; }

    const activeInv = isOwner
      ? invites.find((i) => i.subscription_id === s.id && String(i.status || 'unused').toLowerCase() === 'unused')
      : null;

    const myPendingRemoval = !isOwner && pendingRemovals.some((p) => p.user_id === myId);
    const otherMemberCount = memberIds.filter((id) => id !== s.owner_user_id).length;

    const membersHtml = memberIds.map((mId, idx) => {
      const email = memberEmails[idx] || mId;
      const isSelfOwner = mId === s.owner_user_id;
      const isPending = pendingRemovals.some((p) => p.user_id === mId);
      let actionHtml = '';
      if (isSelfOwner) {
        actionHtml = '<span class="muted" style="font-size:0.7rem">(Pembuat)</span>';
      } else if (isOwner) {
        actionHtml = isPending
          ? `<button type="button" class="btn-link" style="font-size:0.72rem" data-cancel-remove-member="${escapeHtml(s.id)}" data-target-user="${escapeHtml(mId)}">Batalkan Keluar</button>`
          : `<button type="button" class="btn-link text-rose" style="font-size:0.72rem" data-req-remove-member="${escapeHtml(s.id)}" data-target-user="${escapeHtml(mId)}" data-target-email="${escapeHtml(email)}">Keluarkan</button>`;
      }
      return `<div class="sub-member-chip"><span>${escapeHtml(email)}${isPending ? ' <em class="text-rose">(Menunggu konfirmasi)</em>' : ''}</span>${actionHtml}</div>`;
    }).join('');

    const payments = allPayments.filter((p) => p.subscription_id === s.id);
    const doneStatus = s.status === 'lunas' || s.status === 'tercapai';
    const badgeText = isGoal ? (doneStatus ? 'TERCAPAI' : 'BERJALAN') : (doneStatus ? 'LUNAS' : 'CICILAN');

    return `
      <article class="entity-card">
        <div class="entity-head" style="align-items:center">
          <span class="badge ${doneStatus ? 'income' : 'transfer'}">${badgeText}</span>
          <div class="btn-row" style="flex-wrap:nowrap;white-space:nowrap;gap:10px">
            ${isOwner ? (activeInv
              ? `<button type="button" class="btn-link mono" data-copy-invite="${escapeHtml(activeInv.code)}" title="${escapeHtml(t('common.copy'))}">${escapeHtml(activeInv.code)} (${escapeHtml(t('common.copy'))})</button>`
              : `<button type="button" class="btn-link" data-invite-sub="${escapeHtml(s.id)}">${escapeHtml(t('collab.invite_code'))}</button>`)
              : ''}
            <button type="button" class="btn-link text-emerald" data-pay-sub="${escapeHtml(s.id)}">${escapeHtml(isGoal ? t('common.deposit') : t('collab.installment_btn'))}</button>
            ${isOwner ? `<button type="button" class="btn-link text-rose" data-del-sub="${escapeHtml(s.id)}" data-other-count="${otherMemberCount}">${escapeHtml(t('common.delete'))}</button>` : ''}
          </div>
        </div>
        <h4 style="margin-top:2px">${escapeHtml(s.title)}</h4>
        ${myPendingRemoval ? `
          <div class="sub-removal-banner">
            <div>Pembuat mengajukan pengeluaran Anda dari ${isGoal ? 'tabungan bersama' : 'langganan'} ini.</div>
            <div class="btn-row" style="margin-top:6px">
              <button type="button" class="btn btn-danger-outline" style="min-height:34px;padding:4px 10px;font-size:0.78rem" data-respond-remove="${escapeHtml(s.id)}" data-decision="approve">Setuju Keluar</button>
              <button type="button" class="btn btn-outline" style="min-height:34px;padding:4px 10px;font-size:0.78rem" data-respond-remove="${escapeHtml(s.id)}" data-decision="reject">Tolak</button>
            </div>
          </div>
        ` : ''}
        <div class="sub-member-list">
          <span class="muted" style="font-size:0.74rem">${escapeHtml(t('collab.members', { count: memberIds.length }))}</span>
          ${membersHtml}
        </div>
        <div class="breakdown-top">
          <span>${escapeHtml(t('goal.collected'))} <strong class="mono">${formatMoney(paid)}</strong></span>
          <span class="mono">${pct}% / ${formatMoney(target)}</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${pct}%"></div>
        </div>
        <button type="button" class="btn btn-outline btn-block" style="min-height:38px;font-size:0.84rem;margin-top:4px" data-detail-sub="${escapeHtml(s.id)}">${escapeHtml(isGoal ? t('collab.detail_goal') : t('collab.detail_sub'))} (${payments.length})</button>
      </article>
    `;
  }).join('');
}

const MM_THUMB_LS_KEY = 'mm_thumb_cache_v1';
const MM_THUMB_IDB_NAME = 'mm_thumbs_db_v1';
const MM_THUMB_IDB_STORE = 'thumbs';
let _thumbLsHydrated = false;
let _thumbIdbStarted = false;
let _thumbDbPromise = null;
const _thumbInFlight = Object.create(null);

function _openThumbDb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (_thumbDbPromise) return _thumbDbPromise;
  _thumbDbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(MM_THUMB_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(MM_THUMB_IDB_STORE)) {
          db.createObjectStore(MM_THUMB_IDB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { _thumbDbPromise = null; resolve(null); };
    } catch {
      _thumbDbPromise = null;
      resolve(null);
    }
  });
  return _thumbDbPromise;
}

async function _idbPutThumb(fileId, dataUrl) {
  if (!fileId || !dataUrl || !String(dataUrl).startsWith('data:')) return;
  try {
    const db = await _openThumbDb();
    if (!db) return;
    await new Promise((resolve) => {
      const tx = db.transaction(MM_THUMB_IDB_STORE, 'readwrite');
      const store = tx.objectStore(MM_THUMB_IDB_STORE);
      store.put({ id: fileId, dataUrl, ts: Date.now() });
      const countReq = store.count();
      countReq.onsuccess = () => {
        const extra = (countReq.result || 0) - 250;
        if (extra > 0) {
          const allReq = store.getAll();
          allReq.onsuccess = () => {
            const rows = (allReq.result || []).sort((a, b) => (a.ts || 0) - (b.ts || 0));
            for (let i = 0; i < extra && i < rows.length; i++) {
              store.delete(rows[i].id);
            }
          };
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {}
}

async function _idbLoadAllThumbs() {
  try {
    const db = await _openThumbDb();
    if (!db) return;
    const rows = await new Promise((resolve) => {
      const tx = db.transaction(MM_THUMB_IDB_STORE, 'readonly');
      const req = tx.objectStore(MM_THUMB_IDB_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
    if (!state.thumbCache) state.thumbCache = {};
    rows.forEach((rec) => {
      if (rec && rec.id && typeof rec.dataUrl === 'string' && rec.dataUrl) {
        if (!state.thumbCache[rec.id] || !String(state.thumbCache[rec.id]).startsWith('data:')) {
          state.thumbCache[rec.id] = rec.dataUrl;
          _broadcastDriveThumb(rec.id, rec.dataUrl);
        }
      }
    });
  } catch {}
}

function _ensureThumbLsHydrated() {
  if (!_thumbLsHydrated) {
    _thumbLsHydrated = true;
    try {
      const saved = JSON.parse(localStorage.getItem(MM_THUMB_LS_KEY) || '{}');
      if (saved && typeof saved === 'object') {
        if (!state.thumbCache) state.thumbCache = {};
        Object.keys(saved).forEach((k) => {
          if (!state.thumbCache[k] && typeof saved[k] === 'string') {
            state.thumbCache[k] = saved[k];
          }
        });
      }
    } catch {}
  }
  if (!_thumbIdbStarted) {
    _thumbIdbStarted = true;
    _idbLoadAllThumbs();
  }
}

function _persistDriveThumb(fileId, dataUrl) {
  if (!fileId || !dataUrl) return;
  if (String(dataUrl).startsWith('data:')) {
    _idbPutThumb(fileId, dataUrl);
  }
  if (dataUrl.length >= 48000) return;
  try {
    const saved = JSON.parse(localStorage.getItem(MM_THUMB_LS_KEY) || '{}') || {};
    delete saved[fileId];
    saved[fileId] = dataUrl;
    const keys = Object.keys(saved);
    while (keys.length > 30) {
      delete saved[keys.shift()];
    }
    localStorage.setItem(MM_THUMB_LS_KEY, JSON.stringify(saved));
  } catch {}
}

setTimeout(() => { try { _ensureThumbLsHydrated(); } catch {} }, 0);

function _shrinkThumbForCache(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    return Promise.resolve(dataUrl || '');
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 96;
        const w = img.naturalWidth || img.width || maxDim;
        const h = img.naturalHeight || img.height || maxDim;
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, cw, ch);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function _broadcastDriveThumb(fileId, srcUrl) {
  if (!fileId || !srcUrl) return;
  const sel = `img[data-drive-thumb="${typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(fileId) : fileId}"]`;
  document.querySelectorAll(sel).forEach((el) => {
    el.dataset.thumbLoaded = '1';
    if (el.getAttribute('src') !== srcUrl) el.src = srcUrl;
    el.style.display = '';
    if (el.nextElementSibling) el.nextElementSibling.style.display = 'none';
  });
}

window._onDriveThumbCdnOk = (fileId, img) => {
  if (!fileId || !img) return;
  _ensureThumbLsHydrated();
  const srcUrl = img.currentSrc || img.src || '';
  if (!srcUrl) return;
  if (!state.thumbCache) state.thumbCache = {};
  state.thumbCache[fileId] = srcUrl;
  _broadcastDriveThumb(fileId, srcUrl);
};

async function fetchDriveThumb(fileId) {
  if (!fileId || fileId === 'local' || !isOnlineMode()) return '';
  _ensureThumbLsHydrated();
  if (state.thumbCache[fileId]) return state.thumbCache[fileId];
  if (_thumbInFlight[fileId]) return _thumbInFlight[fileId];
  _thumbInFlight[fileId] = (async () => {
    try {
      const res = await apiCall('getFilePreview', { file_id: fileId });
      if (res && res.dataUrl) {
        const smallUrl = await _shrinkThumbForCache(res.dataUrl);
        state.thumbCache[fileId] = smallUrl;
        _persistDriveThumb(fileId, smallUrl);
        _broadcastDriveThumb(fileId, smallUrl);
        return smallUrl;
      }
    } catch {
      // Abaikan jika gagal mengambil pratinjau
    } finally {
      delete _thumbInFlight[fileId];
    }
    return '';
  })();
  return _thumbInFlight[fileId];
}

let _driveThumbObserver = null;
const _driveThumbQueue = [];
let _driveThumbActive = 0;

function _pumpDriveThumbQueue() {
  while (_driveThumbActive < 4 && _driveThumbQueue.length > 0) {
    const img = _driveThumbQueue.shift();
    if (!img || !img.isConnected) continue;
    if (img.dataset.thumbLoaded === '1') continue;
    const fileId = img.dataset.driveThumb;
    if (!fileId) continue;
    _driveThumbActive++;
    fetchDriveThumb(fileId).then((dataUrl) => {
      if (dataUrl && img.isConnected) {
        img.dataset.thumbLoaded = '1';
        img.src = dataUrl;
        img.style.display = '';
        if (img.nextElementSibling) img.nextElementSibling.style.display = 'none';
      }
    }).catch(() => {}).finally(() => {
      _driveThumbActive--;
      _pumpDriveThumbQueue();
    });
  }
}

window._queueDriveThumbFallback = (img) => {
  if (!img || img.dataset.thumbFallbackQueued === '1' || img.dataset.thumbLoaded === '1') return;
  img.dataset.thumbFallbackQueued = '1';
  _driveThumbQueue.push(img);
  _pumpDriveThumbQueue();
};

function hydrateDriveThumbs() {
  _ensureThumbLsHydrated();
  const imgs = document.querySelectorAll('img[data-drive-thumb]');
  if (!imgs.length) return;
  if (!_driveThumbObserver && typeof IntersectionObserver === 'function') {
    _driveThumbObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const img = entry.target;
        _driveThumbObserver.unobserve(img);
        if (img.dataset.thumbLoaded === '1') return;
        _driveThumbQueue.push(img);
      });
      _pumpDriveThumbQueue();
    }, { rootMargin: '120px' });
  }
  imgs.forEach((img) => {
    const fileId = img.dataset.driveThumb;
    if (!fileId || img.dataset.thumbLoaded === '1') return;
    const cached = state.thumbCache && state.thumbCache[fileId];
    if (cached) {
      img.dataset.thumbLoaded = '1';
      img.src = cached;
      img.style.display = '';
      if (img.nextElementSibling) img.nextElementSibling.style.display = 'none';
      return;
    }
    const curSrc = img.getAttribute('src') || '';
    if (curSrc.startsWith('https://drive.google.com/thumbnail') || curSrc.startsWith('data:')) {
      return;
    }
    if (img.dataset.thumbObserved === '1') return;
    img.dataset.thumbObserved = '1';
    if (_driveThumbObserver) {
      _driveThumbObserver.observe(img);
    } else {
      _driveThumbQueue.push(img);
    }
  });
  if (!_driveThumbObserver) _pumpDriveThumbQueue();
}

function renderDocuments() {
  const grid = $('documents-grid');
  const q = ($('doc-search').value || '').trim().toLowerCase();
  const type = $('doc-filter-type').value;

  const docs = state.documents.filter((d) => {
    if (state.selectedDate && toLocalDateKey(d.uploaded_at || d.created_at) !== state.selectedDate) return false;
    if (type !== 'all' && d.doc_type !== type) return false;
    if (q) {
      const hay = `${d.title} ${d.file_name} ${d.notes}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  grid.innerHTML = docs
    .map((d) => {
      const isImg = String(d.mime_type || '').startsWith('image/') || String(d.drive_url || '').startsWith('data:image/') || /\.(jpg|jpeg|png|webp|gif)$/i.test(String(d.file_name || ''));
      const urlMatch = String(d.drive_url || '').match(/\/d\/([a-zA-Z0-9_-]+)/);
      const fileId = (d.drive_file_id && d.drive_file_id !== 'local') ? d.drive_file_id : (urlMatch ? urlMatch[1] : '');
      const fallbackHtml = `<div class="muted" style="text-align:center;padding:12px"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom:4px;opacity:0.7"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg><div style="font-size:0.75rem;font-weight:700">${isImg ? 'Memuat foto...' : 'Dokumen PDF'}</div></div>`;
      let thumb = fallbackHtml;
      if (isImg && String(d.drive_url || '').startsWith('data:image/')) {
        thumb = `<img src="${escapeHtml(d.drive_url)}" alt="${escapeHtml(d.title)}" />`;
      } else if (isImg && fileId) {
        const cached = state.thumbCache[fileId];
        if (cached) {
          thumb = `<img src="${cached}" alt="${escapeHtml(d.title)}" />`;
        } else {
          const driveThumbUrl = `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w400`;
          thumb = `<img src="${driveThumbUrl}" data-drive-thumb="${escapeHtml(fileId)}" alt="${escapeHtml(d.title)}" onerror="this.style.display='none';this.nextElementSibling.style.display='block';" /><div style="display:none">${fallbackHtml}</div>`;
        }
      }
      return `
        <article class="doc-card">
          <button type="button" class="doc-edit-btn" data-edit-doc="${escapeHtml(d.id)}" aria-label="Edit Dokumen" title="Edit Dokumen">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
          </button>
          <div class="doc-thumb" data-preview-doc="${escapeHtml(d.id)}">
            ${thumb}
          </div>
          <div class="doc-body">
            <div><span class="badge ${d.doc_type === 'kwitansi' ? 'income' : 'transfer'}">${escapeHtml(d.doc_type || 'kwitansi')}</span></div>
            <strong>${escapeHtml(d.title)}</strong>
            <span class="muted" style="font-size:0.75rem">${formatDateTime(d.uploaded_at)}</span>
            ${d.notes ? `<p class="muted" style="font-size:0.78rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(d.notes)}</p>` : ''}
            <div class="doc-actions">
              <button type="button" class="btn-link" data-preview-doc="${escapeHtml(d.id)}">${escapeHtml(t('common.open'))}</button>
              <button type="button" class="btn-link text-rose" data-del-doc="${escapeHtml(d.id)}">${escapeHtml(t('common.delete'))}</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  hydrateDriveThumbs();
}

document.addEventListener('click', (e) => {
  const btn = e.target && e.target.closest ? e.target.closest('[data-preview-tx-doc]') : null;
  if (!btn) return;
  const txId = btn.getAttribute('data-preview-tx-doc');
  const tx = state.transactions.find((t) => String(t.id) === String(txId));
  if (!tx || !tx.receipt_url) return;
  if (typeof openPreviewModal === 'function') {
    openPreviewModal(tx.receipt_url, tx.receipt_name || tx.title, {
      drive_url: tx.receipt_url,
      title: tx.receipt_name || tx.title,
      file_name: tx.receipt_name || '',
    });
  }
});

// --- Modal & Form Handlers ---
function openModal(id) { $(id).classList.remove('hidden'); }
function closeModal(id) {
  $(id).classList.add('hidden');
  if (id === 'modal-tx') {
    stopTxCamera();
    if (typeof stopTxVoiceRecording_ === 'function') stopTxVoiceRecording_(true);
  }
}

let _txCameraStream = null;
let _txCameraFacing = 'environment';

async function startTxCamera() {
  const video = $('tx-camera-video');
  const statusEl = $('tx-camera-status');
  const captureBtn = $('btn-tx-camera-capture');
  if (!video) return;
  if (localStorage.getItem('mm_perm_camera') === 'disabled') {
    stopTxCamera();
    if (statusEl) {
      statusEl.textContent = 'Kamera dinonaktifkan di Pengaturan. Gunakan Galeri atau aktifkan kembali.';
      statusEl.classList.remove('hidden');
    }
    if (captureBtn) captureBtn.disabled = true;
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    if (statusEl) {
      statusEl.textContent = 'Kamera tidak didukung di browser ini. Gunakan tombol Galeri.';
      statusEl.classList.remove('hidden');
    }
    if (captureBtn) captureBtn.disabled = true;
    return;
  }
  stopTxCamera();
  if (statusEl) {
    statusEl.textContent = 'Membuka kamera...';
    statusEl.classList.remove('hidden');
  }
  try {
    _txCameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: _txCameraFacing }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    video.srcObject = _txCameraStream;
    video.classList.toggle('mirrored', _txCameraFacing === 'user');
    await video.play();
    localStorage.setItem('mm_perm_camera', 'granted');
    refreshPermissionsUi();
    if (statusEl) statusEl.classList.add('hidden');
    if (captureBtn) captureBtn.disabled = false;
  } catch (err) {
    localStorage.setItem('mm_perm_camera', 'denied');
    refreshPermissionsUi();
    if (statusEl) {
      statusEl.textContent = 'Izin kamera ditolak / tidak tersedia. Gunakan Galeri.';
      statusEl.classList.remove('hidden');
    }
    if (captureBtn) captureBtn.disabled = true;
  }
}

function stopTxCamera() {
  if (_txCameraStream) {
    _txCameraStream.getTracks().forEach((tr) => tr.stop());
    _txCameraStream = null;
  }
  const video = $('tx-camera-video');
  if (video) video.srcObject = null;
}

let _v3LastBgReloadTs = 0;

function syncV3LayoutBindings_() {
  const v3On = typeof isBeta300Active === 'function' && isBeta300Active();
  if (!v3On) return;
  const dashKas = $('dash-panel-kas');
  if (dashKas && !$('v3-dash-col-left') && typeof document.createElement === 'function') {
    const kpiGrid = dashKas.querySelector?.(':scope > .kpi-grid') || $('dash-panel-kas')?.querySelector?.('.kpi-grid');
    const tilesEl = $('v3-quick-tiles');
    const chartGrid = $('v3-dash-chart-grid');
    const recentPanel = $('recent-tx-body')?.closest?.('article.panel') || dashKas.lastElementChild;
    const incCard = kpiGrid?.querySelector?.('[data-kpi-detail="income"]');
    const expCard = kpiGrid?.querySelector?.('[data-kpi-detail="expense"]');
    if (kpiGrid && tilesEl && chartGrid && recentPanel) {
      const colL = document.createElement('div');
      colL.id = 'v3-dash-col-left';
      colL.className = 'v3-dash-col-left';
      const colR = document.createElement('div');
      colR.id = 'v3-dash-col-right';
      colR.className = 'v3-dash-col-right';
      dashKas.appendChild(colL);
      dashKas.appendChild(colR);
      colL.appendChild(kpiGrid);
      colL.appendChild(tilesEl);
      colL.appendChild(recentPanel);
      if (incCard && expCard) {
        const pairWrap = document.createElement('div');
        pairWrap.className = 'v3-kpi-pair-row';
        pairWrap.appendChild(incCard);
        pairWrap.appendChild(expCard);
        colR.appendChild(pairWrap);
      }
      colR.appendChild(chartGrid);
    }
  }
  const hostTx = $('v3-tx-extra-host');
  const subsPanel = $('doc-panel-subs');
  const archPanel = $('doc-panel-archive');
  if (hostTx && subsPanel && subsPanel.parentNode !== hostTx) hostTx.appendChild(subsPanel);
  if (hostTx && archPanel && archPanel.parentNode !== hostTx) hostTx.appendChild(archPanel);
}

function animateV3ViewTransition_(prevView, nextView) {
  if (!prevView || !nextView || prevView === nextView) return;
  if (typeof window === 'undefined' || window.innerWidth >= 900) return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const order = ['dashboard', 'transactions', 'wallets', 'reports', 'settings'];
  const prevIdx = order.indexOf(prevView);
  const nextIdx = order.indexOf(nextView);
  const dir = (prevIdx !== -1 && nextIdx !== -1 && nextIdx < prevIdx) ? -1 : 1;
  const nextEl = $(`view-${nextView}`);
  if (!nextEl || typeof nextEl.animate !== 'function') return;
  if (nextEl._v3SlideAnim) nextEl._v3SlideAnim.cancel();
  nextEl._v3SlideAnim = nextEl.animate([
    { transform: `translate3d(${dir * 14}px, 0, 0)`, opacity: 0.45 },
    { transform: 'translate3d(0, 0, 0)', opacity: 1 }
  ], {
    duration: 185,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    fill: 'none'
  });
}

const _viewLastSig = Object.create(null);
let _v3LayoutBound = false;

function _getViewDataSig(viewName) {
  const base = `${state._mutRev || 0}|${state.transactions.length}|${state.wallets.length}|${state.budgets.length}|${state.documents.length}|${state.hideBalance ? 1 : 0}|${state.hideTransactions ? 1 : 0}|${localStorage.getItem('mm_month_start_day') || '1'}`;
  if (viewName === 'dashboard') {
    return `${base}|m:${state.selectedMonth || ''}`;
  }
  if (viewName === 'transactions') {
    return `${base}|sub:${typeof activeTxSubtab !== 'undefined' ? activeTxSubtab : 'riwayat'}|df:${$('v3-tx-date-filter')?.value || ''}|ddf:${$('v3-doc-date-filter')?.value || ''}`;
  }
  return base;
}

function switchView(viewName) {
  if (!viewName || !$(`view-${viewName}`)) return;
  if (typeof isBeta600Active === 'function' && isBeta600Active() && viewName === 'documents') {
    switchView('transactions');
    if (typeof setTxSubtab === 'function') setTxSubtab('receipts');
    return;
  }
  const prevView = state.currentView;
  const v3On = typeof isBeta300Active === 'function' && isBeta300Active();
  const v6On = typeof isBeta600Active === 'function' && isBeta600Active();
  state.currentView = viewName;
  localStorage.setItem(ACTIVE_VIEW_KEY, viewName);
  if (typeof document !== 'undefined' && document.body) {
    document.body.classList.toggle('v3-on-dashboard', v3On && viewName === 'dashboard');
    if (v6On) {
      document.body.classList.toggle('v6-hide-period', viewName === 'wallets' || viewName === 'budgets' || viewName === 'settings');
    }
  }
  if (typeof syncV4ModeSwitcher_ === 'function') syncV4ModeSwitcher_();
  try {
    if (!isAdminRouteActive() && window.location.hash !== `#${viewName}`) {
      history.replaceState(null, '', `#${viewName}`);
    }
  } catch {}
  const inFamDash = typeof isBeta400Active === 'function' && isBeta400Active() && state.v4Mode === 'family' && viewName === 'dashboard';
  document.querySelectorAll('.nav-item, .bottom-nav-btn').forEach((btn) => {
    const isMoreBtn = btn.id === 'btn-mobile-more';
    const isMatch = isMoreBtn
      ? (!v3On && (viewName === 'budgets' || viewName === 'reports'))
      : (!inFamDash && (btn.dataset.view === viewName || (viewName === 'documents' && btn.classList.contains('bottom-nav-btn') && btn.dataset.view === 'transactions')));
    btn.classList.toggle('active', isMatch);
  });
  updateLiquidDockPill('.mobile-bottom-nav:not(.admin-bottom-nav)', !_isEnteringApp);
  const morePop = $('mobile-more-popover');
  if (morePop) morePop.classList.add('hidden');
  if ($('btn-mobile-more')) $('btn-mobile-more').setAttribute('aria-expanded', 'false');
  document.querySelectorAll('.view-section').forEach((sec) => {
    sec.classList.toggle('hidden', sec.id !== `view-${viewName}`);
  });
  if (v3On && !_isEnteringApp) {
    animateV3ViewTransition_(prevView, viewName);
  }
  const titleKey = `view.${viewName}.title`;
  const subKey = `view.${viewName}.sub`;
  $('page-title').textContent = typeof t === 'function' ? t(titleKey) : viewName;
  $('page-subtitle').textContent = typeof t === 'function' ? t(subKey) : '';
  $('sidebar').classList.remove('open');
  if (typeof closeAppTour === 'function') closeAppTour(false);
  _pendingTourKey = '';

  const sig = _getViewDataSig(viewName);
  const visitedBefore = Object.prototype.hasOwnProperty.call(_viewLastSig, viewName);
  const needsRender = _viewLastSig[viewName] !== sig;

  const runDeferredViewWork = () => {
    if (v3On) {
      if (!_v3LayoutBound) {
        syncV3LayoutBindings_();
        _v3LayoutBound = true;
      }
      if (needsRender) {
        if (viewName === 'dashboard') {
          state.selectedDate = '';
          state.selectedMonth = new Date().toISOString().slice(0, 7);
          if (typeof renderDashboard === 'function') renderDashboard();
          if (typeof renderCashflowChart === 'function') renderCashflowChart();
        } else if (viewName === 'transactions') {
          const todayStr = toLocalDateKey(new Date());
          const df = $('v3-tx-date-filter');
          const ddf = $('v3-doc-date-filter');
          if (df && !df.dataset.v3Inited) {
            df.value = todayStr;
            df.dataset.v3Inited = '1';
          }
          if (ddf && !ddf.dataset.v3Inited) {
            ddf.value = todayStr;
            ddf.dataset.v3Inited = '1';
          }
          if (typeof syncV3DateLabels_ === 'function') syncV3DateLabels_();
          const activeSub = activeTxSubtab || 'riwayat';
          state.selectedDate = activeSub === 'receipts' ? (ddf?.value || '') : (df?.value || '');
          if (typeof setTxSubtab === 'function') setTxSubtab(activeSub);
          if (typeof renderTransactions === 'function') renderTransactions();
        } else if (viewName === 'settings') {
          document.querySelector('#view-settings > .settings-grid')?.classList.remove('hidden');
          $('v3-settings-reports-host')?.classList.add('hidden');
        }
      }
      if (!_isEnteringApp && !isDemoPreview() && state.token && navigator.onLine) {
        const nowTs = Date.now();
        const cooldownMs = v6On ? 90000 : (isBeta400Active() ? 60000 : 8000);
        if (nowTs - _v3LastBgReloadTs > cooldownMs && typeof loadAllData === 'function') {
          _v3LastBgReloadTs = nowTs;
          loadAllData(false, true).catch(() => {});
        }
      }
    }
    if (needsRender) {
      if (viewName === 'settings') {
        refreshPermissionsUi();
        renderUserProfile();
      }
      if (viewName === 'reports') {
        renderReportsView();
        loadReportPrefs();
      }
      _viewLastSig[viewName] = _getViewDataSig(viewName);
    }
    if (viewName === 'wallets' && typeof syncIhsgCards_ === 'function') {
      syncIhsgCards_(true);
    }
    if (viewName !== 'wallets') {
      Object.keys(_aiPortfolioCache).forEach((k) => delete _aiPortfolioCache[k]);
      const aiOut = $('ai-portfolio-output');
      if (aiOut) {
        aiOut.classList.add('hidden');
        aiOut.innerHTML = '';
      }
    }
    if (v6On && typeof window.mmOnV6ViewChange === 'function') {
      window.mmOnV6ViewChange(viewName);
    }
  };
  if (needsRender) {
    if (!_isEnteringApp && visitedBefore) {
      setTimeout(runDeferredViewWork, 195);
    } else if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(runDeferredViewWork);
    } else {
      runDeferredViewWork();
    }
  } else if (v6On && typeof window.mmOnV6ViewChange === 'function') {
    window.mmOnV6ViewChange(viewName);
  }
  if (!_isEnteringApp && typeof triggerViewContextTour === 'function') {
    setTimeout(() => triggerViewContextTour(viewName), 350);
  }
}

function formatV3IndoDate_(dateStr) {
  if (!dateStr) return 'Semua Tanggal';
  const parts = String(dateStr).split('-');
  if (parts.length !== 3) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const y = parts[0];
  const mIdx = Math.max(0, Math.min(11, (parseInt(parts[1], 10) || 1) - 1));
  const d = parseInt(parts[2], 10) || 1;
  return `${d} ${months[mIdx]} ${y}`;
}

function syncV3DateLabels_() {
  const txInput = $('v3-tx-date-filter');
  const txLbl = $('v3-tx-date-label');
  if (txInput && txLbl) txLbl.textContent = formatV3IndoDate_(txInput.value);
  const docInput = $('v3-doc-date-filter');
  const docLbl = $('v3-doc-date-label');
  if (docInput && docLbl) docLbl.textContent = formatV3IndoDate_(docInput.value);
}

function syncV3TxModalDateLabel_() {
  const inp = $('tx-date');
  const lbl = $('v3-tx-modal-date-label');
  const todayTag = $('v3-tx-date-today-tag');
  if (!inp || !lbl) return;
  const val = inp.value || toLocalDateKey(new Date());
  const todayStr = toLocalDateKey(new Date());
  lbl.textContent = formatV3IndoDate_(val);
  if (todayTag) {
    todayTag.textContent = val === todayStr ? '(Hari Ini)' : '';
    todayTag.classList.toggle('hidden', val !== todayStr);
  }
}

function syncV3TxModalTimeLabel_() {
  const inp = $('tx-time');
  const lbl = $('v3-tx-modal-time-label');
  if (!inp || !lbl) return;
  const val = String(inp.value || '').trim();
  lbl.textContent = val || toLocalTimeKey(new Date()) || '00:00';
}

function syncV3TxTypeButtons_() {
  const sel = $('tx-type');
  const wrap = $('v3-tx-type-buttons');
  if (!sel || !wrap) return;
  const cur = sel.value || 'expense';
  wrap.querySelectorAll('[data-v3-tx-type]').forEach((b) => {
    b.classList.toggle('active', b.dataset.v3TxType === cur);
  });
}

function openTxModal(existing = null) {
  $('tx-form').reset();
  state.pendingTxFile = null;
  if (typeof stopTxVoiceRecording_ === 'function') stopTxVoiceRecording_(true);
  const voiceStatus = $('tx-voice-status');
  if (voiceStatus) {
    voiceStatus.classList.add('hidden');
    voiceStatus.textContent = '';
  }
  $('tx-id').value = existing ? existing.id : '';
  $('modal-tx-title').textContent = existing ? 'Edit Transaksi' : 'Catat Transaksi';
  const isExistingTalangan = Boolean(existing && existing.type === 'expense' && existing.category === 'Talangan');
  const betaModal = isBeta102Active() || (typeof isBeta300Active === 'function' && isBeta300Active());
  const canTalangan = getTierRank() >= 2;
  const typeSel = $('tx-type');
  if (typeSel) {
    let talOpt = typeSel.querySelector('option[value="talangan"]');
    if ((betaModal || !canTalangan) && talOpt) {
      talOpt.remove();
    } else if (!betaModal && canTalangan && !talOpt) {
      talOpt = document.createElement('option');
      talOpt.value = 'talangan';
      talOpt.textContent = 'Talangan / Piutang Teman';
      typeSel.appendChild(talOpt);
    }
  }
  $('tx-type').value = existing ? (isExistingTalangan && !betaModal && canTalangan ? 'talangan' : (isExistingTalangan ? 'expense' : existing.type)) : 'expense';
  if ($('tx-talangan-friend')) {
    $('tx-talangan-friend').value = existing ? extractTalanganFriend(existing) : '';
  }
  $('tx-date').value = existing ? toLocalDateKey(existing.date) : toLocalDateKey(new Date());
  syncV3TxModalDateLabel_();
  if ($('tx-time')) $('tx-time').value = existing ? (toLocalTimeKey(existing.date) || '00:00') : toLocalTimeKey(new Date());
  syncV3TxModalTimeLabel_();
  $('tx-title').value = existing ? existing.title : '';
  $('tx-amount').value = existing ? formatRupiahDigits(existing.amount) : '';
  $('tx-category').value = existing ? existing.category : 'Makan & Minum';
  $('tx-wallet').value = existing ? existing.wallet_id : (state.wallets[0]?.id || '');
  $('tx-target-wallet').value = existing ? (existing.target_wallet_id || '') : (state.wallets[1]?.id || state.wallets[0]?.id || '');
  $('tx-status').value = existing ? (existing.status || 'Lunas') : 'Lunas';
  $('tx-notes').value = existing ? (existing.notes || '') : '';
  setTxModalTab(betaModal && canTalangan && isExistingTalangan ? 'talangan' : 'transaksi');
  updatePaymentMethodsByWallet(existing ? (existing.payment_method || '') : '');
  [$('tx-type'), $('tx-category'), $('tx-wallet'), $('tx-target-wallet'), $('tx-status')].forEach(syncSearchSelect);
  const rank = getTierRank();
  const showScanCamera = rank >= 3 && !isDemoPreview() && !existing;
  const showVoiceBtn = rank >= 2 && !isDemoPreview() && !existing;
  $('btn-tx-scan-ai')?.classList.toggle('hidden', !showScanCamera);
  $('btn-tx-voice-ai')?.classList.toggle('hidden', !showVoiceBtn);
  const aiBar = $('tx-ai-bar');
  if (aiBar) {
    aiBar.classList.toggle('hidden', !(showScanCamera || showVoiceBtn));
  }
  renderTxPresets();

  const preview = $('tx-receipt-preview');
  if (existing && existing.receipt_url) {
    preview.classList.remove('hidden');
    preview.innerHTML = `<span>Bukti tersimpan:</span> <a href="${escapeHtml(existing.receipt_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(existing.receipt_name || 'Lihat Kwitansi')}</a>`;
  } else {
    preview.classList.add('hidden');
    preview.innerHTML = '';
  }
  openModal('modal-tx');
}

let activeTxModalTab = 'transaksi';

function setTxModalTab(tab = 'transaksi') {
  const betaOn = isBeta102Active() && getTierRank() >= 2;
  const nextTab = betaOn && tab === 'talangan' ? 'talangan' : 'transaksi';
  activeTxModalTab = nextTab;

  const tabsEl = $('tx-modal-subtabs');
  if (tabsEl) {
    tabsEl.hidden = !betaOn;
    tabsEl.classList.toggle('hidden', !betaOn);
    tabsEl.querySelectorAll('[data-tx-modal-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.txModalTab === nextTab);
    });
  }

  const isEditing = Boolean($('tx-id') && $('tx-id').value);
  const isTalanganMode = betaOn && nextTab === 'talangan';
  const typeWrap = $('tx-type-wrap');
  const catWrap = $('tx-category-wrap');
  const presetsBar = $('tx-presets-bar');
  const saveBtn = $('btn-save-tx');
  const typeEl = $('tx-type');
  const catEl = $('tx-category');
  const titleEl = $('tx-title');

  if (typeWrap) typeWrap.classList.toggle('hidden', isTalanganMode);
  if (catWrap) catWrap.classList.toggle('hidden', isTalanganMode);
  if (presetsBar && betaOn) presetsBar.classList.toggle('hidden', isTalanganMode);
  if (typeEl) typeEl.required = !isTalanganMode;
  if (catEl) catEl.required = !isTalanganMode;
  if (titleEl) titleEl.required = !isTalanganMode;

  if (isTalanganMode) {
    $('tx-target-wallet-wrap').classList.add('hidden');
    $('tx-status-wrap').classList.add('hidden');
    if ($('tx-talangan-friend-wrap')) $('tx-talangan-friend-wrap').classList.remove('hidden');
    if (catEl) {
      if (!catEl.querySelector('option[value="Talangan"]')) {
        const opt = document.createElement('option');
        opt.value = 'Talangan';
        opt.textContent = 'Talangan';
        catEl.appendChild(opt);
      }
      catEl.value = 'Talangan';
      syncSearchSelect(catEl);
    }
    if (!isEditing) {
      $('modal-tx-title').textContent = 'Catat Talangan';
      $('tx-status').value = 'Pending';
      syncSearchSelect($('tx-status'));
    }
    if (saveBtn) saveBtn.textContent = 'Simpan Talangan';
  } else {
    if (!isEditing && $('modal-tx-title')) $('modal-tx-title').textContent = 'Catat Transaksi';
    if (catEl) {
      Array.from(catEl.options).forEach((opt) => {
        if (String(opt.value || '').toLowerCase().includes('talang')) opt.remove();
      });
      if (!catEl.value || String(catEl.value).toLowerCase().includes('talang')) {
        catEl.value = catEl.options[0]?.value || 'Makan & Minum';
      }
      syncSearchSelect(catEl);
    }
    if (saveBtn) saveBtn.textContent = 'Simpan Transaksi';
    toggleTransferFields();
  }
}

function toggleTransferFields() {
  if (typeof syncV3TxTypeButtons_ === 'function') syncV3TxTypeButtons_();
  const val = $('tx-type').value;
  const isTransfer = val === 'transfer';
  const isTalangan = val === 'talangan';
  $('tx-target-wallet-wrap').classList.toggle('hidden', !isTransfer);
  $('tx-status-wrap').classList.toggle('hidden', isTransfer || isTalangan);
  if ($('tx-talangan-friend-wrap')) {
    $('tx-talangan-friend-wrap').classList.toggle('hidden', !isTalangan);
  }
  if (isTalangan) {
    $('tx-category').value = 'Talangan';
    syncSearchSelect($('tx-category'));
    if (!$('tx-id').value) {
      $('tx-status').value = 'Pending';
      syncSearchSelect($('tx-status'));
    }
  }
}

function openTalanganRepayModal(txId) {
  const tx = state.transactions.find((item) => item.id === txId);
  if (!tx) return;
  const totalAmt = Number(tx.amount || 0);
  const repaid = getTalanganRepaidAmount(tx);
  const remaining = Math.max(0, totalAmt - repaid);
  const friend = extractTalanganFriend(tx);

  $('repay-tx-id').value = tx.id;
  $('repay-summary').innerHTML = `
    <strong>${escapeHtml(friend ? `${friend} — ${tx.title}` : tx.title)}</strong><br/>
    Dompet asal: ${escapeHtml(getWalletName(tx.wallet_id))} • Sisa piutang: <strong class="text-rose">${formatMoney(remaining)}</strong>
  `;
  populateWalletSelects();
  if ($('repay-wallet')) {
    $('repay-wallet').value = tx.wallet_id || (state.wallets[0]?.id || '');
    syncSearchSelect($('repay-wallet'));
  }
  $('repay-amount').value = formatRupiahDigits(remaining);
  $('repay-date').value = toLocalDateKey(new Date());
  openModal('modal-talangan-repay');
}

async function openPreviewModal(url, title, docObj = null) {
  $('preview-title').textContent = (docObj && docObj.title) || title || 'Pratinjau Dokumen';
  $('preview-external-link').href = url || (docObj && docObj.drive_url) || '#';
  const body = $('preview-body');
  const detailsEl = $('preview-details');

  if (docObj) {
    const linkedTx = docObj.transaction_id ? state.transactions.find((t) => t.id === docObj.transaction_id) : null;
    detailsEl.classList.remove('hidden');
    detailsEl.innerHTML = `
      <div><strong>Jenis:</strong> ${escapeHtml(docObj.doc_type === 'kwitansi' ? 'Bukti Kwitansi' : 'Dokumentasi Keuangan')}</div>
      <div><strong>Judul:</strong> ${escapeHtml(docObj.title || '-')}</div>
      <div><strong>Nama File:</strong> ${escapeHtml(docObj.file_name || '-')}</div>
      <div><strong>Tanggal Upload:</strong> ${formatDateTime(docObj.uploaded_at)}</div>
      ${linkedTx ? `<div><strong>Transaksi:</strong> ${escapeHtml(linkedTx.title)} (${formatMoney(linkedTx.amount)})</div>` : ''}
      ${docObj.notes ? `<div><strong>Catatan:</strong> ${escapeHtml(docObj.notes)}</div>` : ''}
    `;
  } else {
    detailsEl.classList.add('hidden');
    detailsEl.innerHTML = '';
  }

  const targetUrl = url || (docObj && docObj.drive_url) || '';
  if (String(targetUrl).startsWith('data:image/')) {
    body.innerHTML = `<img src="${escapeHtml(targetUrl)}" alt="${escapeHtml(title)}" />`;
  } else if (String(targetUrl).includes('drive.google.com')) {
    const match = String(targetUrl).match(/\/d\/([a-zA-Z0-9_-]+)/);
    const fid = (docObj && docObj.drive_file_id && docObj.drive_file_id !== 'local') ? docObj.drive_file_id : (match ? match[1] : '');
    if (fid) {
      const cached = state.thumbCache[fid];
      if (cached) {
        body.innerHTML = `<img src="${cached}" alt="${escapeHtml(title)}" />`;
      } else {
        body.innerHTML = '<p class="muted">Memuat pratinjau...</p>';
        openModal('modal-preview');
        const dataUrl = await fetchDriveThumb(fid);
        if (dataUrl && dataUrl.startsWith('data:image/')) {
          body.innerHTML = `<img src="${dataUrl}" alt="${escapeHtml(title)}" />`;
        } else {
          body.innerHTML = `<iframe src="https://drive.google.com/file/d/${encodeURIComponent(fid)}/preview" style="width:100%;height:380px;border:none;border-radius:8px;"></iframe>`;
        }
        return;
      }
    } else {
      body.innerHTML = '<p class="muted">Klik tombol di bawah untuk membuka file di Cloud Storage.</p>';
    }
  } else {
    body.innerHTML = '<p class="muted">Klik tombol di bawah untuk membuka dokumen.</p>';
  }
  openModal('modal-preview');
}

function buildTxExportRows(rows) {
  return rows.map((r) => ({
    Tanggal: formatTxExportDate(r.date),
    Tipe: r.type === 'income' ? 'Pemasukan' : r.type === 'expense' ? 'Pengeluaran' : 'Transfer',
    Keterangan: r.title || '',
    Kategori: r.category || '-',
    'Bank / Dompet': getWalletName(r.wallet_id),
    'Cara Bayar': r.payment_method || '-',
    Nominal: Number(r.amount || 0),
    Status: r.status || 'Lunas',
    'Link Kwitansi': r.receipt_url || '',
    Catatan: r.notes || '',
  }));
}

function exportTransactionsExcel() {
  const rows = getFilteredTransactions();
  if (!rows.length) return showToast('Tidak ada data transaksi untuk diunduh.', 'error');
  if (typeof XLSX === 'undefined') return showToast('Library Excel belum termuat.', 'error');
  const ws = XLSX.utils.json_to_sheet(buildTxExportRows(rows));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Transaksi');
  XLSX.writeFile(wb, `ManageMyMoney_Transaksi_${state.selectedMonth}.xlsx`);
  showToast('File Excel berhasil diunduh.', 'success');
}

function backupAllExcel() {
  if (typeof XLSX === 'undefined') return showToast('Library Excel belum termuat.', 'error');
  const wb = XLSX.utils.book_new();
  const txRows = buildTxExportRows(state.transactions);
  const walletBalances = computeWalletBalances();
  const walletRows = state.wallets.map((w) => ({
    'Bank / Provider': w.bank_name || w.type,
    'Nama Dompet': w.name,
    'Saldo Awal': Number(w.initial_balance || 0),
    'Saldo Saat Ini': Number(walletBalances[w.id] ?? 0),
    'No Rekening': w.account_number || '',
    Catatan: w.notes || '',
  }));
  const budgetRows = state.budgets.map((b) => ({
    Bulan: b.month || '',
    Kategori: b.category || '',
    'Batas Anggaran': Number(b.limit_amount || 0),
    Catatan: b.notes || '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(txRows.length ? txRows : [{ Info: 'Belum ada transaksi' }]), 'Transaksi');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(walletRows.length ? walletRows : [{ Info: 'Belum ada dompet' }]), 'Dompet');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(budgetRows.length ? budgetRows : [{ Info: 'Belum ada anggaran' }]), 'Anggaran');
  XLSX.writeFile(wb, `ManageMyMoney_Backup_${new Date().toISOString().slice(0, 10)}.xlsx`);
  showToast('Backup Excel lengkap berhasil diunduh.', 'success');
}

function addPdfWatermark(doc, text = 'E-Management Money') {
  if (!doc || !doc.internal) return;
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    if (typeof doc.saveGraphicsState === 'function') doc.saveGraphicsState();
    if (typeof doc.GState === 'function' && typeof doc.setGState === 'function') {
      doc.setGState(new doc.GState({ opacity: 0.1 }));
    }
    doc.setFontSize(34);
    doc.setTextColor(120, 130, 145);
    doc.text(text, pageW / 2, pageH / 2, { align: 'center', angle: 35 });
    if (typeof doc.restoreGraphicsState === 'function') doc.restoreGraphicsState();
  }
}

function exportTransactionsPdf(allData = false) {
  const rows = allData ? state.transactions : getFilteredTransactions();
  if (!rows.length) return showToast('Tidak ada data transaksi untuk diunduh.', 'error');
  if (!window.jspdf || !window.jspdf.jsPDF) return showToast('Library PDF belum termuat.', 'error');

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setFontSize(14);
  doc.text(`E-Management Money — Laporan Keuangan (${allData ? 'Semua Data' : state.selectedMonth})`, 14, 15);
  doc.setFontSize(10);
  doc.text(`Akun: ${state.user?.name || '-'} (${state.user?.email || '-'})`, 14, 22);

  const body = rows.map((r) => [
    formatTxExportDate(r.date),
    r.type === 'income' ? 'Pemasukan' : r.type === 'expense' ? 'Pengeluaran' : 'Transfer',
    r.title || '',
    r.category || '-',
    `${getWalletName(r.wallet_id)}${r.payment_method ? ` (${r.payment_method})` : ''}`,
    formatMoney(r.amount),
    r.status || 'Lunas',
  ]);

  doc.autoTable({
    startY: 28,
    head: [['Tanggal', 'Tipe', 'Keterangan', 'Kategori', 'Bank / Cara Bayar', 'Nominal', 'Status']],
    body,
    styles: { fontSize: 8.5 },
    headStyles: { fillColor: [16, 185, 129] },
  });

  addPdfWatermark(doc);
  doc.save(`ManageMyMoney_Laporan_${allData ? 'Full' : state.selectedMonth}.pdf`);
  showToast('Laporan PDF berhasil diunduh.', 'success');
}

// --- Static Loading Modal & Single-Click Submit Guard ---
let _loadingHideTimer = null;
const MM_DEFAULT_LOADER_SVG = '<svg viewBox="0 0 64 64" width="32" height="32" aria-hidden="true"><path d="M16 18 C8 18 4 22 4 28 L4 36 C4 30 8 26 16 26 Z" fill="#FDBA74"/><path d="M4 28 C4 36 10 40 20 40 L25 40 L25 48 L18 48 C8 48 4 42 4 36 Z" fill="#FFFFFF"/><circle cx="12" cy="37" r="4.5" fill="#EA580C"/><text x="12" y="39.2" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="6.5" fill="#FFFFFF">$</text><text x="27" y="45" font-family="system-ui,sans-serif" font-weight="900" font-size="22" letter-spacing="-0.8" fill="#FFFFFF">ash</text></svg>';
const MM_TX_MODE_SVGS = {
  income: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12m0 0-5-5m5 5 5-5"/><path d="M5 20h14"/></svg>',
  expense: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V8m0 0-5 5m5-5 5 5"/><path d="M5 4h14"/></svg>',
  transfer: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l4 4-4 4"/><path d="M3 7h18"/><path d="M7 21l-4-4 4-4"/><path d="M21 17H3"/></svg>',
};

function showLoading(title = 'Memproses...', message = 'Mohon tunggu sebentar, jangan tutup halaman ini.', mode = '') {
  if (_loadingHideTimer) {
    clearTimeout(_loadingHideTimer);
    _loadingHideTimer = null;
  }
  const modal = $('modal-loading');
  const center = modal?.querySelector('.v3-loader-center');
  if (mode && MM_TX_MODE_SVGS[mode]) {
    modal.dataset.txMode = mode;
    if (center) center.innerHTML = MM_TX_MODE_SVGS[mode];
  } else {
    delete modal.dataset.txMode;
    if (center && (center.dataset.v6Cash || (typeof isBeta600Active === 'function' && isBeta600Active()))) {
      center.innerHTML = MM_DEFAULT_LOADER_SVG;
    }
  }
  $('loading-title').textContent = typeof window.mmT === 'function' ? window.mmT(title) : title;
  $('loading-message').textContent = typeof window.mmT === 'function' ? window.mmT(message) : message;
  modal.classList.remove('is-closing', 'hidden');
}

function hideLoading() {
  const modal = $('modal-loading');
  if (!modal || modal.classList.contains('hidden')) return;
  if (_loadingHideTimer) clearTimeout(_loadingHideTimer);
  modal.classList.add('is-closing');
  _loadingHideTimer = setTimeout(() => {
    modal.classList.add('hidden');
    modal.classList.remove('is-closing');
    delete modal.dataset.txMode;
    const center = modal.querySelector('.v3-loader-center');
    if (center && (center.dataset.v6Cash || (typeof isBeta600Active === 'function' && isBeta600Active()))) {
      center.innerHTML = MM_DEFAULT_LOADER_SVG;
    }
    _loadingHideTimer = null;
  }, 220);
  if (!_isEnteringApp && typeof flushPendingContextTour === 'function') {
    setTimeout(() => {
      if (_pendingTourKey) flushPendingContextTour();
      else if (state.currentView) triggerViewContextTour(state.currentView);
    }, 350);
  }
}

async function withSubmitLock(btn, loadingText, fn, loadingOpts) {
  if (btn && (btn.dataset.busy === '1' || btn.disabled)) return;
  const origHtml = btn ? btn.innerHTML : '';
  const origText = btn ? btn.textContent : '';
  const hasChildren = btn && btn.children && btn.children.length > 0;
  if (btn) {
    btn.dataset.busy = '1';
    btn.disabled = true;
    if (loadingText) btn.textContent = loadingText;
  }
  const t0 = Date.now();
  const minMs = loadingOpts && Number(loadingOpts.minDurationMs) > 0 ? Number(loadingOpts.minDurationMs) : 0;
  showLoading(loadingText || 'Memproses...', loadingOpts?.message, loadingOpts?.mode || '');
  try {
    return await fn();
  } finally {
    if (minMs > 0) {
      const rem = minMs - (Date.now() - t0);
      if (rem > 0) await new Promise((r) => setTimeout(r, rem));
    }
    hideLoading();
    if (btn) {
      delete btn.dataset.busy;
      btn.disabled = false;
      if (hasChildren) btn.innerHTML = origHtml;
      else btn.textContent = origText;
    }
  }
}

// --- Event Listeners ---
function bindEvents() {
  // Auth Tabs
  document.querySelectorAll('.auth-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.auth-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const isLogin = tab.dataset.authTab === 'login';
      $('login-form').classList.toggle('hidden', !isLogin);
      $('register-form').classList.toggle('hidden', isLogin);
    });
  });

  const openForceResetModal = (email, msg) => {
    $('forgot-step-1').reset();
    $('forgot-step-2').reset();
    $('forgot-step-1').classList.remove('hidden');
    $('forgot-step-2').classList.add('hidden');
    if (email) $('forgot-email').value = email;
    openModal('modal-forgot-pw');
    showToast(msg.replace(/^FORCE_RESET:\s*/i, ''), 'error', { sticky: true, title: 'Wajib Reset Password' });
  };

  $('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('login-email').value.trim();
    const emailKey = email.toLowerCase();
    const localFails = (() => {
      try { return JSON.parse(localStorage.getItem('mm_login_fails_v1') || '{}'); } catch { return {}; }
    })();
    if (Number(localFails[emailKey] || 0) >= 3) {
      openForceResetModal(email, 'Anda telah salah memasukkan password 3 kali. Demi keamanan, silakan reset password melalui email.');
      return;
    }
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Masuk...', async () => {
      try {
        const data = await apiCall('login', {
          email,
          password: $('login-password').value,
        });
        if (localFails[emailKey]) {
          delete localFails[emailKey];
          localStorage.setItem('mm_login_fails_v1', JSON.stringify(localFails));
        }
        setSession(data.token, data.user);
        showToast('Berhasil masuk!', 'success');
        await enterApp();
      } catch (err) {
        const msg = String(err.message || '');
        if (msg.startsWith('ACCOUNT_FROZEN:')) {
          openFrozenRedeemModal(email, $('login-password').value, msg);
          return;
        }
        if (msg.startsWith('ACCOUNT_PURGED:')) {
          showToast(msg.replace(/^ACCOUNT_PURGED:\s*/i, ''), 'error');
          return;
        }
        if (msg.startsWith('FORCE_RESET:')) {
          localFails[emailKey] = 3;
          localStorage.setItem('mm_login_fails_v1', JSON.stringify(localFails));
          openForceResetModal(email, msg);
          return;
        }
        if (/salah/i.test(msg)) {
          localFails[emailKey] = Number(localFails[emailKey] || 0) + 1;
          localStorage.setItem('mm_login_fails_v1', JSON.stringify(localFails));
          if (localFails[emailKey] >= 3) {
            openForceResetModal(email, 'Anda telah salah memasukkan password 3 kali. Demi keamanan, wajib reset password melalui email.');
            return;
          }
        }
        showToast(msg, 'error');
      }
    });
  });

  $('btn-forgot-pw')?.addEventListener('click', () => {
    $('forgot-step-1').reset();
    $('forgot-step-2').reset();
    $('forgot-step-1').classList.remove('hidden');
    $('forgot-step-2').classList.add('hidden');
    if ($('login-email').value.trim()) $('forgot-email').value = $('login-email').value.trim();
    openModal('modal-forgot-pw');
  });

  $('btn-forgot-back')?.addEventListener('click', () => {
    $('forgot-step-1').classList.remove('hidden');
    $('forgot-step-2').classList.add('hidden');
  });

  $('forgot-step-1')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('forgot-email').value.trim();
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Mengirim...', async () => {
      try {
        const res = await apiCall('requestPasswordReset', { email });
        $('forgot-step-1').classList.add('hidden');
        $('forgot-step-2').classList.remove('hidden');
        showToast(res.demoOtp ? `Mode Demo: gunakan OTP ${res.demoOtp}` : `Kode OTP 6 digit telah dikirim ke ${email}.`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  $('forgot-step-2')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('forgot-email').value.trim();
    const otp = $('forgot-otp').value.trim();
    const new_password = $('forgot-new-pw').value;
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Menyimpan...', async () => {
      try {
        await apiCall('confirmPasswordReset', { email, otp, new_password });
        try {
          const lf = JSON.parse(localStorage.getItem('mm_login_fails_v1') || '{}');
          delete lf[email.toLowerCase()];
          localStorage.setItem('mm_login_fails_v1', JSON.stringify(lf));
        } catch {}
        closeModal('modal-forgot-pw');
        $('login-email').value = email;
        showToast('Password berhasil direset! Silakan masuk dengan password baru.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  let regMode = 'trial';
  let regOtpSent = false;
  const syncRegModeUi = () => {
    const isTrial = regMode === 'trial';
    $('reg-license-wrap')?.classList.toggle('hidden', isTrial);
    if ($('reg-license')) $('reg-license').required = !isTrial;
    $('reg-referral-wrap')?.classList.toggle('hidden', isTrial);
    $('reg-otp-wrap')?.classList.toggle('hidden', !isTrial || !regOtpSent);
    if ($('reg-otp')) $('reg-otp').required = isTrial && regOtpSent;
    const btn = $('btn-reg-submit');
    if (btn) {
      btn.textContent = isTrial
        ? (regOtpSent ? 'Verifikasi OTP & Mulai Trial 7 Hari' : 'Kirim OTP & Mulai Trial 7 Hari')
        : 'Buat Akun Baru';
    }
  };
  document.querySelectorAll('[data-reg-mode]').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('[data-reg-mode]').forEach((b) => b.classList.remove('active'));
      tab.classList.add('active');
      regMode = tab.dataset.regMode === 'license' ? 'license' : 'trial';
      regOtpSent = false;
      if ($('reg-otp')) $('reg-otp').value = '';
      syncRegModeUi();
    });
  });
  $('btn-resend-reg-otp')?.addEventListener('click', async () => {
    const name = $('reg-name').value.trim();
    const email = $('reg-email').value.trim();
    const password = $('reg-password').value;
    if (!name || !email || password.length < 6) {
      showToast('Lengkapi nama, email, dan password minimal 6 karakter.', 'error');
      return;
    }
    try {
      await apiCall('requestRegisterOtp', { name, email, password });
      showToast('Kode OTP baru dikirim ke email Anda.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
  syncRegModeUi();

  $('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('btn-reg-submit') || e.target.querySelector('button[type="submit"]');
    const name = $('reg-name').value.trim();
    const email = $('reg-email').value.trim();
    const password = $('reg-password').value;

    if (regMode === 'trial' && !regOtpSent) {
      await withSubmitLock(btn, 'Mengirim OTP...', async () => {
        try {
          await apiCall('requestRegisterOtp', { name, email, password });
          regOtpSent = true;
          syncRegModeUi();
          $('reg-otp')?.focus();
          showToast('Kode OTP dikirim ke email Anda (berlaku 15 menit).', 'success');
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
      return;
    }

    await withSubmitLock(btn, 'Mendaftar...', async () => {
      try {
        const data = await apiCall('register', {
          name,
          email,
          currency: $('reg-currency').value,
          password,
          license_code: regMode === 'license' ? $('reg-license').value.trim().toUpperCase() : '',
          otp: regMode === 'trial' ? ($('reg-otp')?.value.trim() || '') : '',
          referral_code: regMode === 'license' ? ($('reg-referral')?.value || localStorage.getItem('mm_pending_referral_code') || '').trim().toUpperCase() : '',
        });
        try { localStorage.removeItem('mm_pending_referral_code'); } catch {}
        setSession(data.token, data.user);
        showToast(regMode === 'trial' ? 'Free Trial 7 Hari Paket Medium aktif!' : 'Akun berhasil dibuat!', 'success');
        await enterApp();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  if ($('btn-open-api-config')) {
    $('btn-open-api-config').addEventListener('click', () => {
      $('auth-api-url').value = localStorage.getItem(STORAGE_KEYS.apiUrl) || '';
      $('auth-owner-key').value = localStorage.getItem(OWNER_KEY_STORAGE) || '';
      openModal('modal-api');
    });
  }

  $('auth-api-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const customUrl = $('auth-api-url').value.trim();
    const ownerKey = $('auth-owner-key').value.trim();
    if (ownerKey) localStorage.setItem(OWNER_KEY_STORAGE, ownerKey);
    else localStorage.removeItem(OWNER_KEY_STORAGE);

    if (customUrl) {
      localStorage.setItem(STORAGE_KEYS.apiUrl, customUrl);
      state.apiUrl = customUrl;
    } else {
      localStorage.removeItem(STORAGE_KEYS.apiUrl);
      state.apiUrl = resolveAuthorizedApiUrl();
    }
    updateModeIndicators();
    closeModal('modal-api');
    showToast('Konfigurasi API disimpan.', 'success');
  });

  // Navigation (Sidebar + Mobile Bottom Nav)
  document.querySelectorAll('.nav-item, .bottom-nav-btn[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.view) switchView(btn.dataset.view);
    });
  });
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', toggleTheme);
  });
  document.querySelectorAll('[data-jump-view]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.jumpView));
  });
  $('btn-open-sidebar').addEventListener('click', () => $('sidebar').classList.add('open'));
  $('btn-close-sidebar').addEventListener('click', () => $('sidebar').classList.remove('open'));
  $('btn-logout').addEventListener('click', logout);

  // Date Filter
  $('global-month-filter').value = state.selectedDate;
  const onGlobalDateChange = (e) => {
    const val = String(e.target.value || '').trim();
    state.selectedDate = val;
    if (val) state.selectedMonth = val.slice(0, 7);
    renderAll();
  };
  $('global-month-filter').addEventListener('change', onGlobalDateChange);
  $('global-month-filter').addEventListener('input', onGlobalDateChange);

  const stepGlobalDate = (deltaDays) => {
    const base = state.selectedDate || new Date().toISOString().slice(0, 10);
    const [y, m, d] = base.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
    const next = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    state.selectedDate = next;
    state.selectedMonth = next.slice(0, 7);
    $('global-month-filter').value = next;
    renderAll();
  };
  $('btn-date-prev')?.addEventListener('click', () => stepGlobalDate(-1));
  $('btn-date-next')?.addEventListener('click', () => stepGlobalDate(1));

  // Modal Close
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });

  // Transaction & Sync Actions
  $('btn-sync-data').addEventListener('click', async () => {
    if (isBeta102Active() && !navigator.onLine) {
      updateOfflineUiIndicators();
      showToast('Anda sedang offline. Perubahan akan disinkronkan saat koneksi kembali.', 'info');
      return;
    }
    if (isBeta102Active() && getOfflineSyncQueue().length > 0) {
      await flushOfflineSyncQueue();
    }
    const btn = $('btn-sync-data');
    if (btn.dataset.busy === '1') return;
    btn.dataset.busy = '1';
    btn.disabled = true;
    const icon = btn.querySelector('svg');
    if (icon) icon.classList.add('loading-spinner');
    showLoading('Sinkronisasi', 'Memuat ulang halaman dan menyinkronkan data...');
    setTimeout(async () => {
      try {
        if (swReg && typeof swReg.update === 'function') await swReg.update().catch(() => {});
        if (!pendingAppUpdate && 'caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
      } catch {}
      window.location.reload();
    }, 350);
  });
  $('btn-toggle-balance').addEventListener('click', () => {
    if (document.documentElement.classList.contains('beta-600-active') && typeof window.mmToggleBalanceV6 === 'function') {
      window.mmToggleBalanceV6();
      return;
    }
    openHideAmountPopup();
  });

  $('btn-quick-tx').addEventListener('click', () => openTxModal());
  $('btn-mobile-fab-tx')?.addEventListener('click', () => openTxModal());
  $('btn-add-tx').addEventListener('click', () => openTxModal());
  $('tx-type').addEventListener('change', toggleTransferFields);
  $('tx-wallet').addEventListener('change', () => updatePaymentMethodsByWallet());
  ['tx-search', 'tx-filter-type', 'tx-filter-wallet', 'tx-filter-status'].forEach((id) => {
    $(id).addEventListener('input', renderTransactions);
    $(id).addEventListener('change', renderTransactions);
  });
  $('btn-export-excel').addEventListener('click', exportTransactionsExcel);
  $('btn-export-pdf').addEventListener('click', () => exportTransactionsPdf(false));
  $('btn-backup-excel').addEventListener('click', backupAllExcel);
  $('btn-backup-pdf').addEventListener('click', () => exportTransactionsPdf(true));

  $('btn-tx-camera').addEventListener('click', () => $('tx-receipt-camera').click());
  $('btn-tx-upload').addEventListener('click', () => $('tx-receipt-file').click());

  const handleTxFileSelect = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    state.pendingTxFile = f;
    const preview = $('tx-receipt-preview');
    preview.classList.remove('hidden');
    if (f.type && f.type.startsWith('image/')) {
      const url = URL.createObjectURL(f);
      preview.innerHTML = `<img src="${url}" alt="Preview" style="width:44px;height:44px;object-fit:cover;border-radius:8px" /><span>${escapeHtml(f.name)}</span>`;
      compressImageForVision(f).catch(() => {});
    } else {
      preview.innerHTML = `<span>File terpilih: ${escapeHtml(f.name)}</span>`;
    }
    if (window.__mmAutoScanReceipt) {
      window.__mmAutoScanReceipt = false;
      if (f.type && f.type.startsWith('image/')) {
        setTimeout(() => $('btn-tx-scan-ai')?.click(), 60);
      }
    }
  };
  $('tx-receipt-camera').addEventListener('change', handleTxFileSelect);
  $('tx-receipt-file').addEventListener('change', handleTxFileSelect);

  $('tx-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('btn-save-tx');
    const preRawType = $('tx-type').value;
    const preIsTalangan = isBeta102Active() ? activeTxModalTab === 'talangan' : preRawType === 'talangan';
    let txLoadMode = 'expense';
    let txLoadTitle = 'Mencatat Pengeluaran...';
    let txLoadMsg = 'Memperbarui saldo dan catatan transaksi.';
    if (!preIsTalangan && preRawType === 'income') {
      txLoadMode = 'income';
      txLoadTitle = 'Mencatat Pemasukan...';
      txLoadMsg = 'Menambahkan saldo ke dompet Anda.';
    } else if (!preIsTalangan && preRawType === 'transfer') {
      txLoadMode = 'transfer';
      txLoadTitle = 'Memproses Transfer...';
      txLoadMsg = 'Memindahkan saldo antar dompet.';
    }
    await withSubmitLock(btn, txLoadTitle, async () => {
      try {
        const existingId = $('tx-id').value;
        const existing = state.transactions.find((t) => t.id === existingId);
        let receiptUrl = existing ? (existing.receipt_url || '') : '';
        let receiptName = existing ? (existing.receipt_name || '') : '';
        let receiptUploadedAt = existing ? (existing.receipt_uploaded_at || '') : '';

        const selectedFile = state.pendingTxFile || ($('tx-receipt-file').files && $('tx-receipt-file').files[0]);
        const useAsyncReceiptUpload = Boolean(selectedFile && isBeta400Active() && !isDemoPreview());
        if (selectedFile && isOnlineMode() && !String(state.user?.drive_folder_id || '').trim()) {
          throw new Error('Isi ID / Link Folder Google Drive di Pengaturan -> Profil Akun sebelum mengunggah foto bukti.');
        }

        const txDateVal = $('tx-date').value;
        const txTimeVal = $('tx-time')?.value || '00:00';
        const txParsedDt = txDateVal ? new Date(`${txDateVal}T${txTimeVal}:00`) : null;
        const txDateIso = txParsedDt && !Number.isNaN(txParsedDt.getTime()) ? txParsedDt.toISOString() : txDateVal;

        const rawType = $('tx-type').value;
        const isTalangan = isBeta102Active() ? activeTxModalTab === 'talangan' : rawType === 'talangan';
        const friendName = ($('tx-talangan-friend')?.value || '').trim();
        let txNotes = $('tx-notes').value.trim();
        if (isTalangan && friendName && !/\[Teman:/i.test(txNotes)) {
          txNotes = `[Teman: ${friendName}]${txNotes ? ` ${txNotes}` : ''}`;
        }
        const txTitleInput = $('tx-title').value.trim();
        if (!txTitleInput && !(isTalangan && friendName)) {
          throw new Error(isTalangan ? 'Isi Nama Teman atau Keterangan.' : 'Keterangan / Judul wajib diisi.');
        }

        const amtVal = parseRupiah($('tx-amount').value);
        const walletId = $('tx-wallet').value;
        const walletObj = state.wallets.find((w) => w.id === walletId);
        const isOutgoing = isTalangan || rawType === 'expense' || rawType === 'transfer';
        if (isOutgoing) {
          const balances = computeWalletBalances();
          let existingRefund = 0;
          if (existingId) {
            const prevTx = state.transactions.find((t) => t.id === existingId);
            if (prevTx && prevTx.wallet_id === walletId && (prevTx.type === 'expense' || prevTx.type === 'transfer')) {
              existingRefund = Number(prevTx.amount || 0);
            }
          }
          const available = Number(balances[walletId] || 0) + existingRefund;
          if (amtVal > available) {
            throw new Error(`Saldo dompet tidak mencukupi (Sisa saldo: ${formatMoney(available)}).`);
          }
        }
        const safePaymentMethod = isCashWallet(walletObj)
          ? 'Tunai'
          : (['tunai', 'cash'].includes(String($('tx-payment-method').value || '').trim().toLowerCase())
            ? (PAYMENT_METHODS_BANK[0] || 'Transfer')
            : $('tx-payment-method').value);

        const item = {
          id: existingId || undefined,
          type: isTalangan ? 'expense' : rawType,
          date: txDateIso,
          title: txTitleInput || (isTalangan && friendName ? `Talangan: ${friendName}` : ''),
          amount: amtVal,
          category: isTalangan ? 'Talangan' : $('tx-category').value.trim(),
          wallet_id: walletId,
          target_wallet_id: rawType === 'transfer' ? $('tx-target-wallet').value : '',
          payment_method: safePaymentMethod,
          status: rawType === 'transfer' ? 'Lunas' : (isTalangan && !existingId ? 'Pending' : $('tx-status').value),
          notes: txNotes,
          receipt_url: receiptUrl,
          receipt_name: receiptName,
          receipt_uploaded_at: receiptUploadedAt,
        };
        if (typeof isBeta600Active === 'function' && isBeta600Active() && !existingId && typeof window.mmCheckV6DuplicateTx === 'function') {
          const okToSave = await window.mmCheckV6DuplicateTx(item);
          if (!okToSave) return;
        }
        if (isBeta400Active() && !isDemoPreview()) {
          const prevTxs = state.transactions.slice();
          const txId = existingId || makeV4ClientId_('tra');
          const prepared = useAsyncReceiptUpload ? await prepareUploadFile(selectedFile) : null;
          if (prepared) {
            item.receipt_name = prepared.filename || selectedFile.name;
          }
          const nowIso = new Date().toISOString();
          const existingItem = existingId ? state.transactions.find((t) => t.id === existingId) : null;
          const optItem = { ...item, id: txId, user_id: state.user?.id || '', created_at: existingItem?.created_at || nowIso, updated_at: nowIso };
          const idx = state.transactions.findIndex((t) => t.id === txId);
          if (idx !== -1) state.transactions[idx] = optItem;
          else state.transactions.push(optItem);
          closeModal('modal-tx');
          renderAll();
          persistV4Snapshot_();
          sendTxPhoneNotification(optItem, { kind: isTalangan ? 'talangan' : rawType, isEdit: Boolean(existingId) });
          if (typeof window.mmShowDynamicIslandNotif !== 'function') showToast('Transaksi berhasil disimpan.', 'success');
          if (typeof isBeta600Active === 'function' && isBeta600Active() && rawType === 'expense' && !isTalangan && typeof window.mmCheckV6DailySpendAlert === 'function') {
            window.mmCheckV6DailySpendAlert(optItem);
          }
          enqueueV4Sync_(async () => {
            const finalItem = { ...item, id: txId };
            if (prepared) {
              const uploadRes = await apiCall('uploadDocument', {
                ...prepared,
                doc_type: 'kwitansi',
                title: `Kwitansi: ${finalItem.title}`,
                transaction_id: txId,
                notes: finalItem.notes,
              });
              finalItem.receipt_url = uploadRes.url;
              finalItem.receipt_name = prepared.filename;
              finalItem.receipt_uploaded_at = uploadRes.uploaded_at;
              if (uploadRes.document) state.documents.push(uploadRes.document);
              if (prepared.mimeType && prepared.mimeType.startsWith('image/') && prepared.base64 && uploadRes.url) {
                const upMatch = String(uploadRes.url).match(/\/d\/([a-zA-Z0-9_-]+)/);
                if (upMatch && upMatch[1]) {
                  const fid = upMatch[1];
                  _shrinkThumbForCache(`data:${prepared.mimeType};base64,${prepared.base64}`).then((smallUrl) => {
                    if (smallUrl) {
                      if (!state.thumbCache) state.thumbCache = {};
                      state.thumbCache[fid] = smallUrl;
                      _persistDriveThumb(fid, smallUrl);
                      _broadcastDriveThumb(fid, smallUrl);
                    }
                  }).catch(() => {});
                }
              }
            }
            const res = await apiCall('upsertItem', { module: 'transactions', item: finalItem, _isNew: !existingId });
            if (res?.item) {
              const curIdx = state.transactions.findIndex((t) => t.id === txId);
              if (curIdx !== -1) state.transactions[curIdx] = res.item;
              persistV4Snapshot_();
              if (prepared && typeof renderAll === 'function') renderAll();
            }
          }, () => { state.transactions = prevTxs; });
          return;
        }
        if (selectedFile) {
          btn.textContent = 'Mengupload Kwitansi...';
          const prepared = await prepareUploadFile(selectedFile);
          const uploadRes = await apiCall('uploadDocument', {
            ...prepared,
            doc_type: 'kwitansi',
            title: `Kwitansi: ${item.title}`,
            transaction_id: existingId || '',
            notes: item.notes,
          });
          item.receipt_url = uploadRes.url;
          item.receipt_name = prepared.filename;
          item.receipt_uploaded_at = uploadRes.uploaded_at;
          if (uploadRes.document) state.documents.push(uploadRes.document);
          if (prepared && prepared.mimeType && prepared.mimeType.startsWith('image/') && prepared.base64 && uploadRes.url) {
            const upMatch = String(uploadRes.url).match(/\/d\/([a-zA-Z0-9_-]+)/);
            if (upMatch && upMatch[1]) {
              const fid = upMatch[1];
              _shrinkThumbForCache(`data:${prepared.mimeType};base64,${prepared.base64}`).then((smallUrl) => {
                if (smallUrl) {
                  if (!state.thumbCache) state.thumbCache = {};
                  state.thumbCache[fid] = smallUrl;
                  _persistDriveThumb(fid, smallUrl);
                  _broadcastDriveThumb(fid, smallUrl);
                }
              }).catch(() => {});
            }
          }
        }
        const res = await apiCall('upsertItem', { module: 'transactions', item });
        const idx = state.transactions.findIndex((t) => t.id === res.item.id);
        if (idx !== -1) state.transactions[idx] = res.item;
        else state.transactions.push(res.item);

        closeModal('modal-tx');
        renderAll();
        sendTxPhoneNotification(res.item, { kind: isTalangan ? 'talangan' : rawType, isEdit: Boolean(existingId) });
        if (typeof window.mmShowDynamicIslandNotif !== 'function') showToast('Transaksi berhasil disimpan.', 'success');
        if (typeof isBeta600Active === 'function' && isBeta600Active() && rawType === 'expense' && !isTalangan && typeof window.mmCheckV6DailySpendAlert === 'function') {
          window.mmCheckV6DailySpendAlert(res.item);
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    }, { message: txLoadMsg, mode: txLoadMode, minDurationMs: 580 });
  });

  if ($('talangan-repay-form')) {
    $('talangan-repay-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isDemoPreview()) {
        showToast('Mode Demo Readonly: Daftar paket untuk menyimpan atau mengubah data.', 'info');
        return;
      }
      const btn = $('talangan-repay-form').querySelector('button[type="submit"]');
      await withSubmitLock(btn, 'Menyimpan...', async () => {
        try {
          const origId = $('repay-tx-id').value;
          const orig = state.transactions.find((t) => t.id === origId);
          if (!orig) throw new Error('Data talangan tidak ditemukan.');
          const repayAmt = parseRupiah($('repay-amount').value);
          if (!repayAmt || repayAmt <= 0) throw new Error('Nominal harus lebih dari 0.');
          const walletId = $('repay-wallet').value;
          const dateVal = $('repay-date').value || toLocalDateKey(new Date());
          const friend = extractTalanganFriend(orig);

          const repayWalletObj = state.wallets.find((w) => w.id === walletId);
          const origMethodLower = String(orig.payment_method || '').trim().toLowerCase();
          const repayPaymentMethod = isCashWallet(repayWalletObj)
            ? 'Tunai'
            : (['tunai', 'cash'].includes(origMethodLower) ? (PAYMENT_METHODS_BANK[0] || 'Transfer') : (orig.payment_method || PAYMENT_METHODS_BANK[0] || 'Transfer'));

          const repayItem = {
            type: 'income',
            date: new Date(`${dateVal}T${toLocalTimeKey(new Date()) || '00:00'}:00`).toISOString(),
            title: `Pengembalian: ${orig.title}`,
            amount: repayAmt,
            category: 'Pengembalian Talangan',
            wallet_id: walletId,
            target_wallet_id: '',
            payment_method: repayPaymentMethod,
            status: 'Lunas',
            notes: `[Ref:${orig.id}]${friend ? ` Dari ${friend}` : ''}`,
          };
          const prevPaid = getTalanganRepaidAmount(orig);
          const totalPaid = prevPaid + repayAmt;
          const isFullyPaid = totalPaid >= Number(orig.amount || 0);
          const cleanedNotes = String(orig.notes || '').replace(/\s*\[Terbayar:\s*[0-9]+\]/gi, '').trim();
          const updatedOrig = {
            ...orig,
            status: isFullyPaid ? 'Lunas' : 'Cicilan',
            notes: isFullyPaid ? cleanedNotes : `${cleanedNotes ? `${cleanedNotes} ` : ''}[Terbayar: ${totalPaid}]`,
          };
          if (isBeta400Active() && !isDemoPreview()) {
            const prevTxs = state.transactions.slice();
            const repayId = makeV4ClientId_('tra');
            const nowIso = new Date().toISOString();
            const optRepay = { ...repayItem, id: repayId, user_id: state.user?.id || '', created_at: nowIso, updated_at: nowIso };
            state.transactions.push(optRepay);
            const idx = state.transactions.findIndex((t) => t.id === orig.id);
            if (idx !== -1) state.transactions[idx] = { ...updatedOrig, updated_at: nowIso };
            closeModal('modal-talangan-repay');
            renderAll();
            persistV4Snapshot_();
            showToast(isFullyPaid ? 'Talangan ditandai Lunas & saldo dompet bertambah.' : 'Cicilan pengembalian dicatat & saldo dompet bertambah.', 'success');
            enqueueV4Sync_(async () => {
              const resIn = await apiCall('upsertItem', { module: 'transactions', item: { ...repayItem, id: repayId }, _isNew: true });
              const resOrig = await apiCall('upsertItem', { module: 'transactions', item: updatedOrig });
              if (resIn?.item) {
                const ri = state.transactions.findIndex((t) => t.id === repayId);
                if (ri !== -1) state.transactions[ri] = resIn.item;
              }
              if (resOrig?.item) {
                const oi = state.transactions.findIndex((t) => t.id === orig.id);
                if (oi !== -1) state.transactions[oi] = resOrig.item;
              }
              persistV4Snapshot_();
            }, () => { state.transactions = prevTxs; });
            return;
          }
          const resIn = await apiCall('upsertItem', { module: 'transactions', item: repayItem });
          state.transactions.push(resIn.item);

          const resOrig = await apiCall('upsertItem', { module: 'transactions', item: updatedOrig });
          const idx = state.transactions.findIndex((t) => t.id === orig.id);
          if (idx !== -1) state.transactions[idx] = resOrig.item;

          closeModal('modal-talangan-repay');
          renderAll();
          showToast(isFullyPaid ? 'Talangan ditandai Lunas & saldo dompet bertambah.' : 'Cicilan pengembalian dicatat & saldo dompet bertambah.', 'success');
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  }

  // Wallet Actions
  $('wallet-bank').addEventListener('change', () => {
    const bank = $('wallet-bank').value;
    $('wallet-type').value = bank === 'CASH' ? 'cash' : 'bank';
    syncSearchSelect($('wallet-type'));
    if (!$('wallet-id').value && !$('wallet-name').value.trim()) {
      $('wallet-name').value = bank === 'CASH' ? 'Kas Tunai' : bank;
    }
  });

  $('btn-add-wallet').addEventListener('click', () => {
    const maxW = getMaxWallets();
    if (state.wallets.length >= maxW) {
      showToast(`Batas maksimal dompet untuk ${TIER_LIMITS[getUserTier()].label} (${maxW} dompet) telah tercapai. Upgrade paket di Pengaturan.`, 'error');
      return;
    }
    $('wallet-form').reset();
    $('wallet-id').value = '';
    $('wallet-bank').value = 'BCA';
    $('wallet-type').value = 'bank';
    $('wallet-initial').value = '0';
    [$('wallet-bank'), $('wallet-type')].forEach(syncSearchSelect);
    $('modal-wallet-title').textContent = 'Tambah Dompet';
    openModal('modal-wallet');
  });

  $('wallet-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Menyimpan...', async () => {
      try {
        const item = {
          id: $('wallet-id').value || undefined,
          bank_name: $('wallet-bank').value,
          name: $('wallet-name').value.trim(),
          type: $('wallet-type').value,
          initial_balance: parseRupiah($('wallet-initial').value),
          account_number: $('wallet-number').value.trim(),
          notes: $('wallet-notes').value.trim(),
        };
        if (isBeta400Active() && !isDemoPreview()) {
          const prevWallets = state.wallets.slice();
          const isNew = !item.id;
          const wId = item.id || makeV4ClientId_('wal');
          const nowIso = new Date().toISOString();
          const optW = { ...item, id: wId, user_id: state.user?.id || '', created_at: nowIso, updated_at: nowIso };
          const idx = state.wallets.findIndex((w) => w.id === wId);
          if (idx !== -1) state.wallets[idx] = { ...state.wallets[idx], ...item, updated_at: nowIso };
          else state.wallets.push(optW);
          closeModal('modal-wallet');
          renderAll();
          persistV4Snapshot_();
          showToast('Dompet disimpan.', 'success');
          enqueueV4Sync_(async () => {
            const res = await apiCall('upsertItem', { module: 'wallets', item: { ...item, id: wId }, _isNew: isNew });
            if (res?.item) {
              const ci = state.wallets.findIndex((w) => w.id === wId);
              if (ci !== -1) state.wallets[ci] = res.item;
              persistV4Snapshot_();
            }
          }, () => { state.wallets = prevWallets; });
          return;
        }
        const res = await apiCall('upsertItem', { module: 'wallets', item });
        const idx = state.wallets.findIndex((w) => w.id === res.item.id);
        if (idx !== -1) state.wallets[idx] = res.item;
        else state.wallets.push(res.item);
        closeModal('modal-wallet');
        renderAll();
        showToast('Dompet disimpan.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  // Budget Actions
  $('btn-add-budget').addEventListener('click', () => {
    $('budget-form').reset();
    $('budget-id').value = '';
    $('budget-start').value = `${state.selectedMonth}-01`;
    $('budget-end').value = new Date(Number(state.selectedMonth.slice(0, 4)), Number(state.selectedMonth.slice(5, 7)), 0).toISOString().slice(0, 10);
    $('budget-category').value = 'Makan & Minum';
    syncSearchSelect($('budget-category'));
    $('modal-budget-title').textContent = 'Atur Anggaran';
    openModal('modal-budget');
  });

  $('budget-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const startDate = $('budget-start').value;
    const endDate = $('budget-end').value;
    if (startDate && endDate && endDate < startDate) {
      showToast('Tanggal Akhir tidak boleh lebih awal dari Tanggal Mulai.', 'error');
      return;
    }
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Menyimpan...', async () => {
      try {
        const item = {
          id: $('budget-id').value || undefined,
          category: $('budget-category').value.trim(),
          month: String(startDate || state.selectedMonth).slice(0, 7),
          start_date: startDate,
          end_date: endDate,
          limit_amount: parseRupiah($('budget-limit').value),
          notes: $('budget-notes').value.trim(),
        };
        if (isBeta400Active() && !isDemoPreview()) {
          const prevBudgets = state.budgets.slice();
          const isNew = !item.id;
          const bId = item.id || makeV4ClientId_('bud');
          const nowIso = new Date().toISOString();
          const optB = { ...item, id: bId, user_id: state.user?.id || '', created_at: nowIso, updated_at: nowIso };
          const idx = state.budgets.findIndex((b) => b.id === bId);
          if (idx !== -1) state.budgets[idx] = { ...state.budgets[idx], ...item, updated_at: nowIso };
          else state.budgets.push(optB);
          closeModal('modal-budget');
          renderBudgets();
          persistV4Snapshot_();
          showToast('Anggaran disimpan.', 'success');
          enqueueV4Sync_(async () => {
            const res = await apiCall('upsertItem', { module: 'budgets', item: { ...item, id: bId }, _isNew: isNew });
            if (res?.item) {
              const ci = state.budgets.findIndex((b) => b.id === bId);
              if (ci !== -1) state.budgets[ci] = res.item;
              persistV4Snapshot_();
            }
          }, () => { state.budgets = prevBudgets; }, { onRollbackRender: renderBudgets });
          return;
        }
        const res = await apiCall('upsertItem', { module: 'budgets', item });
        const idx = state.budgets.findIndex((b) => b.id === res.item.id);
        if (idx !== -1) state.budgets[idx] = res.item;
        else state.budgets.push(res.item);
        closeModal('modal-budget');
        renderBudgets();
        showToast('Anggaran disimpan.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  // Dashboard & Budget Subtabs
  document.querySelectorAll('[data-dash-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.dashTab;
      localStorage.setItem('mm_dash_tab', target);
      document.querySelectorAll('[data-dash-tab]').forEach((b) => b.classList.toggle('active', b === btn));
      $('dash-panel-kas').classList.toggle('hidden', target !== 'kas');
      $('dash-panel-saham').classList.toggle('hidden', target !== 'saham');
    });
  });

  document.querySelectorAll('[data-budget-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.budgetTab;
      localStorage.setItem('mm_budget_tab', target);
      document.querySelectorAll('[data-budget-tab]').forEach((b) => b.classList.toggle('active', b === btn));
      $('budget-panel-limit').classList.toggle('hidden', target !== 'limit');
      $('budget-panel-goals').classList.toggle('hidden', target !== 'goals');
    });
  });

  // Saving Goals Actions
  $('btn-add-goal').addEventListener('click', () => {
    $('goal-form').reset();
    $('goal-id').value = '';
    $('goal-current').value = '0';
    const nextMonth = new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10);
    $('goal-date').value = nextMonth;
    syncSearchSelect($('goal-wallet'));
    $('modal-goal-title').textContent = 'Tambah Target Tabungan';
    openModal('modal-goal');
  });

  $('goal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Menyimpan...', async () => {
      try {
        const item = {
          id: $('goal-id').value || undefined,
          title: $('goal-title').value.trim(),
          target_amount: parseRupiah($('goal-target').value),
          current_amount: parseRupiah($('goal-current').value),
          target_date: $('goal-date').value,
          wallet_id: $('goal-wallet').value,
          notes: $('goal-notes').value.trim(),
        };
        if (isBeta400Active() && !isDemoPreview()) {
          const prevGoals = state.goals.slice();
          const isNew = !item.id;
          const gId = item.id || makeV4ClientId_('goa');
          const nowIso = new Date().toISOString();
          const optG = { ...item, id: gId, user_id: state.user?.id || '', created_at: nowIso, updated_at: nowIso };
          const idx = state.goals.findIndex((g) => g.id === gId);
          if (idx !== -1) state.goals[idx] = { ...state.goals[idx], ...item, updated_at: nowIso };
          else state.goals.push(optG);
          closeModal('modal-goal');
          renderGoals();
          persistV4Snapshot_();
          showToast('Target tabungan disimpan.', 'success');
          enqueueV4Sync_(async () => {
            const res = await apiCall('upsertItem', { module: 'goals', item: { ...item, id: gId }, _isNew: isNew });
            if (res?.item) {
              const ci = state.goals.findIndex((g) => g.id === gId);
              if (ci !== -1) state.goals[ci] = res.item;
              persistV4Snapshot_();
            }
          }, () => { state.goals = prevGoals; }, { onRollbackRender: renderGoals });
          return;
        }
        const res = await apiCall('upsertItem', { module: 'goals', item });
        const idx = state.goals.findIndex((g) => g.id === res.item.id);
        if (idx !== -1) state.goals[idx] = res.item;
        else state.goals.push(res.item);
        closeModal('modal-goal');
        renderGoals();
        showToast('Target tabungan disimpan.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  $('goal-deposit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Menyimpan...', async () => {
      try {
        const goal = state.goals.find((g) => g.id === $('deposit-goal-id').value);
        if (!goal) throw new Error('Target tabungan tidak ditemukan.');
        const added = parseRupiah($('deposit-amount').value);
        if (added <= 0) throw new Error('Nominal setoran harus lebih dari 0.');
        const item = { ...goal, current_amount: Number(goal.current_amount || 0) + added };
        if (isBeta400Active() && !isDemoPreview()) {
          const prevGoals = state.goals.slice();
          const idx = state.goals.findIndex((g) => g.id === item.id);
          if (idx !== -1) state.goals[idx] = item;
          closeModal('modal-goal-deposit');
          renderGoals();
          persistV4Snapshot_();
          showToast(`Setoran ${formatMoney(added)} berhasil ditambahkan.`, 'success');
          enqueueV4Sync_(async () => {
            const res = await apiCall('upsertItem', { module: 'goals', item });
            if (res?.item) {
              const ci = state.goals.findIndex((g) => g.id === item.id);
              if (ci !== -1) state.goals[ci] = res.item;
              persistV4Snapshot_();
            }
          }, () => { state.goals = prevGoals; }, { onRollbackRender: renderGoals });
          return;
        }
        const res = await apiCall('upsertItem', { module: 'goals', item });
        const idx = state.goals.findIndex((g) => g.id === res.item.id);
        if (idx !== -1) state.goals[idx] = res.item;
        closeModal('modal-goal-deposit');
        renderGoals();
        showToast(`Setoran ${formatMoney(added)} berhasil ditambahkan.`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  // IDX / Global / Crypto Market Actions
  $('watch-market')?.addEventListener('change', () => {
    populateMarketSuggestions($('watch-market').value, $('watch-symbol-input'));
  });
  $('stock-search')?.addEventListener('input', renderStocks);
  $('btn-refresh-watch')?.addEventListener('click', () => {
    const syms = state.assets.filter((a) => a.kind === 'watchlist').map((a) => a.symbol);
    refreshAssetQuotes(syms, $('btn-refresh-watch'));
  });
  $('watch-add-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const market = $('watch-market')?.value || 'idx';
    const symbol = normalizeAssetSymbol($('watch-symbol-input')?.value, market);
    if (!symbol) return;
    if (state.assets.some((a) => a.kind === 'watchlist' && a.symbol === symbol)) {
      showToast(`${symbol} sudah ada di daftar pantauan.`, 'info');
      return;
    }
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Menambah...', async () => {
      try {
        const meta = findBuiltInAssetMeta(symbol);
        const res = await apiCall('upsertItem', {
          module: 'assets',
          item: { kind: 'watchlist', market: meta?.market || market, symbol, name: meta?.name || symbol, qty: 0, buy_price: 0, notes: '' },
        });
        state.assets.push(res.item);
        $('watch-symbol-input').value = '';
        syncSearchSelect($('watch-symbol-input'));
        await refreshAssetQuotes([symbol]);
        showToast(`${symbol} ditambahkan ke pantauan.`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  $('btn-add-asset')?.addEventListener('click', () => openAssetModal(null));
  $('btn-refresh-assets')?.addEventListener('click', () => {
    const syms = state.assets.filter((a) => (a.kind || 'holding') === 'holding').map((a) => a.symbol);
    refreshAssetQuotes(syms, $('btn-refresh-assets'));
  });
  $('asset-filter-market')?.addEventListener('change', renderPortfolioPanel);
  $('asset-market')?.addEventListener('change', () => {
    populateMarketSuggestions($('asset-market').value, $('asset-symbol'));
    updateAssetModalLabelsAndPreview();
  });
  $('asset-symbol')?.addEventListener('change', () => {
    const market = $('asset-market').value || 'idx';
    const raw = $('asset-symbol').value;
    if (!raw) return;
    const sym = normalizeAssetSymbol(raw, market);
    const meta = findBuiltInAssetMeta(sym);
    ensureSelectOption($('asset-symbol'), sym, meta ? `${sym.replace('.JK', '').replace('-USD', '')} — ${meta.name}` : sym);
    if (meta && !$('asset-name').value.trim()) $('asset-name').value = meta.name;
  });
  ['asset-qty', 'asset-buy-price', 'asset-buy-mode'].forEach((id) => {
    $(id)?.addEventListener('input', updateAssetModalLabelsAndPreview);
    $(id)?.addEventListener('change', updateAssetModalLabelsAndPreview);
  });
  $('asset-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Menyimpan...', async () => {
      try {
        const id = $('asset-id').value;
        const market = $('asset-market').value || 'idx';
        const symbol = normalizeAssetSymbol($('asset-symbol').value, market);
        const meta = findBuiltInAssetMeta(symbol);
        const qtyVal = Number($('asset-qty').value || 0);
        const rawBuyVal = Number($('asset-buy-price').value || 0);
        const isTotalUsd = market !== 'idx' && $('asset-buy-mode')?.value === 'total';
        const perUnitBuy = isTotalUsd && qtyVal > 0 ? (rawBuyVal / qtyVal) : rawBuyVal;
        const item = {
          id: id || undefined,
          kind: 'holding',
          market,
          symbol,
          name: $('asset-name').value.trim() || meta?.name || symbol,
          qty: qtyVal,
          buy_price: perUnitBuy,
          notes: $('asset-notes').value.trim(),
        };
        if (isBeta400Active() && !isDemoPreview()) {
          const prevAssets = state.assets.slice();
          const isNew = !id;
          const aId = id || makeV4ClientId_('ass');
          const nowIso = new Date().toISOString();
          const optA = { ...item, id: aId, user_id: state.user?.id || '', created_at: nowIso, updated_at: nowIso };
          const idx = state.assets.findIndex((a) => a.id === aId);
          if (idx !== -1) state.assets[idx] = { ...state.assets[idx], ...item, updated_at: nowIso };
          else state.assets.push(optA);
          closeModal('modal-asset');
          renderPortfolioPanel();
          persistV4Snapshot_();
          showToast('Aset berhasil disimpan.', 'success');
          if (!state.assetQuotes[symbol]) refreshAssetQuotes([symbol]).catch(() => {});
          enqueueV4Sync_(async () => {
            const res = await apiCall('upsertItem', { module: 'assets', item: { ...item, id: aId }, _isNew: isNew });
            if (res?.item) {
              const ci = state.assets.findIndex((a) => a.id === aId);
              if (ci !== -1) state.assets[ci] = res.item;
              persistV4Snapshot_();
            }
          }, () => { state.assets = prevAssets; }, { onRollbackRender: renderPortfolioPanel });
          return;
        }
        const res = await apiCall('upsertItem', { module: 'assets', item });
        const idx = state.assets.findIndex((a) => a.id === res.item.id);
        if (idx !== -1) state.assets[idx] = res.item;
        else state.assets.push(res.item);
        closeModal('modal-asset');
        renderPortfolioPanel();
        if (!state.assetQuotes[symbol]) await refreshAssetQuotes([symbol]);
        showToast('Aset berhasil disimpan.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  document.addEventListener('click', async (e) => {
    const kpiCard = e.target.closest('[data-kpi-detail]');
    if (kpiCard) {
      openKpiDetailModal(kpiCard.dataset.kpiDetail);
      return;
    }
    const editAsset = e.target.closest('[data-edit-asset]');
    if (editAsset) {
      const a = state.assets.find((x) => x.id === editAsset.dataset.editAsset);
      if (a) openAssetModal(a);
      return;
    }
    const buyWatch = e.target.closest('[data-buy-watch]');
    if (buyWatch) {
      const w = state.assets.find((x) => x.id === buyWatch.dataset.buyWatch);
      if (w) {
        const q = state.assetQuotes[w.symbol];
        openAssetModal({ market: w.market, symbol: w.symbol, name: w.name, buy_price: q?.price || '' });
      }
      return;
    }
    const delAsset = e.target.closest('[data-del-asset]');
    if (delAsset) {
      const id = delAsset.dataset.delAsset;
      if (!(await confirmAction('Hapus Aset?', 'Item ini akan dihapus dari daftar Anda.'))) return;
      if (isBeta400Active() && !isDemoPreview()) {
        const prevAssets = state.assets.slice();
        state.assets = state.assets.filter((x) => x.id !== id);
        renderPortfolioPanel();
        renderStocks();
        persistV4Snapshot_();
        showToast('Aset dihapus.', 'success');
        enqueueV4Sync_(() => apiCall('deleteItem', { module: 'assets', id }), () => { state.assets = prevAssets; }, { onRollbackRender: () => { renderPortfolioPanel(); renderStocks(); } });
        return;
      }
      try {
        await apiCall('deleteItem', { module: 'assets', id });
        state.assets = state.assets.filter((x) => x.id !== id);
        renderPortfolioPanel();
        renderStocks();
        showToast('Aset dihapus.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  });

  // Document & Langganan Actions
  document.querySelectorAll('[data-doc-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.docTab;
      localStorage.setItem('mm_doc_tab', target);
      document.querySelectorAll('[data-doc-tab]').forEach((b) => b.classList.toggle('active', b === btn));
      $('doc-panel-archive').classList.toggle('hidden', target !== 'archive');
      $('doc-panel-subs').classList.toggle('hidden', target !== 'subs');
    });
  });

  document.querySelectorAll('[data-goals-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.goalsTab;
      localStorage.setItem('mm_goals_tab', target);
      document.querySelectorAll('[data-goals-tab]').forEach((b) => b.classList.toggle('active', b === btn));
      $('goals-panel-pribadi').classList.toggle('hidden', target !== 'pribadi');
      $('goals-panel-bersama').classList.toggle('hidden', target !== 'bersama');
    });
  });

  document.querySelectorAll('[data-wallets-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.walletsTab;
      localStorage.setItem('mm_wallets_tab', target);
      document.querySelectorAll('[data-wallets-tab]').forEach((b) => b.classList.toggle('active', b === btn));
      $('wallets-panel-list').classList.toggle('hidden', target !== 'list');
      $('wallets-panel-portfolio').classList.toggle('hidden', target !== 'portfolio');
      $('dash-panel-saham')?.classList.toggle('hidden', target !== 'market');
      if ((target === 'portfolio' || target === 'market') && typeof syncIhsgCards_ === 'function') {
        syncIhsgCards_(true);
      }
    });
  });

  $('btn-add-sub')?.addEventListener('click', () => {
    $('sub-form').reset();
    $('sub-kind').value = 'sub';
    $('modal-sub-title').textContent = 'Buat Langganan Bersama';
    openModal('modal-sub');
  });
  $('btn-join-sub')?.addEventListener('click', () => {
    $('sub-join-form').reset();
    $('sub-join-kind').value = 'sub';
    $('modal-sub-join-title').textContent = 'Gabung Langganan (Kode 6 Digit)';
    openModal('modal-sub-join');
  });
  $('btn-add-goal-shared')?.addEventListener('click', () => {
    $('sub-form').reset();
    $('sub-kind').value = 'goal';
    $('modal-sub-title').textContent = 'Buat Tabungan Target Bersama';
    openModal('modal-sub');
  });
  $('btn-join-goal-shared')?.addEventListener('click', () => {
    $('sub-join-form').reset();
    $('sub-join-kind').value = 'goal';
    $('modal-sub-join-title').textContent = 'Gabung Tabungan Bersama (Kode 6 Digit)';
    openModal('modal-sub-join');
  });
  $('btn-sub-camera')?.addEventListener('click', () => $('sub-file-camera').click());
  $('btn-sub-upload')?.addEventListener('click', () => $('sub-file').click());
  const handleSubFileSelect = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    state.pendingSubFile = f;
    const prev = $('sub-file-preview');
    prev.classList.remove('hidden');
    prev.innerHTML = `<span>File terpilih: ${escapeHtml(f.name)}</span>`;
  };
  $('sub-file-camera')?.addEventListener('change', handleSubFileSelect);
  $('sub-file')?.addEventListener('change', handleSubFileSelect);

  $('sub-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const kind = $('sub-kind')?.value || 'sub';
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Menyimpan...', async () => {
      try {
        const res = await apiCall('createSubscription', {
          kind,
          title: $('sub-title').value.trim(),
          target_amount: parseRupiah($('sub-target').value),
          due_date: $('sub-due').value,
          notes: $('sub-notes').value.trim(),
        });
        if (res.subscription) {
          if (kind === 'goal') state.sharedGoals.unshift(res.subscription);
          else state.subscriptions.unshift(res.subscription);
        }
        closeModal('modal-sub');
        renderCollabList(kind);
        showToast(kind === 'goal' ? 'Tabungan bersama dibuat.' : 'Langganan bersama dibuat.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  $('sub-join-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const kind = $('sub-join-kind')?.value || 'sub';
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Menggabungkan...', async () => {
      try {
        await apiCall('joinSubscription', { kind, code: $('sub-join-code').value.trim().toUpperCase() });
        closeModal('modal-sub-join');
        await loadAllData();
        showToast(kind === 'goal' ? 'Berhasil bergabung ke tabungan bersama!' : 'Berhasil bergabung ke langganan bersama!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  $('sub-pay-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const kind = $('sub-pay-kind')?.value || 'sub';
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Mengirim...', async () => {
      try {
        let upload = {};
        if (state.pendingSubFile) {
          upload = await prepareUploadFile(state.pendingSubFile);
        }
        const res = await apiCall('paySubscription', {
          kind,
          subscription_id: $('sub-pay-id').value,
          amount: parseRupiah($('sub-pay-amount').value),
          notes: $('sub-pay-notes').value.trim(),
          ...upload,
        });
        if (res.payment) {
          if (kind === 'goal') state.sharedGoalDeposits.unshift(res.payment);
          else state.subscriptionPayments.unshift(res.payment);
        }
        if (res.subscription) {
          const list = kind === 'goal' ? state.sharedGoals : state.subscriptions;
          const idx = list.findIndex((s) => s.id === res.subscription.id);
          if (idx !== -1) list[idx] = res.subscription;
        }
        state.pendingSubFile = null;
        closeModal('modal-sub-pay');
        renderCollabList(kind);
        showToast(kind === 'goal' ? 'Setoran tabungan berhasil dikirim!' : 'Cicilan berhasil dikirim!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  const handleEnableNotif = async () => {
    if (!('Notification' in window)) {
      showToast('Browser ini tidak mendukung notifikasi.', 'error');
      return;
    }
    const perm = await Notification.requestPermission();
    localStorage.setItem('mm_perm_notif', perm);
    updateNotifButtonVisibility();
    refreshPermissionsUi();
    if (perm === 'granted') {
      await initServiceWorkerNotifications();
      showToast('Notifikasi HP aktif selama browser terbuka!', 'success');
    } else {
      showToast('Izin notifikasi ditolak browser.', 'error');
    }
  };
  $('btn-enable-notif')?.addEventListener('click', handleEnableNotif);
  $('btn-enable-notif-goal')?.addEventListener('click', handleEnableNotif);
  $('btn-perm-notif')?.addEventListener('click', async () => {
    if (localStorage.getItem('mm_perm_notif') === 'granted' || (('Notification' in window) && Notification.permission === 'granted' && localStorage.getItem('mm_perm_notif') !== 'disabled')) {
      localStorage.setItem('mm_perm_notif', 'disabled');
      if (notifTimer) { clearInterval(notifTimer); notifTimer = null; }
      unsubscribeWebPush(swReg).catch(() => {});
      updateNotifButtonVisibility();
      refreshPermissionsUi();
      showToast('Notifikasi aplikasi dinonaktifkan.', 'info');
      return;
    }
    localStorage.removeItem('mm_perm_notif');
    await handleEnableNotif();
  });

  $('btn-perm-camera')?.addEventListener('click', async () => {
    if (localStorage.getItem('mm_perm_camera') === 'granted') {
      localStorage.setItem('mm_perm_camera', 'disabled');
      stopTxCamera();
      refreshPermissionsUi();
      showToast('Izin kamera dinonaktifkan untuk aplikasi.', 'info');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Kamera tidak didukung di browser ini.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: _txCameraFacing } }, audio: false });
      stream.getTracks().forEach((tr) => tr.stop());
      localStorage.setItem('mm_perm_camera', 'granted');
      refreshPermissionsUi();
      showToast('Izin kamera aktif dan disimpan.', 'success');
    } catch (_) {
      localStorage.setItem('mm_perm_camera', 'denied');
      refreshPermissionsUi();
      showToast('Izin kamera ditolak oleh browser.', 'error');
    }
  });

  $('btn-perm-gyro')?.addEventListener('click', async () => {
    if (localStorage.getItem('mm_perm_gyro') === 'granted') {
      localStorage.setItem('mm_perm_gyro', 'disabled');
      syncLiquidGlassGyro(false);
      refreshPermissionsUi();
      showToast('Sensor gerak (Gyro) dinonaktifkan.', 'info');
      return;
    }
    if (typeof window.DeviceOrientationEvent !== 'undefined' && typeof window.DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const res = await window.DeviceOrientationEvent.requestPermission();
        localStorage.setItem('mm_perm_gyro', res);
        if (res === 'granted') {
          localStorage.removeItem('mm_gyro_denied');
          const curUi = document.documentElement.getAttribute('data-ui-style');
          if (curUi === 'liquidglass' || curUi === 'glassesbubble') {
            if (_gyroCleanup) { _gyroCleanup(); _gyroCleanup = null; }
            syncLiquidGlassGyro(true);
          }
          showToast('Izin sensor gerak (Gyro) aktif dan disimpan.', 'success');
        } else {
          localStorage.setItem('mm_gyro_denied', '1');
          showToast('Izin sensor gerak ditolak.', 'error');
        }
      } catch (_) {
        showToast('Gagal meminta izin sensor gerak.', 'error');
      }
    } else {
      localStorage.setItem('mm_perm_gyro', 'granted');
      const curUi = document.documentElement.getAttribute('data-ui-style');
      if (curUi === 'liquidglass' || curUi === 'glassesbubble') syncLiquidGlassGyro(true);
      showToast('Sensor gerak diaktifkan.', 'success');
    }
    refreshPermissionsUi();
  });

  refreshPermissionsUi();

  // Document Upload & Edit Actions
  function openDocModal(existing = null) {
    if (!existing && isOnlineMode() && !String(state.user?.drive_folder_id || '').trim()) {
      showToast('Isi ID / Link Folder Google Drive terlebih dahulu di Pengaturan -> Profil Akun sebelum upload file.', 'error');
      return;
    }
    $('doc-form').reset();
    state.pendingDocFile = null;
    $('doc-id').value = existing ? existing.id : '';
    $('modal-doc-title').textContent = existing ? 'Edit Kwitansi / Dokumentasi' : 'Upload Kwitansi / Dokumentasi';
    $('btn-upload-doc').textContent = existing ? 'Simpan Perubahan' : 'Upload ke Cloud';
    $('doc-type').value = existing ? (existing.doc_type || 'kwitansi') : 'kwitansi';
    $('doc-title').value = existing ? (existing.title || '') : '';
    $('doc-notes').value = existing ? (existing.notes || '') : '';
    $('doc-tx-id').innerHTML = '<option value="">-- Tidak ditautkan --</option>' +
      state.transactions.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.date)} — ${escapeHtml(t.title)}</option>`).join('');
    if (existing && existing.transaction_id) $('doc-tx-id').value = existing.transaction_id;
    syncSearchSelect($('doc-type'));
    syncSearchSelect($('doc-tx-id'));

    const preview = $('doc-file-preview');
    if (existing && existing.file_name) {
      preview.classList.remove('hidden');
      preview.innerHTML = `<span>File saat ini: ${escapeHtml(existing.file_name)}</span>`;
    } else {
      preview.classList.add('hidden');
      preview.innerHTML = '';
    }
    openModal('modal-doc');
  }

  $('btn-add-doc').addEventListener('click', () => openDocModal());

  $('btn-doc-camera').addEventListener('click', () => $('doc-file-camera').click());
  $('btn-doc-upload').addEventListener('click', () => $('doc-file').click());

  const handleDocFileSelect = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    state.pendingDocFile = f;
    const preview = $('doc-file-preview');
    preview.classList.remove('hidden');
    if (f.type && f.type.startsWith('image/')) {
      const url = URL.createObjectURL(f);
      preview.innerHTML = `<img src="${url}" alt="Preview" style="width:44px;height:44px;object-fit:cover;border-radius:8px" /><span>${escapeHtml(f.name)}</span>`;
    } else {
      preview.innerHTML = `<span>File terpilih: ${escapeHtml(f.name)}</span>`;
    }
  };
  $('doc-file-camera').addEventListener('change', handleDocFileSelect);
  $('doc-file').addEventListener('change', handleDocFileSelect);

  ['doc-search', 'doc-filter-type'].forEach((id) => {
    $(id).addEventListener('input', renderDocuments);
    $(id).addEventListener('change', renderDocuments);
  });

  $('doc-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const docId = $('doc-id').value;
    const file = state.pendingDocFile || ($('doc-file').files && $('doc-file').files[0]);
    if (!docId && !file) return showToast('Ambil foto atau pilih file terlebih dahulu.', 'error');
    const btn = $('btn-upload-doc');
    await withSubmitLock(btn, docId ? 'Menyimpan...' : 'Mengupload...', async () => {
      try {
        if (docId && !file) {
          const existing = state.documents.find((d) => d.id === docId);
          const item = {
            ...existing,
            id: docId,
            doc_type: $('doc-type').value,
            title: $('doc-title').value.trim(),
            transaction_id: $('doc-tx-id').value,
            notes: $('doc-notes').value.trim(),
          };
          const res = await apiCall('upsertItem', { module: 'documents', item });
          const idx = state.documents.findIndex((d) => d.id === docId);
          if (idx !== -1) state.documents[idx] = res.item;
          closeModal('modal-doc');
          renderAll();
          showToast('Dokumen berhasil diperbarui.', 'success');
          return;
        }

        const prepared = await prepareUploadFile(file);
        const res = await apiCall('uploadDocument', {
          ...prepared,
          doc_type: $('doc-type').value,
          title: $('doc-title').value.trim(),
          transaction_id: $('doc-tx-id').value,
          notes: $('doc-notes').value.trim(),
        });
        if (docId) {
          await apiCall('deleteItem', { module: 'documents', id: docId }).catch(() => {});
          state.documents = state.documents.filter((d) => d.id !== docId);
        }
        if (res.document) state.documents.push(res.document);
        closeModal('modal-doc');
        renderAll();
        showToast(docId ? 'Dokumen berhasil diperbarui!' : 'Dokumen berhasil diupload!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  // Settings Actions
  if ($('set-language')) {
    $('set-language').addEventListener('change', (e) => {
      if (getTierRank() < 3) {
        if (typeof setAppLanguage === 'function') setAppLanguage('id');
        e.target.value = 'id';
        syncSearchSelect(e.target);
        return;
      }
      if (typeof setAppLanguage === 'function') setAppLanguage(e.target.value);
      if (typeof applyI18n === 'function') applyI18n();
      applyTheme(localStorage.getItem(THEME_KEY) || 'light');
      switchView(state.currentView || 'settings');
      renderAll();
      if (typeof window.mmSyncV6Beta === 'function') window.mmSyncV6Beta(isBeta600Active());
      if (typeof window.mmSyncV6Avatar === 'function') window.mmSyncV6Avatar();
      if (typeof renderAllIhsgCards_ === 'function') renderAllIhsgCards_();
      if (typeof refreshPermissionsUi === 'function') refreshPermissionsUi();
      if (typeof renderAppVersionUi === 'function') renderAppVersionUi();
      if (typeof window.mmApplyFullI18n === 'function') window.mmApplyFullI18n(document.body);
      if (typeof t === 'function') showToast(t('toast.lang_changed'), 'success');
    });
  }

  $('btn-topbar-avatar')?.addEventListener('click', () => {
    renderAvatarInto($('avatar-modal-preview'), 96);
    if ($('avatar-modal-name')) $('avatar-modal-name').textContent = state.user?.name || 'User';
    if ($('avatar-modal-email')) $('avatar-modal-email').textContent = state.user?.email || '';
    const planBadge = $('avatar-modal-plan');
    const planMeta = $('avatar-modal-plan-meta');
    if (planBadge && typeof getTierInfo === 'function') {
      const tier = typeof getUserTier === 'function' ? getUserTier() : (state.user?.tier || 'extra');
      const info = getTierInfo(tier);
      planBadge.textContent = info.label;
      planBadge.className = `badge ${tier === 'extra' ? 'income' : tier === 'medium' ? 'transfer' : 'neutral'}`;
      if (planMeta) {
        const exp = state.user?.expires_at ? `Aktif s/d ${formatDate(String(state.user.expires_at).slice(0, 10))}` : `Maks. ${info.maxWallets} Dompet`;
        planMeta.textContent = exp;
      }
    }
    openModal('modal-avatar-preview');
  });

  $('btn-upload-avatar')?.addEventListener('click', () => {
    if (getTierRank() < 2) {
      showToast('Fitur foto profil tersedia untuk paket Medium & Extra.', 'info');
      return;
    }
    if (!String(state.user?.drive_folder_id || '').trim()) {
      showToast('Isi ID / Link Folder Google Drive terlebih dahulu di Setup & Management sebelum upload foto profil.', 'error');
      return;
    }
    $('avatar-file-input')?.click();
  });

  $('avatar-file-input')?.addEventListener('change', async (ev) => {
    const file = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    const btn = $('btn-upload-avatar');
    await withSubmitLock(btn, 'Mengunggah...', async () => {
      showLoading('Mengunggah foto profil...');
      try {
        const b64 = await resizeAvatarImage(file, 180);
        try {
          const res = await apiCall('uploadAvatar', {
            base64: b64,
            mime_type: 'image/jpeg',
            filename: `avatar_${Date.now()}.jpg`,
          });
          if (res && res.user) {
            state.user = res.user;
            localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(res.user));
            try {
              const uid = res.user?.id || res.user?.email || 'u';
              if (res.user.avatar_url) localStorage.setItem(`mm_avatar_offline_v1_${uid}`, res.user.avatar_url);
              localStorage.removeItem(`mm_avatar_fid_v1_${uid}`);
            } catch {}
            renderUserProfile();
            if (typeof window.mmSyncV6Avatar === 'function') window.mmSyncV6Avatar();
          }
        } catch (uploadErr) {
          if (/Action tidak dikenal/i.test(String(uploadErr?.message || ''))) {
            const rawBase64 = String(b64).replace(/^data:[^;]+;base64,/i, '');
            const dataUrl = String(b64).startsWith('data:') ? b64 : `data:image/jpeg;base64,${b64}`;
            const prevAvatarDocs = Array.isArray(state._avatarDocs) ? state._avatarDocs.slice() : [];
            const uploadRes = await apiCall('uploadDocument', {
              filename: `profile_avatar_${Date.now()}.jpg`,
              mimeType: 'image/jpeg',
              base64: rawBase64,
              doc_type: '__profile_avatar__',
              title: '__PROFILE_AVATAR__',
              transaction_id: '',
              notes: 'Profile Avatar',
            });
            const uploadedUrl = String(uploadRes?.url || uploadRes?.document?.drive_url || '').trim();
            const idMatch = uploadedUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
            const fid = String(uploadRes?.document?.drive_file_id || uploadRes?.file_id || (idMatch && idMatch[1]) || '').trim();
            if (prevAvatarDocs.length) {
              Promise.allSettled(prevAvatarDocs.map((d) => apiCall('deleteItem', { module: 'documents', id: d.id }))).catch(() => {});
            }
            state._avatarDocs = uploadRes?.document ? [uploadRes.document] : [];
            state.user = Object.assign({}, state.user || {}, { avatar_file_id: fid, avatar_url: uploadedUrl || dataUrl });
            localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(state.user));
            try {
              const uid = state.user?.id || state.user?.email || 'u';
              localStorage.setItem(`mm_avatar_offline_v1_${uid}`, dataUrl);
              if (fid) localStorage.setItem(`mm_avatar_fid_v1_${uid}`, fid);
            } catch {}
            renderUserProfile();
            if (typeof window.mmSyncV6Avatar === 'function') window.mmSyncV6Avatar();
          } else {
            throw uploadErr;
          }
        }
        showToast('Foto profil diperbarui.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        hideLoading();
      }
    });
  });

  $('btn-delete-avatar')?.addEventListener('click', async () => {
    if (!(await confirmAction('Hapus Foto Profil?', 'Foto profil di Google Drive akan dihapus dan kembali ke icon default.'))) return;
    const btn = $('btn-delete-avatar');
    await withSubmitLock(btn, 'Menghapus...', async () => {
      showLoading('Menghapus foto profil...');
      try {
        try {
          const res = await apiCall('deleteAvatar');
          if (res && res.user) {
            state.user = res.user;
            localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(res.user));
            try {
              const uid = res.user?.id || res.user?.email || 'u';
              localStorage.removeItem(`mm_avatar_offline_v1_${uid}`);
              localStorage.removeItem(`mm_avatar_fid_v1_${uid}`);
            } catch {}
            renderUserProfile();
            if (typeof window.mmSyncV6Avatar === 'function') window.mmSyncV6Avatar();
          }
        } catch (delErr) {
          if (/Action tidak dikenal/i.test(String(delErr?.message || ''))) {
            const prevAvatarDocs = Array.isArray(state._avatarDocs) ? state._avatarDocs.slice() : [];
            if (prevAvatarDocs.length) {
              await Promise.allSettled(prevAvatarDocs.map((d) => apiCall('deleteItem', { module: 'documents', id: d.id })));
            }
            state._avatarDocs = [];
            state.user = Object.assign({}, state.user || {}, { avatar_file_id: '', avatar_url: '' });
            localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(state.user));
            try {
              const uid = state.user?.id || state.user?.email || 'u';
              localStorage.removeItem(`mm_avatar_offline_v1_${uid}`);
              localStorage.removeItem(`mm_avatar_fid_v1_${uid}`);
            } catch {}
            renderUserProfile();
            if (typeof window.mmSyncV6Avatar === 'function') window.mmSyncV6Avatar();
          } else {
            throw delErr;
          }
        }
        showToast('Foto profil dihapus.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        hideLoading();
      }
    });
  });

  $('btn-save-setup')?.addEventListener('click', () => {
    $('profile-form')?.requestSubmit();
  });

  $('profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if ($('set-language') && getTierRank() >= 3 && typeof setAppLanguage === 'function') {
      setAppLanguage($('set-language').value);
    }
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Menyimpan...', async () => {
      try {
        const res = await apiCall('updateProfile', {
          name: $('set-name').value.trim(),
          currency: $('set-currency').value,
          drive_folder_id: $('set-drive-folder').value.trim(),
        });
        state.user = res.user;
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(res.user));
        renderUserProfile();
        renderAll();
        showToast(typeof t === 'function' ? t('toast.profile_updated') : 'Profil diperbarui.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  bindSmartFeatureHandlers();

  $('password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const currentPassword = $('set-old-password').value;
    const newPassword = $('set-new-password').value;
    const confirmPassword = $('set-confirm-password').value;
    if (newPassword.length < 6) {
      showToast('Password baru minimal 6 karakter.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Konfirmasi password baru tidak cocok.', 'error');
      return;
    }
    if (!(await confirmAction('Perbarui Password?', 'Anda yakin ingin mengubah password akun Anda?'))) return;
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Memperbarui...', async () => {
      try {
        await apiCall('changePassword', { currentPassword, newPassword });
        $('password-form').reset();
        showToast('Password berhasil diperbarui.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  if ($('redeem-license-form')) {
    $('redeem-license-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const code = $('set-license-code').value.trim().toUpperCase();
      if (!code) return;
      const btn = e.target.querySelector('button[type="submit"]');
      await withSubmitLock(btn, 'Mengaktifkan...', async () => {
        try {
          const res = await apiCall('redeemLicense', { license_code: code });
          state.user = { ...state.user, ...res.user, is_expired: false };
          localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(state.user));
          $('redeem-license-form').reset();
          renderUserProfile();
          renderTrialBanner();
          await loadAllData();
          renderTrialBanner();
          showToast(`Paket aktif: ${TIER_LIMITS[getUserTier()].label}`, 'success');
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  }

  $('api-settings-form').addEventListener('submit', (e) => {
    e.preventDefault();
    state.apiUrl = $('set-api-url').value.trim();
    localStorage.setItem(STORAGE_KEYS.apiUrl, state.apiUrl);
    updateModeIndicators();
    showToast('URL Server disimpan. Silakan login ulang jika berpindah mode.', 'success');
  });

  $('btn-test-api').addEventListener('click', async (e) => {
    await withSubmitLock(e.currentTarget, 'Menguji...', async () => {
      try {
        const res = await apiCall('ping');
        showToast(`Koneksi OK: ${res.status || 'running'}`, 'success');
      } catch (err) {
        showToast(`Gagal terhubung: ${err.message}`, 'error');
      }
    });
  });

  $('set-ui-style').addEventListener('change', (e) => {
    try { localStorage.setItem('mm_user_picked_theme', '1'); } catch {}
    applyUiStyle(e.target.value);
    const labels = {
      liquidglass: 'Tema Apple Liquid Glass aktif.',
      glassesbubble: 'Tema Glasses Bubble aktif.',
      handdrawn: 'Tema Hand-drawn (Sketchbook) aktif.',
      gtavi: 'Tema GTA VI (Vice Neon) aktif.',
      aurora: 'Tema Aurora (Modern Extra) aktif.',
      neumorphism: 'Tema Neumorphism aktif.',
    };
    showToast(labels[e.target.value] || 'Tema diperbarui.', 'success');
  });

  $('btn-settings-logout').addEventListener('click', async () => {
    if (await confirmAction('Keluar Akun?', 'Anda akan keluar dari sesi saat ini.')) {
      logout();
    }
  });

  const safeBindClick = (id, handler) => {
    const el = $(id);
    if (el) el.addEventListener('click', handler);
  };
  safeBindClick('btn-lifecycle-redeem', () => {
    closeModal('modal-lifecycle-warning');
    switchView('settings');
    setTimeout(() => $('set-license-code')?.focus(), 120);
  });

  $('form-frozen-redeem')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('btn-frozen-redeem-submit');
    const email = $('frozen-email')?.value.trim() || '';
    const password = $('frozen-password')?.value || '';
    const licenseCode = $('frozen-license-code')?.value.trim().toUpperCase() || '';
    if (!email || !password || !licenseCode) {
      showToast('Lengkapi email, password, dan kode lisensi baru.', 'error');
      return;
    }
    await withSubmitLock(btn, 'Mengaktifkan...', async () => {
      try {
        const data = await apiCall('redeemFrozenLicense', {
          email,
          password,
          license_code: licenseCode,
        });
        closeModal('modal-frozen-redeem');
        setSession(data.token, data.user);
        showToast('Akun berhasil dibuka kembali!', 'success');
        await enterApp();
      } catch (err) {
        showToast(String(err.message || 'Gagal aktivasi lisensi.'), 'error');
      }
    });
  });

  safeBindClick('btn-check-app-update', () => checkAppUpdate(true));
  safeBindClick('btn-version-changelog', () => openVersionChangelogModal());
  safeBindClick('btn-add-talangan', () => {
    openTxModal(null);
    setTxModalTab('talangan');
  });
  document.querySelectorAll('[data-tx-modal-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setTxModalTab(btn.dataset.txModalTab || 'transaksi');
    });
  });
  document.querySelectorAll('[data-tx-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setTxSubtab(btn.dataset.txSubtab || 'riwayat');
    });
  });

  if ($('set-beta-optin')) {
    $('set-beta-optin').checked = isBetaOptIn();
    $('set-beta-optin').addEventListener('change', (e) => {
      const enabled = Boolean(e.target.checked);
      try { localStorage.setItem('mm_beta_optin', enabled ? '1' : '0'); } catch {}
      pendingAppUpdate = null;
      manualUpdateCheckedResult = null;
      try {
        localStorage.removeItem('mm_pending_update');
        localStorage.removeItem('mm_dismissed_update_version');
        if (!enabled) localStorage.removeItem('mm_installed_beta_version');
      } catch {}
      if (!enabled) {
        activeTxSubtab = 'riwayat';
      }
      if (typeof syncBetaUiClass === 'function') syncBetaUiClass();
  if (typeof initV2LayoutGrouping_ === 'function' && isBeta200Active() && !isBeta300Active()) initV2LayoutGrouping_();
      renderAppVersionUi();
      renderTransactions();
      showToast(
        enabled
          ? 'Program Beta diaktifkan. Klik Cek Update untuk memeriksa pembaruan beta.'
          : 'Program Beta dinonaktifkan. Kembali ke jalur rilis stabil.',
        'info'
      );
    });
  }
  safeBindClick('btn-apply-app-update', () => applyAppUpdate(false));
  safeBindClick('btn-app-update-later', () => {
    if (pendingAppUpdate && pendingAppUpdate.version) {
      try { localStorage.setItem('mm_dismissed_update_version', pendingAppUpdate.version); } catch {}
    }
    closeModal('modal-app-update');
    showToast('Update ditunda. Anda bisa memperbarui kapan saja di menu Pengaturan.', 'info');
  });
  safeBindClick('btn-app-update-now', () => applyAppUpdate());

  $('btn-reset-demo').addEventListener('click', async () => {
    if (isDemoPreview()) {
      showToast('Mode Demo Readonly: Daftar paket untuk menyimpan atau mengubah data.', 'info');
      return;
    }
    if (!(await confirmAction('Reset Semua Data Akun?', 'Seluruh data transaksi, dompet, anggaran, target tabungan, dan catatan dokumen akun ini akan dihapus. File fisik di Google Drive Anda TIDAK akan dihapus.'))) return;
    showLoading('Mereset data akun...');
    try {
      if (isOnlineMode()) {
        await apiCall('resetAccountData');
      } else {
        localStorage.removeItem(STORAGE_KEYS.demoDb);
      }
      state.wallets = (state.wallets || [])
        .filter((w) => String(w.type || '').toLowerCase() === 'cash' || /tunai|cash/i.test(String(w.name || '')))
        .map((w) => Object.assign({}, w, { balance: 0, initial_balance: 0 }));
      state.transactions = [];
      state.budgets = [];
      state.goals = [];
      state.documents = [];
      state.subscriptions = [];
      state.subscriptionPayments = [];
      try {
        if (typeof STORAGE_KEYS !== 'undefined' && STORAGE_KEYS.cache) localStorage.removeItem(STORAGE_KEYS.cache);
        if (typeof STORAGE_KEYS !== 'undefined' && STORAGE_KEYS.offlineQueue) localStorage.removeItem(STORAGE_KEYS.offlineQueue);
        localStorage.removeItem('mm_v5_primary_wallet');
        if (window.mmIdbCache?.clear) window.mmIdbCache.clear();
      } catch {}
      renderAll();
      showToast('Seluruh data akun berhasil direset (file Drive tetap aman).', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      hideLoading();
    }
  });

  // Delegated Edit / Delete / Preview clicks
  document.addEventListener('click', async (e) => {
    const kpiCard = e.target.closest('[data-kpi-detail]');
    if (kpiCard) {
      openKpiDetailModal(kpiCard.dataset.kpiDetail);
      return;
    }
    const previewDocBtn = e.target.closest('[data-preview-doc]');
    if (previewDocBtn) {
      const docObj = state.documents.find((d) => d.id === previewDocBtn.dataset.previewDoc);
      if (docObj) openPreviewModal(docObj.drive_url, docObj.title, docObj);
      return;
    }

    const editDocBtn = e.target.closest('[data-edit-doc]');
    if (editDocBtn) {
      const docObj = state.documents.find((d) => d.id === editDocBtn.dataset.editDoc);
      if (docObj) openDocModal(docObj);
      return;
    }

    const previewBtn = e.target.closest('[data-preview-url]');
    if (previewBtn) {
      openPreviewModal(previewBtn.dataset.previewUrl, previewBtn.dataset.previewTitle);
      return;
    }

    const repayTalanganBtn = e.target.closest('[data-repay-talangan]');
    if (repayTalanganBtn) {
      openTalanganRepayModal(repayTalanganBtn.dataset.repayTalangan);
      return;
    }

    const forgiveTalanganBtn = e.target.closest('[data-forgive-talangan]');
    if (forgiveTalanganBtn) {
      const orig = state.transactions.find((t) => t.id === forgiveTalanganBtn.dataset.forgiveTalangan);
      if (!orig) return;
      const totalAmt = Number(orig.amount || 0);
      const repaid = getTalanganRepaidAmount(orig);
      const remaining = Math.max(0, totalAmt - repaid);
      const friend = extractTalanganFriend(orig);
      const label = friend ? `${friend} — ${orig.title}` : orig.title;
      if (!(await confirmAction('Ikhlaskan Talangan?', `Sisa ${formatMoney(remaining)} untuk "${label}" akan dicatat sebagai pengeluaran kategori Sosial / Hibah tanpa memotong saldo dompet lagi.`))) return;
      await withSubmitLock(forgiveTalanganBtn, null, async () => {
        showLoading('Memproses...');
        try {
          let updatedOrig;
          if (repaid === 0) {
            const cleanedNotes = String(orig.notes || '').replace(/\s*\[Terbayar:\s*[0-9]+\]/gi, '').trim();
            updatedOrig = {
              ...orig,
              category: 'Sosial / Hibah',
              status: 'Lunas',
              notes: `${cleanedNotes ? `${cleanedNotes} ` : ''}[Diikhlaskan]`,
            };
          } else {
            const cleanedNotes = String(orig.notes || '').replace(/\s*\[Ikhlaskan:\s*[0-9]+\]/gi, '').trim();
            updatedOrig = {
              ...orig,
              status: 'Lunas',
              notes: `${cleanedNotes ? `${cleanedNotes} ` : ''}[Ikhlaskan: ${remaining}]`,
            };
          }
          const res = await apiCall('upsertItem', { module: 'transactions', item: updatedOrig });
          const idx = state.transactions.findIndex((t) => t.id === orig.id);
          if (idx !== -1) state.transactions[idx] = res.item;
          renderAll();
          showToast(`Talangan ${formatMoney(remaining)} diikhlaskan ke Sosial / Hibah.`, 'success');
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          hideLoading();
        }
      });
      return;
    }

    const editTx = e.target.closest('[data-edit-tx]');
    if (editTx) {
      const tx = state.transactions.find((t) => t.id === editTx.dataset.editTx);
      if (tx) openTxModal(tx);
      return;
    }

    const delTx = e.target.closest('[data-del-tx]');
    if (delTx) {
      const txId = delTx.dataset.delTx;
      const targetTx = state.transactions.find((t) => t.id === txId);
      const hasReceipt = Boolean(targetTx && targetTx.receipt_url);
      const confirmMsg = hasReceipt
        ? 'Transaksi beserta bukti kwitansi/file Google Drive terkait akan dihapus permanen.'
        : 'Transaksi yang dihapus tidak dapat dikembalikan.';
      if (!(await confirmAction('Hapus Transaksi?', confirmMsg))) return;
      if (isBeta400Active() && !isDemoPreview()) {
        const prevTxs = state.transactions.slice();
        const prevDocs = state.documents.slice();
        const linkedDocs = hasReceipt ? state.documents.filter((d) => d.drive_url === targetTx.receipt_url) : [];
        if (hasReceipt) state.documents = state.documents.filter((d) => d.drive_url !== targetTx.receipt_url);
        state.transactions = state.transactions.filter((t) => t.id !== txId);
        renderAll();
        persistV4Snapshot_();
        showToast(hasReceipt ? 'Transaksi dan bukti kwitansi dihapus.' : 'Transaksi dihapus.', 'success');
        enqueueV4Sync_(async () => {
          await apiCall('deleteItem', { module: 'transactions', id: txId });
          for (const doc of linkedDocs) {
            try { await apiCall('deleteItem', { module: 'documents', id: doc.id }); } catch (_) {}
          }
        }, () => { state.transactions = prevTxs; state.documents = prevDocs; });
        return;
      }
      await withSubmitLock(delTx, null, async () => {
        showLoading('Menghapus transaksi...');
        try {
          await apiCall('deleteItem', { module: 'transactions', id: txId });
          if (hasReceipt) {
            const linkedDocs = state.documents.filter((d) => d.drive_url === targetTx.receipt_url);
            for (const doc of linkedDocs) {
              try { await apiCall('deleteItem', { module: 'documents', id: doc.id }); } catch (_) {}
            }
            state.documents = state.documents.filter((d) => d.drive_url !== targetTx.receipt_url);
          }
          state.transactions = state.transactions.filter((t) => t.id !== txId);
          renderAll();
          showToast(hasReceipt ? 'Transaksi dan bukti kwitansi dihapus.' : 'Transaksi dihapus.', 'success');
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          hideLoading();
        }
      });
      return;
    }

    const editW = e.target.closest('[data-edit-wallet]');
    if (editW) {
      const w = state.wallets.find((item) => item.id === editW.dataset.editWallet);
      if (w) {
        $('wallet-id').value = w.id;
        $('wallet-bank').value = w.bank_name === 'RDPU Pasar Uang' ? 'RDPU' : (w.bank_name || (w.type === 'cash' ? 'CASH' : 'BCA'));
        $('wallet-name').value = w.name;
        $('wallet-type').value = w.type || 'cash';
        $('wallet-initial').value = formatRupiahDigits(w.initial_balance || 0);
        $('wallet-number').value = w.account_number || '';
        $('wallet-notes').value = w.notes || '';
        [$('wallet-bank'), $('wallet-type')].forEach(syncSearchSelect);
        $('modal-wallet-title').textContent = 'Edit Dompet';
        openModal('modal-wallet');
      }
      return;
    }

    const delW = e.target.closest('[data-del-wallet]');
    if (delW && (await confirmAction('Hapus Dompet?', 'Dompet ini akan dihapus dari daftar Anda.'))) {
      const delWalletId = delW.dataset.delWallet;
      if (isBeta400Active() && !isDemoPreview()) {
        const prevWallets = state.wallets.slice();
        state.wallets = state.wallets.filter((w) => w.id !== delWalletId);
        renderAll();
        persistV4Snapshot_();
        showToast('Dompet dihapus.', 'success');
        enqueueV4Sync_(() => apiCall('deleteItem', { module: 'wallets', id: delWalletId }), () => { state.wallets = prevWallets; });
        return;
      }
      await withSubmitLock(delW, null, async () => {
        showLoading('Menghapus dompet...');
        try {
          await apiCall('deleteItem', { module: 'wallets', id: delW.dataset.delWallet });
          state.wallets = state.wallets.filter((w) => w.id !== delW.dataset.delWallet);
          renderAll();
          showToast('Dompet dihapus.', 'success');
        } catch (err) { showToast(err.message, 'error'); }
      });
      return;
    }

    const editB = e.target.closest('[data-edit-budget]');
    if (editB) {
      const b = state.budgets.find((item) => item.id === editB.dataset.editBudget);
      if (b) {
        $('budget-id').value = b.id;
        $('budget-category').value = b.category;
        $('budget-start').value = b.start_date || `${b.month || state.selectedMonth}-01`;
        $('budget-end').value = b.end_date || new Date(Number((b.month || state.selectedMonth).slice(0, 4)), Number((b.month || state.selectedMonth).slice(5, 7)), 0).toISOString().slice(0, 10);
        $('budget-limit').value = formatRupiahDigits(b.limit_amount || 0);
        $('budget-notes').value = b.notes || '';
        syncSearchSelect($('budget-category'));
        $('modal-budget-title').textContent = 'Edit Anggaran';
        openModal('modal-budget');
      }
      return;
    }

    const copyInv = e.target.closest('[data-copy-invite]');
    if (copyInv) {
      const code = copyInv.dataset.copyInvite;
      showToast(`Kode Invite 6 Digit (sekali pakai): ${code}`, 'success', {
        title: 'Kode Invite Langganan',
        sticky: true,
        copyText: code,
      });
      return;
    }

    const invSub = e.target.closest('[data-invite-sub]');
    if (invSub) {
      const subId = invSub.dataset.inviteSub;
      const isGoal = String(subId || '').startsWith('sgl_');
      const kind = isGoal ? 'goal' : 'sub';
      showLoading('Membuat kode invite...');
      try {
        const res = await apiCall('createSubscriptionInvite', { kind, subscription_id: subId });
        if (res.code) {
          const invList = isGoal ? state.sharedGoalInvites : state.subscriptionInvites;
          if (!invList.some((i) => i.code === res.code)) {
            invList.push(res.invite || { code: res.code, subscription_id: subId, status: 'unused' });
          }
          renderCollabList(kind);
        }
        showToast(`Kode Invite 6 Digit (sekali pakai): ${res.code}`, 'success', {
          title: isGoal ? 'Kode Invite Tabungan Bersama' : 'Kode Invite Langganan',
          sticky: true,
          copyText: res.code,
        });
      } catch (err) { showToast(err.message, 'error'); } finally { hideLoading(); }
      return;
    }

    const detailSub = e.target.closest('[data-detail-sub]');
    if (detailSub) {
      const id = detailSub.dataset.detailSub;
      const isGoal = String(id || '').startsWith('sgl_');
      const s = (isGoal ? state.sharedGoals : state.subscriptions).find((item) => item.id === id);
      if (s) {
        const payments = (isGoal ? state.sharedGoalDeposits : state.subscriptionPayments).filter((p) => p.subscription_id === s.id);
        const target = Number(s.target_amount || 0);
        const paid = Number(s.paid_amount || 0);
        const remaining = Math.max(0, target - paid);
        let emails = [];
        try { emails = JSON.parse(s.member_emails || '[]'); } catch { emails = [s.owner_email]; }

        $('modal-sub-detail-title').textContent = `${isGoal ? 'Detail Tabungan' : 'Detail Cicilan'}: ${s.title}`;
        $('sub-detail-body').innerHTML = `
          <div class="sub-detail-grid">
            <div class="sub-detail-box">
              <span>${isGoal ? 'Target Tabungan' : 'Target Tagihan'}</span>
              <strong class="mono">${formatMoney(target)}</strong>
            </div>
            <div class="sub-detail-box">
              <span>Terkumpul</span>
              <strong class="mono text-emerald">${formatMoney(paid)}</strong>
            </div>
            <div class="sub-detail-box">
              <span>${isGoal ? 'Kurang' : 'Sisa Tagihan'}</span>
              <strong class="mono text-rose">${formatMoney(remaining)}</strong>
            </div>
            <div class="sub-detail-box">
              <span>${isGoal ? 'Target Tanggal' : 'Jatuh Tempo'}</span>
              <strong>${s.due_date ? formatDate(s.due_date) : '-'}</strong>
            </div>
          </div>
          <div class="goal-analysis-box">
            <div style="font-weight:700;margin-bottom:4px">Anggota (${emails.length})</div>
            <div class="sub-detail-pills">${emails.map((em) => `<span class="badge neutral">${escapeHtml(em)}</span>`).join('')}</div>
            ${s.notes ? `<div class="muted" style="margin-top:6px">Catatan: ${escapeHtml(s.notes)}</div>` : ''}
          </div>
          <div class="sub-pay-list" style="max-height:44vh;overflow-y:auto">
            ${payments.length ? payments.map((p) => `
              <div class="sub-pay-row">
                <div style="min-width:0">
                  <strong>${escapeHtml(p.payer_name || p.payer_email)}</strong>
                  <div class="muted" style="font-size:0.74rem">${formatDate(String(p.paid_at || '').slice(0, 10))}${p.notes ? ` • ${escapeHtml(p.notes)}` : ''}</div>
                </div>
                <div style="text-align:right;flex-shrink:0">
                  <strong class="mono text-emerald">${formatMoney(p.amount)}</strong>
                  ${p.receipt_url ? `<div><button type="button" class="btn-link" style="font-size:0.76rem" data-preview-url="${escapeHtml(p.receipt_url)}" data-preview-title="Bukti: ${escapeHtml(p.payer_name || p.payer_email)}">Lihat Bukti</button></div>` : ''}
                </div>
              </div>
            `).join('') : `<p class="muted">Belum ada riwayat ${isGoal ? 'setoran' : 'cicilan'} masuk.</p>`}
          </div>
        `;
        openModal('modal-sub-detail');
      }
      return;
    }

    const paySub = e.target.closest('[data-pay-sub]');
    if (paySub) {
      const id = paySub.dataset.paySub;
      const isGoal = String(id || '').startsWith('sgl_');
      const s = (isGoal ? state.sharedGoals : state.subscriptions).find((item) => item.id === id);
      if (s) {
        $('sub-pay-form').reset();
        state.pendingSubFile = null;
        $('sub-pay-id').value = s.id;
        $('sub-pay-kind').value = isGoal ? 'goal' : 'sub';
        $('modal-sub-pay-title').textContent = `${isGoal ? 'Setor Tabungan' : 'Cicil'}: ${s.title}`;
        $('sub-file-preview').classList.add('hidden');
        $('sub-file-preview').innerHTML = '';
        openModal('modal-sub-pay');
      }
      return;
    }

    const reqRemSub = e.target.closest('[data-req-remove-member]');
    if (reqRemSub) {
      const email = reqRemSub.dataset.targetEmail || 'anggota ini';
      if (!(await confirmAction('Ajukan Keluarkan Anggota?', `Notifikasi permintaan keluar akan dikirim ke ${email}. Anggota baru keluar setelah menyetujui.`))) return;
      showLoading('Mengirim permintaan keluar...');
      try {
        await apiCall('requestRemoveSubMember', {
          subscription_id: reqRemSub.dataset.reqRemoveMember,
          target_user_id: reqRemSub.dataset.targetUser,
        });
        await loadAllData();
        showToast('Permintaan keluar dikirim ke anggota.', 'success');
      } catch (err) { showToast(err.message, 'error'); } finally { hideLoading(); }
      return;
    }

    const cancelRemSub = e.target.closest('[data-cancel-remove-member]');
    if (cancelRemSub) {
      showLoading('Membatalkan pengajuan...');
      try {
        await apiCall('cancelRemoveSubMember', {
          subscription_id: cancelRemSub.dataset.cancelRemoveMember,
          target_user_id: cancelRemSub.dataset.targetUser,
        });
        await loadAllData();
        showToast('Pengajuan keluar dibatalkan.', 'success');
      } catch (err) { showToast(err.message, 'error'); } finally { hideLoading(); }
      return;
    }

    const respRemSub = e.target.closest('[data-respond-remove]');
    if (respRemSub) {
      const decision = respRemSub.dataset.decision;
      const msg = decision === 'approve'
        ? 'Anda akan keluar dari tagihan ini (riwayat setoran lama tetap tersimpan sebagai arsip).'
        : 'Anda akan menolak permintaan keluar dan tetap tergabung di tagihan ini.';
      if (!(await confirmAction(decision === 'approve' ? 'Setuju Keluar?' : 'Tolak Pengajuan?', msg))) return;
      showLoading('Memproses konfirmasi...');
      try {
        await apiCall('respondRemoveSubMember', {
          subscription_id: respRemSub.dataset.respondRemove,
          decision,
        });
        await loadAllData();
        showToast(decision === 'approve' ? 'Anda telah keluar dari tagihan.' : 'Pengajuan keluar ditolak.', 'success');
      } catch (err) { showToast(err.message, 'error'); } finally { hideLoading(); }
      return;
    }

    const delSub = e.target.closest('[data-del-sub]');
    if (delSub) {
      const otherCount = Number(delSub.dataset.otherCount || 0);
      if (otherCount > 0) {
        showToast(`Masih ada ${otherCount} anggota tergabung. Ajukan keluar dan tunggu konfirmasi seluruh anggota terlebih dahulu sebelum menghapus tagihan.`, 'error');
        return;
      }
      if (!(await confirmAction('Hapus Langganan?', 'Tagihan langganan ini akan dihapus permanen.'))) return;
      const subId = delSub.dataset.delSub;
      if (isBeta400Active() && !isDemoPreview()) {
        const prevSubs = state.subscriptions.slice();
        state.subscriptions = state.subscriptions.filter((s) => s.id !== subId);
        renderAll();
        persistV4Snapshot_();
        showToast('Langganan berhasil dihapus.', 'success');
        enqueueV4Sync_(() => apiCall('deleteSubscription', { subscription_id: subId }), () => { state.subscriptions = prevSubs; });
        return;
      }
      showLoading('Menghapus langganan...');
      try {
        await apiCall('deleteSubscription', { subscription_id: delSub.dataset.delSub });
        await loadAllData();
        showToast('Langganan berhasil dihapus.', 'success');
      } catch (err) { showToast(err.message, 'error'); } finally { hideLoading(); }
      return;
    }

    const delB = e.target.closest('[data-del-budget]');
    if (delB && (await confirmAction('Hapus Anggaran?', 'Anggaran kategori ini akan dihapus.'))) {
      const delBudgetId = delB.dataset.delBudget;
      if (isBeta400Active() && !isDemoPreview()) {
        const prevBudgets = state.budgets.slice();
        state.budgets = state.budgets.filter((b) => b.id !== delBudgetId);
        renderBudgets();
        persistV4Snapshot_();
        showToast('Anggaran dihapus.', 'success');
        enqueueV4Sync_(() => apiCall('deleteItem', { module: 'budgets', id: delBudgetId }), () => { state.budgets = prevBudgets; }, { onRollbackRender: renderBudgets });
        return;
      }
      await withSubmitLock(delB, null, async () => {
        showLoading('Menghapus anggaran...');
        try {
          await apiCall('deleteItem', { module: 'budgets', id: delB.dataset.delBudget });
          state.budgets = state.budgets.filter((b) => b.id !== delB.dataset.delBudget);
          renderBudgets();
          showToast('Anggaran dihapus.', 'success');
        } catch (err) { showToast(err.message, 'error'); }
      });
      return;
    }

    const depG = e.target.closest('[data-deposit-goal]');
    if (depG) {
      const g = state.goals.find((item) => item.id === depG.dataset.depositGoal);
      if (g) {
        $('goal-deposit-form').reset();
        $('deposit-goal-id').value = g.id;
        $('modal-deposit-title').textContent = `Setor: ${g.title}`;
        openModal('modal-goal-deposit');
      }
      return;
    }

    const editG = e.target.closest('[data-edit-goal]');
    if (editG) {
      const g = state.goals.find((item) => item.id === editG.dataset.editGoal);
      if (g) {
        $('goal-id').value = g.id;
        $('goal-title').value = g.title || '';
        $('goal-target').value = formatRupiahDigits(g.target_amount || 0);
        $('goal-current').value = formatRupiahDigits(g.current_amount || 0);
        $('goal-date').value = g.target_date || '';
        $('goal-wallet').value = g.wallet_id || '';
        $('goal-notes').value = g.notes || '';
        syncSearchSelect($('goal-wallet'));
        $('modal-goal-title').textContent = 'Edit Target Tabungan';
        openModal('modal-goal');
      }
      return;
    }

    const delG = e.target.closest('[data-del-goal]');
    if (delG && (await confirmAction('Hapus Target Tabungan?', 'Target tabungan ini akan dihapus.'))) {
      const delGoalId = delG.dataset.delGoal;
      if (isBeta400Active() && !isDemoPreview()) {
        const prevGoals = state.goals.slice();
        state.goals = state.goals.filter((g) => g.id !== delGoalId);
        renderGoals();
        persistV4Snapshot_();
        showToast('Target tabungan dihapus.', 'success');
        enqueueV4Sync_(() => apiCall('deleteItem', { module: 'goals', id: delGoalId }), () => { state.goals = prevGoals; }, { onRollbackRender: renderGoals });
        return;
      }
      await withSubmitLock(delG, null, async () => {
        showLoading('Menghapus target...');
        try {
          await apiCall('deleteItem', { module: 'goals', id: delG.dataset.delGoal });
          state.goals = state.goals.filter((g) => g.id !== delG.dataset.delGoal);
          renderGoals();
          showToast('Target tabungan dihapus.', 'success');
        } catch (err) { showToast(err.message, 'error'); }
      });
      return;
    }

    const delDoc = e.target.closest('[data-del-doc]');
    if (delDoc && (await confirmAction('Hapus Dokumen?', 'Catatan dokumen ini akan dihapus dari daftar.'))) {
      const delDocId = delDoc.dataset.delDoc;
      if (isBeta400Active() && !isDemoPreview()) {
        const prevDocs = state.documents.slice();
        state.documents = state.documents.filter((d) => d.id !== delDocId);
        renderAll();
        persistV4Snapshot_();
        showToast('Dokumen dihapus.', 'success');
        enqueueV4Sync_(() => apiCall('deleteItem', { module: 'documents', id: delDocId }), () => { state.documents = prevDocs; });
        return;
      }
      await withSubmitLock(delDoc, null, async () => {
        showLoading('Menghapus dokumen...');
        try {
          await apiCall('deleteItem', { module: 'documents', id: delDoc.dataset.delDoc });
          state.documents = state.documents.filter((d) => d.id !== delDoc.dataset.delDoc);
          renderAll();
          showToast('Dokumen dihapus.', 'success');
        } catch (err) { showToast(err.message, 'error'); }
      });
    }
  });
}

// --- Theme Management (Light/Dark + Neumorphism/Liquid Glass) ---
const THEME_KEY = 'mm_theme';
const UI_STYLE_KEY = 'mm_ui_style';

function syncThemeColorMeta() {
  document.documentElement.style.removeProperty('background-color');
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  const color = typeof getComputedStyle === 'function'
    ? getComputedStyle(document.documentElement).backgroundColor
    : '';
  if (color && color !== 'rgba(0, 0, 0, 0)' && color !== 'transparent') {
    meta.setAttribute('content', color);
  }
}

function applyUiStyle(style) {
  const allowed = ['liquidglass', 'glassesbubble'];
  if (!isBeta200Active()) allowed.push('handdrawn');
  if (isV101Active()) allowed.push('gtavi');
  if (isBeta200Active()) allowed.push('aurora');
  const normalizedStyle = style === 'galaxy' ? 'aurora' : style;
  const active = allowed.includes(normalizedStyle) ? normalizedStyle : 'neumorphism';
  document.documentElement.setAttribute('data-ui-style', active);
  if (typeof syncLiquidDockGate_ === 'function') {
    requestAnimationFrame(() => syncLiquidDockGate_());
  }
  localStorage.setItem(UI_STYLE_KEY, active);
  syncLiquidGlassGyro(active === 'liquidglass' || active === 'glassesbubble' || active === 'aurora');
  syncThemeColorMeta();
}

// --- Gyro / Pointer Light Silhouette for Apple Liquid Glass ---
let _gyroCleanup = null;

function syncLiquidGlassGyro(enabled) {
  const root = document.documentElement;
  if (!enabled || localStorage.getItem('mm_perm_gyro') === 'disabled') {
    if (_gyroCleanup) {
      _gyroCleanup();
      _gyroCleanup = null;
    }
    ['--light-ix', '--light-iy'].forEach((p) => {
      root.style.removeProperty(p);
    });
    return;
  }
  if (_gyroCleanup) return;

  let targetIx = 2.5;
  let targetIy = 2.5;
  let curIx = 2.5;
  let curIy = 2.5;
  let hasGyroData = false;
  let rafId = null;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  const applyVars = (ix, iy) => {
    root.style.setProperty('--light-ix', `${ix.toFixed(1)}px`);
    root.style.setProperty('--light-iy', `${iy.toFixed(1)}px`);
  };

  const tick = () => {
    curIx += (targetIx - curIx) * 0.22;
    curIy += (targetIy - curIy) * 0.22;
    applyVars(curIx, curIy);
    if (Math.abs(targetIx - curIx) > 0.06 || Math.abs(targetIy - curIy) > 0.06) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  };

  const scheduleTick = () => {
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  const onOrientation = (e) => {
    if (e.gamma == null && e.beta == null) return;
    hasGyroData = true;
    localStorage.setItem('mm_perm_gyro', 'granted');
    const gamma = clamp(e.gamma || 0, -30, 30);
    const beta = clamp((e.beta || 35) - 35, -30, 30);
    targetIx = -(gamma / 30) * 8;
    targetIy = -(beta / 30) * 8;
    scheduleTick();
  };

  const onMotion = (e) => {
    if (hasGyroData) return;
    const g = e.accelerationIncludingGravity;
    if (!g || (g.x == null && g.y == null)) return;
    const gx = clamp(g.x || 0, -7, 7);
    const gy = clamp((g.y || -5) + 5, -7, 7);
    targetIx = (gx / 7) * 8;
    targetIy = -(gy / 7) * 8;
    scheduleTick();
  };

  const onPointerMove = (e) => {
    if (hasGyroData) return;
    if (!window.innerWidth || !window.innerHeight) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    targetIx = clamp(-nx * 8, -8, 8);
    targetIy = clamp(-ny * 8, -8, 8);
    scheduleTick();
  };

  let sensorsAttached = false;
  const attachSensors = () => {
    if (sensorsAttached) return;
    window.addEventListener('deviceorientation', onOrientation, { passive: true });
    window.addEventListener('devicemotion', onMotion, { passive: true });
    sensorsAttached = true;
  };

  let gestureHandler = null;
  const needsOrientPerm = typeof window.DeviceOrientationEvent !== 'undefined'
    && typeof window.DeviceOrientationEvent.requestPermission === 'function';

  if (needsOrientPerm) {
    // Try attaching first in case iOS already allows without re-prompt; only prompt once if not saved as granted/denied
    const savedGyro = localStorage.getItem('mm_perm_gyro');
    if (savedGyro === 'granted') {
      attachSensors();
    }
    if (savedGyro !== 'denied' && localStorage.getItem('mm_gyro_denied') !== '1' && savedGyro !== 'granted') {
      gestureHandler = async () => {
        gestureHandler = null;
        try {
          const res = await window.DeviceOrientationEvent.requestPermission();
          localStorage.setItem('mm_perm_gyro', res);
          if (res === 'granted') {
            localStorage.removeItem('mm_gyro_denied');
            attachSensors();
          } else if (res === 'denied') {
            localStorage.setItem('mm_gyro_denied', '1');
          }
          refreshPermissionsUi();
        } catch (_) {}
      };
      document.addEventListener('click', gestureHandler, { capture: true, once: true });
    }
  } else {
    localStorage.setItem('mm_perm_gyro', 'granted');
    attachSensors();
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });

  _gyroCleanup = () => {
    if (rafId) cancelAnimationFrame(rafId);
    if (sensorsAttached) {
      window.removeEventListener('deviceorientation', onOrientation);
      window.removeEventListener('devicemotion', onMotion);
    }
    if (gestureHandler) {
      document.removeEventListener('click', gestureHandler, true);
    }
    window.removeEventListener('pointermove', onPointerMove);
  };
}

function applyTheme(theme) {
  const active = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', active);
  localStorage.setItem(THEME_KEY, active);
  syncThemeColorMeta();
  const sunSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  const moonSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    const labelLight = typeof t === 'function' ? t('theme.light') : 'Terang';
    const labelDark = typeof t === 'function' ? t('theme.dark') : 'Gelap';
    let thumb = btn.querySelector('.theme-toggle-thumb');
    let label = btn.querySelector('.theme-toggle-label');
    if (!thumb || !label) {
      btn.innerHTML = '<span class="theme-toggle-thumb"></span><span class="theme-toggle-label"></span>';
      thumb = btn.querySelector('.theme-toggle-thumb');
      label = btn.querySelector('.theme-toggle-label');
    }
    const beta200 = typeof isBeta200Active === 'function' && isBeta200Active();
    const showMoon = beta200 ? (active === 'dark') : (active !== 'dark');
    thumb.innerHTML = showMoon ? moonSvg : sunSvg;
    label.textContent = showMoon ? labelDark : labelLight;
  });
  if (typeof applyV3AccentColor === 'function') applyV3AccentColor();
}

let _vtAnim = null;

function toggleTheme(ev) {
  const root = document.documentElement;
  const current = root.getAttribute('data-theme') || 'light';
  const nextTheme = current === 'dark' ? 'light' : 'dark';
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduced) {
    applyTheme(nextTheme);
    return;
  }

  if (_vtAnim) {
    try { _vtAnim.cancel(); } catch (_) {}
    _vtAnim = null;
  }

  const target = ev && ev.currentTarget && ev.currentTarget.getBoundingClientRect ? ev.currentTarget : null;
  const rect = target ? target.getBoundingClientRect() : null;
  const x = rect ? (rect.left + rect.width / 2) : (ev?.clientX ?? window.innerWidth - 40);
  const y = rect ? (rect.top + rect.height / 2) : (ev?.clientY ?? 30);
  const endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  let vtStyle = document.getElementById('vt-clip-style');
  if (!vtStyle) {
    vtStyle = document.createElement('style');
    vtStyle.id = 'vt-clip-style';
    document.head.appendChild(vtStyle);
  }
  vtStyle.textContent = nextTheme === 'dark'
    ? `:root[data-theme-transition="to-dark"]::view-transition-new(root){clip-path:circle(1px at ${x}px ${y}px);}`
    : '';

  root.setAttribute('data-theme-transition', nextTheme === 'dark' ? 'to-dark' : 'to-light');
  root.classList.add('theme-animating');
  void root.offsetWidth;

  const vt = document.startViewTransition(() => {
    applyTheme(nextTheme);
  });

  vt.ready.then(() => {
    const isDark = nextTheme === 'dark';
    _vtAnim = root.animate(
      {
        clipPath: isDark
          ? [`circle(1px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`]
          : [`circle(${endRadius}px at ${x}px ${y}px)`, `circle(1px at ${x}px ${y}px)`],
      },
      {
        duration: 950,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        fill: 'both',
        pseudoElement: isDark ? '::view-transition-new(root)' : '::view-transition-old(root)',
      }
    );
  }).catch(() => {});

  vt.finished.finally(() => {
    if (_vtAnim) {
      try { _vtAnim.cancel(); } catch (_) {}
      _vtAnim = null;
    }
    root.classList.remove('theme-animating');
    root.removeAttribute('data-theme-transition');
    if (vtStyle) vtStyle.textContent = '';
  });
}

// --- Lock Mobile Zoom (iOS Safari ignores user-scalable=no) ---
function lockMobileZoom() {
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((evt) => {
    document.addEventListener(evt, (e) => e.preventDefault(), { passive: false });
  });
  document.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  }, { passive: false });
  let lastTouchEnd = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) {
      e.preventDefault();
    }
    lastTouchEnd = now;
  }, { passive: false });
}

// --- Admin Panel Logic ---
const ADMIN_SESSION_KEY = 'mm_admin_key_session';
let adminKeySession = localStorage.getItem(ADMIN_SESSION_KEY) || '';
let adminData = { users: [], licenses: [], payments: [] };

function isAdminRouteActive() {
  const params = new URLSearchParams(window.location.search);
  return params.has('adminLogin') || window.location.hash === '#adminLogin';
}

function showAdminView() {
  document.documentElement.classList.add('admin-panel-active');
  $('auth-view').classList.add('hidden');
  $('app-view').classList.add('hidden');
  $('admin-view').classList.remove('hidden');
  if (adminKeySession) {
    loadAdminDashboard(false);
  } else {
    $('admin-login-box').classList.remove('hidden');
    $('admin-content').classList.add('hidden');
  }
}

function exitAdminView() {
  document.documentElement.classList.remove('admin-panel-active');
  adminKeySession = '';
  localStorage.removeItem(ADMIN_SESSION_KEY);
  const url = new URL(window.location.href);
  url.searchParams.delete('adminLogin');
  url.hash = '';
  window.history.replaceState({}, '', url.pathname + url.search);
  $('admin-view').classList.add('hidden');
  if (state.token && state.user) {
    $('app-view').classList.remove('hidden');
  } else {
    $('auth-view').classList.remove('hidden');
  }
}

function logoutAdmin() {
  adminKeySession = '';
  localStorage.removeItem(ADMIN_SESSION_KEY);
  adminData = { users: [], licenses: [], payments: [] };
  const keyInput = $('admin-key-input');
  if (keyInput) keyInput.value = '';
  $('admin-content').classList.add('hidden');
  $('admin-login-box').classList.remove('hidden');
  showToast('Berhasil keluar dari Admin Panel.', 'info');
}

const ADMIN_CACHE_KEY = 'mm_admin_dashboard_cache_v1';

function applyAdminDashboardData_(data) {
  adminData = {
    users: data.users || [],
    licenses: data.licenses || [],
    payments: data.payments || [],
    pricing: data.pricing || currentPricing,
    admin_drive_folder_id: data.admin_drive_folder_id || adminData.admin_drive_folder_id || '',
  };
  if ($('admin-drive-folder-input')) {
    $('admin-drive-folder-input').value = adminData.admin_drive_folder_id || '';
  }
  if (data.pricing) {
    currentPricing = data.pricing;
    localStorage.setItem('mm_pricing_cache', JSON.stringify(currentPricing));
    applyDynamicMasters();
    renderPricingShowcase();
  }
  localStorage.setItem(ADMIN_SESSION_KEY, adminKeySession);
  $('admin-login-box').classList.add('hidden');
  $('admin-content').classList.remove('hidden');
  renderAdminDashboard();
  renderAdminMastersTable();
  requestAnimationFrame(() => updateLiquidDockPill('.admin-bottom-nav', false));
}

async function loadAdminDashboard(showToastOnOk = true) {
  let usedCache = false;
  try {
    const cached = JSON.parse(localStorage.getItem(ADMIN_CACHE_KEY) || 'null');
    if (cached && Array.isArray(cached.users)) {
      applyAdminDashboardData_(cached);
      usedCache = true;
    }
  } catch {}
  if (!usedCache) showLoading('Memuat data Admin...');
  try {
    const data = await apiCall('adminDashboard', { admin_key: adminKeySession });
    try { localStorage.setItem(ADMIN_CACHE_KEY, JSON.stringify(data)); } catch {}
    applyAdminDashboardData_(data);
    if (showToastOnOk) showToast('Data admin dimuat.', 'success');
  } catch (err) {
    if (!usedCache) {
      adminKeySession = '';
      localStorage.removeItem(ADMIN_SESSION_KEY);
      $('admin-login-box').classList.remove('hidden');
      $('admin-content').classList.add('hidden');
    }
    showToast(err.message, 'error');
  } finally {
    if (!usedCache) hideLoading();
  }
}

function renderAdminDashboard() {
  const users = adminData.users || [];
  const licenses = adminData.licenses || [];
  const payments = adminData.payments || [];

  const activeUsers = users.filter((u) => String(u.status || 'active').toLowerCase() === 'active').length;
  const smlCnt = users.filter((u) => String(u.tier || 'extra').toLowerCase() === 'small').length;
  const medCnt = users.filter((u) => String(u.tier || 'extra').toLowerCase() === 'medium').length;
  const extCnt = users.filter((u) => String(u.tier || 'extra').toLowerCase() === 'extra').length;
  const unusedLic = licenses.filter((l) => String(l.status || '').toLowerCase() === 'unused').length;
  const usedLic = licenses.filter((l) => String(l.status || '').toLowerCase() === 'used').length;
  const totalRev = payments.reduce((s, p) => s + Number(p.amount || 0), 0);

  if ($('admin-kpi-users')) $('admin-kpi-users').textContent = String(activeUsers);
  if ($('admin-kpi-users-sub')) $('admin-kpi-users-sub').textContent = `${users.length} total terdaftar`;
  if ($('admin-kpi-tiers')) $('admin-kpi-tiers').textContent = `${smlCnt} / ${medCnt} / ${extCnt}`;
  if ($('admin-kpi-licenses')) $('admin-kpi-licenses').textContent = `${unusedLic} Unused`;
  if ($('admin-kpi-licenses-sub')) $('admin-kpi-licenses-sub').textContent = `${usedLic} terpakai • ${licenses.length} total`;
  if ($('admin-kpi-revenue')) $('admin-kpi-revenue').textContent = formatMoney(totalRev);
  if ($('admin-kpi-payments-sub')) $('admin-kpi-payments-sub').textContent = `${payments.length} transaksi`;

  const uq = ($('admin-user-search')?.value || '').trim().toLowerCase();
  const utFilter = $('admin-user-tier-filter')?.value || 'all';
  const filteredUsers = users.filter((u) => {
    const tier = String(u.tier || 'extra').toLowerCase();
    const matchQ = !uq || String(u.name || '').toLowerCase().includes(uq) || String(u.email || '').toLowerCase().includes(uq) || String(u.license_code || '').toLowerCase().includes(uq);
    const matchT = utFilter === 'all' || tier === utFilter;
    return matchQ && matchT;
  });

  const usersTbody = $('tbody-admin-users');
  if (usersTbody) {
    usersTbody.innerHTML = filteredUsers.length
      ? filteredUsers.map((u) => {
          const tier = String(u.tier || 'extra').toLowerCase();
          const st = String(u.status || 'active').toLowerCase();
          const exp = u.expires_at ? formatDate(String(u.expires_at).slice(0, 10)) : 'Lifetime';
          const nextSt = st === 'active' ? 'in-active' : 'active';
          return `
            <tr>
              <td><strong>${escapeHtml(u.name || '-')}</strong><br><span class="muted" style="font-size:0.78rem">${escapeHtml(u.email)}</span></td>
              <td>
                <select class="badge" data-admin-tier="${escapeHtml(u.id)}" data-current-status="${escapeHtml(st)}" style="padding:4px 8px;border:1px solid var(--divider-color);background:var(--surface-alt);color:var(--text);border-radius:8px;font-size:0.76rem;font-weight:700">
                  <option value="small" ${tier === 'small' ? 'selected' : ''}>SMALL</option>
                  <option value="medium" ${tier === 'medium' ? 'selected' : ''}>MEDIUM</option>
                  <option value="extra" ${tier === 'extra' ? 'selected' : ''}>EXTRA</option>
                </select>
              </td>
              <td><span class="badge ${st === 'active' ? 'income' : 'expense'}">${escapeHtml(st)}</span></td>
              <td class="mono">${escapeHtml(exp)}</td>
              <td class="mono">${escapeHtml(u.license_code || '-')}</td>
              <td class="text-right">
                <div class="tx-action-btns">
                  <button type="button" class="icon-btn sm" data-admin-reset-pw="${escapeHtml(u.id)}" data-user-email="${escapeHtml(u.email)}" title="Reset Password" aria-label="Reset Password">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>
                  </button>
                  <button type="button" class="icon-btn sm ${st === 'active' ? 'text-amber' : 'text-emerald'}" data-admin-status="${escapeHtml(u.id)}" data-next-status="${nextSt}" title="${st === 'active' ? 'Nonaktifkan' : 'Aktifkan'}" aria-label="${st === 'active' ? 'Nonaktifkan' : 'Aktifkan'}">
                    ${st === 'active'
                      ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/></svg>'
                      : '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'}
                  </button>
                  <button type="button" class="icon-btn sm text-rose" data-admin-del-user="${escapeHtml(u.id)}" title="Hapus" aria-label="Hapus">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                  </button>
                </div>
              </td>
            </tr>
          `;
        }).join('')
      : '<tr><td colspan="6" class="muted text-center">Tidak ada user yang sesuai.</td></tr>';
  }

  const licFilter = $('admin-lic-filter')?.value || 'all';
  const filteredLics = licenses.filter((l) => licFilter === 'all' || String(l.status || '').toLowerCase() === licFilter);

  const licTbody = $('tbody-admin-licenses');
  if (licTbody) {
    licTbody.innerHTML = filteredLics.length
      ? filteredLics.map((l) => {
          const st = String(l.status || 'unused').toLowerCase();
          const stCls = st === 'unused' ? 'income' : st === 'used' ? 'transfer' : 'expense';
          const months = Math.round(Number(l.duration_days || 360) / 30);
          return `
            <tr>
              <td><strong class="mono">${escapeHtml(l.code)}</strong></td>
              <td>${escapeHtml(String(l.tier || '').toUpperCase())}</td>
              <td>${months} bln</td>
              <td><span class="badge ${stCls}">${escapeHtml(st)}</span></td>
              <td>${escapeHtml(l.used_by_email || '-')}</td>
              <td class="text-right">
                <div class="tx-action-btns">
                  <button type="button" class="icon-btn sm" data-copy-code="${escapeHtml(l.code)}" title="Salin Kode" aria-label="Salin Kode">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  </button>
                  ${st !== 'unused' ? `<button type="button" class="icon-btn sm ${st === 'used' ? 'text-amber' : 'text-emerald'}" data-admin-toggle-lic="${escapeHtml(l.code)}" data-next-lic="${st === 'used' ? 'in-active' : 'used'}" title="${st === 'used' ? 'Blokir' : 'Aktifkan'}" aria-label="${st === 'used' ? 'Blokir' : 'Aktifkan'}">${st === 'used'
                    ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/></svg>'
                    : '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'}</button>` : ''}
                  ${st === 'unused' ? `<button type="button" class="icon-btn sm text-rose" data-admin-del-lic="${escapeHtml(l.code)}" title="Hapus" aria-label="Hapus"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg></button>` : ''}
                </div>
              </td>
            </tr>
          `;
        }).join('')
      : '<tr><td colspan="6" class="muted text-center">Tidak ada kode lisensi.</td></tr>';
  }

  const payTbody = $('tbody-admin-payments');
  if (payTbody) {
    payTbody.innerHTML = payments.length
      ? payments.map((p) => `
          <tr>
            <td>${escapeHtml(p.buyer_email)}<br><span class="muted" style="font-size:0.75rem">${escapeHtml(p.method || '')}</span></td>
            <td>${escapeHtml(String(p.tier || '').toUpperCase())}</td>
            <td class="mono">${formatMoney(p.amount || 0)}</td>
            <td class="mono">${escapeHtml(p.license_code || '-')}</td>
          </tr>
        `).join('')
      : '<tr><td colspan="4" class="muted text-center">Belum ada riwayat pembayaran.</td></tr>';
  }

  const p = adminData.pricing || currentPricing || DEFAULT_PRICING;
  if ($('set-api-url')) $('set-api-url').value = state.apiUrl || '';
  if ($('adm-promo-banner')) $('adm-promo-banner').value = p.promo_banner || '';
  const mapTierInputs = [
    ['small', 'sml'],
    ['medium', 'med'],
    ['extra', 'ext'],
    ['family', 'fam'],
  ];
  mapTierInputs.forEach(([k, suf]) => {
    const cfg = p[k] || DEFAULT_PRICING[k];
    if ($(`adm-price-${suf}`)) $(`adm-price-${suf}`).value = formatRupiahDigits(cfg.price || 0);
    if ($(`adm-promo-${suf}`)) $(`adm-promo-${suf}`).value = formatRupiahDigits(cfg.promo_price || 0);
    if ($(`adm-label-${suf}`)) $(`adm-label-${suf}`).value = cfg.promo_label || '';
    if ($(`adm-wallets-${suf}`)) $(`adm-wallets-${suf}`).value = String(cfg.max_wallets || DEFAULT_PRICING[k].max_wallets);
  });
}

function bindAdminEvents() {
  const adminTitles = {
    masters: 'Master & User',
    licenses: 'Kode Lisensi',
    chat: 'Chat Support Member',
    payments: 'Konfirmasi Bayar',
    settings: 'Pengaturan Admin',
  };

  $('admin-auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    adminKeySession = $('admin-key-input').value.trim();
    if (!adminKeySession) return;
    await loadAdminDashboard(true);
    syncAdminBiometricKey(adminKeySession);
    pollAdminSupportNotifications();
  });

  const ADMIN_BIO_KEY = 'mm_admin_bio_vault_v1';
  const getAdminBioVault = () => {
    try { return JSON.parse(localStorage.getItem(ADMIN_BIO_KEY) || 'null'); } catch { return null; }
  };
  const syncAdminBiometricKey = (key) => {
    const v = getAdminBioVault();
    if (v && v.credIdB64 && key) {
      try { localStorage.setItem(ADMIN_BIO_KEY, JSON.stringify({ ...v, adminKey: key })); } catch {}
    }
  };
  const renderAdminBioAndNotifUi = () => {
    const v = getAdminBioVault();
    const bioBtn = $('btn-admin-biometric-login');
    const bioToggle = $('admin-biometric-toggle');
    const bioStatus = $('admin-biometric-status');
    const supported = isWebAuthnSupported();
    const enabled = Boolean(supported && v && v.credIdB64 && v.adminKey);
    if (bioBtn) {
      bioBtn.hidden = !enabled;
      bioBtn.classList.toggle('hidden', !enabled);
    }
    if (bioToggle) {
      bioToggle.checked = enabled;
      bioToggle.disabled = !supported;
    }
    if (bioStatus) {
      bioStatus.textContent = !supported
        ? 'Perangkat ini tidak mendukung WebAuthn'
        : enabled ? 'Aktif — Face ID / Sidik Jari siap digunakan' : 'Belum terdaftar di perangkat ini';
    }
    const notifStatus = $('admin-notif-status');
    const notifBtn = $('btn-admin-enable-notif');
    if (notifStatus) {
      if (!('Notification' in window)) {
        notifStatus.textContent = 'Browser tidak mendukung Notifikasi HP';
        if (notifBtn) notifBtn.disabled = true;
      } else if (Notification.permission === 'granted') {
        notifStatus.textContent = 'Notifikasi HP Admin: Aktif';
        if (notifBtn) notifBtn.textContent = 'Aktif ✓';
      } else if (Notification.permission === 'denied') {
        notifStatus.textContent = 'Notifikasi HP Admin: Diblokir di browser';
      } else {
        notifStatus.textContent = 'Notifikasi HP Admin: Belum diaktifkan';
      }
    }
  };
  renderAdminBioAndNotifUi();

  $('admin-biometric-toggle')?.addEventListener('change', async (e) => {
    if (!e.target.checked) {
      try { localStorage.removeItem(ADMIN_BIO_KEY); } catch {}
      renderAdminBioAndNotifUi();
      showToast('Login biometrik admin dinonaktifkan.', 'info');
      return;
    }
    if (!isWebAuthnSupported()) {
      e.target.checked = false;
      showToast('Perangkat ini tidak mendukung biometrik WebAuthn.', 'error');
      return;
    }
    if (!adminKeySession) {
      e.target.checked = false;
      showToast('Masuk Admin Panel terlebih dahulu.', 'error');
      return;
    }
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const cred = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: 'E-Management Money Admin', id: location.hostname },
          user: {
            id: new TextEncoder().encode('admin_panel'),
            name: 'admin@e-management.my.id',
            displayName: 'Admin Panel',
          },
          pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
          authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
          timeout: 60000,
          attestation: 'none',
        },
      });
      if (!cred || !cred.rawId) throw new Error('Dibatalkan');
      localStorage.setItem(ADMIN_BIO_KEY, JSON.stringify({
        credIdB64: bufToB64Url(cred.rawId),
        adminKey: adminKeySession,
        createdAt: Date.now(),
      }));
      renderAdminBioAndNotifUi();
      showToast('Biometrik Admin berhasil didaftarkan!', 'success');
    } catch (err) {
      e.target.checked = false;
      renderAdminBioAndNotifUi();
      showToast(String(err.message || 'Gagal mendaftarkan biometrik admin.'), 'error');
    }
  });

  $('btn-admin-biometric-login')?.addEventListener('click', async () => {
    const v = getAdminBioVault();
    if (!v || !v.credIdB64 || !v.adminKey) return;
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge,
          rpId: location.hostname,
          allowCredentials: [{ type: 'public-key', id: b64UrlToBuf(v.credIdB64) }],
          userVerification: 'required',
          timeout: 60000,
        },
      });
      if (!assertion) throw new Error('Verifikasi gagal');
      adminKeySession = v.adminKey;
      await loadAdminDashboard(true);
      pollAdminSupportNotifications();
    } catch (err) {
      showToast(String(err.message || 'Verifikasi biometrik admin dibatalkan.'), 'error');
    }
  });

  $('btn-admin-enable-notif')?.addEventListener('click', async () => {
    if (!('Notification' in window)) return;
    try {
      const perm = await Notification.requestPermission();
      renderAdminBioAndNotifUi();
      if (perm === 'granted') showToast('Notifikasi HP Admin aktif!', 'success');
    } catch {}
  });

  const handleAdminExitClick = async () => {
    $('admin-sidebar').classList.remove('open');
    $('admin-sidebar-backdrop').classList.add('hidden');
    if (await confirmAction('Keluar Admin?', 'Anda akan keluar dari sesi Admin Panel saat ini.')) {
      logoutAdmin();
    }
  };
  $('btn-admin-back').addEventListener('click', exitAdminView);
  $('btn-admin-exit').addEventListener('click', handleAdminExitClick);
  $('btn-admin-exit-mobile')?.addEventListener('click', handleAdminExitClick);
  $('btn-admin-refresh').addEventListener('click', () => {
    const btn = $('btn-admin-refresh');
    if (btn.dataset.busy === '1') return;
    btn.dataset.busy = '1';
    btn.disabled = true;
    const icon = btn.querySelector('svg');
    if (icon) icon.classList.add('loading-spinner');
    showLoading('Sinkronisasi', 'Memuat ulang halaman dan menyinkronkan data...');
    setTimeout(() => {
      window.location.reload();
    }, 450);
  });

  const syncAdminUiStyle = (val) => {
    applyUiStyle(val);
    [$('admin-ui-style'), $('admin-settings-ui-style')].forEach((sel) => {
      if (sel) {
        sel.value = val;
        syncSearchSelect(sel);
      }
    });
  };
  const currentStyle = localStorage.getItem(UI_STYLE_KEY) || 'neumorphism';
  syncAdminUiStyle(currentStyle);
  [$('admin-ui-style'), $('admin-settings-ui-style')].forEach((sel) => {
    if (sel) sel.addEventListener('change', () => syncAdminUiStyle(sel.value));
  });

  ['admin-user-search', 'admin-user-tier-filter', 'admin-lic-filter'].forEach((id) => {
    const el = $(id);
    if (el) {
      el.addEventListener('input', renderAdminDashboard);
      el.addEventListener('change', renderAdminDashboard);
    }
  });

  $('admin-view').addEventListener('change', async (e) => {
    const tierSel = e.target.closest('[data-admin-tier]');
    if (!tierSel) return;
    showLoading('Mengubah paket user...');
    try {
      await apiCall('adminSetUserStatus', {
        admin_key: adminKeySession,
        user_id: tierSel.dataset.adminTier,
        status: tierSel.dataset.currentStatus || 'active',
        tier: tierSel.value,
      });
      await loadAdminDashboard(false);
      showToast(`Paket user diubah ke ${tierSel.value.toUpperCase()}.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      hideLoading();
    }
  });

  const toggleAdminSidebar = (open) => {
    $('admin-sidebar').classList.toggle('open', open);
    $('admin-sidebar-backdrop').classList.toggle('hidden', !open);
  };
  $('btn-admin-menu-toggle').addEventListener('click', () => toggleAdminSidebar(true));
  $('btn-admin-menu-close').addEventListener('click', () => toggleAdminSidebar(false));
  $('admin-sidebar-backdrop').addEventListener('click', () => toggleAdminSidebar(false));

  let adminChatMessages = [];
  let activeAdminChatUid = '';

  const renderAdminChatInbox = () => {
    const threadsEl = $('admin-chat-threads');
    const boxEl = $('admin-chat-thread-box');
    const nameEl = $('admin-chat-active-name');
    const metaEl = $('admin-chat-active-meta');
    const sideBadge = $('admin-chat-badge-side');
    const dockBadge = $('admin-chat-badge-dock');

    const groups = new Map();
    adminChatMessages.forEach((m) => {
      if (!m.user_id) return;
      if (!groups.has(m.user_id)) {
        groups.set(m.user_id, {
          user_id: m.user_id,
          user_name: m.user_name || m.user_email || m.user_id,
          user_email: m.user_email || '',
          user_tier: m.user_tier || 'small',
          msgs: [],
          unread: 0,
        });
      }
      const g = groups.get(m.user_id);
      g.msgs.push(m);
      if (m.sender === 'user' && String(m.read_by_admin) !== 'true') g.unread += 1;
    });

    const list = Array.from(groups.values()).sort((a, b) => {
      const la = a.msgs[a.msgs.length - 1]?.created_at || '';
      const lb = b.msgs[b.msgs.length - 1]?.created_at || '';
      return lb.localeCompare(la);
    });

    const totalUnread = list.reduce((s, g) => s + g.unread, 0);
    [sideBadge, dockBadge].forEach((b) => {
      if (!b) return;
      b.textContent = String(totalUnread);
      b.hidden = totalUnread === 0;
      b.classList.toggle('hidden', totalUnread === 0);
    });

    const listQuery = ($('admin-chat-search')?.value || '').trim().toLowerCase();
    const filteredList = listQuery
      ? list.filter((g) => (
        String(g.user_name || '').toLowerCase().includes(listQuery)
        || String(g.user_email || '').toLowerCase().includes(listQuery)
        || String(g.user_tier || '').toLowerCase().includes(listQuery)
        || g.msgs.some((m) => (
          String(m.message || '').toLowerCase().includes(listQuery)
          || String(m.topic || '').toLowerCase().includes(listQuery)
        ))
      ))
      : list;

    if (threadsEl) {
      threadsEl.innerHTML = filteredList.length
        ? filteredList.map((g) => {
          const last = g.msgs[g.msgs.length - 1];
          return `
            <button type="button" class="admin-chat-thread-item ${g.user_id === activeAdminChatUid ? 'active' : ''}" data-admin-chat-uid="${escapeHtml(g.user_id)}">
              <div style="min-width:0">
                <strong style="display:block;font-size:0.86rem">${escapeHtml(g.user_name)} <span class="badge neutral" style="font-size:0.68rem">${escapeHtml(String(g.user_tier).toUpperCase())}</span></strong>
                <span class="muted" style="display:block;font-size:0.75rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px">${escapeHtml(last?.message || '')}</span>
              </div>
              ${g.unread > 0 ? `<span class="badge pending">${g.unread}</span>` : ''}
            </button>
          `;
        }).join('')
        : `<div class="muted" style="font-size:0.82rem;padding:8px">${listQuery ? 'Tidak ada user atau pesan yang cocok.' : 'Belum ada pesan support dari member.'}</div>`;
    }

    const activeGroup = groups.get(activeAdminChatUid) || filteredList[0] || list[0] || null;
    if (activeGroup) activeAdminChatUid = activeGroup.user_id;
    if (nameEl && metaEl && boxEl) {
      if (!activeGroup) {
        nameEl.textContent = 'Belum Ada Percakapan';
        metaEl.textContent = 'Pesan dari member akan muncul di sini.';
        boxEl.dataset.renderedSig = '';
        boxEl.innerHTML = '<div class="muted" style="font-size:0.82rem">Tidak ada pesan.</div>';
      } else {
        nameEl.textContent = activeGroup.user_name;
        metaEl.textContent = `${activeGroup.user_email} • Paket ${String(activeGroup.user_tier).toUpperCase()}`;
        const msgQuery = ($('admin-chat-msg-search')?.value || '').trim().toLowerCase();
        const visibleMsgs = msgQuery
          ? activeGroup.msgs.filter((m) => (
            String(m.message || '').toLowerCase().includes(msgQuery)
            || String(m.topic || '').toLowerCase().includes(msgQuery)
          ))
          : activeGroup.msgs;

        reconcileChatThread_(boxEl, visibleMsgs, {
          isAdmin: true,
          emptyText: 'Tidak ada pesan yang cocok dengan pencarian.',
          userName: activeGroup.user_name,
        });
      }
    }
  };

  const loadAdminSupportChats = async () => {
    if (!adminKeySession) return;
    try {
      const cached = JSON.parse(localStorage.getItem('mm_admin_support_cache_v1') || 'null');
      if (Array.isArray(cached) && !adminChatMessages.length) {
        adminChatMessages = cached;
        renderAdminChatInbox();
      }
    } catch {}
    try {
      const res = await apiCall('adminGetSupportChats', { admin_key: adminKeySession });
      adminChatMessages = mergePendingChatTemps_(res.messages || [], adminChatMessages, 'temp_adm_');
      try { localStorage.setItem('mm_admin_support_cache_v1', JSON.stringify(adminChatMessages)); } catch {}
      renderAdminChatInbox();
    } catch {}
  };

  const shownAdminSupportNotifIds = new Set();
  let isPollingAdminSupport = false;
  const pollAdminSupportNotifications = async () => {
    if (!adminKeySession || !isOnlineMode() || isPollingAdminSupport) return;
    isPollingAdminSupport = true;
    try {
      const res = await apiCall('adminGetSupportChats', { admin_key: adminKeySession });
      adminChatMessages = mergePendingChatTemps_(res.messages || [], adminChatMessages, 'temp_adm_');
      try { localStorage.setItem('mm_admin_support_cache_v1', JSON.stringify(adminChatMessages)); } catch {}
      renderAdminChatInbox();
      const unreadFromUsers = adminChatMessages.filter((m) => m.sender === 'user' && String(m.read_by_admin) !== 'true');
      for (const m of unreadFromUsers) {
        if (shownAdminSupportNotifIds.has(m.id)) continue;
        shownAdminSupportNotifIds.add(m.id);
        await showPhonePushNotification(
          `Pesan Support: ${m.user_name || m.user_email || 'Member'}`,
          m.message || 'Pesan baru',
          `adm_sup_${m.id}`,
          { type: 'admin_support', user_id: m.user_id }
        );
      }
    } catch {} finally {
      isPollingAdminSupport = false;
    }
  };
  if (adminKeySession) pollAdminSupportNotifications();
  setInterval(() => {
    if (adminKeySession && isAdminRouteActive() && document.visibilityState === 'visible') {
      pollAdminSupportNotifications();
    }
  }, 5000);

  const setAdminTab = (target) => {
    const resolved = target === 'users' ? 'masters' : target;
    if (!resolved || !$(`admin-tab-${resolved}`)) return;
    document.querySelectorAll('[data-admin-tab]').forEach((b) => b.classList.toggle('active', b.dataset.adminTab === resolved));
    updateLiquidDockPill('.admin-bottom-nav', true);
    document.querySelectorAll('.admin-tab-panel').forEach((p) => p.classList.add('hidden'));
    $(`admin-tab-${resolved}`).classList.remove('hidden');
    $('admin-page-title').textContent = adminTitles[resolved] || 'Admin Panel';
    try { localStorage.setItem('mm_admin_active_tab', resolved); } catch (_) {}
    if (resolved === 'chat') {
      document.querySelector('.admin-chat-layout')?.classList.remove('mobile-thread-open');
      loadAdminSupportChats();
      scrollChatToBottom_($('admin-chat-thread-box'));
    }
  };

  document.querySelectorAll('[data-admin-subview]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.adminSubview;
      document.querySelectorAll('[data-admin-subview]').forEach((b) => b.classList.toggle('active', b.dataset.adminSubview === view));
      $('admin-subview-users')?.classList.toggle('hidden', view !== 'users');
      $('admin-subview-data')?.classList.toggle('hidden', view !== 'data');
    });
  });

  $('btn-admin-chat-refresh')?.addEventListener('click', () => loadAdminSupportChats());
  $('admin-chat-search')?.addEventListener('input', () => renderAdminChatInbox());
  $('admin-chat-msg-search')?.addEventListener('input', () => renderAdminChatInbox());

  $('btn-admin-chat-back')?.addEventListener('click', () => {
    document.querySelector('.admin-chat-layout')?.classList.remove('mobile-thread-open');
  });

  $('admin-chat-threads')?.addEventListener('click', async (e) => {
    const item = e.target.closest('[data-admin-chat-uid]');
    if (!item) return;
    activeAdminChatUid = item.dataset.adminChatUid;
    document.querySelector('.admin-chat-layout')?.classList.add('mobile-thread-open');
    renderAdminChatInbox();
    scrollChatToBottom_($('admin-chat-thread-box'));
    try {
      await apiCall('adminMarkSupportRead', { admin_key: adminKeySession, user_id: activeAdminChatUid });
      adminChatMessages.forEach((m) => {
        if (m.user_id === activeAdminChatUid && m.sender === 'user') m.read_by_admin = true;
      });
      renderAdminChatInbox();
    } catch {}
  });

  let pendingAdminChatAttachment = null;
  const clearAdminChatAttachment = () => {
    pendingAdminChatAttachment = null;
    if ($('admin-chat-attach-input')) $('admin-chat-attach-input').value = '';
    const thumb = $('admin-chat-attach-thumb');
    if (thumb) {
      thumb.src = '';
      thumb.classList.add('hidden');
    }
    if ($('admin-chat-attach-preview')) $('admin-chat-attach-preview').classList.add('hidden');
  };

  $('btn-admin-chat-attach')?.addEventListener('click', () => {
    if (!String(adminData.admin_drive_folder_id || '').trim()) {
      showToast('Link Folder Google Drive Admin belum dipasang. Pasang di Pengaturan Admin terlebih dahulu.', 'warning');
      return;
    }
    $('admin-chat-attach-input')?.click();
  });

  $('admin-chat-attach-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      pendingAdminChatAttachment = await fileToChatAttachment_(file);
      if ($('admin-chat-attach-name')) $('admin-chat-attach-name').textContent = file.name;
      const thumb = $('admin-chat-attach-thumb');
      if (thumb) {
        if (String(pendingAdminChatAttachment.mimeType || '').startsWith('image/')) {
          thumb.src = `data:${pendingAdminChatAttachment.mimeType};base64,${pendingAdminChatAttachment.base64}`;
          thumb.classList.remove('hidden');
        } else {
          thumb.src = '';
          thumb.classList.add('hidden');
        }
      }
      $('admin-chat-attach-preview')?.classList.remove('hidden');
    } catch (err) {
      clearAdminChatAttachment();
      showToast(err.message, 'error');
    }
  });

  $('btn-admin-chat-attach-clear')?.addEventListener('click', clearAdminChatAttachment);

  $('admin-drive-folder-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const raw = ($('admin-drive-folder-input')?.value || '').trim();
    showLoading('Menyimpan folder Google Drive Admin...');
    try {
      const res = await apiCall('adminSaveDriveFolder', {
        admin_key: adminKeySession,
        drive_folder_id: raw,
      });
      adminData.admin_drive_folder_id = res.admin_drive_folder_id || '';
      if ($('admin-drive-folder-input')) $('admin-drive-folder-input').value = adminData.admin_drive_folder_id;
      try { localStorage.setItem(ADMIN_CACHE_KEY, JSON.stringify(adminData)); } catch {}
      showToast('Folder Google Drive Admin berhasil disimpan.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      hideLoading();
    }
  });

  $('admin-chat-reply-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const inp = $('admin-chat-reply-input');
    const message = (inp?.value || '').trim();
    const att = pendingAdminChatAttachment;
    if (!activeAdminChatUid || (!message && !att)) {
      showToast('Pilih member dan tulis balasan atau lampirkan file.', 'info');
      return;
    }
    if (att && !String(adminData.admin_drive_folder_id || '').trim()) {
      showToast('Link Folder Google Drive Admin belum dipasang. Pasang di Pengaturan Admin terlebih dahulu.', 'warning');
      return;
    }
    const targetUid = activeAdminChatUid;
    const localThumb = (att && String(att.mimeType || '').startsWith('image/'))
      ? `data:${att.mimeType};base64,${att.base64}`
      : '';
    const tempId = `temp_adm_${Date.now()}`;
    const tempMsg = {
      id: tempId,
      user_id: targetUid,
      sender: 'admin',
      message: message || `[Lampiran] ${att.filename}`,
      attachment_name: att ? att.filename : '',
      attachment_url: att ? 'temp://uploading' : '',
      attachment_file_id: '',
      attachment_mime: att ? att.mimeType : '',
      local_thumb: localThumb,
      read_by_admin: true,
      created_at: new Date().toISOString(),
    };
    if (inp) inp.value = '';
    clearAdminChatAttachment();
    adminChatMessages.push(tempMsg);
    adminChatMessages.forEach((m) => {
      if (m.user_id === targetUid && m.sender === 'user') m.read_by_admin = true;
    });
    renderAdminChatInbox();

    try {
      const res = await apiCall('adminReplySupportChat', {
        admin_key: adminKeySession,
        user_id: targetUid,
        message,
        attachment: att || undefined,
      });
      const idx = adminChatMessages.findIndex((m) => m.id === tempId);
      if (res && res.item) {
        if (localThumb) {
          res.item.local_thumb = localThumb;
          if (res.item.attachment_file_id) {
            window._chatThumbCache.set(res.item.attachment_file_id, localThumb);
          }
        }
        if (idx >= 0) adminChatMessages[idx] = res.item;
        else adminChatMessages.push(res.item);
      }
      try { localStorage.setItem('mm_admin_support_cache_v1', JSON.stringify(adminChatMessages)); } catch {}
      renderAdminChatInbox();
    } catch (err) {
      adminChatMessages = adminChatMessages.filter((m) => m.id !== tempId);
      if (inp && !inp.value) inp.value = message;
      renderAdminChatInbox();
      showToast(err.message || 'Gagal mengirim balasan.', 'error');
    }
  });

  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setAdminTab(btn.dataset.adminTab);
      toggleAdminSidebar(false);
    });
  });

  try {
    const savedTab = localStorage.getItem('mm_admin_active_tab');
    if (savedTab) setAdminTab(savedTab);
  } catch (_) {}

  $('admin-gen-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Membuat...', async () => {
      try {
        const res = await apiCall('adminGenerateCodes', {
          admin_key: adminKeySession,
          tier: $('admin-gen-tier').value,
          count: Number($('admin-gen-count').value || 5),
        });
        adminData.licenses = res.licenses || adminData.licenses;
        renderAdminDashboard();
        showToast(`${(res.codes || []).length} kode lisensi dibuat.`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  $('btn-admin-del-unused').addEventListener('click', async () => {
    if (!(await confirmAction('Hapus Semua Unused?', 'Semua kode lisensi yang belum dipakai akan dihapus permanen.'))) return;
    showLoading('Menghapus kode unused...');
    try {
      const res = await apiCall('adminDeleteUnusedLicenses', { admin_key: adminKeySession });
      await loadAdminDashboard(false);
      showToast(`${res.deleted || 0} kode unused dihapus.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      hideLoading();
    }
  });

  $('admin-pay-email')?.addEventListener('input', () => {
    const infoEl = $('admin-pay-ref-info');
    if (!infoEl) return;
    const email = $('admin-pay-email').value.trim().toLowerCase();
    const u = (adminData?.users || []).find((x) => String(x.email || '').trim().toLowerCase() === email);
    const pct = Number(u?.referral_discount_pct || 0);
    const qCount = Number(u?.referral_qualified_count || 0);
    if (u && pct > 0) {
      infoEl.textContent = `Diskon Referral Aktif: ${pct}% (${qCount}/10 teman) — otomatis terpakai & reset 0/10 setelah konfirmasi.`;
      infoEl.classList.remove('hidden');
    } else {
      infoEl.textContent = '';
      infoEl.classList.add('hidden');
    }
  });

  $('admin-payment-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Memproses...', async () => {
      try {
        const res = await apiCall('adminConfirmPayment', {
          admin_key: adminKeySession,
          buyer_email: $('admin-pay-email').value.trim(),
          tier: $('admin-pay-tier').value,
          amount: parseRupiah($('admin-pay-amount').value),
          method: $('admin-pay-method').value.trim(),
          notes: $('admin-pay-notes').value.trim(),
        });
        $('admin-payment-form').reset();
        await loadAdminDashboard(false);
        const refNote = res.referral_used?.discount_pct > 0
          ? ` (Diskon referral ${res.referral_used.discount_pct}% terpakai & reset 0/10)`
          : '';
        showToast(`Pembayaran dikonfirmasi! Kode: ${res.license_code}${refNote}`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  if ($('admin-pricing-form')) {
    $('admin-pricing-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('button[type="submit"]');
      await withSubmitLock(btn, 'Menyimpan...', async () => {
        try {
          const pricing = {
            promo_banner: $('adm-promo-banner').value.trim(),
            small: {
              price: parseRupiah($('adm-price-sml').value),
              promo_price: parseRupiah($('adm-promo-sml').value),
              promo_label: $('adm-label-sml').value.trim(),
              max_wallets: Math.max(1, Number($('adm-wallets-sml').value || 3)),
            },
            medium: {
              price: parseRupiah($('adm-price-med').value),
              promo_price: parseRupiah($('adm-promo-med').value),
              promo_label: $('adm-label-med').value.trim(),
              max_wallets: Math.max(1, Number($('adm-wallets-med').value || 5)),
            },
            extra: {
              price: parseRupiah($('adm-price-ext').value),
              promo_price: parseRupiah($('adm-promo-ext').value),
              promo_label: $('adm-label-ext').value.trim(),
              max_wallets: Math.max(1, Number($('adm-wallets-ext').value || 10)),
            },
            family: {
              price: parseRupiah($('adm-price-fam')?.value || 399000),
              promo_price: parseRupiah($('adm-promo-fam')?.value || 0),
              promo_label: ($('adm-label-fam')?.value || '').trim(),
              max_wallets: Math.max(1, Number($('adm-wallets-fam')?.value || 15)),
            },
            masters: currentPricing.masters || DEFAULT_MASTERS,
          };
          const res = await apiCall('adminSavePricing', { admin_key: adminKeySession, pricing });
          currentPricing = res.pricing || pricing;
          adminData.pricing = currentPricing;
          localStorage.setItem('mm_pricing_cache', JSON.stringify(currentPricing));
          applyDynamicMasters();
          renderPricingShowcase();
          showToast('Pengaturan harga & paket disimpan.', 'success');
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  }

  const resetMasterForm = () => {
    if (!$('admin-masters-form')) return;
    $('admin-masters-form').reset();
    $('adm-master-edit-idx').value = '-1';
    $('adm-master-edit-kind').value = '';
    $('adm-master-kind').value = activeAdminMasterTab;
    $('adm-master-status').value = 'active';
    const kindLabels = { banks: 'Bank / E-Wallet', categories: 'Kategori', payment_methods: 'Cara Bayar' };
    $('admin-master-form-title').textContent = `Tambah Master ${kindLabels[activeAdminMasterTab] || 'Data'}`;
    $('btn-master-cancel')?.classList.add('hidden');
    syncSearchSelect($('adm-master-status'));
  };

  const persistAdminMasters = async (nextMasters, successMsg) => {
    const pricing = { ...currentPricing, masters: nextMasters };
    const res = await apiCall('adminSavePricing', { admin_key: adminKeySession, pricing });
    currentPricing = res.pricing || pricing;
    adminData.pricing = currentPricing;
    localStorage.setItem('mm_pricing_cache', JSON.stringify(currentPricing));
    applyDynamicMasters();
    showToast(successMsg, 'success');
  };

  document.querySelectorAll('[data-admin-master-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeAdminMasterTab = btn.dataset.adminMasterTab || 'banks';
      resetMasterForm();
      renderAdminMastersTable();
    });
  });

  $('btn-master-cancel')?.addEventListener('click', resetMasterForm);

  if ($('admin-masters-form')) {
    $('admin-masters-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const kind = $('adm-master-kind').value;
      const name = $('adm-master-name').value.trim();
      const active = $('adm-master-status').value !== 'inactive';
      if (!name) return;
      const editIdx = Number($('adm-master-edit-idx').value ?? -1);
      const editKind = $('adm-master-edit-kind').value;
      const btn = e.target.querySelector('button[type="submit"]');

      await withSubmitLock(btn, 'Menyimpan...', async () => {
        try {
          const nextMasters = {
            banks: getMasterEntries('banks'),
            categories: getMasterEntries('categories'),
            payment_methods: getMasterEntries('payment_methods'),
          };
          if (editIdx >= 0 && editKind && nextMasters[editKind]) {
            if (editKind === kind) {
              nextMasters[kind][editIdx] = { name, active };
            } else {
              nextMasters[editKind].splice(editIdx, 1);
              nextMasters[kind].push({ name, active });
            }
          } else {
            nextMasters[kind].push({ name, active });
          }
          await persistAdminMasters(nextMasters, editIdx >= 0 ? 'Data Master diperbarui.' : 'Data Master ditambahkan.');
          resetMasterForm();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  }

  $('tbody-admin-masters')?.addEventListener('click', async (ev) => {
    const editBtn = ev.target.closest('[data-master-edit]');
    if (editBtn) {
      const [kind, idxStr] = editBtn.dataset.masterEdit.split(':');
      const idx = Number(idxStr);
      const item = getMasterEntries(kind)[idx];
      if (!item) return;
      $('adm-master-edit-idx').value = String(idx);
      $('adm-master-edit-kind').value = kind;
      $('adm-master-kind').value = kind;
      $('adm-master-name').value = item.name;
      $('adm-master-status').value = item.active !== false ? 'active' : 'inactive';
      $('admin-master-form-title').textContent = `Edit Data Master: ${item.name}`;
      $('btn-master-cancel')?.classList.remove('hidden');
      syncSearchSelect($('adm-master-status'));
      $('adm-master-name').focus();
      return;
    }

    const toggleBtn = ev.target.closest('[data-master-toggle]');
    if (toggleBtn) {
      const [kind, idxStr] = toggleBtn.dataset.masterToggle.split(':');
      const idx = Number(idxStr);
      const nextMasters = {
        banks: getMasterEntries('banks'),
        categories: getMasterEntries('categories'),
        payment_methods: getMasterEntries('payment_methods'),
      };
      const item = nextMasters[kind]?.[idx];
      if (!item) return;
      item.active = item.active === false;
      showLoading('Memperbarui status...');
      try {
        await persistAdminMasters(nextMasters, `Status "${item.name}" diubah ke ${item.active ? 'Active' : 'In-Active'}.`);
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        hideLoading();
      }
      return;
    }

    const delBtn = ev.target.closest('[data-master-del]');
    if (delBtn) {
      const [kind, idxStr] = delBtn.dataset.masterDel.split(':');
      const idx = Number(idxStr);
      const list = getMasterEntries(kind);
      const item = list[idx];
      if (!item) return;
      if (list.length <= 1) {
        showToast('Minimal harus tersisa 1 item pada setiap jenis master.', 'error');
        return;
      }
      if (!(await confirmAction('Hapus Data Master?', `Hapus "${item.name}" dari daftar master?`))) return;
      const nextMasters = {
        banks: getMasterEntries('banks'),
        categories: getMasterEntries('categories'),
        payment_methods: getMasterEntries('payment_methods'),
      };
      nextMasters[kind].splice(idx, 1);
      showLoading('Menghapus data master...');
      try {
        await persistAdminMasters(nextMasters, `"${item.name}" dihapus dari Data Master.`);
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        hideLoading();
      }
    }
  });

  $('admin-key-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const newKey = $('admin-new-key').value.trim();
    if (newKey.length < 6) return;
    const btn = e.target.querySelector('button[type="submit"]');
    await withSubmitLock(btn, 'Menyimpan...', async () => {
      try {
        await apiCall('adminUpdateKey', { admin_key: adminKeySession, new_key: newKey });
        adminKeySession = newKey;
        localStorage.setItem(ADMIN_SESSION_KEY, newKey);
        $('admin-key-form').reset();
        showToast('Admin Key berhasil diperbarui.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  if ($('admin-reset-pw-form')) {
    $('admin-reset-pw-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const userId = $('admin-reset-pw-user-id').value;
      const newPassword = $('admin-reset-pw-input').value;
      if (!userId || newPassword.length < 6) return;
      const btn = e.target.querySelector('button[type="submit"]');
      await withSubmitLock(btn, 'Menyimpan...', async () => {
        try {
          const res = await apiCall('adminResetUserPassword', {
            admin_key: adminKeySession,
            user_id: userId,
            new_password: newPassword,
          });
          closeModal('modal-admin-reset-pw');
          showToast(`Password user ${res.email || ''} berhasil direset.`, 'success');
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  }

  $('admin-view').addEventListener('click', async (e) => {
    const resetPwBtn = e.target.closest('[data-admin-reset-pw]');
    if (resetPwBtn) {
      $('admin-reset-pw-form').reset();
      $('admin-reset-pw-user-id').value = resetPwBtn.dataset.adminResetPw;
      $('admin-reset-pw-email').textContent = resetPwBtn.dataset.userEmail || '-';
      openModal('modal-admin-reset-pw');
      return;
    }
    const copyBtn = e.target.closest('[data-copy-code]');
    if (copyBtn) {
      await navigator.clipboard.writeText(copyBtn.dataset.copyCode);
      showToast(`Kode ${copyBtn.dataset.copyCode} disalin.`, 'success');
      return;
    }

    const stBtn = e.target.closest('[data-admin-status]');
    if (stBtn) {
      showLoading('Memperbarui status user...');
      try {
        await apiCall('adminSetUserStatus', {
          admin_key: adminKeySession,
          user_id: stBtn.dataset.adminStatus,
          status: stBtn.dataset.nextStatus,
        });
        await loadAdminDashboard(false);
        showToast('Status user diperbarui.', 'success');
      } catch (err) { showToast(err.message, 'error'); } finally { hideLoading(); }
      return;
    }

    const delUserBtn = e.target.closest('[data-admin-del-user]');
    if (delUserBtn && (await confirmAction('Hapus User?', 'User dan seluruh datanya di spreadsheet akan dihapus permanen.'))) {
      showLoading('Menghapus user...');
      try {
        await apiCall('adminDeleteUser', { admin_key: adminKeySession, user_id: delUserBtn.dataset.adminDelUser });
        await loadAdminDashboard(false);
        showToast('User berhasil dihapus.', 'success');
      } catch (err) { showToast(err.message, 'error'); } finally { hideLoading(); }
      return;
    }

    const toggleLicBtn = e.target.closest('[data-admin-toggle-lic]');
    if (toggleLicBtn) {
      showLoading('Mengubah status lisensi...');
      try {
        await apiCall('adminDeactivateLicense', {
          admin_key: adminKeySession,
          code: toggleLicBtn.dataset.adminToggleLic,
          target_status: toggleLicBtn.dataset.nextLic,
        });
        await loadAdminDashboard(false);
        showToast('Status lisensi diperbarui.', 'success');
      } catch (err) { showToast(err.message, 'error'); } finally { hideLoading(); }
      return;
    }

    const delLicBtn = e.target.closest('[data-admin-del-lic]');
    if (delLicBtn && (await confirmAction('Hapus Kode?', 'Kode lisensi ini akan dihapus.'))) {
      showLoading('Menghapus kode...');
      try {
        await apiCall('adminDeleteLicense', { admin_key: adminKeySession, code: delLicBtn.dataset.adminDelLic });
        await loadAdminDashboard(false);
        showToast('Kode lisensi dihapus.', 'success');
      } catch (err) { showToast(err.message, 'error'); } finally { hideLoading(); }
    }
  });
}

// --- Service Worker & Polling Notifications (Paket Extra - Langganan Bersama) ---
let swReg = null;
let notifTimer = null;
const shownNotifIds = new Set();

function updateNotifButtonVisibility() {
  const granted = ('Notification' in window) && Notification.permission === 'granted';
  ['btn-enable-notif', 'btn-enable-notif-goal'].forEach((id) => {
    const btn = $(id);
    if (btn) btn.classList.toggle('hidden', granted);
  });
}

async function refreshPermissionsUi() {
  const applyBadge = (badgeId, btnId, status) => {
    const badge = $(badgeId);
    const btn = $(btnId);
    if (badge) {
      if (status === 'granted') {
        badge.textContent = 'Aktif';
        badge.className = 'badge income';
      } else if (status === 'disabled') {
        badge.textContent = 'Nonaktif';
        badge.className = 'badge neutral';
      } else if (status === 'denied') {
        badge.textContent = 'Ditolak';
        badge.className = 'badge expense';
      } else {
        badge.textContent = 'Belum Aktif';
        badge.className = 'badge neutral';
      }
    }
    if (btn) {
      btn.textContent = status === 'granted' ? 'Nonaktifkan' : 'Izinkan';
      btn.className = status === 'granted' ? 'btn btn-danger-outline' : 'btn btn-outline';
      btn.disabled = false;
    }
  };

  // 1. Camera
  let camStatus = localStorage.getItem('mm_perm_camera') || 'prompt';
  if (camStatus !== 'disabled' && navigator.permissions && navigator.permissions.query) {
    try {
      const q = await navigator.permissions.query({ name: 'camera' });
      camStatus = q.state;
      if (q.state === 'granted' || q.state === 'denied') {
        localStorage.setItem('mm_perm_camera', q.state);
      }
    } catch (_) {}
  }
  applyBadge('perm-status-camera', 'btn-perm-camera', camStatus);

  // 2. Gyro
  const needsOrientPerm = typeof window.DeviceOrientationEvent !== 'undefined'
    && typeof window.DeviceOrientationEvent.requestPermission === 'function';
  let gyroStatus = localStorage.getItem('mm_perm_gyro') || (needsOrientPerm ? 'prompt' : 'granted');
  if (gyroStatus !== 'disabled' && localStorage.getItem('mm_gyro_denied') === '1') gyroStatus = 'denied';
  applyBadge('perm-status-gyro', 'btn-perm-gyro', gyroStatus);

  // 3. Notifications
  let notifStatus = localStorage.getItem('mm_perm_notif') || 'prompt';
  if (notifStatus !== 'disabled' && 'Notification' in window) {
    notifStatus = Notification.permission === 'default' ? 'prompt' : Notification.permission;
    if (notifStatus === 'granted' || notifStatus === 'denied') {
      localStorage.setItem('mm_perm_notif', notifStatus);
    }
  }
  applyBadge('perm-status-notif', 'btn-perm-notif', notifStatus);
}

let pendingAppUpdate = null;

function isBetaOptIn() {
  try { return localStorage.getItem('mm_beta_optin') === '1'; } catch { return false; }
}

function getEffectiveAppVersion() {
  try {
    if (document.documentElement.classList.contains('admin-panel-active') || (typeof window !== 'undefined' && window.location && window.location.search && window.location.search.includes('admin=1'))) {
      return '2.0.0';
    }
    let best = APP_VERSION;
    const installedStable = localStorage.getItem('mm_installed_version') || '';
    if (installedStable && compareSemver(installedStable, best) > 0) {
      best = installedStable;
    }
    if (isBetaOptIn()) {
      const installedBeta = localStorage.getItem('mm_installed_beta_version') || '';
      if (installedBeta && compareSemver(installedBeta, best) > 0) {
        best = installedBeta;
      }
    }
    return best;
  } catch {}
  return APP_VERSION;
}

function isV101Active() { return true; }
function isBeta102Active() { return true; }
function isBeta102b2Active() { return true; }
function isBeta103Active() { return true; }
function isBeta103b2Active() { return true; }
function isBeta200Active() { return true; }
function isBeta202Active() { return true; }
function isBeta300Active() { return true; }
function isBeta400Active() { return true; }
function isBeta500Active() { return true; }

function isBeta600Active() {
  return compareSemver(getEffectiveAppVersion(), '6.0.0-beta.1') >= 0;
}

function sanitizeSafeUrl_(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^(https?:\/\/|blob:|data:image\/(png|jpeg|jpg|webp|gif);base64,)/i.test(s)) return s;
  return '';
}

function stripDangerousKeys_(val) {
  if (!val || typeof val !== 'object') return val;
  if (Array.isArray(val)) return val.map(stripDangerousKeys_);
  const out = {};
  for (const k of Object.keys(val)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    out[k] = stripDangerousKeys_(val[k]);
  }
  return out;
}

const LIQUID_DOCK_VERSION = '1.0.3-beta.1';
const LIQUID_DOCK_THEMES = ['liquidglass', 'glassesbubble'];
const LIQUID_DOCK_TINT_KEY = 'mm_liquid_dock_tint_v1';

function isLiquidDockTheme_() {
  const s = document.documentElement.getAttribute('data-ui-style') || '';
  if (s === 'aurora' || s === 'galaxy') return isBeta200Active() || document.documentElement.classList.contains('admin-panel-active');
  return LIQUID_DOCK_THEMES.includes(s);
}

function isLiquidDockActive_() {
  if (typeof isBeta600Active === 'function' && isBeta600Active()) return false;
  if (!isLiquidDockTheme_()) return false;
  if (document.documentElement.classList.contains('admin-panel-active')) return true;
  return compareSemver(getEffectiveAppVersion(), LIQUID_DOCK_VERSION) >= 0;
}

function getLiquidDockTint_() {
  try {
    const v = parseFloat(localStorage.getItem(LIQUID_DOCK_TINT_KEY));
    if (Number.isFinite(v)) return Math.max(0, Math.min(1, v));
  } catch {}
  return 0.35;
}

function applyLiquidDockTint_(val) {
  const clamped = Math.max(0, Math.min(1, Number(val)));
  document.documentElement.style.setProperty('--glass-tint', String(clamped));
  try { localStorage.setItem(LIQUID_DOCK_TINT_KEY, String(clamped)); } catch {}
  const input = $('set-liquid-dock-tint');
  const label = $('liquid-dock-tint-val');
  if (input && String(input.value) !== String(clamped)) input.value = String(clamped);
  if (label) label.textContent = `${Math.round(clamped * 100)}%`;
}

function syncLiquidDockGate_() {
  const active = isLiquidDockActive_();
  const root = document.documentElement;
  if (active) {
    root.setAttribute('data-liquid-dock', 'on');
    applyLiquidDockTint_(getLiquidDockTint_());
  } else {
    root.removeAttribute('data-liquid-dock');
    document.querySelectorAll('.mobile-bottom-nav, .admin-bottom-nav').forEach((nav) => {
      if (isBeta300Active() && !nav.classList.contains('admin-bottom-nav')) return;
      nav.classList.remove('is-scroll-compact');
      const pill = nav.querySelector('.dock-liquid-pill');
      if (pill) {
        pill.style.setProperty('--pill-opacity', '0');
        pill.classList.remove('is-flowing', 'is-dragging');
      }
      nav.querySelectorAll('.bottom-nav-btn').forEach((b) => b.classList.remove('is-lens-hover', 'is-popping'));
    });
  }
  const wrap = $('liquid-dock-tint-wrap');
  if (wrap) wrap.classList.toggle('hidden', !active);
  initLiquidGyroRefraction_(active);
  if (active || isBeta300Active()) {
    updateLiquidDockPill('.mobile-bottom-nav:not(.admin-bottom-nav)', false);
  }
  if (active) {
    updateLiquidDockPill('.admin-bottom-nav', false);
  }
}

function syncBetaUiClass() {
  try {
    document.documentElement.classList.toggle('beta-103-active', isBeta103Active());
    document.documentElement.classList.toggle('beta-103-b2-active', isBeta103b2Active());
    const v3On = isBeta300Active();
    const v4On = isBeta400Active();
    const v5On = typeof isBeta500Active === 'function' && isBeta500Active();
    const v6On = typeof isBeta600Active === 'function' && isBeta600Active();
    document.documentElement.classList.toggle('beta-200-active', isBeta200Active() && !v3On);
    document.documentElement.classList.toggle('beta-300-active', v3On);
    document.documentElement.classList.toggle('beta-400-active', v4On);
    document.documentElement.classList.toggle('beta-500-active', v5On);
    document.documentElement.classList.toggle('beta-600-active', v6On);
    if (typeof window.mmSyncV6Beta === 'function') window.mmSyncV6Beta(v6On);
    if (v3On && typeof applyFontSize === 'function') applyFontSize('small');
    if (typeof syncAiProviderLabels === 'function') syncAiProviderLabels();
    syncLiquidDockGate_();
    applyTheme(localStorage.getItem(THEME_KEY) || 'light');
    if (typeof syncIhsgCards_ === 'function') syncIhsgCards_();
    if (typeof renderCashflowChart === 'function' && $('cashflow-chart')) renderCashflowChart();
  } catch {}
}

function spawnDockRipple_(btn, clientX, clientY) {
  if (!btn || !isLiquidDockActive_()) return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const r = btn.getBoundingClientRect();
  const ripple = document.createElement('span');
  ripple.className = 'dock-ripple';
  ripple.style.left = `${clientX ? (clientX - r.left) : (r.width / 2)}px`;
  ripple.style.top = `${clientY ? (clientY - r.top) : (r.height / 2)}px`;
  btn.appendChild(ripple);
  setTimeout(() => ripple.remove(), 520);
}

function updateLiquidDockPill(navSelector, animate = true) {
  const nav = document.querySelector(navSelector);
  const pill = nav ? nav.querySelector('.dock-liquid-pill') : null;
  if (!nav || !pill) return;
  const isV3Nav = typeof isBeta300Active === 'function' && isBeta300Active() && !nav.classList.contains('admin-bottom-nav');
  if (!isLiquidDockActive_() && !isV3Nav) {
    pill.style.setProperty('--pill-opacity', '0');
    return;
  }
  const activeBtn = Array.from(nav.querySelectorAll('.bottom-nav-btn.active')).find((b) => b.getBoundingClientRect().width > 0);
  if (!activeBtn || (!isV3Nav && activeBtn.classList.contains('v2-dock-settings-circle'))) {
    pill.style.setProperty('--pill-opacity', '0');
    return;
  }
  const navRect = nav.getBoundingClientRect();
  const btnRect = activeBtn.getBoundingClientRect();
  if (btnRect.width <= 0 || navRect.width <= 0) return;

  if (isV3Nav) {
    if (pill._anim) { pill._anim.cancel(); pill._anim = null; }
    const applyV3Pos = () => {
      const curActive = Array.from(nav.querySelectorAll('.bottom-nav-btn.active')).find((b) => b.offsetWidth > 0);
      if (!curActive) return;
      const x = Math.round(curActive.offsetLeft);
      const w = Math.max(40, Math.round(curActive.offsetWidth));
      pill.style.setProperty('--pill-x', `${x}px`);
      pill.style.setProperty('--pill-w', `${w}px`);
      pill.style.setProperty('--pill-opacity', '1');
    };
    if (animate && typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(applyV3Pos);
    } else {
      applyV3Pos();
    }
    return;
  }

  const nextX = Math.round(btnRect.left - navRect.left + 2);
  const nextW = Math.max(40, Math.round(btnRect.width - 4));
  const rawPrevX = parseFloat(pill.style.getPropertyValue('--pill-x'));
  const rawPrevW = parseFloat(pill.style.getPropertyValue('--pill-w'));
  const prevX = Number.isFinite(rawPrevX) ? rawPrevX : nextX;
  const prevW = Number.isFinite(rawPrevW) ? rawPrevW : nextW;
  const dist = Math.abs(nextX - prevX);
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  pill.style.setProperty('--pill-x', `${nextX}px`);
  pill.style.setProperty('--pill-w', `${nextW}px`);
  pill.style.setProperty('--pill-opacity', '1');

  if (animate && !reducedMotion && (dist > 2 || Math.abs(nextW - prevW) > 2) && typeof pill.animate === 'function') {
    const stretch = Math.min(1.36, 1.08 + (dist / Math.max(1, navRect.width)) * 0.42);
    const dur = Math.min(600, Math.max(450, Math.round(450 + dist * 0.45)));
    pill.classList.add('is-flowing');
    if (pill._anim) pill._anim.cancel();
    const midX = Math.round((prevX + nextX) / 2);
    const overshoot = nextX === prevX ? 0 : (nextX > prevX ? 3 : -3);
    const keyframes = [
      { transform: `translate3d(${prevX}px, 0, 0) scaleX(1)` },
      { transform: `translate3d(${midX}px, 0, 0) scaleX(${stretch.toFixed(2)})`, offset: 0.42 },
      { transform: `translate3d(${nextX + overshoot}px, 0, 0) scaleX(0.96)`, offset: 0.78 },
      { transform: `translate3d(${nextX}px, 0, 0) scaleX(1)` }
    ];
    pill._anim = pill.animate(keyframes, {
      duration: dur,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'none'
    });
    clearTimeout(pill._flowTimer);
    pill._flowTimer = setTimeout(() => pill.classList.remove('is-flowing'), dur);

    activeBtn.classList.remove('is-popping');
    void activeBtn.offsetWidth;
    activeBtn.classList.add('is-popping');
    setTimeout(() => activeBtn.classList.remove('is-popping'), 480);
  }
}

function initLiquidDockSwipe_(navSelector) {
  const nav = document.querySelector(navSelector);
  if (!nav || nav._liquidSwipeInit) return;
  nav._liquidSwipeInit = true;

  let startX = 0;
  let startY = 0;
  let basePillX = 0;
  let basePillW = 64;
  let dragging = false;
  let navRect = null;
  let btns = [];
  let btnCenters = [];
  let minDragX = 0;
  let maxDragX = 0;
  let lastHoverBtn = null;
  let moveRaf = 0;
  let latestClientX = 0;
  const getPill = () => nav.querySelector('.dock-liquid-pill');

  const canSwipeDock = () => isLiquidDockActive_() || (typeof isBeta300Active === 'function' && isBeta300Active() && !nav.classList.contains('admin-bottom-nav'));

  nav.addEventListener('pointerdown', (e) => {
    if (!canSwipeDock()) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    const btn = e.target.closest?.('.bottom-nav-btn');
    if (btn) spawnDockRipple_(btn, e.clientX, e.clientY);
    const pill = getPill();
    if (!pill) return;
    const isV3Nav = typeof isBeta300Active === 'function' && isBeta300Active() && !nav.classList.contains('admin-bottom-nav');
    btns = Array.from(nav.querySelectorAll('.bottom-nav-btn')).filter((b) => {
      if (!isV3Nav && isBeta200Active() && b.classList.contains('v2-dock-settings-circle')) return false;
      return b.getBoundingClientRect().width > 0;
    });
    if (!btns.length) return;
    if (!isV3Nav && btn && btn.classList.contains('v2-dock-settings-circle')) return;
    navRect = nav.getBoundingClientRect();
    const activeBtn = nav.querySelector('.bottom-nav-btn.active') || btns[0];
    const activeRect = activeBtn.getBoundingClientRect();
    basePillX = isV3Nav ? activeBtn.offsetLeft : (activeRect.left - navRect.left + 2);
    basePillW = isV3Nav ? 44 : Math.max(40, activeRect.width - 4);
    const firstRect = btns[0].getBoundingClientRect();
    const lastRect = btns[btns.length - 1].getBoundingClientRect();
    minDragX = isV3Nav ? btns[0].offsetLeft : (firstRect.left - navRect.left + 2);
    maxDragX = isV3Nav
      ? Math.max(minDragX, (btns[btns.length - 1].offsetLeft + btns[btns.length - 1].offsetWidth) - basePillW)
      : (lastRect.right - navRect.left - basePillW - 2);
    btnCenters = btns.map((b) => {
      const r = b.getBoundingClientRect();
      return { btn: b, cx: r.left + r.width / 2 };
    });
    lastHoverBtn = null;
    startX = e.clientX;
    startY = e.clientY;
    latestClientX = e.clientX;
    dragging = false;
  }, { passive: true });

  const findNearestBtn = (clientX) => {
    let nearest = btnCenters[0].btn;
    let bestDist = Infinity;
    for (let i = 0; i < btnCenters.length; i++) {
      const d = Math.abs(btnCenters[i].cx - clientX);
      if (d < bestDist) { bestDist = d; nearest = btnCenters[i].btn; }
    }
    return nearest;
  };

  const applyDragFrame = () => {
    moveRaf = 0;
    if (!dragging || !navRect || !btnCenters.length) return;
    const pill = getPill();
    if (!pill) return;
    const isV3Nav = typeof isBeta300Active === 'function' && isBeta300Active() && !nav.classList.contains('admin-bottom-nav');
    const rawX = isV3Nav
      ? (latestClientX - navRect.left - basePillW / 2)
      : (basePillX + (latestClientX - startX));
    const nextX = Math.max(minDragX, Math.min(maxDragX, rawX));
    pill.style.setProperty('--pill-x', `${Math.round(nextX)}px`);
    pill.style.setProperty('--pill-w', `${Math.round(basePillW)}px`);
    pill.style.setProperty('--pill-opacity', '1');
    const targetX = isV3Nav ? latestClientX : (navRect.left + nextX + basePillW / 2);
    const hoverBtn = findNearestBtn(targetX);
    if (hoverBtn !== lastHoverBtn) {
      if (lastHoverBtn) lastHoverBtn.classList.remove('is-lens-hover');
      if (hoverBtn) hoverBtn.classList.add('is-lens-hover');
      lastHoverBtn = hoverBtn;
    }
  };

  nav.addEventListener('pointermove', (e) => {
    if (!canSwipeDock() || !navRect || !btns.length) return;
    latestClientX = e.clientX;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!dragging) {
      if (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(dy)) return;
      dragging = true;
      try { nav.setPointerCapture(e.pointerId); } catch {}
      const pill = getPill();
      if (pill) {
        if (pill._anim) pill._anim.cancel();
        pill.classList.remove('is-flowing');
        pill.classList.add('is-dragging');
      }
    }
    if (!moveRaf) moveRaf = requestAnimationFrame(applyDragFrame);
  }, { passive: true });

  const finishSwipe = (e) => {
    if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0; }
    if (lastHoverBtn) { lastHoverBtn.classList.remove('is-lens-hover'); lastHoverBtn = null; }
    if (!dragging) { navRect = null; btnCenters = []; return; }
    dragging = false;
    const pill = getPill();
    if (pill) pill.classList.remove('is-dragging');
    if (!navRect || !btnCenters.length) return;
    const isV3Nav = typeof isBeta300Active === 'function' && isBeta300Active() && !nav.classList.contains('admin-bottom-nav');
    const dx = e.clientX - startX;
    const nextX = Math.max(minDragX, Math.min(maxDragX, basePillX + dx));
    const targetCenterX = isV3Nav ? e.clientX : (navRect.left + nextX + basePillW / 2);
    const nearest = findNearestBtn(targetCenterX);
    navRect = null;
    btnCenters = [];
    if (nearest && !nearest.classList.contains('active')) nearest.click();
    else updateLiquidDockPill(navSelector, true);
  };

  nav.addEventListener('pointerup', finishSwipe, { passive: true });
  nav.addEventListener('pointercancel', () => {
    if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0; }
    if (lastHoverBtn) { lastHoverBtn.classList.remove('is-lens-hover'); lastHoverBtn = null; }
    btns.forEach((b) => b.classList.remove('is-lens-hover'));
    navRect = null;
    btnCenters = [];
    if (!dragging) return;
    dragging = false;
    getPill()?.classList.remove('is-dragging');
    updateLiquidDockPill(navSelector, true);
  }, { passive: true });
}

function initLiquidGyroRefraction_(enable) {
  if (!enable) {
    if (window._mmGyroCleanup) {
      window._mmGyroCleanup();
      window._mmGyroCleanup = null;
    }
    return;
  }
  if (window._mmGyroCleanup) return;

  let curX = 50, curY = 18, curAngle = 180;
  let targetX = 50, targetY = 18, targetAngle = 180;
  let rafId = 0;
  let hasGyro = false;

  const tick = () => {
    rafId = 0;
    if (!isLiquidDockActive_()) return;
    curX += (targetX - curX) * 0.22;
    curY += (targetY - curY) * 0.22;
    curAngle += (targetAngle - curAngle) * 0.22;
    const root = document.documentElement;
    root.style.setProperty('--gyro-x', `${curX.toFixed(1)}%`);
    root.style.setProperty('--gyro-y', `${curY.toFixed(1)}%`);
    root.style.setProperty('--gyro-angle', `${curAngle.toFixed(1)}deg`);
    if (Math.abs(targetX - curX) > 0.2 || Math.abs(targetY - curY) > 0.2) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const schedule = (nx, ny, na) => {
    targetX = Math.max(10, Math.min(90, nx));
    targetY = Math.max(5, Math.min(85, ny));
    targetAngle = na;
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  const onOrient = (e) => {
    if (e.gamma == null || e.beta == null || !isLiquidDockActive_()) return;
    hasGyro = true;
    const g = Math.max(-45, Math.min(45, e.gamma));
    const b = Math.max(0, Math.min(90, e.beta)) - 45;
    schedule(50 + (g / 45) * 38, 35 + (b / 45) * 35, 180 + g * 1.4);
  };

  let gyroAttached = false;
  const attachGyro = () => {
    if (gyroAttached) return;
    gyroAttached = true;
    window.addEventListener('deviceorientation', onOrient, { passive: true });
  };

  let reqOnce = null;
  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
    const savedGyroPerm = localStorage.getItem('mm_perm_gyro');
    if (savedGyroPerm === 'granted') {
      attachGyro();
    }
  } else if (typeof DeviceOrientationEvent !== 'undefined') {
    attachGyro();
  }

  const onPointerMove = (e) => {
    if (hasGyro || !isLiquidDockActive_()) return;
    const nav = e.target.closest?.('.mobile-bottom-nav');
    if (!nav) return;
    const r = nav.getBoundingClientRect();
    if (r.width <= 0) return;
    const rx = ((e.clientX - r.left) / r.width) * 100;
    const ry = ((e.clientY - r.top) / r.height) * 100;
    schedule(rx, ry, 145 + (rx - 50) * 0.9);
  };
  document.addEventListener('pointermove', onPointerMove, { passive: true });

  window._mmGyroCleanup = () => {
    if (rafId) cancelAnimationFrame(rafId);
    if (gyroAttached) window.removeEventListener('deviceorientation', onOrient);
    if (reqOnce) document.removeEventListener('touchend', reqOnce);
    document.removeEventListener('pointermove', onPointerMove);
  };
}

function initLiquidDockScroll_() {
  if (window._mmDockScrollInit) return;
  window._mmDockScrollInit = true;
  let lastY = window.scrollY || 0;
  window.addEventListener('scroll', () => {
    if (!isLiquidDockActive_()) return;
    const curY = window.scrollY || 0;
    const down = curY > lastY + 8 && curY > 40;
    const up = curY < lastY - 8 || curY <= 20;
    if (down || up) {
      document.querySelectorAll('.mobile-bottom-nav, .admin-bottom-nav').forEach((nav) => {
        nav.classList.toggle('is-scroll-compact', down);
      });
    }
    lastY = curY;
  }, { passive: true });
}

$('set-liquid-dock-tint')?.addEventListener('input', (e) => {
  applyLiquidDockTint_(e.target.value);
});

syncBetaUiClass();
initLiquidDockSwipe_('.mobile-bottom-nav:not(.admin-bottom-nav)');
initLiquidDockSwipe_('.admin-bottom-nav');
initLiquidDockScroll_();
window.addEventListener('resize', () => {
  updateLiquidDockPill('.mobile-bottom-nav:not(.admin-bottom-nav)', false);
  updateLiquidDockPill('.admin-bottom-nav', false);
});

function initReferralCapture() {
  try {
    const params = new URLSearchParams(window.location.search);
    const ref = String(params.get('ref') || '').trim().toUpperCase();
    if (ref) {
      localStorage.setItem('mm_pending_referral_code', ref);
      if (!state.token) {
        const regTab = document.querySelector('.auth-tab[data-auth-tab="register"]');
        if (regTab) regTab.click();
        const licTab = document.querySelector('[data-reg-mode="license"]');
        if (licTab) licTab.click();
      }
    }
    const savedRef = localStorage.getItem('mm_pending_referral_code') || '';
    if (savedRef && $('reg-referral') && !$('reg-referral').value) {
      $('reg-referral').value = savedRef;
    }
  } catch {}
}

function renderReferralCard() {
  const card = $('set-referral-card');
  if (!card) return;
  const show = isBeta102b2Active() && !isDemoPreview() && !!state.user;
  card.hidden = !show;
  card.classList.toggle('hidden', !show);
  if (!show) return;

  const ref = state.referral || {};
  const code = String(ref.referral_code || state.user?.referral_code || '-').trim().toUpperCase();
  const qCount = Math.min(10, Number(ref.qualified_count || 0));
  const discPct = Math.min(30, Number(ref.discount_pct ?? (qCount * 3)));
  const regCount = Number(ref.registered_count || 0);
  const usedCount = Number(ref.used_count || 0);

  if ($('set-ref-code')) $('set-ref-code').textContent = code;
  if ($('set-ref-discount-badge')) $('set-ref-discount-badge').textContent = `Diskon ${discPct}%`;
  if ($('set-ref-quota-text')) $('set-ref-quota-text').textContent = `${qCount} / 10 teman`;
  if ($('set-ref-progress-bar')) $('set-ref-progress-bar').style.width = `${Math.min(100, qCount * 10)}%`;
  if ($('set-ref-pending-meta')) {
    const parts = [`${regCount} teman menunggu pembelian paket`];
    if (usedCount > 0) parts.push(`${usedCount} referral sudah terpakai di siklus sebelumnya`);
    $('set-ref-pending-meta').textContent = parts.join(' • ');
  }
  const buyBtn = $('btn-ref-buy-tg');
  if (buyBtn) {
    const tier = getUserTier();
    const text = encodeURIComponent(`Halo Admin, saya ingin perpanjang/upgrade paket ${tier.toUpperCase()} (${state.user?.email || ''}). Diskon referral aktif saya: ${discPct}% (${qCount}/10 teman).`);
    buyBtn.href = `https://t.me/managemoney_support_bot?text=${text}`;
  }
}

function compareSemver(a, b) {
  const parse = (v) => {
    const clean = String(v || '0').replace(/^v/i, '').trim();
    const [core, pre] = clean.split('-', 2);
    const nums = core.split('.').map((n) => parseInt(n, 10) || 0);
    const preNum = pre ? (parseInt(pre.replace(/[^0-9]/g, ''), 10) || 0) : null;
    return { nums, pre: pre || '', preNum };
  };
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.nums.length, pb.nums.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa.nums[i] || 0) - (pb.nums[i] || 0);
    if (diff !== 0) return diff;
  }
  if (!pa.pre && pb.pre) return 1;
  if (pa.pre && !pb.pre) return -1;
  if (pa.pre && pb.pre) {
    if (pa.preNum !== pb.preNum) return pa.preNum - pb.preNum;
    return pa.pre.localeCompare(pb.pre);
  }
  return 0;
}

function resolveRemoteUpdateCandidate(info) {
  if (!info || !info.version) return null;
  if (isBetaOptIn() && info.beta && info.beta.version && compareSemver(info.beta.version, info.version) > 0) {
    return {
      ...info.beta,
      isBeta: true,
      history: Array.isArray(info.history) ? info.history : [],
    };
  }
  return info;
}

let manualUpdateCheckedResult = null;

function collectChangelogsBetween(fromVer, toVer, versionInfo, isBeta) {
  const src = isBeta && Array.isArray(versionInfo?.beta_changelogs)
    ? versionInfo.beta_changelogs
    : (Array.isArray(versionInfo?.changelogs) ? versionInfo.changelogs : []);
  const out = src.filter((c) => c && c.version
    && compareSemver(c.version, fromVer) > 0
    && compareSemver(c.version, toVer) <= 0);
  if (!out.length && Array.isArray(versionInfo?.notes) && versionInfo.notes.length) {
    out.push({ version: toVer, notes: versionInfo.notes });
  }
  return out;
}

function renderAppVersionUi() {
  const verEl = $('set-app-version');
  const betaBadge = $('set-beta-badge');
  const betaCheck = $('set-beta-optin');
  const dockVerEl = $('dock-app-version');
  const statusEl = $('set-version-status');
  const applyBtn = $('btn-apply-app-update');
  const resultBox = $('version-check-result');
  const betaOn = isBetaOptIn();
  const activeVer = getEffectiveAppVersion();
  if (verEl) verEl.textContent = `v${activeVer}`;
  if (dockVerEl) dockVerEl.textContent = betaOn && !activeVer.includes('beta') ? `v${activeVer} • Beta` : `v${activeVer}`;
  if (betaBadge) {
    betaBadge.hidden = !betaOn;
    betaBadge.classList.toggle('hidden', !betaOn);
  }
  if (betaCheck) betaCheck.checked = betaOn;
  if (!statusEl || !applyBtn) return;

  const hasRemoteUpdate = Boolean(pendingAppUpdate && compareSemver(pendingAppUpdate.version, activeVer) > 0);
  if (hasRemoteUpdate) {
    const targetVer = `v${pendingAppUpdate.version}`;
    statusEl.textContent = pendingAppUpdate.isBeta ? `Update Beta tersedia: ${targetVer}` : `Update tersedia: ${targetVer}`;
    statusEl.style.color = 'var(--income)';
    statusEl.classList.remove('version-checking-pulse');
    applyBtn.textContent = `Update ke ${targetVer}`;
    applyBtn.hidden = false;
    applyBtn.classList.remove('hidden');
    if (resultBox) {
      const changelogs = collectChangelogsBetween(
        activeVer,
        pendingAppUpdate.version,
        latestVersionInfo || pendingAppUpdate,
        Boolean(pendingAppUpdate.isBeta)
      );
      const items = [];
      changelogs.forEach((entry) => {
        (entry.notes || []).forEach((n) => {
          const noteHtml = typeof formatChangelogNote === 'function' ? formatChangelogNote(n) : escapeHtml(n);
          items.push(`<li><strong>v${escapeHtml(entry.version)}:</strong> ${noteHtml}</li>`);
        });
      });
      resultBox.className = 'version-result-box has-update';
      resultBox.hidden = false;
      resultBox.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span class="badge neutral">v${escapeHtml(activeVer)}</span>
          <span>&rarr;</span>
          <span class="badge income">${escapeHtml(targetVer)}</span>
        </div>
        ${items.length ? `<ul class="version-result-list">${items.join('')}</ul>` : '<p class="muted" style="margin:6px 0 0">Pembaruan sistem dan perbaikan stabilitas tersedia.</p>'}
      `;
    }
  } else {
    statusEl.textContent = betaOn ? 'Versi terbaru terpasang (Jalur Beta)' : 'Versi terbaru terpasang';
    statusEl.style.color = '';
    statusEl.classList.remove('version-checking-pulse');
    applyBtn.hidden = true;
    applyBtn.classList.add('hidden');
    if (resultBox) {
      if (manualUpdateCheckedResult === 'latest') {
        resultBox.className = 'version-result-box is-latest';
        resultBox.hidden = false;
        resultBox.innerHTML = `
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><polyline points="20 6 9 17 4 12"/></svg>
          <span>Aplikasi sudah paling terupdate (v${escapeHtml(activeVer)}).</span>
        `;
      } else if (manualUpdateCheckedResult === 'error') {
        resultBox.className = 'version-result-box is-error';
        resultBox.hidden = false;
        resultBox.textContent = 'Tidak dapat memeriksa pembaruan saat ini.';
      } else {
        resultBox.className = 'version-result-box hidden';
        resultBox.hidden = true;
        resultBox.innerHTML = '';
      }
    }
  }
}

let latestVersionInfo = null;

function getChangelogHistory(info) {
  const src = info || latestVersionInfo || pendingAppUpdate;
  const includeBeta = isBetaOptIn();
  let list = [];
  if (src && Array.isArray(src.history) && src.history.length) {
    list = src.history.slice();
  } else if (latestVersionInfo && Array.isArray(latestVersionInfo.history) && latestVersionInfo.history.length) {
    list = latestVersionInfo.history.slice();
  } else if (src && src.version) {
    list = [{
      version: src.version,
      releasedAt: src.releasedAt || '',
      notes: Array.isArray(src.notes) && src.notes.length ? src.notes : ['Perbaikan dan peningkatan performa aplikasi.'],
    }];
  } else {
    list = [{
      version: getEffectiveAppVersion(),
      releasedAt: '',
      notes: ['Versi aplikasi saat ini terpasang.'],
    }];
  }
  const betaObj = (src && src.beta) || (latestVersionInfo && latestVersionInfo.beta) || null;
  if (includeBeta && betaObj && betaObj.version && !list.some((e) => e && e.version === betaObj.version)) {
    list.unshift(betaObj);
  }
  if (includeBeta && src && src.version && String(src.version).includes('-beta') && !list.some((e) => e && e.version === src.version)) {
    list.unshift({
      version: src.version,
      releasedAt: src.releasedAt || '',
      notes: Array.isArray(src.notes) && src.notes.length ? src.notes : ['Perbaikan dan peningkatan performa aplikasi.'],
    });
  }
  const seen = new Set();
  return list.filter((e) => {
    if (!e || !e.version || seen.has(e.version)) return false;
    seen.add(e.version);
    return includeBeta || !String(e.version).includes('-beta');
  });
}

function getPendingChangelogEntries(info) {
  const activeVer = getEffectiveAppVersion();
  const hist = getChangelogHistory(info);
  const newer = hist
    .filter((e) => compareSemver(e.version, activeVer) > 0)
    .sort((a, b) => compareSemver(b.version, a.version));
  if (newer.length) return newer;
  if (info && info.version && compareSemver(info.version, activeVer) > 0) {
    return [{
      version: info.version,
      releasedAt: info.releasedAt || '',
      notes: Array.isArray(info.notes) && info.notes.length ? info.notes : ['Perbaikan dan peningkatan performa aplikasi.'],
    }];
  }
  return hist.slice(0, 1);
}

function openAppUpdateModal(info) {
  const curEl = $('upd-current-ver');
  const newEl = $('upd-new-ver');
  const notesEl = $('upd-notes-list');
  const activeVer = getEffectiveAppVersion();
  const targetVer = info && info.version ? info.version : activeVer;
  if (curEl) curEl.textContent = `v${activeVer}`;
  if (newEl) newEl.textContent = `v${targetVer}`;
  if (notesEl) {
    const entries = getPendingChangelogEntries(info);
    const items = [];
    entries.forEach((entry) => {
      const notes = Array.isArray(entry.notes) ? entry.notes : [];
      notes.forEach((n) => {
        items.push(entries.length > 1 ? `<li><strong>v${escapeHtml(entry.version)}:</strong> ${escapeHtml(String(n))}</li>` : `<li>${escapeHtml(String(n))}</li>`);
      });
    });
    notesEl.innerHTML = items.length ? items.join('') : '<li>Perbaikan dan peningkatan performa aplikasi.</li>';
  }
  openModal('modal-app-update');
}

async function openVersionChangelogModal() {
  if (!latestVersionInfo && !pendingAppUpdate) {
    try {
      const res = await fetch(`./version.json?ts=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) latestVersionInfo = await res.json();
    } catch {}
  }
  const body = $('changelog-modal-body');
  const titleEl = $('changelog-modal-title');
  if (!body) return;
  const activeVer = getEffectiveAppVersion();
  const hasNewer = Boolean(pendingAppUpdate && compareSemver(pendingAppUpdate.version, activeVer) > 0);
  if (titleEl) {
    titleEl.textContent = hasNewer ? `Fitur Baru Tersedia (v${pendingAppUpdate.version})` : `Riwayat Versi (Terpasang v${activeVer})`;
  }
  const formatNoteBadgeHtml = (raw) => {
    const safe = escapeHtml(String(raw || ''));
    return safe.replace(/\[(Semua Paket|Khusus Extra|Medium &amp; Extra|Paket Family|Medium|Small|Extra)\]/gi, (_, label) => {
      const low = label.toLowerCase();
      const cls = low.includes('semua')
        ? 'all'
        : low.includes('family')
          ? 'family'
          : low.includes('medium')
            ? 'medium'
            : low.includes('extra')
              ? 'extra'
              : 'small';
      return `<span class="tier-note-badge ${cls}">${label}</span>`;
    });
  };
  const entries = hasNewer ? getPendingChangelogEntries(pendingAppUpdate) : getChangelogHistory(latestVersionInfo);
  body.innerHTML = entries.map((entry) => {
    const isInstalled = compareSemver(entry.version, activeVer) === 0;
    const isNewer = compareSemver(entry.version, activeVer) > 0;
    const badgeCls = isNewer ? 'income' : isInstalled ? 'neutral' : 'neutral';
    const badgeTxt = isNewer ? `v${entry.version} (Baru)` : isInstalled ? `v${entry.version} (Aktif)` : `v${entry.version}`;
    const notes = Array.isArray(entry.notes) && entry.notes.length
      ? entry.notes
      : ['Perbaikan dan peningkatan performa aplikasi.'];
    return `
      <div style="padding:10px 12px;border-radius:12px;background:var(--surface-alt)">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
          <span class="badge ${badgeCls}">${escapeHtml(badgeTxt)}</span>
          ${entry.releasedAt ? `<span class="muted" style="font-size:0.75rem">${escapeHtml(entry.releasedAt)}</span>` : ''}
        </div>
        <ul style="margin:0;padding-left:18px;font-size:0.84rem;line-height:1.5">
          ${notes.map((n) => `<li>${formatNoteBadgeHtml(n)}</li>`).join('')}
        </ul>
      </div>
    `;
  }).join('');
  openModal('modal-version-changelog');
}

async function checkAppUpdate(manual = false) {
  const checkBtn = $('btn-check-app-update');
  const checkLabel = checkBtn ? checkBtn.querySelector('.update-check-label') : null;
  const statusEl = $('set-version-status');
  const betaWrap = $('set-beta-optin-wrap');
  const scanAnim = $('version-scan-anim');
  const scanBarFill = $('vscan-bar-fill');
  const resultBox = $('version-check-result');
  const applyBtn = $('btn-apply-app-update');
  const startedAt = Date.now();
  if (manual && checkBtn) {
    checkBtn.disabled = true;
    checkBtn.classList.add('is-checking');
    if (checkLabel) checkLabel.textContent = 'Mencari dokumen...';
    if (statusEl) {
      statusEl.textContent = 'Memeriksa pembaruan sistem...';
      statusEl.style.color = '';
      statusEl.classList.add('version-checking-pulse');
    }
    if (applyBtn) {
      applyBtn.hidden = true;
      applyBtn.classList.add('hidden');
    }
    if (betaWrap) {
      betaWrap.hidden = true;
      betaWrap.classList.add('hidden');
    }
    if (resultBox) {
      resultBox.hidden = true;
      resultBox.classList.add('hidden');
    }
    if (scanAnim) {
      scanAnim.hidden = false;
      scanAnim.classList.remove('hidden');
    }
    if (scanBarFill) {
      scanBarFill.classList.remove('running');
      void scanBarFill.offsetWidth;
      scanBarFill.classList.add('running');
    }
  } else {
    renderAppVersionUi();
  }
  try {
    if (swReg && typeof swReg.update === 'function') {
      swReg.update().catch(() => {});
    }
    const res = await fetch(`./version.json?ts=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Gagal cek versi');
    const info = await res.json();
    latestVersionInfo = info;
    const candidate = resolveRemoteUpdateCandidate(info);
    if (manual) {
      const elapsed = Date.now() - startedAt;
      if (elapsed < 5000) await new Promise((r) => setTimeout(r, 5000 - elapsed));
    }
    const activeVer = getEffectiveAppVersion();
    if (candidate && candidate.version && compareSemver(candidate.version, activeVer) > 0) {
      pendingAppUpdate = candidate;
      if (manual) manualUpdateCheckedResult = 'update';
      try { localStorage.setItem('mm_pending_update', JSON.stringify(candidate)); } catch {}
    } else {
      pendingAppUpdate = null;
      if (manual) manualUpdateCheckedResult = 'latest';
      try {
        localStorage.removeItem('mm_pending_update');
        localStorage.removeItem('mm_dismissed_update_version');
      } catch {}
    }
  } catch {
    if (manual) {
      const elapsed = Date.now() - startedAt;
      if (elapsed < 5000) await new Promise((r) => setTimeout(r, 5000 - elapsed));
      manualUpdateCheckedResult = 'error';
    }
  } finally {
    if (manual) {
      if (scanAnim) {
        scanAnim.hidden = true;
        scanAnim.classList.add('hidden');
      }
      if (scanBarFill) scanBarFill.classList.remove('running');
      if (betaWrap) {
        betaWrap.hidden = false;
        betaWrap.classList.remove('hidden');
      }
      if (checkBtn) {
        checkBtn.disabled = false;
        checkBtn.classList.remove('is-checking');
        if (checkLabel) checkLabel.textContent = 'Cek Update';
      }
    }
    renderAppVersionUi();
  }
}

function animateRingSegment(fromPct, toPct, durationMs) {
  const pctEl = $('upd-ring-pct');
  const arcEl = $('upd-ring-arc');
  const circumference = 263.89;
  return new Promise((resolve) => {
    const start = performance.now();
    const tick = (now) => {
      const ratio = Math.min(1, (now - start) / durationMs);
      const currentPct = fromPct + (toPct - fromPct) * ratio;
      const shownPct = Math.max(1, Math.min(100, Math.round(currentPct)));
      if (pctEl) pctEl.textContent = `${shownPct}%`;
      if (arcEl) arcEl.style.strokeDashoffset = String(circumference * (1 - currentPct / 100));
      if (ratio < 1) {
        requestAnimationFrame(tick);
      } else {
        resolve();
      }
    };
    requestAnimationFrame(tick);
  });
}

let _updTickerTimer = null;

function stopUpdateFeatureTicker() {
  if (_updTickerTimer) {
    clearInterval(_updTickerTimer);
    _updTickerTimer = null;
  }
  const wrap = $('upd-ticker-wrap');
  if (wrap) {
    wrap.hidden = true;
    wrap.classList.add('hidden');
  }
}

function startUpdateFeatureTicker(lines, stageDurationMs) {
  stopUpdateFeatureTicker();
  const wrap = $('upd-ticker-wrap');
  const lineEl = $('upd-ticker-text');
  if (!wrap || !lineEl || !lines.length) return;
  wrap.hidden = false;
  wrap.classList.remove('hidden');

  let idx = 0;
  const showLine = (text) => {
    lineEl.classList.remove('slide-in', 'slide-out');
    lineEl.textContent = text;
    void lineEl.offsetWidth;
    lineEl.classList.add('slide-in');
  };
  showLine(lines[0]);
  if (lines.length <= 1) return;

  const intervalMs = Math.max(950, Math.floor(stageDurationMs / lines.length));
  _updTickerTimer = setInterval(() => {
    idx = (idx + 1) % lines.length;
    lineEl.classList.remove('slide-in');
    lineEl.classList.add('slide-out');
    setTimeout(() => {
      if (!_updTickerTimer) return;
      showLine(lines[idx]);
    }, 220);
  }, intervalMs);
}

let _isApplyingAppUpdate = false;

async function applyAppUpdate(isTest = false) {
  _isApplyingAppUpdate = !isTest;
  closeModal('modal-app-update');
  const modal = $('modal-app-update-progress');
  if (!modal) {
    window.location.reload();
    return;
  }

  const ringWrap = $('upd-ring-container');
  const pctEl = $('upd-ring-pct');
  const cogsEl = $('upd-ring-cogs');
  const finalSpinner = $('upd-final-spinner');
  const doneBadge = $('upd-done-badge');
  const doneActions = $('upd-done-actions');
  const doneOkBtn = $('btn-upd-done-ok');
  const titleEl = $('upd-stage-title');
  const subEl = $('upd-stage-sub');
  const arcEl = $('upd-ring-arc');

  const showOnly = (target) => {
    [ringWrap, finalSpinner, doneBadge].forEach((el) => {
      if (!el) return;
      const on = el === target;
      el.hidden = !on;
      el.classList.toggle('hidden', !on);
    });
  };

  const pendingEntries = getPendingChangelogEntries(pendingAppUpdate || latestVersionInfo);
  const featureTexts = [];
  pendingEntries.forEach((entry) => {
    (Array.isArray(entry.notes) ? entry.notes : []).forEach((n) => featureTexts.push(String(n)));
  });
  if (!featureTexts.length) {
    featureTexts.push('Pembaruan inti & optimasi performa');
  }
  const versionGap = Math.max(1, pendingEntries.length);
  const stageMs = isTest ? 5000 : Math.min(12000, 5000 + (versionGap - 1) * 1500);

  if (arcEl) arcEl.style.strokeDashoffset = '263.89';
  if (pctEl) { pctEl.hidden = false; pctEl.classList.remove('hidden'); pctEl.textContent = '1%'; }
  if (cogsEl) { cogsEl.hidden = true; cogsEl.classList.add('hidden'); }
  if (doneActions) { doneActions.hidden = true; doneActions.classList.add('hidden'); }
  showOnly(ringWrap);
  if (titleEl) titleEl.textContent = 'Sedang mendownload';
  if (subEl) subEl.textContent = `Mengunduh pembaruan (${versionGap} versi)...`;
  openModal('modal-app-update-progress');

  if (!isTest) {
    try {
      if (pendingAppUpdate && pendingAppUpdate.version) {
        localStorage.setItem('mm_installed_version', pendingAppUpdate.version);
      }
      if (pendingAppUpdate && pendingAppUpdate.isBeta && pendingAppUpdate.version) {
        localStorage.setItem('mm_installed_beta_version', pendingAppUpdate.version);
      } else {
        localStorage.removeItem('mm_installed_beta_version');
      }
      localStorage.removeItem('mm_dismissed_update_version');
      localStorage.removeItem('mm_pending_update');
    } catch {}
  }

  const swUpdatePromise = (!isTest && swReg) ? swReg.update().catch(() => {}) : Promise.resolve();
  startUpdateFeatureTicker(featureTexts.map((f) => `Mengunduh: ${f}`), stageMs);

  // Tahap 1: 3/4 lingkaran (0% -> 75%) untuk download
  await Promise.all([
    swUpdatePromise,
    animateRingSegment(0, 75, stageMs),
  ]);

  // Tahap 2: 1/4 lingkaran (75% -> 100%) untuk proses instalasi dengan animasi cogs
  if (pctEl) { pctEl.hidden = true; pctEl.classList.add('hidden'); }
  if (cogsEl) { cogsEl.hidden = false; cogsEl.classList.remove('hidden'); }
  if (titleEl) titleEl.textContent = 'Sedang proses instalasi';
  if (subEl) subEl.textContent = 'Memasang fitur & pembaruan aplikasi...';
  startUpdateFeatureTicker(featureTexts.map((f) => `Menginstal: ${f}`), stageMs);

  const activatePromise = isTest ? Promise.resolve() : (async () => {
    try {
      if (swReg && swReg.waiting) {
        await new Promise((resolve) => {
          let done = false;
          const finish = () => { if (!done) { done = true; resolve(); } };
          navigator.serviceWorker.addEventListener('controllerchange', finish, { once: true });
          swReg.waiting.postMessage({ type: 'SKIP_WAITING' });
          setTimeout(finish, 1800);
        });
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {}
  })();

  await Promise.all([
    activatePromise,
    animateRingSegment(75, 100, stageMs),
  ]);

  // Tahap 3: Loading singkat 2 detik
  stopUpdateFeatureTicker();
  showOnly(finalSpinner);
  if (titleEl) titleEl.textContent = 'Menyelesaikan pembaruan...';
  if (subEl) subEl.textContent = 'Mohon tunggu sebentar...';
  await new Promise((r) => setTimeout(r, 2000));

  // Tahap 4: Modal selesai
  showOnly(doneBadge);
  if (titleEl) titleEl.textContent = 'Update Berhasil!';
  if (subEl) subEl.textContent = isTest
    ? 'Simulasi animasi pembaruan sistem selesai.'
    : 'Aplikasi berhasil diperbarui ke versi terbaru.';
  if (doneActions) { doneActions.hidden = false; doneActions.classList.remove('hidden'); }
  if (doneOkBtn) {
    doneOkBtn.onclick = () => {
      closeModal('modal-app-update-progress');
      if (!isTest) window.location.reload();
    };
  }
}

async function initServiceWorkerNotifications() {
  updateNotifButtonVisibility();
  try {
    const cachedPending = JSON.parse(localStorage.getItem('mm_pending_update') || 'null');
    if (cachedPending && compareSemver(cachedPending.version, getEffectiveAppVersion()) > 0 && (!cachedPending.isBeta || isBetaOptIn())) {
      pendingAppUpdate = cachedPending;
    }
  } catch {}
  renderAppVersionUi();

  if (!('serviceWorker' in navigator)) {
    checkAppUpdate(false);
    return null;
  }
  try {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let swAutoReloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !pendingAppUpdate && !_isApplyingAppUpdate && !_isEnteringApp && !swAutoReloaded) {
        swAutoReloaded = true;
        window.location.reload();
      }
    });
    navigator.serviceWorker.addEventListener('message', (ev) => {
      if (ev?.data?.type === 'PUSH_RECEIVED' && typeof window.mmPushV6NotifLog === 'function') {
        window.mmPushV6NotifLog({ title: ev.data.title || 'Notifikasi', body: ev.data.body || '', kind: 'push' });
      }
    });
    swReg = await navigator.serviceWorker.register('./sw.js');
    if (swReg.waiting && !pendingAppUpdate) {
      swReg.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
    swReg.addEventListener('updatefound', () => {
      const nw = swReg.installing;
      if (!nw) return;
      nw.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) {
          if (!pendingAppUpdate) {
            nw.postMessage({ type: 'SKIP_WAITING' });
          }
          renderAppVersionUi();
        }
      });
    });
    navigator.serviceWorker.addEventListener('message', (ev) => {
      if (ev.data && ev.data.type === 'OPEN_SUBSCRIPTION_RECEIPT') {
        openNotifTarget(ev.data.notification);
      }
    });
    if (('Notification' in window) && Notification.permission === 'granted' && localStorage.getItem('mm_perm_notif') !== 'disabled') {
      subscribeWebPush(swReg).catch(() => {});
    }
  } catch {}
  checkAppUpdate(false);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      if (swReg && typeof swReg.update === 'function') swReg.update().catch(() => {});
      if (state.token) {
        ensureUserNotifPolling();
        pollNotifications();
      }
    }
  });
  ensureUserNotifPolling();
  return swReg;
}

const WEB_PUSH_VAPID_PUBLIC_KEY = 'BOwU-cw8LVY9m3PgaOUJ2JkUITECdly4_lP2OgjY0ThYsNUDWspRB2EV7GkfKg5fziW4JVXqu7ISsVRtf3l1j8s';

function getVapidPublicKey_() {
  try {
    return (localStorage.getItem('mm_vapid_public_key') || WEB_PUSH_VAPID_PUBLIC_KEY || '').trim();
  } catch {
    return WEB_PUSH_VAPID_PUBLIC_KEY;
  }
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function subscribeWebPush(reg) {
  if (!reg || !reg.pushManager || !state.token) return null;
  if (!('Notification' in window) || Notification.permission !== 'granted') return null;
  let vapidKey = getVapidPublicKey_();
  if (!vapidKey && isOnlineMode()) {
    try {
      const cfg = await apiCall('getPushConfig', {});
      const remoteKey = String(cfg?.vapidPublicKey || '').trim();
      if (remoteKey) {
        vapidKey = remoteKey;
        try { localStorage.setItem('mm_vapid_public_key', remoteKey); } catch {}
      }
    } catch {}
  }
  if (!vapidKey) return null;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidKey),
    });
  }
  const monthStartDay = typeof getMonthStartDay_ === 'function' ? getMonthStartDay_() : 1;
  await apiCall('savePushSubscription', { subscription: sub.toJSON(), month_start_day: monthStartDay });
  return sub;
}

async function unsubscribeWebPush(reg) {
  if (!reg || !reg.pushManager) return;
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return;
  const endpoint = sub.endpoint;
  await sub.unsubscribe();
  if (state.token && endpoint) {
    await apiCall('removePushSubscription', { endpoint });
  }
}

function ensureUserNotifPolling() {
  if (!state.token || notifTimer) return;
  const intervalMs = isBeta200Active() ? 60000 : 5000;
  notifTimer = setInterval(() => {
    if (state.token && document.visibilityState === 'visible') {
      pollNotifications();
    }
  }, intervalMs);
}

function openNotifTarget(notif) {
  if (notif && notif.type === 'support') {
    openSupportModal();
    return;
  }
  if (notif && String(notif.subscription_id || '').startsWith('sgl_')) {
    switchView('budgets');
    document.querySelector('[data-budget-tab="goals"]')?.click();
    document.querySelector('[data-goals-tab="bersama"]')?.click();
  } else {
    switchView('documents');
    document.querySelector('[data-doc-tab="subs"]')?.click();
  }
  if (notif && notif.receipt_url) {
    openPreviewModal(notif.receipt_url, `Bukti: ${notif.payer_name || 'Setoran'}`);
  }
}

async function showPhonePushNotification(title, body, tag, data = {}) {
  if (typeof window.mmPushV6NotifLog === 'function') {
    window.mmPushV6NotifLog({ title, body, kind: 'push' });
  }
  if (document.visibilityState === 'visible') {
    showToast(`${title}: ${body}`, 'info');
  }
  if ('Notification' in window && Notification.permission === 'granted') {
    const opts = {
      body: body || '',
      icon: './apple-touch-icon.png',
      badge: './assets/icon.svg',
      data,
      tag,
    };
    if (swReg && swReg.showNotification) {
      await swReg.showNotification(title, opts);
    } else {
      const notif = new Notification(title, opts);
      notif.onclick = () => { window.focus(); openNotifTarget(data); };
    }
  } else if (document.visibilityState !== 'visible') {
    showToast(`${title}: ${body}`, 'info');
  }
}

async function sendTxPhoneNotification(item, opts = {}) {
  try {
    const wallets = Array.isArray(state?.wallets) ? state.wallets : [];
    const walletName = wallets.find((w) => w.id === item?.wallet_id)?.name || '';
    const targetWalletName = wallets.find((w) => w.id === item?.target_wallet_id)?.name || '';
    const amtStr = typeof formatMoney === 'function' ? formatMoney(item?.amount || 0) : `Rp ${Math.round(Number(item?.amount || 0)).toLocaleString('id-ID')}`;
    const titleText = String(item?.title || '').trim();
    const editSuffix = opts.isEdit ? ' (Diperbarui)' : '';
    const kind = opts.kind || (item?.category === 'Talangan' && item?.type === 'expense' ? 'talangan' : (item?.type || 'expense'));

    let notifTitle = '';
    let notifBody = '';
    let amountDisplay = amtStr;
    let subText = titleText;
    let tag = '';
    let vibrate = [110];

    if (kind === 'income') {
      notifTitle = 'Pemasukan Masuk' + editSuffix;
      amountDisplay = '+' + amtStr;
      subText = titleText + (walletName ? ' • ' + walletName : '');
      notifBody = amountDisplay + ' • ' + titleText + (walletName ? ' (' + walletName + ')' : '');
      tag = 'mm-tx-in-' + (item?.id || Date.now());
      vibrate = [80, 40, 80];
    } else if (kind === 'transfer') {
      notifTitle = 'Transfer Dompet' + editSuffix;
      amountDisplay = amtStr;
      subText = (walletName || 'Asal') + ' → ' + (targetWalletName || 'Tujuan');
      notifBody = amtStr + ' • ' + subText + (titleText ? ' (' + titleText + ')' : '');
      tag = 'mm-tx-tf-' + (item?.id || Date.now());
      vibrate = [60, 40, 60, 40, 60];
    } else if (kind === 'talangan') {
      notifTitle = 'Talangan Dicatat' + editSuffix;
      amountDisplay = amtStr;
      subText = titleText + (walletName ? ' • ' + walletName : '');
      notifBody = amtStr + ' • ' + titleText + (walletName ? ' (' + walletName + ')' : '') + ' • ' + (item?.status || 'Pending');
      tag = 'mm-tx-tal-' + (item?.id || Date.now());
      vibrate = [100, 50, 100];
    } else if (kind === 'debt_pay') {
      notifTitle = 'Cicilan Hutang Dibayar';
      amountDisplay = '-' + amtStr;
      const remStr = opts.remaining != null ? (typeof formatMoney === 'function' ? formatMoney(opts.remaining) : `Rp ${Math.round(Number(opts.remaining)).toLocaleString('id-ID')}`) : '';
      subText = titleText + (remStr ? ' • Sisa ' + remStr : '');
      notifBody = amtStr + ' • ' + titleText + (remStr ? ' (Sisa ' + remStr + ')' : '');
      tag = 'mm-tx-debt-' + (item?.id || Date.now());
      vibrate = [70, 35, 110];
    } else if (kind === 'talangan_repay') {
      notifTitle = 'Talangan Sudah Diganti';
      amountDisplay = '+' + amtStr;
      subText = titleText + ' • Lunas';
      notifBody = amountDisplay + ' • ' + titleText + ' kini Lunas';
      tag = 'mm-tx-repay-' + (item?.id || Date.now());
      vibrate = [80, 40, 80];
    } else {
      notifTitle = 'Pengeluaran Tercatat' + editSuffix;
      amountDisplay = '-' + amtStr;
      const meta = [walletName, item?.category].filter(Boolean).join(' • ');
      subText = titleText + (meta ? ' • ' + meta : '');
      notifBody = amountDisplay + ' • ' + titleText + (meta ? ' (' + meta + ')' : '');
      tag = 'mm-tx-out-' + (item?.id || Date.now());
      vibrate = [110];
    }

    if (typeof window.mmT === 'function') {
      notifTitle = window.mmT(notifTitle);
      if (subText) subText = window.mmT(subText);
      if (notifBody) notifBody = window.mmT(notifBody);
    }
    if (typeof window.mmPushV6NotifLog === 'function') {
      window.mmPushV6NotifLog({ title: notifTitle, body: notifBody, kind });
    }
    const usedDi = document.visibilityState === 'visible' && typeof window.mmShowDynamicIslandNotif === 'function';
    if (usedDi) {
      window.mmShowDynamicIslandNotif({
        kind,
        title: notifTitle,
        subtitle: subText,
        amountText: amountDisplay,
      });
      return;
    }

    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    if (localStorage.getItem('mm_perm_notif') === 'disabled') return;

    const osLabelMap = {
      income: '[MASUK] ',
      expense: '[KELUAR] ',
      transfer: '[TRANSFER] ',
      talangan: '[TALANGAN] ',
      debt_pay: '[CICILAN] ',
      talangan_repay: '[LUNAS] ',
    };
    const osTitle = (osLabelMap[kind] || '') + notifTitle;

    const notifOpts = {
      body: notifBody,
      icon: './assets/icon-192.png',
      badge: './assets/icon.svg',
      tag,
      renotify: true,
      vibrate,
      data: { type: 'tx', txType: kind, id: item?.id || '', url: './#transactions' },
    };
    const reg = swReg || (navigator.serviceWorker ? await navigator.serviceWorker.ready.catch(() => null) : null);
    if (reg && reg.showNotification) {
      await reg.showNotification(osTitle, notifOpts);
    } else {
      new Notification(osTitle, notifOpts);
    }
  } catch {
    // Abaikan jika browser menolak notifikasi lokal
  }
}
window.mmNotifyTxPhone = sendTxPhoneNotification;

const shownSupportNotifIds = new Set();
let isPollingUserNotifs = false;

async function pollNotifications() {
  if (!state.token || !isOnlineMode() || isPollingUserNotifs) return;
  ensureUserNotifPolling();
  isPollingUserNotifs = true;
  try {
    const res = await apiCall('getNotifications');
    if (res && res.unread_support_count !== undefined) {
      updateSupportUnreadBadges(Number(res.unread_support_count || 0));
    }
    const supportReplies = (res && Array.isArray(res.unread_support_messages)) ? res.unread_support_messages : [];
    for (const m of supportReplies) {
      if (m.sender && m.sender !== 'admin') continue;
      if (shownSupportNotifIds.has(m.id)) continue;
      shownSupportNotifIds.add(m.id);
      await showPhonePushNotification('Balasan Support Admin', m.message || 'Pesan baru dari Admin', `usr_sup_${m.id}`, { type: 'support' });
    }
    if (supportReplies.length && !$('modal-support')?.classList.contains('hidden')) {
      loadMemberSupportChat();
    }
    if (getTierRank() < 2) return;
    const list = (res && Array.isArray(res.notifications)) ? res.notifications : [];
    const fresh = list.filter((n) => !shownNotifIds.has(n.id));
    if (!fresh.length) return;

    const markIds = [];
    for (const n of fresh) {
      shownNotifIds.add(n.id);
      markIds.push(n.id);
      await showPhonePushNotification(n.title || 'Cicilan Baru', n.body || '', n.id, n);
    }
    if (markIds.length) {
      await apiCall('markNotificationsRead', { ids: markIds });
      await loadAllData();
    }
  } catch {} finally {
    isPollingUserNotifs = false;
  }
}

function lockInspectAndContextMenu() {
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('keydown', (e) => {
    const key = String(e.key || '').toUpperCase();
    const ctrlOrMeta = e.ctrlKey || e.metaKey;
    if (
      key === 'F12' ||
      (ctrlOrMeta && e.shiftKey && ['I', 'J', 'C', 'K'].includes(key)) ||
      (ctrlOrMeta && e.altKey && ['I', 'J', 'C'].includes(key)) ||
      (ctrlOrMeta && ['U', 'S'].includes(key))
    ) {
      e.preventDefault();
    }
  });
}

// --- Bootstrap ---
// --- Smart Features: Quick Presets, Insights, Financial Health, Portfolio & Recurring ---
const TX_PRESETS_KEY = 'mm_tx_presets_v1';
const RECURRING_KEY = 'mm_recurring_v1';
const PORTFOLIO_VALS_KEY = 'mm_portfolio_vals_v1';

const DEFAULT_TX_PRESETS = [
  { id: 'pre_kopi', type: 'expense', title: 'Kopi & Camilan', category: 'Makan & Minum', amount: 25000 },
  { id: 'pre_bensin', type: 'expense', title: 'Bensin / Transport', category: 'Transportasi & BBM', amount: 50000 },
  { id: 'pre_makan', type: 'expense', title: 'Makan Siang', category: 'Makan & Minum', amount: 35000 },
];

function getFrequentTxPresets(limit = 2) {
  const counts = Object.create(null);
  for (let i = 0; i < state.transactions.length; i++) {
    const tx = state.transactions[i];
    if (!tx || tx.type === 'transfer') continue;
    const title = String(tx.title || '').trim();
    const amount = Number(tx.amount || 0);
    if (!title || amount <= 0) continue;
    const key = `${tx.type || 'expense'}|${title.toLowerCase()}|${tx.category || ''}`;
    if (!counts[key]) {
      counts[key] = {
        id: `freq_${key}`,
        auto: true,
        count: 0,
        lastDate: String(tx.date || ''),
        type: tx.type || 'expense',
        title,
        category: tx.category || 'Makan & Minum',
        wallet_id: tx.wallet_id || '',
        amount,
      };
    }
    counts[key].count += 1;
    const d = String(tx.date || '');
    if (d >= counts[key].lastDate) {
      counts[key].lastDate = d;
      counts[key].amount = amount;
      counts[key].wallet_id = tx.wallet_id || counts[key].wallet_id;
    }
  }
  return Object.values(counts)
    .sort((a, b) => b.count - a.count || b.lastDate.localeCompare(a.lastDate))
    .slice(0, limit);
}

function getCustomTxPresets() {
  try {
    const raw = localStorage.getItem(TX_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getTxPresets() {
  const frequent = getFrequentTxPresets(2);
  const custom = getCustomTxPresets();
  const seen = new Set(frequent.map((f) => `${f.title.toLowerCase()}|${f.amount}`));
  const merged = [...frequent];
  for (let i = 0; i < custom.length; i++) {
    const c = custom[i];
    if (!seen.has(`${String(c.title || '').toLowerCase()}|${c.amount}`)) {
      merged.push(c);
    }
  }
  return merged;
}

function renderTxPresets() {
  const box = $('tx-preset-chips');
  if (!box) return;
  const presets = getTxPresets();
  box.innerHTML = presets.length
    ? presets.map((p) => `
      <span class="preset-chip" data-apply-preset="${escapeHtml(p.id)}">
        <span>${escapeHtml(p.title)} • ${formatMoney(p.amount)}${p.auto ? ` (${p.count}×)` : ''}</span>
        ${p.auto ? '' : `<button type="button" class="preset-del" data-del-preset="${escapeHtml(p.id)}" aria-label="Hapus">×</button>`}
      </span>
    `).join('')
    : '<span class="muted" style="font-size:0.76rem">Belum ada template. Catat transaksi atau klik + Simpan Template.</span>';
}

function computeWeeklyClownInsights() {
  const now = Date.now();
  const ms7 = 7 * 86400000;
  const thisWeekStart = now - ms7;
  const prevWeekStart = now - 2 * ms7;
  const thisCats = Object.create(null);
  const prevCats = Object.create(null);
  let thisTotal = 0;
  let prevTotal = 0;

  for (let i = 0; i < state.transactions.length; i++) {
    const tx = state.transactions[i];
    if (tx.type !== 'expense' || isTalanganTx(tx)) continue;
    const tMs = new Date(tx.date || 0).getTime();
    if (!Number.isFinite(tMs)) continue;
    const amt = Number(tx.amount || 0);
    const cat = tx.category || 'Lainnya';
    if (tMs >= thisWeekStart && tMs <= now) {
      thisTotal += amt;
      thisCats[cat] = (thisCats[cat] || 0) + amt;
    } else if (tMs >= prevWeekStart && tMs < thisWeekStart) {
      prevTotal += amt;
      prevCats[cat] = (prevCats[cat] || 0) + amt;
    }
  }

  const lines = [];
  if (prevTotal > 0) {
    const totPct = Math.round(((thisTotal - prevTotal) / prevTotal) * 100);
    if (totPct > 0) lines.push(`Total pengeluaran minggu ini naik ${totPct}% (${formatMoney(thisTotal)} vs ${formatMoney(prevTotal)}).`);
    else if (totPct < 0) lines.push(`Total pengeluaran minggu ini turun ${Math.abs(totPct)}% (${formatMoney(thisTotal)} vs ${formatMoney(prevTotal)}).`);
    else lines.push(`Total pengeluaran minggu ini stabil di ${formatMoney(thisTotal)}.`);
  } else if (thisTotal > 0) {
    lines.push(`Pengeluaran 7 hari terakhir tercatat ${formatMoney(thisTotal)}.`);
  }

  const catDiffs = Object.keys(thisCats)
    .filter((cat) => prevCats[cat] > 0)
    .map((cat) => ({
      cat,
      pct: Math.round(((thisCats[cat] - prevCats[cat]) / prevCats[cat]) * 100),
      cur: thisCats[cat],
    }))
    .sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct))
    .slice(0, 2);

  catDiffs.forEach((d) => {
    if (d.pct >= 10) lines.push(`Pengeluaran ${d.cat} naik ${d.pct}% minggu ini (${formatMoney(d.cur)}).`);
    else if (d.pct <= -10) lines.push(`Pengeluaran ${d.cat} turun ${Math.abs(d.pct)}% minggu ini — bagus!`);
  });

  return lines;
}

function renderDashboardInsights() {
  const rank = getTierRank();
  const beta102 = isBeta102Active();
  if (rank < 2) return;

  const monthlyEl = $('monthly-insight-body');
  const healthEl = $('financial-health-body');
  if (!monthlyEl) return;

  const curMonth = (state.selectedDate ? String(state.selectedDate).slice(0, 7) : '') || state.selectedMonth || new Date().toISOString().slice(0, 7);
  const [yr, mo] = curMonth.split('-').map(Number);
  const prevDate = new Date(yr, (mo || 1) - 2, 1);
  const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

  let curInc = 0, curExp = 0, prevInc = 0, prevExp = 0, debtExp = 0;
  const catTotals = Object.create(null);
  const expByMonth = Object.create(null);

  for (let i = 0; i < state.transactions.length; i++) {
    const tx = state.transactions[i];
    const d = String(tx.date || '');
    const mKey = d.slice(0, 7);
    const amt = Number(tx.amount || 0);
    if (tx.type === 'income') {
      if (mKey === curMonth) curInc += amt;
      else if (mKey === prevMonth) prevInc += amt;
    } else if (tx.type === 'expense') {
      expByMonth[mKey] = (expByMonth[mKey] || 0) + amt;
      if (mKey === curMonth) {
        curExp += amt;
        const cat = tx.category || 'Lainnya';
        catTotals[cat] = (catTotals[cat] || 0) + amt;
        if (tx.status === 'Cicilan' || /utang|cicilan|pinjam/i.test(`${cat} ${tx.title || ''}`)) {
          debtExp += amt;
        }
      } else if (mKey === prevMonth) {
        prevExp += amt;
      }
    }
  }

  const expDiffPct = prevExp > 0 ? Math.round(((curExp - prevExp) / prevExp) * 100) : null;
  const incDiffPct = prevInc > 0 ? Math.round(((curInc - prevInc) / prevInc) * 100) : null;
  const topCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const weeklyInsights = (beta102 && rank >= 3) ? computeWeeklyClownInsights() : [];

  monthlyEl.innerHTML = `
    <div class="insight-stats">
      <div class="insight-stat">
        <span class="muted">${escapeHtml(t('insight.exp_vs_prev'))}</span>
        <strong class="${expDiffPct === null ? '' : expDiffPct <= 0 ? 'text-emerald' : 'text-rose'}">
          ${expDiffPct === null ? escapeHtml(t('insight.no_prev')) : `${expDiffPct > 0 ? '+' : ''}${expDiffPct}% (${curExp - prevExp >= 0 ? '+' : '-'}${formatMoney(Math.abs(curExp - prevExp))})`}
        </strong>
      </div>
      <div class="insight-stat">
        <span class="muted">${escapeHtml(t('insight.inc_vs_prev'))}</span>
        <strong class="${incDiffPct === null ? '' : incDiffPct >= 0 ? 'text-emerald' : 'text-rose'}">
          ${incDiffPct === null ? escapeHtml(t('insight.no_prev')) : `${incDiffPct > 0 ? '+' : ''}${incDiffPct}% (${curInc - prevInc >= 0 ? '+' : '-'}${formatMoney(Math.abs(curInc - prevInc))})`}
        </strong>
      </div>
    </div>
    <div class="insight-top-cats">
      <div class="muted" style="font-size:0.78rem;margin-bottom:6px">${escapeHtml(t('insight.top_cats'))}</div>
      ${topCats.length
        ? topCats.map(([cat, amt]) => `<div class="insight-cat-row"><span>${escapeHtml(cat)}</span><strong class="mono">${formatMoney(amt)}</strong></div>`).join('')
        : `<div class="muted" style="font-size:0.82rem">${escapeHtml(t('insight.no_exp_month'))}</div>`}
    </div>
    ${weeklyInsights.length ? `
      <div class="weekly-insight-box">
        <strong>Insight Mingguan Clown</strong>
        <ul>${weeklyInsights.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>
      </div>
    ` : ''}
  `;

  if (rank >= 3 && healthEl) {
    const balances = computeWalletBalances();
    const totalLiquid = state.wallets.reduce((sum, w) => sum + Math.max(0, Number(balances[w.id] || 0)), 0);
    const monthVals = Object.values(expByMonth).filter((v) => v > 0);
    const avgMonthlyExp = monthVals.length
      ? monthVals.reduce((s, v) => s + v, 0) / monthVals.length
      : 0;
    const runwayMonths = avgMonthlyExp > 0 ? (totalLiquid / avgMonthlyExp) : 0;
    const savingRate = curInc > 0 ? Math.round(((curInc - curExp) / curInc) * 100) : 0;
    const debtRatio = curInc > 0 ? Math.round((debtExp / curInc) * 100) : 0;
    const runwayPct = Math.min(100, Math.round((runwayMonths / 6) * 100));
    const statusCls = runwayMonths >= 6 ? 'income' : runwayMonths >= 3 ? 'transfer' : 'pending';
    const statusText = runwayMonths >= 6 ? t('insight.status_safe') : runwayMonths >= 3 ? t('insight.status_ok') : t('insight.status_warn');

    const saveScore = curInc > 0 ? Math.max(0, Math.min(40, Math.round((savingRate / 20) * 40))) : 20;
    const emergencyScore = avgMonthlyExp > 0 ? Math.max(0, Math.min(40, Math.round((runwayMonths / 6) * 40))) : (totalLiquid > 0 ? 30 : 0);
    const debtScore = debtRatio <= 15 ? 20 : Math.max(0, Math.round(20 - ((debtRatio - 15) / 35) * 20));
    const healthScore = Math.max(0, Math.min(100, saveScore + emergencyScore + debtScore));
    const scoreBadge = healthScore >= 80 ? 'income' : healthScore >= 60 ? 'transfer' : 'pending';
    const scoreLabel = healthScore >= 80 ? 'Sangat Sehat' : healthScore >= 60 ? 'Sehat' : healthScore >= 40 ? 'Perlu Perhatian' : 'Kritis';

    healthEl.innerHTML = `
      ${beta102 ? `
        <div class="health-score-hero">
          <div>
            <span class="muted" style="font-size:0.76rem;display:block">Skor Kesehatan Keuangan</span>
            <strong class="health-score-num mono">${healthScore}<span style="font-size:0.85rem;font-weight:600;opacity:0.7"> / 100</span></strong>
          </div>
          <span class="badge ${scoreBadge}">${scoreLabel}</span>
        </div>
      ` : ''}
      <div class="insight-stats ${beta102 ? 'cols-3' : ''}">
        <div class="insight-stat">
          <span class="muted">${escapeHtml(t('insight.saving_rate'))}</span>
          <strong class="${savingRate >= 20 ? 'text-emerald' : savingRate >= 0 ? '' : 'text-rose'}">${curInc > 0 ? `${savingRate}%` : '-'}</strong>
        </div>
        <div class="insight-stat">
          <span class="muted">${escapeHtml(t('insight.emergency'))}</span>
          <strong class="insight-stat-emergency-val"><span>${avgMonthlyExp > 0 ? escapeHtml(t('insight.months_unit', { months: runwayMonths.toFixed(1) })) : '-'}</span><span class="badge ${statusCls}">${escapeHtml(statusText)}</span></strong>
        </div>
        ${beta102 ? `
          <div class="insight-stat">
            <span class="muted">Rasio Utang / Cicilan</span>
            <strong class="${debtRatio <= 15 ? 'text-emerald' : 'text-rose'}">${curInc > 0 ? `${debtRatio}%` : '-'}</strong>
          </div>
        ` : ''}
      </div>
      <div>
        <div class="breakdown-top" style="margin-bottom:6px;font-size:0.78rem">
          <span class="muted">${escapeHtml(t('insight.emergency_target', { amount: formatMoney(avgMonthlyExp * 6) }))}</span>
          <strong class="mono">${formatMoney(totalLiquid)}</strong>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${runwayMonths < 3 ? 'warn' : ''}" style="width:${runwayPct}%"></div>
        </div>
      </div>
    `;
  }
}

function getPortfolioValues() {
  try {
    const raw = localStorage.getItem(PORTFOLIO_VALS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    if (isDemoPreview() && Object.keys(parsed).length === 0) {
      return { dw_6: 7385000, dw_7: 14125000, dw_8: 4060000 };
    }
    return parsed || {};
  } catch {
    return {};
  }
}

const _aiPortfolioCache = {};

function renderPortfolioPanel() {
  const listEl = $('portfolio-list');
  const chartPanel = $('portfolio-chart-panel');
  const chartEl = $('portfolio-chart');
  const totalPnlEl = $('portfolio-total-pnl');
  if (!listEl || getTierRank() < 3) return;

  const marketFilter = $('asset-filter-market')?.value || 'all';
  const allHoldings = state.assets.filter((a) => (a.kind || 'holding') === 'holding');
  const holdings = allHoldings.filter((a) => marketFilter === 'all' || a.market === marketFilter);
  const rdpuWallets = (marketFilter === 'all' || marketFilter === 'rdpu')
    ? state.wallets.filter((w) => ['RDPU', 'RDPU PASAR UANG'].includes(String(w.bank_name || '').toUpperCase()))
    : [];

  const balances = computeWalletBalances();
  const savedVals = getPortfolioValues();
  const marketColor = { rdpu: '#0284c7', idx: '#10b981', global: '#0284c7', crypto: '#7c3aed' };
  let totalModal = 0;
  let totalCurrent = 0;

  const rdpuRows = rdpuWallets.map((w) => {
    const modal = Number(balances[w.id] || 0);
    const currentVal = savedVals[w.id] !== undefined ? Number(savedVals[w.id]) : modal;
    const pnl = currentVal - modal;
    totalModal += modal;
    totalCurrent += currentVal;
    return {
      isRdpu: true,
      wallet: w,
      m: { market: 'rdpu' },
      w: { id: w.id, name: w.name },
      ico: { color: marketColor.rdpu },
      modal,
      currentVal,
      pnl,
      pnlPct: modal > 0 ? ((pnl / modal) * 100).toFixed(1) : '0.0',
    };
  });

  const assetRows = holdings.map((a) => {
    const m = computeAssetMetrics(a);
    totalModal += m.modalIdr;
    totalCurrent += m.currentIdr;
    const ticker = String(a.symbol || '').replace('.JK', '').replace('-USD', '');
    return {
      isRdpu: false,
      a,
      m,
      w: { id: a.id, name: ticker },
      ico: { color: marketColor[m.market] || '#10b981' },
      modal: m.modalIdr,
      currentVal: m.currentIdr,
      pnl: m.pnlIdr,
      pnlPct: m.pnlPct.toFixed(1),
    };
  });

  const rows = [...rdpuRows, ...assetRows];

  const totPnl = totalCurrent - totalModal;
  const totPct = totalModal > 0 ? ((totPnl / totalModal) * 100).toFixed(1) : '0.0';
  if ($('asset-kpi-modal')) $('asset-kpi-modal').textContent = formatBalanceDisplay(totalModal);
  if ($('asset-kpi-count')) $('asset-kpi-count').textContent = `${rows.length} aset dimiliki`;
  if ($('asset-kpi-current')) $('asset-kpi-current').textContent = formatBalanceDisplay(totalCurrent);
  if ($('asset-kpi-rate')) $('asset-kpi-rate').textContent = `Kurs USD/IDR: ${formatMoney(Number(state.usdIdrRate) || 16000)}`;
  if ($('asset-kpi-pnl')) {
    $('asset-kpi-pnl').className = `kpi-value mono ${totPnl > 0 ? 'text-emerald' : totPnl < 0 ? 'text-rose' : ''}`;
    $('asset-kpi-pnl').textContent = `${totPnl >= 0 ? '+' : ''}${formatBalanceDisplay(totPnl)}`;
  }
  if ($('asset-kpi-pnl-pct')) $('asset-kpi-pnl-pct').textContent = `${totPnl >= 0 ? '+' : ''}${totPct}%`;
  if (typeof window.mmRenderV6AssetAi === 'function') window.mmRenderV6AssetAi(false);

  if (!rows.length) {
    if (chartPanel) chartPanel.classList.add('hidden');
    listEl.innerHTML = '<p class="muted" style="font-size:0.84rem">Belum ada aset. Klik <strong>+ Tambah Aset</strong> untuk memilih saham atau crypto dan memasukkan harga beli.</p>';
    return;
  }
  if (chartPanel) chartPanel.classList.remove('hidden');

  if (totalPnlEl) {
    totalPnlEl.className = `mono ${totPnl > 0 ? 'text-emerald' : totPnl < 0 ? 'text-rose' : ''}`;
    totalPnlEl.textContent = `${totPnl >= 0 ? '+' : ''}${formatBalanceDisplay(totPnl)} (${totPnl >= 0 ? '+' : ''}${totPct}%)`;
  }

  if (chartEl) {
    const savedChart = localStorage.getItem('mm_portfolio_chart_type');
    const chartType = savedChart === 'line' ? 'line' : 'donut';
    document.querySelectorAll('[data-portfolio-chart]').forEach((b) => {
      b.classList.toggle('active', b.dataset.portfolioChart === chartType);
    });
    const sliceColors = ['#EA580C', '#10B981', '#0EA5E9', '#F59E0B', '#EC4899', '#14B8A6', '#FB923C', '#F43F5E'];
    const buildChartHtml = (grpRows) => {
      const grpModalTotal = grpRows.reduce((s, r) => s + Number(r.modal || 0), 0);
      const grpTotal = grpRows.reduce((s, r) => s + Number(r.currentVal || 0), 0);
      const grpMax = Math.max(1, ...grpRows.map((r) => Math.max(Number(r.currentVal || 0), Number(r.modal || 0))));
      const fmtCompact = (v) => {
        if (v >= 1000000000) return `${(v / 1000000000).toFixed(1)}M`;
        if (v >= 1000000) return `${(v / 1000000).toFixed(v % 1000000 === 0 ? 0 : 1)}jt`;
        if (v >= 1000) return `${Math.round(v / 1000)}rb`;
        return String(Math.round(v));
      };
      const modalColor = '#F97316';
      const marketColor = grpTotal >= grpModalTotal ? '#10B981' : '#F43F5E';

      if (chartType === 'line') {
        const wSvg = 420;
        const hSvg = 205;
        const padL = 56;
        const padR = 24;
        const padT = 22;
        const padB = 42;
        const plotW = wSvg - padL - padR;
        const plotH = hSvg - padT - padB;
        const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
          y: (padT + plotH - ratio * plotH).toFixed(1),
          label: fmtCompact(grpMax * ratio),
        }));
        const gradId = `pfArea_${Math.random().toString(36).slice(2, 7)}`;

        if (grpRows.length === 1) {
          const r = grpRows[0];
          const barW = 72;
          const gap = 46;
          const cx = padL + plotW / 2;
          const mX = cx - gap / 2 - barW;
          const cX = cx + gap / 2;
          const mH = Math.max(6, (Math.max(0, r.modal) / grpMax) * plotH);
          const cH = Math.max(6, (Math.max(0, r.currentVal) / grpMax) * plotH);
          const mY = padT + plotH - mH;
          const cY = padT + plotH - cH;
          const pctColor = r.pnl > 0 ? '#10B981' : r.pnl < 0 ? '#F43F5E' : 'var(--muted)';
          const pctText = `${r.pnl >= 0 ? '+' : ''}${r.pnlPct}%`;
          return `
            <div class="portfolio-line-wrap">
              <svg viewBox="0 0 ${wSvg} ${hSvg}" class="portfolio-line-svg" role="img" aria-label="Perbandingan Modal dan Nilai Pasar">
                <defs>
                  <linearGradient id="${gradId}_m" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${modalColor}" stop-opacity="0.95"/><stop offset="100%" stop-color="${modalColor}" stop-opacity="0.55"/></linearGradient>
                  <linearGradient id="${gradId}_c" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${marketColor}" stop-opacity="0.95"/><stop offset="100%" stop-color="${marketColor}" stop-opacity="0.55"/></linearGradient>
                </defs>
                ${yTicks.map((tk) => `
                  <line x1="${padL}" y1="${tk.y}" x2="${wSvg - padR}" y2="${tk.y}" stroke="var(--divider-color)" stroke-dasharray="3 4" stroke-width="1" />
                  <text x="${padL - 8}" y="${Number(tk.y) + 3}" text-anchor="end" fill="var(--muted)" font-size="9.5" font-family="JetBrains Mono, monospace">${tk.label}</text>
                `).join('')}
                <rect x="${mX.toFixed(1)}" y="${mY.toFixed(1)}" width="${barW}" height="${mH.toFixed(1)}" rx="10" fill="url(#${gradId}_m)" />
                <rect x="${cX.toFixed(1)}" y="${cY.toFixed(1)}" width="${barW}" height="${cH.toFixed(1)}" rx="10" fill="url(#${gradId}_c)" />
                <text x="${(mX + barW / 2).toFixed(1)}" y="${Math.max(12, mY - 7).toFixed(1)}" text-anchor="middle" fill="${modalColor}" font-size="10.5" font-weight="800" font-family="JetBrains Mono, monospace">${fmtCompact(r.modal)}</text>
                <text x="${(cX + barW / 2).toFixed(1)}" y="${Math.max(12, cY - 7).toFixed(1)}" text-anchor="middle" fill="${marketColor}" font-size="10.5" font-weight="800" font-family="JetBrains Mono, monospace">${fmtCompact(r.currentVal)}</text>
                <text x="${(mX + barW / 2).toFixed(1)}" y="${padT + plotH + 16}" text-anchor="middle" fill="var(--text)" font-size="10" font-weight="700">Modal</text>
                <text x="${(cX + barW / 2).toFixed(1)}" y="${padT + plotH + 16}" text-anchor="middle" fill="var(--text)" font-size="10" font-weight="700">Nilai Pasar</text>
                <text x="${cx.toFixed(1)}" y="${padT + plotH + 32}" text-anchor="middle" fill="${pctColor}" font-size="9.5" font-weight="800" font-family="JetBrains Mono, monospace">${escapeHtml(r.w.name)} • ${escapeHtml(pctText)}</text>
              </svg>
              <div class="portfolio-legend-box">
                <span class="portfolio-legend-pill"><span class="portfolio-legend-swatch is-dashed"></span>Modal: ${formatBalanceDisplay(grpModalTotal)}</span>
                <span class="portfolio-legend-pill"><span class="portfolio-legend-swatch" style="background:${marketColor}"></span>Nilai: ${formatBalanceDisplay(grpTotal)}</span>
              </div>
            </div>
          `;
        }

        const getX = (idx) => padL + (idx / (grpRows.length - 1)) * plotW;
        const getY = (val) => padT + plotH - (Math.max(0, val) / grpMax) * plotH;
        const smoothPath = (pts) => {
          if (pts.length < 2) return '';
          let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
          for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[i];
            const p1 = pts[i + 1];
            const mx = ((p0.x + p1.x) / 2).toFixed(1);
            d += ` C ${mx} ${p0.y.toFixed(1)}, ${mx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
          }
          return d;
        };
        const modalCoords = grpRows.map((r, i) => ({ x: getX(i), y: getY(r.modal) }));
        const curCoords = grpRows.map((r, i) => ({ x: getX(i), y: getY(r.currentVal) }));
        const curLineD = smoothPath(curCoords);
        const modalLineD = smoothPath(modalCoords);
        const baseY = (padT + plotH).toFixed(1);
        const areaD = `${curLineD} L ${curCoords[curCoords.length - 1].x.toFixed(1)} ${baseY} L ${curCoords[0].x.toFixed(1)} ${baseY} Z`;

        return `
          <div class="portfolio-line-wrap">
            <svg viewBox="0 0 ${wSvg} ${hSvg}" class="portfolio-line-svg" role="img" aria-label="Grafik Performa Aset">
              <defs>
                <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="${marketColor}" stop-opacity="0.28"/>
                  <stop offset="100%" stop-color="${marketColor}" stop-opacity="0.02"/>
                </linearGradient>
              </defs>
              ${yTicks.map((tk) => `
                <line x1="${padL}" y1="${tk.y}" x2="${wSvg - padR}" y2="${tk.y}" stroke="var(--divider-color)" stroke-dasharray="3 4" stroke-width="1" />
                <text x="${padL - 8}" y="${Number(tk.y) + 3}" text-anchor="end" fill="var(--muted)" font-size="9.5" font-family="JetBrains Mono, monospace">${tk.label}</text>
              `).join('')}
              <path d="${areaD}" fill="url(#${gradId})" />
              <path d="${curLineD}" fill="none" stroke="${marketColor}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
              <path d="${modalLineD}" fill="none" stroke="${modalColor}" stroke-width="2.4" stroke-dasharray="6 4" stroke-linecap="round" stroke-linejoin="round" />
              ${grpRows.map((r, i) => {
                const cx = curCoords[i].x;
                const yc = curCoords[i].y;
                const ym = modalCoords[i].y;
                const shortName = r.w.name.length > 10 ? `${r.w.name.slice(0, 9)}…` : r.w.name;
                const pctColor = r.pnl > 0 ? '#10B981' : r.pnl < 0 ? '#F43F5E' : 'var(--muted)';
                const pctText = `${r.pnl >= 0 ? '+' : ''}${r.pnlPct}%`;
                return `
                  <circle cx="${cx.toFixed(1)}" cy="${yc.toFixed(1)}" r="7" fill="${marketColor}" fill-opacity="0.18" />
                  <circle cx="${cx.toFixed(1)}" cy="${yc.toFixed(1)}" r="4" fill="${marketColor}" stroke="var(--surface)" stroke-width="1.6" />
                  <circle cx="${cx.toFixed(1)}" cy="${ym.toFixed(1)}" r="4.5" fill="var(--v6-surface, var(--surface))" stroke="${modalColor}" stroke-width="2.2" />
                  <text x="${cx.toFixed(1)}" y="${padT + plotH + 15}" text-anchor="middle" fill="var(--text)" font-size="9.5" font-weight="700">${escapeHtml(shortName)}</text>
                  <text x="${cx.toFixed(1)}" y="${padT + plotH + 27}" text-anchor="middle" fill="${pctColor}" font-size="8.2" font-weight="700" font-family="JetBrains Mono, monospace">${escapeHtml(pctText)}</text>
                `;
              }).join('')}
            </svg>
            <div class="portfolio-legend-box">
              <span class="portfolio-legend-pill"><span class="portfolio-legend-swatch is-dashed"></span>Modal: ${formatBalanceDisplay(grpModalTotal)}</span>
              <span class="portfolio-legend-pill"><span class="portfolio-legend-swatch" style="background:${marketColor}"></span>Nilai: ${formatBalanceDisplay(grpTotal)}</span>
            </div>
          </div>
        `;
      }

      const baseTotal = Math.max(1, grpTotal);
      const rRing = 52;
      const circ = 2 * Math.PI * rRing;
      let offsetAcc = 0;
      const ringSegments = grpRows.map((r, i) => {
        const col = sliceColors[i % sliceColors.length];
        const share = Math.max(0, r.currentVal / baseTotal);
        const segLen = Math.max(0, share * circ - (grpRows.length > 1 ? 3 : 0));
        const dashOffset = -offsetAcc;
        offsetAcc += share * circ;
        return `<circle cx="70" cy="70" r="${rRing}" fill="none" stroke="${col}" stroke-width="18" stroke-dasharray="${segLen.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}" stroke-linecap="butt" />`;
      }).join('');
      return `
        <div class="portfolio-chart-body">
          <div class="portfolio-donut-wrap">
            <svg viewBox="0 0 140 140" class="portfolio-donut-svg" role="img" aria-label="Distribusi Portofolio">
              <circle cx="70" cy="70" r="${rRing}" fill="none" stroke="var(--surface-alt)" stroke-width="18" />
              <g transform="rotate(-90 70 70)">${ringSegments}</g>
              <text x="70" y="61" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-weight="600">Nilai</text>
              <text x="70" y="75" text-anchor="middle" fill="var(--text)" font-size="11.5" font-weight="800" font-family="JetBrains Mono, monospace">${fmtCompact(grpTotal)}</text>
              <text x="70" y="89" text-anchor="middle" fill="#F97316" font-size="8.5" font-weight="700" font-family="JetBrains Mono, monospace">M: ${fmtCompact(grpModalTotal)}</text>
            </svg>
          </div>
          <div class="portfolio-bars">
            ${grpRows.map((r, i) => {
              const col = sliceColors[i % sliceColors.length];
              const sharePct = grpTotal > 0 ? Math.round((r.currentVal / grpTotal) * 100) : 0;
              const barW = Math.max(4, Math.round((r.currentVal / grpMax) * 100));
              const modalW = Math.max(4, Math.round((r.modal / grpMax) * 100));
              const pnlCls = r.pnl > 0 ? 'text-emerald' : r.pnl < 0 ? 'text-rose' : '';
              return `
                <div class="portfolio-bar-item">
                  <div class="portfolio-bar-top">
                    <span><span class="portfolio-dot" style="background:${col}"></span><strong>${escapeHtml(r.w.name)}</strong> <span class="muted">(${sharePct}%)</span></span>
                    <span class="mono ${pnlCls}" style="font-size:0.75rem;font-weight:700">${formatBalanceDisplay(r.currentVal)} (${r.pnl >= 0 ? '+' : ''}${r.pnlPct}%)</span>
                  </div>
                  <div class="muted" style="font-size:0.72rem;margin-top:1px">Modal: <span class="mono">${formatBalanceDisplay(r.modal)}</span> → Nilai: <span class="mono">${formatBalanceDisplay(r.currentVal)}</span></div>
                  <div class="portfolio-dual-track">
                    <div class="progress-track" style="height:7px"><div class="progress-fill" style="width:${barW}%;background:${col}"></div></div>
                    <div class="portfolio-modal-bar"><span style="width:${modalW}%"></span></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    };

    const marketLabels = { rdpu: 'RDPU Pasar Uang', idx: 'Saham Indo (IDX)', global: 'Saham Luar (US)', crypto: 'Crypto' };
    const savedMkt = localStorage.getItem('mm_portfolio_chart_market') || 'idx';
    const activeMarketTab = marketFilter !== 'all' ? marketFilter : (marketLabels[savedMkt] ? savedMkt : 'idx');
    document.querySelectorAll('[data-portfolio-market-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.portfolioMarketTab === activeMarketTab);
    });

    const tabItems = rows.filter((r) => r.m.market === activeMarketTab);
    chartEl.className = 'portfolio-chart-full';
    if (!tabItems.length) {
      chartEl.innerHTML = `<p class="muted" style="text-align:center;font-size:0.84rem;padding:12px 0">Belum ada aset di kategori ${escapeHtml(marketLabels[activeMarketTab] || activeMarketTab)}.</p>`;
    } else {
      const gModal = tabItems.reduce((s, r) => s + r.modal, 0);
      const gCur = tabItems.reduce((s, r) => s + r.currentVal, 0);
      const gPnl = gCur - gModal;
      const gPct = gModal > 0 ? ((gPnl / gModal) * 100).toFixed(1) : '0.0';
      const gCls = gPnl > 0 ? 'text-emerald' : gPnl < 0 ? 'text-rose' : '';
      chartEl.innerHTML = `
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <strong style="font-size:0.86rem">${escapeHtml(marketLabels[activeMarketTab])} (${tabItems.length})</strong>
            <span class="mono ${gCls}" style="font-size:0.8rem;font-weight:700">${gPnl >= 0 ? '+' : ''}${formatBalanceDisplay(gPnl)} (${gPnl >= 0 ? '+' : ''}${gPct}%)</span>
          </div>
          ${buildChartHtml(tabItems)}
        </div>
      `;
    }
    const aiOut = $('ai-portfolio-output');
    if (aiOut) {
      const cachedReply = _aiPortfolioCache[activeMarketTab];
      if (cachedReply) {
        aiOut.classList.remove('hidden');
        aiOut.innerHTML = cachedReply;
      } else {
        aiOut.classList.add('hidden');
        aiOut.innerHTML = '';
      }
    }
  }

  listEl.innerHTML = rows.map((row) => {
    const { pnl, pnlPct } = row;
    const cls = pnl > 0 ? 'text-emerald' : pnl < 0 ? 'text-rose' : '';
    const trendCls = pnl > 0 ? 'is-gain' : pnl < 0 ? 'is-loss' : '';
    const arrowSvg = pnl < 0
      ? '<span class="asset-arrow-anim is-down" aria-label="Turun"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12l7 7 7-7"/></svg></span>'
      : '<span class="asset-arrow-anim is-up" aria-label="Naik"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg></span>';
    if (row.isRdpu) {
      const w = row.wallet;
      return `
        <div class="portfolio-card is-rdpu-premium has-wm wm-rdpu ${trendCls}">
          <div class="portfolio-head">
            <div>
              <div class="portfolio-badge-row">${arrowSvg}<span class="badge rdpu-premium">RDPU</span></div>
              <h4 style="margin-top:6px">${escapeHtml(w.name)}</h4>
            </div>
            <div class="text-right">
              <div class="muted" style="font-size:0.74rem">Untung / Rugi</div>
              <strong class="mono portfolio-pnl-val ${cls}">${pnl >= 0 ? '+' : ''}${formatBalanceDisplay(pnl)} (${pnl >= 0 ? '+' : ''}${pnlPct}%)</strong>
            </div>
          </div>
          <div class="portfolio-meta">
            <span class="muted">Modal Tercatat: <strong class="mono">${formatBalanceDisplay(row.modal)}</strong> → Nilai: <strong class="mono">${formatBalanceDisplay(row.currentVal)}</strong></span>
          </div>
          <div class="field" style="margin-top:6px">
            <label style="font-size:0.76rem">Update Nilai Sekarang (Rp)</label>
            <div class="portfolio-input-row">
              <input type="text" inputmode="numeric" class="portfolio-val-input" data-portfolio-input="${escapeHtml(w.id)}" value="${escapeHtml(formatRupiahDigits(row.currentVal))}" />
              <button type="button" class="btn btn-primary" style="min-height:36px;padding:6px 14px" data-save-portfolio="${escapeHtml(w.id)}">Update</button>
            </div>
          </div>
        </div>
      `;
    }
    const { a, m } = row;
    const ticker = String(a.symbol || '').replace('.JK', '').replace('-USD', '');
    const maskDigits = (str) => (state.hideBalance ? String(str).replace(/\d/g, 'x') : String(str));
    const qtyText = maskDigits(m.isIdx ? `${m.qty} Lot (${m.units.toLocaleString('id-ID')} lbr)` : `${m.qty} Unit`);
    const buyText = maskDigits(m.isIdx ? formatMoney(m.buyPrice) : `$${m.buyPrice.toLocaleString('en-US', { maximumFractionDigits: 4 })}`);
    const liveText = m.hasLive
      ? maskDigits(m.isIdx ? formatMoney(m.livePrice) : `$${m.livePrice.toLocaleString('en-US', { maximumFractionDigits: 4 })}`)
      : 'Belum refresh';
    const wmCls = m.market === 'global' ? 'wm-global' : m.market === 'crypto' ? 'wm-crypto' : 'wm-idx';
    return `
      <div class="portfolio-card has-wm ${wmCls} ${trendCls}">
        <div class="portfolio-head">
          <div>
            <div class="portfolio-badge-row">${arrowSvg}<span class="badge neutral">${escapeHtml(m.market.toUpperCase())}</span></div>
            <h4 style="margin-top:6px">${escapeHtml(ticker)} <span class="muted" style="font-weight:500;font-size:0.82rem">${escapeHtml(a.name || '')}</span></h4>
            <div class="muted" style="font-size:0.76rem">${escapeHtml(qtyText)} • Beli: <strong class="mono">${escapeHtml(buyText)}</strong> → Live: <strong class="mono">${escapeHtml(liveText)}</strong></div>
          </div>
          <div class="text-right">
            <div class="muted" style="font-size:0.74rem">Untung / Rugi</div>
            <strong class="mono portfolio-pnl-val ${cls}">${pnl >= 0 ? '+' : ''}${formatBalanceDisplay(pnl)} (${pnl >= 0 ? '+' : ''}${pnlPct}%)</strong>
          </div>
        </div>
        <div class="portfolio-meta">
          <span class="muted">Modal: <strong class="mono">${formatBalanceDisplay(m.modalIdr)}</strong> → Nilai: <strong class="mono">${formatBalanceDisplay(m.currentIdr)}</strong></span>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:6px">
          <button type="button" class="btn btn-sm btn-outline" data-edit-asset="${escapeHtml(a.id)}">Edit</button>
          <button type="button" class="btn btn-sm btn-danger-outline" data-del-asset="${escapeHtml(a.id)}">Hapus</button>
        </div>
      </div>
    `;
  }).join('');
}

function getRecurringList() {
  try {
    const raw = localStorage.getItem(RECURRING_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (isDemoPreview() && (!Array.isArray(list) || list.length === 0)) {
      const curMonth = new Date().toISOString().slice(0, 7);
      return [
        { id: 'rec_demo1', type: 'expense', day: 5, title: 'Internet Fiber & Listrik PLN', amount: 890000, category: 'Tagihan & Utilitas', wallet_id: 'dw_1', last_paid_month: curMonth },
        { id: 'rec_demo2', type: 'expense', day: 1, title: 'Investasi Rutin RDPU & Saham', amount: 1500000, category: 'Tabungan & Investasi', wallet_id: 'dw_6', last_paid_month: '' },
      ];
    }
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function renderRecurringReminders() {
  const panel = $('recurring-panel');
  const listEl = $('recurring-list');
  if (!panel || !listEl) return;
  if (getTierRank() < 2) {
    panel.classList.add('hidden');
    return;
  }
  panel.classList.remove('hidden');
  const items = getRecurringList();
  if (!items.length) {
    listEl.innerHTML = `<p class="muted" style="font-size:0.84rem">${escapeHtml(t('recurring.empty'))}</p>`;
    return;
  }
  const curMonth = new Date().toISOString().slice(0, 7);
  const todayDay = new Date().getDate();

  listEl.innerHTML = items.map((r) => {
    const paidThisMonth = r.last_paid_month === curMonth;
    const isDue = !paidThisMonth && todayDay >= Number(r.day || 1);
    const badgeCls = paidThisMonth ? 'income' : isDue ? 'pending' : 'neutral';
    const badgeTxt = paidThisMonth ? t('recurring.paid') : isDue ? t('recurring.due') : t('recurring.day', { day: r.day });
    return `
      <div class="recurring-item">
        <div>
          <div class="btn-row" style="gap:8px;align-items:center">
            <strong>${escapeHtml(r.title)}</strong>
            <span class="badge ${badgeCls}">${escapeHtml(badgeTxt)}</span>
          </div>
          <div class="muted" style="font-size:0.78rem;margin-top:2px">
            ${escapeHtml(r.category)} • ${escapeHtml(getWalletName(r.wallet_id))} • <strong class="mono">${formatMoney(r.amount)}</strong>
          </div>
        </div>
        <div class="btn-row">
          ${!paidThisMonth
            ? `<button type="button" class="btn btn-primary" style="min-height:34px;padding:6px 12px;font-size:0.8rem" data-pay-recurring="${escapeHtml(r.id)}">${escapeHtml(t('recurring.pay_btn'))}</button>`
            : `<button type="button" class="btn btn-outline" style="min-height:34px;padding:6px 12px;font-size:0.8rem" data-undo-recurring="${escapeHtml(r.id)}">Batalkan</button>`}
          <button type="button" class="btn-link text-rose" data-del-recurring="${escapeHtml(r.id)}">${escapeHtml(t('common.delete'))}</button>
        </div>
      </div>
    `;
  }).join('');
}

function simulateDemoAiAssist(payload) {
  const mode = payload.mode || 'finance_chat';
  if (mode === 'parse_tx' || mode === 'parse_voice') {
    const txt = String(payload.text || (mode === 'parse_voice' ? 'Beli kopi 25rb qris' : '')).trim();
    const numMatch = txt.match(/(\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)?/i);
    let amount = 25000;
    if (numMatch) {
      let base = Number(numMatch[1].replace(',', '.'));
      const unit = String(numMatch[2] || '').toLowerCase();
      if (unit === 'rb' || unit === 'ribu' || unit === 'k') base *= 1000;
      else if (unit === 'jt' || unit === 'juta') base *= 1000000;
      amount = Math.round(base);
    }
    const isInc = /gaji|bonus|masuk|dividen|freelance/i.test(txt);
    const payMethod = /qris/i.test(txt) ? 'QRIS' : /tunai|cash/i.test(txt) ? 'Tunai' : 'Transfer';
    const cleanTitle = txt.replace(/(\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)?/gi, '').replace(/\b(pakai|via|ke|dari|qris|transfer|tunai)\b/gi, '').trim() || 'Transaksi Cepat';
    return {
      parsed: {
        type: isInc ? 'income' : 'expense',
        title: cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1),
        amount,
        category: isInc ? 'Gaji & Pendapatan' : (/bensin|tol|bbm/i.test(txt) ? 'Transportasi & BBM' : 'Makan & Minum'),
        wallet_name: '',
        payment_method: payMethod,
      },
      remaining: 15,
    };
  }
  if (mode === 'portfolio_review') {
    const isV3 = typeof isBeta300Active === 'function' && isBeta300Active();
    return {
      reply: isV3
        ? '• Hmph, portofolio lo masih aman-aman aja sih... jangan geer dulu, gue cuma cek fakta!\n• RDPU lumayan buat jaga napas biar lo gak panik pas pasar merah.\n• Jangan serakah taruh Crypto kegedean (>20%), nanti nangis di pojokan.\n\n(Mode Demo Preview — pada akun aktif, analisa dihitung langsung oleh Clown)'
        : '• Alokasi portofolio cukup berimbang antara aset rendah risiko (RDPU) dan aset bertumbuh (Stockbit & Crypto).\n• RDPU memberi bantalan likuiditas yang aman untuk dana darurat.\n• Pertahankan DCA bulanan secara disiplin dan evaluasi ulang bobot Crypto jika melebihi 20% total aset.\n\n(Simulasi Demo Preview — pada akun aktif, analisa dihitung langsung oleh Clown)',
      remaining: 15,
    };
  }
  const isV3 = typeof isBeta300Active === 'function' && isBeta300Active();
  return {
    reply: isV3
      ? '• Cek lagi pengeluaran jajan lo bulan ini — masih untung pemasukan belum jebol, jangan kepedean dulu!\n• 3 pos paling boros ada di Makan & Minum, Belanja Harian, sama Tagihan — sisihin tabungan di awal gajian biar gak habis duluan.\n• Pertahanin terus batas harian, hmph... bukan berarti gue muji lo ya!\n\n(Mode Demo Preview — pada akun aktif, roasting/analisa dihasilkan oleh Clown)'
      : '• Arus kas bulan ini sehat dengan Saving Rate positif dan rasio dana darurat mendekati target 6 bulan.\n• 3 pos terbesar masih di Makan & Minum, Belanja Harian, dan Tagihan — sisihkan tabungan di awal bulan agar lebih konsisten.\n• Pertahankan pengeluaran harian di bawah batas rata-rata untuk menjaga status Hemat.\n\n(Simulasi Demo Preview — pada akun aktif, jawaban dihasilkan langsung oleh Clown)',
    remaining: 15,
  };
}

function buildAiFinanceContext() {
  const balances = computeWalletBalances();
  const totalBalance = Object.values(balances).reduce((s, v) => s + v, 0);
  const curMonth = (state.selectedDate ? String(state.selectedDate).slice(0, 7) : '') || state.selectedMonth || new Date().toISOString().slice(0, 7);
  let inc = 0, exp = 0;
  const cats = Object.create(null);
  state.transactions.forEach((tx) => {
    if (!String(tx.date || '').startsWith(curMonth)) return;
    const amt = Number(tx.amount || 0);
    if (tx.type === 'income') inc += amt;
    else if (tx.type === 'expense') {
      exp += amt;
      const c = tx.category || 'Lainnya';
      cats[c] = (cats[c] || 0) + amt;
    }
  });
  return {
    currency: state.user?.currency || 'IDR',
    month: curMonth,
    total_balance: totalBalance,
    monthly_income: inc,
    monthly_expense: exp,
    saving_rate_pct: inc > 0 ? Math.round(((inc - exp) / inc) * 100) : 0,
    top_expense_categories: Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 5),
    wallet_count: state.wallets.length,
    goals_count: state.goals.length,
  };
}

function applyFontSize(size) {
  const valid = ['small', 'medium', 'large'];
  const active = valid.includes(size) ? size : 'large';
  document.documentElement.setAttribute('data-font-size', active);
  localStorage.setItem('mm_font_size', active);
  document.querySelectorAll('[data-font-size-btn]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.fontSizeBtn === active);
  });
}

function getAiWalletsList() {
  return (Array.isArray(state.wallets) ? state.wallets : []).map((w) => (w.bank_name ? `${w.name} (${w.bank_name})` : w.name));
}

function bindSmartFeatureHandlers() {
  document.querySelectorAll('[data-font-size-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyFontSize(btn.dataset.fontSizeBtn);
    });
  });

  document.querySelectorAll('[data-portfolio-chart]').forEach((btn) => {
    btn.addEventListener('click', () => {
      localStorage.setItem('mm_portfolio_chart_type', btn.dataset.portfolioChart || 'donut');
      renderPortfolioPanel();
    });
  });

  document.querySelectorAll('[data-portfolio-market-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      localStorage.setItem('mm_portfolio_chart_market', btn.dataset.portfolioMarketTab || 'idx');
      renderPortfolioPanel();
    });
  });

  const renderAiFormattedText = (el, rawText) => {
    if (!el) return;
    if (el._aiTypeTimer) {
      clearInterval(el._aiTypeTimer);
      el._aiTypeTimer = null;
    }
    const text = String(rawText || '-').replace(/\r\n/g, '\n').trim();
    const parsedLines = text
      .split('\n')
      .map((line) => {
        let l = line.trim();
        if (!l) return null;
        l = l.replace(/^#{1,6}\s+/, '');
        const isBullet = /^[-*•]\s+/.test(l);
        if (isBullet) l = l.replace(/^[-*•]\s+/, '');
        const cleanText = l.replace(/\*\*\*(.+?)\*\*\*/g, '$1').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*/g, '');
        return { isBullet, cleanText };
      })
      .filter(Boolean);

    if (!parsedLines.length) {
      el.innerHTML = '';
      return;
    }

    el.innerHTML = '';
    let lineIdx = 0;
    let charIdx = 0;
    let curSpan = null;

    const cursor = document.createElement('span');
    cursor.textContent = '|';
    cursor.style.cssText = 'display:inline-block;margin-left:2px;opacity:0.75;font-weight:700';

    const ensureLineEl = () => {
      const item = parsedLines[lineIdx];
      const row = document.createElement('div');
      row.className = item.isBullet ? 'ai-line ai-bullet' : 'ai-line';
      if (item.isBullet) {
        const dot = document.createElement('span');
        dot.textContent = '•';
        row.appendChild(dot);
      }
      curSpan = document.createElement('span');
      row.appendChild(curSpan);
      el.appendChild(row);
    };

    ensureLineEl();
    curSpan.appendChild(cursor);

    el._aiTypeTimer = setInterval(() => {
      const item = parsedLines[lineIdx];
      if (!item) {
        clearInterval(el._aiTypeTimer);
        el._aiTypeTimer = null;
        cursor.remove();
        return;
      }
      charIdx = Math.min(item.cleanText.length, charIdx + 3);
      curSpan.textContent = item.cleanText.slice(0, charIdx);
      curSpan.appendChild(cursor);
      if (charIdx >= item.cleanText.length) {
        lineIdx += 1;
        charIdx = 0;
        if (lineIdx < parsedLines.length) {
          ensureLineEl();
          curSpan.appendChild(cursor);
        } else {
          clearInterval(el._aiTypeTimer);
          el._aiTypeTimer = null;
          cursor.remove();
        }
      }
    }, 16);
  };

  const runAiFinanceChat = async (questionText) => {
    const outEl = $('ai-chat-output');
    const btn = $('btn-ai-chat-send');
    if (!outEl) return;
    const q = String(questionText || $('ai-chat-input')?.value || '').trim();
    if (!q) {
      showToast(`Tulis pertanyaan untuk ${getAiProviderLabel()} terlebih dahulu.`, 'error');
      return;
    }
    await withSubmitLock(btn, 'Berpikir...', async () => {
      try {
        const res = await apiCall('aiAssist', {
          provider: getAiProvider(),
          persona: getAiPersonaParam_(),
          mode: 'finance_chat',
          lang: typeof getEffectiveLang === 'function' ? getEffectiveLang() : 'id',
          question: q,
          context: buildAiFinanceContext(),
        });
        outEl.classList.remove('hidden');
        renderAiFormattedText(outEl, res.reply || '-');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  };

  $('btn-open-ai-modal')?.addEventListener('click', () => {
    if (isDemoPreview()) {
      showToast('Fitur AI dinonaktifkan pada akun demo.', 'info');
      return;
    }
    syncAiProviderLabels();
    openModal('modal-ai-finance');
  });
  $('btn-ai-chat-send')?.addEventListener('click', () => runAiFinanceChat());
  $('ai-chat-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || !(typeof isBeta300Active === 'function' && isBeta300Active()))) {
      e.preventDefault();
      runAiFinanceChat();
    }
  });
  document.querySelectorAll('[data-ai-prompt]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const q = chip.dataset.aiPrompt || '';
      if ($('ai-chat-input')) $('ai-chat-input').value = q;
      runAiFinanceChat(q);
    });
  });

  $('btn-ai-portfolio')?.addEventListener('click', async () => {
    const outEl = $('ai-portfolio-output');
    const btn = $('btn-ai-portfolio');
    if (!outEl) return;
    const marketFilter = $('asset-filter-market')?.value || 'all';
    const savedMkt = localStorage.getItem('mm_portfolio_chart_market') || 'idx';
    const activeMarketTab = marketFilter !== 'all' ? marketFilter : (['rdpu', 'idx', 'global', 'crypto'].includes(savedMkt) ? savedMkt : 'idx');
    let items;
    if (activeMarketTab === 'rdpu') {
      const balances = computeWalletBalances();
      const savedVals = getPortfolioValues();
      items = state.wallets
        .filter((w) => /\brdpu\b|reksadana|reksa\s*dana|bibit/i.test(`${w.type || ''} ${w.name || ''} ${w.bank_name || ''}`))
        .map((w) => {
          const modal = Number(balances[w.id] || 0);
          const cur = savedVals[w.id] !== undefined ? Number(savedVals[w.id]) : modal;
          return { name: w.name, type: 'RDPU', cost: modal, market_value: cur, pnl: cur - modal };
        });
    } else {
      items = state.assets
        .filter((a) => (a.kind || 'holding') === 'holding' && (a.market || 'idx') === activeMarketTab)
        .map((a) => {
          const m = computeAssetMetrics(a);
          return { name: a.symbol, type: (a.market || 'idx').toUpperCase(), cost: Math.round(m.modalIdr), market_value: Math.round(m.currentIdr), pnl: Math.round(m.pnlIdr) };
        });
    }
    const marketNames = { rdpu: 'RDPU Pasar Uang', idx: 'Saham Indo (IDX)', global: 'Saham Luar (US)', crypto: 'Crypto' };
    const mktLabel = marketNames[activeMarketTab] || activeMarketTab.toUpperCase();
    const totalModalAi = items.reduce((s, x) => s + Number(x.cost || 0), 0);
    const totalValAi = items.reduce((s, x) => s + Number(x.market_value || 0), 0);
    const totalPnlAi = totalValAi - totalModalAi;
    const summaryText = items.length
      ? items.slice(0, 12).map((x) => `${x.name}: modal Rp ${Math.round(x.cost).toLocaleString('id-ID')}, nilai Rp ${Math.round(x.market_value).toLocaleString('id-ID')}, P/L Rp ${Math.round(x.pnl).toLocaleString('id-ID')}`).join('; ')
      : 'Belum ada aset tercatat pada kategori ini.';
    const question = `Analisa portofolio ${mktLabel} saya (${items.length} aset, total modal Rp ${Math.round(totalModalAi).toLocaleString('id-ID')}, nilai pasar Rp ${Math.round(totalValAi).toLocaleString('id-ID')}, P/L Rp ${Math.round(totalPnlAi).toLocaleString('id-ID')}). Rincian: ${summaryText}. Berikan evaluasi performa singkat, risiko konsentrasi, dan 3 saran aksi praktis dalam Bahasa Indonesia.`;
    await withSubmitLock(btn, 'Menganalisa...', async () => {
      try {
        const res = await apiCall('aiAssist', {
          provider: getAiProvider(),
          persona: getAiPersonaParam_(),
          mode: 'portfolio_review',
          lang: typeof getEffectiveLang === 'function' ? getEffectiveLang() : 'id',
          question,
          context: { currency: state.user?.currency || 'IDR', market: activeMarketTab, portfolios: items },
        });
        outEl.classList.remove('hidden');
        renderAiFormattedText(outEl, res.reply || '-');
        _aiPortfolioCache[activeMarketTab] = `<p>${escapeHtml(res.reply || '-')}</p>`;
        setTimeout(() => { if (outEl.innerHTML) _aiPortfolioCache[activeMarketTab] = outEl.innerHTML; }, 1500);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  const loadTesseractLib = () => new Promise((resolve, reject) => {
    if (window.Tesseract) return resolve(window.Tesseract);
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    s.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error('Tesseract gagal dimuat.')));
    s.onerror = () => reject(new Error('Gagal memuat library OCR (periksa koneksi internet).'));
    document.head.appendChild(s);
  });

  const preprocessReceiptForOcr = (file) => new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const maxW = 1400;
        const scale = img.width > maxW ? (maxW / img.width) : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          // High-contrast stretch for thermal/screen receipts
          const c = Math.max(0, Math.min(255, (gray - 128) * 1.65 + 128));
          d[i] = d[i + 1] = d[i + 2] = c;
        }
        ctx.putImageData(imgData, 0, 0);
        URL.revokeObjectURL(url);
        canvas.toBlob((blob) => resolve(blob || file), 'image/png');
      } catch (_) {
        URL.revokeObjectURL(url);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });

  const normalizePaymentMethod = (hint = '', rawText = '') => {
    const combined = `${hint} ${rawText}`.toLowerCase();
    if (/\b(qris|qr|gopay|ovo|dana|shopeepay|linkaja)\b|pan\s*merchant|pan\s*pelanggan|nama\s*acquirer|id\s*terminal/i.test(combined)) return 'QRIS';
    if (/\b(tarik\s*tunai|atm)\b/i.test(combined)) return 'Tarik Tunai';
    if (/\b(transfer|tf|bi-?fast|virtual\s*account|va|rtgs|debit)\b/i.test(combined)) return 'Transfer';
    if (/\b(tunai|cash)\b/i.test(combined)) return 'Tunai';
    return '';
  };

  const resolveWalletFromHint = (hint = '', rawText = '', payMethod = '') => {
    const cleanHint = String(hint || '').replace(/\(.*?\)/g, '').trim().toLowerCase();
    const combined = `${hint} ${rawText}`.toLowerCase();
    const stopWords = new Set(['bank', 'kas', 'dompet', 'akun', 'rekening', 'tabungan', 'utama', 'e-wallet', 'ewallet']);

    const scoreWallet = (w) => {
      const wn = String(w.name || '').trim().toLowerCase();
      const wb = String(w.bank_name || '').trim().toLowerCase();
      if (cleanHint && (wn === cleanHint || wb === cleanHint)) return 100;
      if (cleanHint && ((wn && (wn.includes(cleanHint) || cleanHint.includes(wn))) || (wb && (wb.includes(cleanHint) || cleanHint.includes(wb))))) return 80;
      if (wn && combined.includes(wn)) return 70;
      if (wb && combined.includes(wb)) return 65;
      const tokens = `${wn} ${wb}`.split(/[\s\-\/]+/).filter((t) => t.length >= 3 && !stopWords.has(t));
      for (const tok of tokens) {
        if (new RegExp(`\\b${tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(combined)) return 50;
      }
      return 0;
    };

    let best = null;
    let bestScore = 0;
    for (const w of state.wallets) {
      const s = scoreWallet(w);
      if (s > bestScore) {
        bestScore = s;
        best = w;
      }
    }
    if (!best && (payMethod === 'QRIS' || payMethod === 'Transfer' || payMethod === 'Tarik Tunai')) {
      const currentW = state.wallets.find((w) => w.id === $('tx-wallet')?.value);
      if (!currentW || isCashWallet(currentW)) {
        best = state.wallets.find((w) => !isCashWallet(w)) || null;
      }
    }
    return best;
  };

  const applyParsedTxToForm = (rawP, sourceText = '', toastMsg = 'Form diisi oleh AI. Cek lalu klik Simpan Transaksi.') => {
    const p = (rawP && rawP.arguments && typeof rawP.arguments === 'object') ? rawP.arguments : (rawP || {});
    const amt = Number(String(p.amount || '').replace(/[^\d.]/g, '')) || 0;
    const title = String(p.title || '').trim() || String(sourceText || '').slice(0, 60);
    if (!title && amt <= 0) {
      showToast('AI gagal membaca nominal/keterangan transaksi.', 'error');
      return;
    }
    if (p.type && ['expense', 'income', 'transfer'].includes(p.type)) $('tx-type').value = p.type;
    if (p.date && /^\d{4}-\d{2}-\d{2}$/.test(String(p.date).trim()) && $('tx-date')) {
      $('tx-date').value = String(p.date).trim();
      if (typeof syncV3TxModalDateLabel_ === 'function') syncV3TxModalDateLabel_();
    }
    $('tx-title').value = title;
    if (amt > 0) $('tx-amount').value = formatRupiahDigits(Math.round(amt));
    if (p.notes && $('tx-notes')) $('tx-notes').value = String(p.notes).trim();
    if (p.category) {
      const cats = getMasterList('categories');
      const matchCat = cats.find((c) => c.toLowerCase() === String(p.category).toLowerCase());
      if (matchCat) $('tx-category').value = matchCat;
    }
    const payMethod = normalizePaymentMethod(p.payment_method, sourceText);
    const matchW = resolveWalletFromHint(p.wallet_name, sourceText, payMethod);
    if (matchW) $('tx-wallet').value = matchW.id;
    toggleTransferFields();
    updatePaymentMethodsByWallet(payMethod || p.payment_method || '');
    [$('tx-type'), $('tx-category'), $('tx-wallet')].forEach(syncSearchSelect);
    if (p.wallet_name && !matchW) {
      showToast(`${toastMsg} (Dompet "${p.wallet_name}" tidak ditemukan di daftar Dompet, pilih manual).`, 'success');
    } else {
      showToast(toastMsg, 'success');
    }
  };

  const parseAndFillTxFromText = async (text, btn, isOcr = false) => {
    try {
      const cleanedLines = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l.length >= 2);
      const compactOcr = cleanedLines.join('\n').slice(0, 1500);
      const res = await apiCall('aiAssist', {
        provider: getAiProvider(),
        mode: 'parse_tx',
        text: isOcr ? `Struk/Bukti Transfer OCR:\n${compactOcr}` : text,
        categories: getMasterList('categories'),
        wallets: getAiWalletsList(),
      });
      const rawP = res.parsed || {};
      const p = (rawP.arguments && typeof rawP.arguments === 'object') ? rawP.arguments : rawP;

      let amt = 0;
      if (isOcr) {
        const parseMoney = (s) => {
          const n = parseInt(String(s || '').replace(/[^\d]/g, ''), 10);
          return (n >= 500 && n <= 100000000) ? n : 0;
        };
        for (let i = 0; i < cleanedLines.length; i++) {
          const line = cleanedLines[i];
          if (/(?:grand\s*total|total\s*bayar|total\s*belanja|total\s*tagihan|total\s*transaksi|nominal|jumlah\s*bayar|^total\b)/i.test(line)) {
            const mSame = line.match(/(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{4,})/i);
            const mNext = (!mSame && cleanedLines[i + 1]) ? cleanedLines[i + 1].match(/(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{4,})/i) : null;
            const candidate = parseMoney((mSame && mSame[1]) || (mNext && mNext[1]));
            if (candidate > 0) {
              amt = candidate;
              break;
            }
          }
        }
        if (amt <= 0) {
          const rpMatches = [...text.matchAll(/rp\.?\s*(\d{1,3}(?:[.,]\d{3})+|\d{4,})/gi)]
            .map((m) => parseMoney(m[1]))
            .filter((n) => n > 0);
          if (rpMatches.length) amt = Math.max(...rpMatches);
        }
      } else {
        const mJt = text.match(/(\d+(?:[.,]\d+)?)\s*(?:jt|juta)\b/i);
        const mRb = text.match(/(\d+(?:[.,]\d+)?)\s*(?:rb|ribu|k)\b/i);
        const mNum = text.match(/\b(\d{1,3}(?:[.,]\d{3})+|\d{4,})\b/);
        if (mJt) amt = Math.round(parseFloat(mJt[1].replace(',', '.')) * 1000000);
        else if (mRb) amt = Math.round(parseFloat(mRb[1].replace(',', '.')) * 1000);
        else if (mNum) amt = parseInt(mNum[1].replace(/[.,]/g, ''), 10);
      }
      if (amt <= 0) amt = Number(String(p.amount || '').replace(/[^\d.]/g, '')) || 0;

      const payMethod = normalizePaymentMethod(p.payment_method, text);
      const matchW = resolveWalletFromHint(p.wallet_name, text, payMethod);

      let title = '';
      if (isOcr) {
        const cleanTopLine = cleanedLines.find((l) => /[a-zA-Z]{3,}/.test(l) && !/^(struk|receipt|nota|transaksi berhasil|pembayaran berhasil|detail transaksi|tanggal|waktu)$/i.test(l) && !/^\d{1,2}[\/\-]\d{1,2}/.test(l)) || '';
        const aiTitle = String(p.title || '').trim();
        title = (aiTitle && aiTitle.length >= 3 && !/^[\d\W]+$/.test(aiTitle)) ? aiTitle : cleanTopLine.slice(0, 60);
      } else {
        let cleanTitle = text
          .replace(/(\d+(?:[.,]\d+)?)\s*(?:jt|juta|rb|ribu|k)\b/gi, ' ')
          .replace(/\b(\d{1,3}(?:[.,]\d{3})+|\d{4,})\b/g, ' ')
          .replace(/\b(qris|transfer|tf|tarik tunai|atm|tunai|cash|pakai|via|dari|ke)\b/gi, ' ');
        if (matchW) {
          String(matchW.name || '').split(/\s+/).forEach((tok) => {
            if (tok.length >= 3 && !['bank', 'kas', 'dompet', 'akun'].includes(tok.toLowerCase())) {
              cleanTitle = cleanTitle.replace(new RegExp(`\\b${tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'), ' ');
            }
          });
        }
        cleanTitle = cleanTitle.replace(/\s+/g, ' ').trim();
        title = cleanTitle
          ? cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1)
          : (String(p.title || '').trim() || text.slice(0, 60));
      }

      if (!title && amt <= 0) {
        showToast('AI gagal membaca nominal/keterangan transaksi.', 'error');
        return;
      }
      if (p.type && ['expense', 'income', 'transfer'].includes(p.type)) $('tx-type').value = p.type;
      $('tx-title').value = title;
      if (amt > 0) $('tx-amount').value = formatRupiahDigits(Math.round(amt));
      if (p.category) {
        const cats = getMasterList('categories');
        const matchCat = cats.find((c) => c.toLowerCase() === String(p.category).toLowerCase());
        if (matchCat) $('tx-category').value = matchCat;
      }
      if (matchW) $('tx-wallet').value = matchW.id;
      toggleTransferFields();
      updatePaymentMethodsByWallet(payMethod);
      [$('tx-type'), $('tx-category'), $('tx-wallet')].forEach(syncSearchSelect);
      showToast(isOcr ? `Struk terbaca (OCR + ${getAiProviderLabel()}). Cek lalu klik Simpan Transaksi.` : `Form diisi oleh ${getAiProviderLabel()}. Cek lalu klik Simpan Transaksi.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const processReceiptFile = async (file, triggerBtn) => {
    if (!file) return;
    state.pendingTxFile = file;
    const preview = $('tx-receipt-preview');
    if (preview) {
      preview.classList.remove('hidden');
      const url = URL.createObjectURL(file);
      preview.innerHTML = `<img src="${url}" alt="Preview" style="width:44px;height:44px;object-fit:cover;border-radius:8px" /><span>${escapeHtml(file.name)}</span>`;
    }

    if (getAiProvider() === 'gemini') {
      await withSubmitLock(triggerBtn, 'Membaca foto (Clown)...', async () => {
        try {
          const b64 = await compressImageForVision(file);
          const res = await apiCall('aiAssist', {
            provider: 'gemini',
            mode: 'scan_receipt',
            image_base64: b64,
            mime_type: 'image/jpeg',
            categories: getMasterList('categories'),
            wallets: getAiWalletsList(),
          });
          applyParsedTxToForm(res.parsed, file.name, 'Struk terbaca oleh Clown. Cek lalu klik Simpan Transaksi.');
        } catch (err) {
          showToast(err.message || 'Gagal scan foto dengan Clown.', 'error');
        }
      });
      return;
    }

    await withSubmitLock(triggerBtn, 'Membaca struk...', async () => {
      try {
        const [Tesseract, processedBlob] = await Promise.all([
          loadTesseractLib(),
          preprocessReceiptForOcr(file),
        ]);
        const result = await Tesseract.recognize(processedBlob, 'ind+eng');
        const ocrText = String(result?.data?.text || '').trim();
        if (!ocrText) {
          showToast('Teks pada foto struk tidak terbaca. Coba foto lebih jelas.', 'error');
          return;
        }
        await parseAndFillTxFromText(ocrText, triggerBtn, true);
      } catch (err) {
        showToast(err.message || 'Gagal memproses OCR struk.', 'error');
      }
    });
  };

  $('tx-form')?.addEventListener('click', async (ev) => {
    const scanBtn = ev.target.closest('#btn-tx-scan-ai');
    if (scanBtn) {
      const file = state.pendingTxFile || ($('tx-receipt-file')?.files && $('tx-receipt-file').files[0]);
      if (!file) {
        window.__mmAutoScanReceipt = true;
        const cam = $('tx-receipt-camera');
        if (cam) {
          cam.value = '';
          cam.click();
        }
        return;
      }
      if (file.type && !file.type.startsWith('image/')) {
        showToast('Scan AI hanya mendukung file gambar/foto struk.', 'error');
        return;
      }
      await processReceiptFile(file, scanBtn);
      return;
    }
    const voiceBtn = ev.target.closest('#btn-tx-voice-ai');
    if (voiceBtn && typeof toggleTxVoiceRecording_ === 'function') {
      await toggleTxVoiceRecording_(voiceBtn, parseAndFillTxFromText, applyParsedTxToForm);
    }
  });

  const presetBox = $('tx-preset-chips');
  if (presetBox) {
    presetBox.addEventListener('click', (ev) => {
      const delBtn = ev.target.closest('[data-del-preset]');
      if (delBtn) {
        ev.stopPropagation();
        const id = delBtn.dataset.delPreset;
        const next = getCustomTxPresets().filter((p) => p.id !== id);
        localStorage.setItem(TX_PRESETS_KEY, JSON.stringify(next));
        renderTxPresets();
        return;
      }
      const chip = ev.target.closest('[data-apply-preset]');
      if (!chip) return;
      const preset = getTxPresets().find((p) => p.id === chip.dataset.applyPreset);
      if (!preset) return;
      $('tx-type').value = preset.type || 'expense';
      $('tx-title').value = preset.title || '';
      $('tx-amount').value = formatRupiahDigits(preset.amount || 0);
      if (preset.category) $('tx-category').value = preset.category;
      if (preset.wallet_id && state.wallets.some((w) => w.id === preset.wallet_id)) {
        $('tx-wallet').value = preset.wallet_id;
      }
      toggleTransferFields();
      updatePaymentMethodsByWallet();
      [$('tx-type'), $('tx-category'), $('tx-wallet')].forEach(syncSearchSelect);
    });
  }

  if ($('btn-save-tx-preset')) {
    $('btn-save-tx-preset').addEventListener('click', () => {
      const title = $('tx-title').value.trim();
      const amount = parseRupiah($('tx-amount').value);
      if (!title || amount <= 0) {
        showToast('Isi Judul dan Nominal terlebih dahulu untuk menyimpan template.', 'error');
        return;
      }
      const list = getCustomTxPresets();
      const item = {
        id: `pre_${Date.now()}`,
        type: $('tx-type').value === 'transfer' ? 'expense' : $('tx-type').value,
        title,
        category: $('tx-category').value,
        wallet_id: $('tx-wallet').value,
        amount,
      };
      const next = [item, ...list].slice(0, 8);
      localStorage.setItem(TX_PRESETS_KEY, JSON.stringify(next));
      renderTxPresets();
      showToast('Template transaksi disimpan.', 'success');
    });
  }

  const portfolioList = $('portfolio-list');
  if (portfolioList) {
    portfolioList.addEventListener('input', (ev) => {
      const inp = ev.target.closest('[data-portfolio-input]');
      if (inp) inp.value = formatRupiahDigits(inp.value);
    });
    portfolioList.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-save-portfolio]');
      if (!btn) return;
      const wId = btn.dataset.savePortfolio;
      const inp = portfolioList.querySelector(`[data-portfolio-input="${CSS.escape(wId)}"]`);
      if (!inp) return;
      const vals = getPortfolioValues();
      vals[wId] = parseRupiah(inp.value);
      localStorage.setItem(PORTFOLIO_VALS_KEY, JSON.stringify(vals));
      renderPortfolioPanel();
      showToast('Nilai pasar portofolio diperbarui.', 'success');
    });
  }

  if ($('btn-add-recurring')) {
    $('btn-add-recurring').addEventListener('click', () => {
      $('recurring-form').reset();
      $('rec-day').value = String(new Date().getDate());
      populateWalletSelects();
      [$('rec-type'), $('rec-category'), $('rec-wallet')].forEach(syncSearchSelect);
      openModal('modal-recurring');
    });
  }

  if ($('recurring-form')) {
    $('recurring-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const item = {
        id: `rec_${Date.now()}`,
        type: $('rec-type').value,
        day: Math.min(31, Math.max(1, Number($('rec-day').value || 1))),
        title: $('rec-title').value.trim(),
        amount: parseRupiah($('rec-amount').value),
        category: $('rec-category').value,
        wallet_id: $('rec-wallet').value,
        last_paid_month: '',
      };
      if (!item.title || item.amount <= 0) {
        showToast('Isi nama dan nominal tagihan rutin.', 'error');
        return;
      }
      const next = [item, ...getRecurringList()];
      localStorage.setItem(RECURRING_KEY, JSON.stringify(next));
      closeModal('modal-recurring');
      renderRecurringReminders();
      showToast('Pengingat rutin disimpan.', 'success');
    });
  }

  let pendingUndoRecurring = null;
  const recurringList = $('recurring-list');
  if (recurringList) {
    recurringList.addEventListener('click', async (ev) => {
      const delBtn = ev.target.closest('[data-del-recurring]');
      if (delBtn) {
        const next = getRecurringList().filter((r) => r.id !== delBtn.dataset.delRecurring);
        localStorage.setItem(RECURRING_KEY, JSON.stringify(next));
        renderRecurringReminders();
        return;
      }
      const undoBtn = ev.target.closest('[data-undo-recurring]');
      if (undoBtn) {
        const items = getRecurringList();
        const rec = items.find((r) => r.id === undoBtn.dataset.undoRecurring);
        if (!rec) return;
        const curMonth = new Date().toISOString().slice(0, 7);
        const linkedTx = (rec.last_paid_tx_id && state.transactions.find((tx) => tx.id === rec.last_paid_tx_id))
          || [...state.transactions].reverse().find((tx) => (
            tx.title === rec.title
            && Number(tx.amount) === Number(rec.amount)
            && String(tx.date || '').slice(0, 7) === curMonth
            && String(tx.notes || '').includes('Pengingat Rutin')
          ));
        pendingUndoRecurring = { recId: rec.id, linkedTxId: linkedTx ? linkedTx.id : '' };
        if ($('undo-recurring-desc')) {
          $('undo-recurring-desc').textContent = linkedTx
            ? `Batalkan "${rec.title}" (${formatMoney(rec.amount)}) dan hapus transaksi terkait di Mutasi?`
            : `Kembalikan status "${rec.title}" menjadi belum dicatat bulan ini?`;
        }
        if ($('undo-recurring-reason')) $('undo-recurring-reason').value = '';
        openModal('modal-undo-recurring');
        setTimeout(() => $('undo-recurring-reason')?.focus(), 80);
        return;
      }
      const payBtn = ev.target.closest('[data-pay-recurring]');
      if (!payBtn) return;
      const items = getRecurringList();
      const rec = items.find((r) => r.id === payBtn.dataset.payRecurring);
      if (!rec) return;
      if (isBeta400Active() && !isDemoPreview()) {
        const prevTxs = state.transactions.slice();
        const prevRecJson = localStorage.getItem(RECURRING_KEY);
        const todayIso = new Date().toISOString().slice(0, 10);
        const txId = makeV4ClientId_('tra');
        const txItem = {
          id: txId,
          type: rec.type || 'expense',
          date: todayIso,
          title: rec.title,
          amount: rec.amount,
          category: rec.category,
          wallet_id: rec.wallet_id || state.wallets[0]?.id || '',
          payment_method: 'Transfer',
          status: 'Lunas',
          notes: 'Dicatat dari Pengingat Rutin',
        };
        state.transactions.push({ ...txItem, user_id: state.user?.id || '', created_at: new Date().toISOString() });
        rec.last_paid_month = todayIso.slice(0, 7);
        rec.last_paid_tx_id = txId;
        localStorage.setItem(RECURRING_KEY, JSON.stringify(items));
        renderAll();
        persistV4Snapshot_();
        showToast(`"${rec.title}" berhasil dicatat!`, 'success');
        enqueueV4Sync_(async () => {
          const res = await apiCall('upsertItem', { module: 'transactions', item: txItem, _isNew: true });
          if (res?.item) {
            const ci = state.transactions.findIndex((t) => t.id === txId);
            if (ci !== -1) state.transactions[ci] = res.item;
            persistV4Snapshot_();
          }
        }, () => {
          state.transactions = prevTxs;
          if (prevRecJson !== null) localStorage.setItem(RECURRING_KEY, prevRecJson);
        });
        return;
      }
      await withSubmitLock(payBtn, 'Mencatat...', async () => {
        try {
          const todayIso = new Date().toISOString().slice(0, 10);
          const res = await apiCall('upsertItem', {
            module: 'transactions',
            item: {
              type: rec.type || 'expense',
              date: todayIso,
              title: rec.title,
              amount: rec.amount,
              category: rec.category,
              wallet_id: rec.wallet_id || state.wallets[0]?.id || '',
              payment_method: 'Transfer',
              status: 'Lunas',
              notes: 'Dicatat dari Pengingat Rutin',
            },
          });
          if (res.item) state.transactions.push(res.item);
          rec.last_paid_month = todayIso.slice(0, 7);
          rec.last_paid_tx_id = res.item?.id || '';
          localStorage.setItem(RECURRING_KEY, JSON.stringify(items));
          renderAll();
          showToast(`"${rec.title}" berhasil dicatat!`, 'success');
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  }

  $('undo-recurring-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!pendingUndoRecurring) return;
    const reason = ($('undo-recurring-reason')?.value || '').trim();
    if (!reason) {
      showToast('Alasan pembatalan wajib diisi.', 'error');
      $('undo-recurring-reason')?.focus();
      return;
    }
    const items = getRecurringList();
    const rec = items.find((r) => r.id === pendingUndoRecurring.recId);
    if (!rec) {
      closeModal('modal-undo-recurring');
      return;
    }
    const txId = pendingUndoRecurring.linkedTxId;
    if (isBeta400Active() && !isDemoPreview()) {
      const prevTxs = state.transactions.slice();
      const prevRecJson = localStorage.getItem(RECURRING_KEY);
      if (txId) state.transactions = state.transactions.filter((tx) => tx.id !== txId);
      rec.last_undo_at = new Date().toISOString();
      localStorage.setItem(RECURRING_KEY, JSON.stringify(items));
      pendingUndoRecurring = null;
      closeModal('modal-undo-recurring');
      renderAll();
      persistV4Snapshot_();
      showToast(`Pencatatan "${rec.title}" dibatalkan (${reason}).`, 'success');
      if (txId) {
        enqueueV4Sync_(() => apiCall('deleteItem', { module: 'transactions', id: txId }), () => {
          state.transactions = prevTxs;
          if (prevRecJson !== null) localStorage.setItem(RECURRING_KEY, prevRecJson);
        });
      }
      return;
    }
    const btn = $('btn-confirm-undo-recurring');
    await withSubmitLock(btn, 'Membatalkan...', async () => {
      try {
        if (txId) {
          await apiCall('deleteItem', { module: 'transactions', id: txId });
          state.transactions = state.transactions.filter((tx) => tx.id !== txId);
        }
        rec.last_undo_at = new Date().toISOString();
        localStorage.setItem(RECURRING_KEY, JSON.stringify(items));
        pendingUndoRecurring = null;
        closeModal('modal-undo-recurring');
        renderAll();
        showToast(`Pencatatan "${rec.title}" dibatalkan (${reason}).`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

// --- Financial Reports & Mobile More Popover ---
let _reportPrefsLoaded = false;

function getReportPeriodRange() {
  const mode = $('rep-period')?.value || 'this_month';
  const now = new Date();
  let start = new Date(now.getFullYear(), now.getMonth(), 1);
  let end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  let label = 'Bulan Ini';

  if (mode === 'last_month') {
    start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    end = new Date(now.getFullYear(), now.getMonth(), 0);
    label = 'Bulan Lalu';
  } else if (mode === '3_months') {
    start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    label = '3 Bulan Terakhir';
  } else if (mode === '6_months') {
    start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    label = '6 Bulan Terakhir';
  } else if (mode === 'this_year') {
    start = new Date(now.getFullYear(), 0, 1);
    label = `Tahun ${now.getFullYear()}`;
  } else if (mode === 'custom') {
    const sVal = $('rep-start')?.value;
    const eVal = $('rep-end')?.value;
    if (sVal) start = new Date(`${sVal}T00:00:00`);
    if (eVal) end = new Date(`${eVal}T23:59:59`);
    label = `${toLocalDateKey(start)} s/d ${toLocalDateKey(end)}`;
  }

  return {
    startKey: toLocalDateKey(start),
    endKey: toLocalDateKey(end),
    label,
  };
}

function buildReportSnapshot() {
  const { startKey, endKey, label } = getReportPeriodRange();
  const txs = (state.transactions || [])
    .filter((tx) => {
      const k = toLocalDateKey(tx.date);
      return k >= startKey && k <= endKey;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  let totalIncome = 0;
  let totalExpense = 0;
  txs.forEach((tx) => {
    if (tx.type === 'income') totalIncome += Number(tx.amount || 0);
    else if (tx.type === 'expense') totalExpense += Number(tx.amount || 0);
  });

  const activeWallets = (state.wallets || []).filter(
    (w) => String(w.type || '').toLowerCase() !== 'rdpu' && String(w.name || '').trim().toUpperCase() !== 'RDPU'
  );
  const totalBalance = activeWallets.reduce((s, w) => s + Number(w.balance || 0), 0);

  const assetRows = (state.investments || []).map((a) => {
    const m = calcAssetMetrics(a);
    return {
      symbol: String(a.symbol || '').replace('.JK', '').replace('-USD', ''),
      name: a.name || '',
      market: m.market.toUpperCase(),
      qty: m.qty,
      modalIdr: m.modalIdr,
      currentIdr: m.currentIdr,
      pnlIdr: m.pnlIdr,
    };
  });
  const totalPortfolio = assetRows.reduce((s, r) => s + r.currentIdr, 0);

  return {
    periodLabel: label,
    startKey,
    endKey,
    txs,
    totalIncome,
    totalExpense,
    netCashflow: totalIncome - totalExpense,
    totalBalance,
    wallets: state.wallets || [],
    assetRows,
    totalPortfolio,
    budgets: state.budgets || [],
    goals: state.goals || [],
    scopes: {
      summary: $('rep-inc-summary')?.checked !== false,
      tx: $('rep-inc-tx')?.checked !== false,
      assets: $('rep-inc-assets')?.checked !== false,
      budgets: $('rep-inc-budgets')?.checked !== false,
    },
  };
}

function renderReportsView() {
  syncSearchSelect($('rep-period'));
  syncSearchSelect($('rep-attach-format'));
  const snap = buildReportSnapshot();
  if ($('rep-period-badge')) $('rep-period-badge').textContent = `${snap.startKey} → ${snap.endKey}`;
  if ($('rep-email-to') && !$('rep-email-to').value && state.user?.email) {
    $('rep-email-to').value = state.user.email;
  }
  if ($('rep-auto-email') && !$('rep-auto-email').value && state.user?.email) {
    $('rep-auto-email').value = state.user.email;
  }
  const grid = $('rep-preview-grid');
  if (!grid) return;
  grid.innerHTML = `
    <div class="kpi-detail-stat"><span>Total Pemasukan</span><strong class="mono text-emerald">${formatMoney(snap.totalIncome)}</strong></div>
    <div class="kpi-detail-stat"><span>Total Pengeluaran</span><strong class="mono text-rose">${formatMoney(snap.totalExpense)}</strong></div>
    <div class="kpi-detail-stat"><span>Arus Kas Bersih</span><strong class="mono ${snap.netCashflow >= 0 ? 'text-emerald' : 'text-rose'}">${snap.netCashflow >= 0 ? '+' : ''}${formatMoney(snap.netCashflow)}</strong></div>
    <div class="kpi-detail-stat"><span>Saldo Dompet Aktif</span><strong class="mono">${formatMoney(snap.totalBalance)}</strong></div>
    <div class="kpi-detail-stat"><span>Nilai Portofolio Aset</span><strong class="mono">${formatMoney(snap.totalPortfolio)}</strong></div>
    <div class="kpi-detail-stat"><span>Jumlah Transaksi</span><strong class="mono">${snap.txs.length} transaksi</strong></div>
  `;
}

function generateReportPdfDoc(snap, aiSummary = '') {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    throw new Error('Library PDF belum termuat.');
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'portrait' });
  let y = 16;

  doc.setFontSize(15);
  doc.setTextColor(5, 150, 105);
  doc.text('E-Management Money — Laporan Keuangan', 14, y);
  y += 6;
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Periode: ${snap.periodLabel} (${snap.startKey} s/d ${snap.endKey})`, 14, y);
  y += 5;
  doc.text(`Akun: ${state.user?.name || '-'} (${state.user?.email || '-'})`, 14, y);
  y += 8;

  if (snap.scopes.summary) {
    doc.autoTable({
      startY: y,
      head: [['Ringkasan Keuangan', 'Nilai']],
      body: [
        ['Total Pemasukan', formatMoney(snap.totalIncome)],
        ['Total Pengeluaran', formatMoney(snap.totalExpense)],
        ['Arus Kas Bersih', formatMoney(snap.netCashflow)],
        ['Total Saldo Dompet Aktif', formatMoney(snap.totalBalance)],
        ['Nilai Portofolio Aset', formatMoney(snap.totalPortfolio)],
      ],
      styles: { fontSize: 9 },
      headStyles: { fillColor: [5, 150, 105] },
    });
    y = doc.lastAutoTable.finalY + 8;
  }

  if (aiSummary) {
    const lines = doc.splitTextToSize(`Analisa & Saran AI:\n${aiSummary}`, 180);
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text(lines, 14, y);
    y += lines.length * 4.5 + 6;
  }

  if (snap.scopes.tx && snap.txs.length) {
    doc.autoTable({
      startY: y,
      head: [['Tanggal', 'Tipe', 'Keterangan', 'Kategori', 'Nominal']],
      body: snap.txs.slice(0, 200).map((r) => [
        formatTxExportDate(r.date),
        r.type === 'income' ? 'Masuk' : r.type === 'expense' ? 'Keluar' : 'Transfer',
        r.title || '-',
        r.category || '-',
        formatMoney(r.amount),
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [5, 150, 105] },
    });
    y = doc.lastAutoTable.finalY + 8;
  }

  if (snap.scopes.assets && snap.assetRows.length) {
    doc.autoTable({
      startY: y,
      head: [['Aset', 'Pasar', 'Qty', 'Modal', 'Nilai Sekarang', 'Untung/Rugi']],
      body: snap.assetRows.map((a) => [
        `${a.symbol} ${a.name}`.trim(),
        a.market,
        String(a.qty),
        formatMoney(a.modalIdr),
        formatMoney(a.currentIdr),
        formatMoney(a.pnlIdr),
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [2, 132, 199] },
    });
    y = doc.lastAutoTable.finalY + 8;
  }

  if (snap.scopes.budgets && (snap.budgets.length || snap.goals.length)) {
    const bRows = snap.budgets.map((b) => ['Anggaran', b.category || '-', formatMoney(b.limit_amount || 0)]);
    const gRows = snap.goals.map((g) => ['Target', g.title || '-', `${formatMoney(g.current_amount || 0)} / ${formatMoney(g.target_amount || 0)}`]);
    doc.autoTable({
      startY: y,
      head: [['Jenis', 'Nama / Kategori', 'Target / Batas']],
      body: [...bRows, ...gRows],
      styles: { fontSize: 8 },
      headStyles: { fillColor: [124, 58, 237] },
    });
  }

  addPdfWatermark(doc);
  return doc;
}

function generateReportWorkbook(snap) {
  if (!window.XLSX) throw new Error('Library Excel belum termuat.');
  const wb = window.XLSX.utils.book_new();
  if (snap.scopes.summary) {
    const wsSum = window.XLSX.utils.aoa_to_sheet([
      ['Periode', `${snap.startKey} s/d ${snap.endKey}`],
      ['Total Pemasukan', snap.totalIncome],
      ['Total Pengeluaran', snap.totalExpense],
      ['Arus Kas Bersih', snap.netCashflow],
      ['Total Saldo Aktif', snap.totalBalance],
      ['Nilai Portofolio Aset', snap.totalPortfolio],
    ]);
    window.XLSX.utils.book_append_sheet(wb, wsSum, 'Ringkasan');
  }
  if (snap.scopes.tx) {
    const wsTx = window.XLSX.utils.json_to_sheet(
      snap.txs.map((r) => ({
        Tanggal: formatTxExportDate(r.date),
        Tipe: r.type,
        Keterangan: r.title || '',
        Kategori: r.category || '',
        Dompet: getWalletName(r.wallet_id),
        Nominal: Number(r.amount || 0),
        Status: r.status || 'Lunas',
      }))
    );
    window.XLSX.utils.book_append_sheet(wb, wsTx, 'Mutasi');
  }
  if (snap.scopes.assets) {
    const wsAst = window.XLSX.utils.json_to_sheet(
      snap.assetRows.map((a) => ({
        Simbol: a.symbol,
        Nama: a.name,
        Pasar: a.market,
        Qty: a.qty,
        Modal_IDR: a.modalIdr,
        Nilai_Sekarang_IDR: a.currentIdr,
        Untung_Rugi_IDR: a.pnlIdr,
      }))
    );
    window.XLSX.utils.book_append_sheet(wb, wsAst, 'Aset');
  }
  if (snap.scopes.budgets) {
    const wsBd = window.XLSX.utils.json_to_sheet(
      snap.budgets.map((b) => ({ Kategori: b.category, Batas_Anggaran: Number(b.limit_amount || 0) }))
    );
    window.XLSX.utils.book_append_sheet(wb, wsBd, 'Anggaran');
  }
  return wb;
}

function getReportPrefsCacheKey_() {
  const uid = state.user?.id || state.user?.email || 'u';
  return `mm_report_prefs_v1_${uid}`;
}

function applyReportPrefsToDom_(pref) {
  if (!pref || typeof pref !== 'object') return;
  if ($('rep-auto-enabled')) $('rep-auto-enabled').checked = pref.enabled === true;
  if ($('rep-auto-email')) $('rep-auto-email').value = pref.email || state.user?.email || '';
  if ($('rep-auto-ai')) $('rep-auto-ai').checked = pref.include_ai !== false;
  if ($('rep-auto-day') && pref.auto_day) $('rep-auto-day').value = String(pref.auto_day);
  if ($('rep-auto-badge')) {
    const d = Number(pref.auto_day || 1);
    $('rep-auto-badge').textContent = pref.enabled ? `Aktif (Tgl ${d})` : 'Nonaktif';
    $('rep-auto-badge').className = `badge ${pref.enabled ? 'income' : 'neutral'}`;
  }
}

async function loadReportPrefs() {
  if (_reportPrefsLoaded || isDemoPreview() || !state.token) return;
  try {
    const pref = await apiCall('getReportPrefs', {});
    _reportPrefsLoaded = true;
    try { localStorage.setItem(getReportPrefsCacheKey_(), JSON.stringify(pref)); } catch {}
    applyReportPrefsToDom_(pref);
  } catch {
    try {
      const cached = JSON.parse(localStorage.getItem(getReportPrefsCacheKey_()) || 'null');
      if (cached) {
        _reportPrefsLoaded = true;
        applyReportPrefsToDom_(cached);
      }
    } catch {}
  }
}

async function saveReportPrefs(btn) {
  if (isDemoPreview()) return showToast('Fitur ini tersedia setelah login akun.', 'info');
  const enabled = $('rep-auto-enabled')?.checked === true;
  const email = ($('rep-auto-email')?.value || state.user?.email || '').trim();
  const include_ai = $('rep-auto-ai')?.checked !== false;
  const auto_day = Math.min(31, Math.max(1, parseInt($('rep-auto-day')?.value || '1', 10) || 1));
  if (!email) return showToast('Masukkan email penerima terlebih dahulu.', 'error');
  await withSubmitLock(btn, 'Menyimpan...', async () => {
    const payload = { enabled, email, include_ai, auto_day, persona: getAiPersonaParam_() };
    try {
      let saved;
      try {
        saved = await apiCall('saveReportPrefs', payload);
      } catch (apiErr) {
        if (/Action tidak dikenal/i.test(String(apiErr?.message || ''))) {
          saved = payload;
        } else {
          throw apiErr;
        }
      }
      try { localStorage.setItem(getReportPrefsCacheKey_(), JSON.stringify(saved)); } catch {}
      applyReportPrefsToDom_(saved);
      showToast(`Pengaturan laporan otomatis tanggal ${Number(saved.auto_day || auto_day)} disimpan.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function sendReportByEmail(btn) {
  if (isDemoPreview()) return showToast('Fitur kirim email tersedia setelah login akun.', 'info');
  const toEmail = ($('rep-email-to')?.value || state.user?.email || '').trim();
  if (!toEmail || !toEmail.includes('@')) return showToast('Masukkan alamat email tujuan yang valid.', 'error');
  const snap = buildReportSnapshot();
  const attachMode = $('rep-attach-format')?.value || 'both';
  const wantAi = $('rep-include-ai')?.checked === true;

  await withSubmitLock(btn, 'Mengirim Email...', async () => {
    try {
      let aiSummary = '';
      if (wantAi && getTierRank() >= 2) {
        try {
          const aiRes = await apiCall('aiAssist', {
            provider: getAiProvider(),
            persona: getAiPersonaParam_(),
            mode: 'finance_chat',
            lang: typeof currentLang !== 'undefined' ? currentLang : 'id',
            question: 'Berikan ucapan singkat yang menyemangati dan 4 poin analisa + saran keuangan untuk bulan berikutnya berdasarkan laporan periode ini.',
            context: {
              period: `${snap.startKey}..${snap.endKey}`,
              totalIncome: snap.totalIncome,
              totalExpense: snap.totalExpense,
              netCashflow: snap.netCashflow,
              totalBalance: snap.totalBalance,
              totalPortfolio: snap.totalPortfolio,
            },
          });
          const rawReply = String(aiRes.reply || '').trim();
          const isGarbage = !rawReply || /(.)\1{6,}|(.{2,6})\2{4,}/i.test(rawReply);
          if (!isGarbage) aiSummary = rawReply;
        } catch {}
        if (!aiSummary) {
          aiSummary = [
            `• Pemasukan periode ${snap.periodLabel}: ${formatMoney(snap.totalIncome)}, pengeluaran: ${formatMoney(snap.totalExpense)} (arus kas bersih ${formatMoney(snap.netCashflow)}).`,
            `• Total saldo dompet aktif saat ini ${formatMoney(snap.totalBalance)} dengan nilai portofolio aset ${formatMoney(snap.totalPortfolio)}.`,
            snap.netCashflow >= 0
              ? '• Arus kas positif — pertahankan rasio tabungan dan alokasikan sebagian surplus ke dana darurat atau aset produktif bulan depan.'
              : '• Pengeluaran melebihi pemasukan — evaluasi pos pengeluaran terbesar dan tetapkan batas anggaran lebih ketat untuk bulan depan.',
            '• Tetap konsisten mencatat transaksi harian agar evaluasi bulan berikutnya semakin akurat.',
          ].join('\n');
        }
      }

      let pdf_base64 = '';
      let xlsx_base64 = '';
      if (attachMode === 'both' || attachMode === 'pdf') {
        const doc = generateReportPdfDoc(snap, aiSummary);
        const dataUri = doc.output('datauristring');
        pdf_base64 = String(dataUri.split(',')[1] || '');
      }
      if (attachMode === 'both' || attachMode === 'xlsx') {
        const wb = generateReportWorkbook(snap);
        xlsx_base64 = window.XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
      }

      const html_body = `
        <div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;color:#1e293b">
          <h2 style="color:#059669;margin-bottom:4px">Laporan Keuangan — ${escapeHtml(snap.periodLabel)}</h2>
          <p>Halo <strong>${escapeHtml(state.user?.name || 'Sahabat')}</strong>, berikut ringkasan laporan keuangan periode ${escapeHtml(snap.startKey)} s/d ${escapeHtml(snap.endKey)}.</p>
          <table style="width:100%;border-collapse:collapse;margin:12px 0">
            <tr><td style="padding:8px;border:1px solid #e2e8f0">Pemasukan</td><td style="padding:8px;border:1px solid #e2e8f0;text-align:right;color:#059669"><strong>${escapeHtml(formatMoney(snap.totalIncome))}</strong></td></tr>
            <tr><td style="padding:8px;border:1px solid #e2e8f0">Pengeluaran</td><td style="padding:8px;border:1px solid #e2e8f0;text-align:right;color:#e11d48"><strong>${escapeHtml(formatMoney(snap.totalExpense))}</strong></td></tr>
            <tr><td style="padding:8px;border:1px solid #e2e8f0">Arus Kas Bersih</td><td style="padding:8px;border:1px solid #e2e8f0;text-align:right"><strong>${escapeHtml(formatMoney(snap.netCashflow))}</strong></td></tr>
            <tr><td style="padding:8px;border:1px solid #e2e8f0">Saldo Dompet Aktif</td><td style="padding:8px;border:1px solid #e2e8f0;text-align:right"><strong>${escapeHtml(formatMoney(snap.totalBalance))}</strong></td></tr>
            <tr><td style="padding:8px;border:1px solid #e2e8f0">Nilai Portofolio Aset</td><td style="padding:8px;border:1px solid #e2e8f0;text-align:right"><strong>${escapeHtml(formatMoney(snap.totalPortfolio))}</strong></td></tr>
          </table>
          ${aiSummary ? `<div style="background:#ecfdf5;border-left:4px solid #059669;padding:12px;border-radius:6px;white-space:pre-line"><strong>Analisa & Saran AI:</strong><br>${escapeHtml(aiSummary)}</div>` : ''}
          <p style="color:#64748b;font-size:12px;margin-top:16px">Dikirim dari E-Management Money.</p>
        </div>`;

      await apiCall('sendFinancialReport', {
        to_email: toEmail,
        subject: `Laporan Keuangan (${snap.periodLabel}) — E-Management Money`,
        html_body,
        pdf_base64,
        pdf_filename: `Laporan-Keuangan-${snap.startKey}_${snap.endKey}.pdf`,
        xlsx_base64,
        xlsx_filename: `Laporan-Keuangan-${snap.startKey}_${snap.endKey}.xlsx`,
      });
      showToast(`Laporan berhasil dikirim ke ${toEmail}.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function updateSupportUnreadBadges(count) {
  const n = Math.max(0, Number(count || 0));
  ['nav-support-badge-more', 'nav-support-badge-item', 'nav-support-badge-v2', 'nav-support-badge-topbar', 'nav-support-badge-settings'].forEach((id) => {
    const el = $(id);
    if (!el) return;
    el.textContent = n > 99 ? '99+' : String(n);
    el.hidden = n === 0;
    el.classList.toggle('hidden', n === 0);
  });
}

let memberSupportMessages = [];

function getMemberSupportCacheKey() {
  return `mm_support_chat_cache_${state.user?.id || 'guest'}`;
}

let pendingSupportAttachment = null;

function fileToChatAttachment_(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('File tidak valid.'));
    if (file.size > 10 * 1024 * 1024) {
      return reject(new Error('Ukuran file maksimal 10 MB.'));
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIdx = dataUrl.indexOf(',');
      const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
      if (!base64) return reject(new Error('Gagal membaca file.'));
      resolve({
        base64,
        mimeType: file.type || 'application/octet-stream',
        filename: file.name || `lampiran_${Date.now()}`,
      });
    };
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

function extractDriveFileId_(m) {
  if (m && m.attachment_file_id) return String(m.attachment_file_id).trim();
  const u = String((m && m.attachment_url) || '');
  const m1 = u.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (m1) return m1[1];
  const m2 = u.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return m2 ? m2[1] : '';
}

function isImageAttachment_(name, mime) {
  if (String(mime || '').toLowerCase().startsWith('image/')) return true;
  return /\.(png|jpe?g|gif|webp|bmp|svg|heic)$/i.test(String(name || ''));
}

window._chatThumbCache = window._chatThumbCache || new Map();

window._mmThumbFallback_ = function (img) {
  if (!img) return;
  const stage = Number(img.dataset.fbStage || '0');
  const id = img.dataset.attId || '';
  if (!id || String(img.src || '').startsWith('data:')) {
    img.onerror = null;
    img.classList.add('thumb-failed');
    return;
  }
  if (stage === 0) {
    img.dataset.fbStage = '1';
    img.src = `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w400`;
  } else if (stage === 1) {
    img.dataset.fbStage = '2';
    img.src = `https://drive.google.com/uc?export=view&id=${encodeURIComponent(id)}`;
  } else if (stage === 2) {
    img.dataset.fbStage = '3';
    setTimeout(() => {
      if (!img.isConnected || img.classList.contains('thumb-failed')) return;
      img.src = `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w400&r=${Date.now()}`;
    }, 2500);
  } else {
    img.onerror = null;
    img.classList.add('thumb-failed');
  }
};

function renderChatAttachmentHtml_(m, allowEnhanced = true) {
  if (!m || (!m.attachment_url && !m.attachment_file_id && !m.local_thumb)) return '';
  const rawId = extractDriveFileId_(m);
  const fileId = escapeHtml(rawId);
  const url = escapeHtml(String(m.attachment_url || ''));
  const name = escapeHtml(String(m.attachment_name || 'Lampiran File'));
  const mime = escapeHtml(String(m.attachment_mime || ''));
  if (!allowEnhanced) {
    if (!url) return '';
    return `<div class="chat-bubble-attachment"><a class="chat-bubble-att-link" href="${url}" target="_blank" rel="noopener noreferrer"><svg class="icon-paperclip" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 6.5l-7 7c-1.1 1.1-1.1 2.9 0 4 1.1 1.1 2.9 1.1 4 0l7-7c2-2 2-5.2 0-7.2s-5.2-2-7.2 0l-6.5 6.5c-1.5 1.5-1.5 3.9 0 5.4 1.5 1.5 3.9 1.5 5.4 0l6-6"/></svg> ${name}</a></div>`;
  }
  const isImg = isImageAttachment_(m.attachment_name, m.attachment_mime);
  let thumbSrc = '';
  if (isImg) {
    if (m.local_thumb) {
      thumbSrc = m.local_thumb;
      if (rawId) window._chatThumbCache.set(rawId, thumbSrc);
    } else if (rawId && window._chatThumbCache.has(rawId)) {
      thumbSrc = window._chatThumbCache.get(rawId);
    } else if (rawId) {
      thumbSrc = `https://drive.google.com/thumbnail?id=${encodeURIComponent(rawId)}&sz=w400`;
    }
  }
  const thumbHtml = (isImg && thumbSrc)
    ? `<img class="chat-bubble-thumb-img" src="${thumbSrc}" alt="${name}" decoding="async" data-att-id="${fileId}" onerror="window._mmThumbFallback_(this)">`
    : '';
  return `<div class="chat-bubble-attachment"><button type="button" class="chat-bubble-thumb-btn" data-att-id="${fileId}" data-att-url="${url}" data-att-name="${name}" data-att-mime="${mime}">${thumbHtml}<span class="chat-bubble-thumb-name"><svg class="icon-paperclip" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 6.5l-7 7c-1.1 1.1-1.1 2.9 0 4 1.1 1.1 2.9 1.1 4 0l7-7c2-2 2-5.2 0-7.2s-5.2-2-7.2 0l-6.5 6.5c-1.5 1.5-1.5 3.9 0 5.4 1.5 1.5 3.9 1.5 5.4 0l6-6"/></svg> ${name}</span></button></div>`;
}

function openAttachmentPreviewModal_(fileId, url, name, mime) {
  const modal = $('modal-attachment-preview');
  const titleEl = $('att-preview-title');
  const bodyEl = $('att-preview-body');
  if (!modal || !bodyEl) return;
  if (titleEl) titleEl.textContent = name || 'Lampiran';
  bodyEl.innerHTML = '';
  const isImg = isImageAttachment_(name, mime);
  const cachedThumb = (fileId && window._chatThumbCache.has(fileId)) ? window._chatThumbCache.get(fileId) : '';
  const mountIframeFallback = () => {
    bodyEl.innerHTML = '';
    const src = fileId
      ? `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`
      : url;
    if (!src) return;
    const iframe = document.createElement('iframe');
    iframe.src = src;
    iframe.style.cssText = 'width:100%;height:70dvh;border:0;border-radius:8px;background:#fff;';
    iframe.allow = 'autoplay';
    bodyEl.appendChild(iframe);
  };
  if (isImg && cachedThumb) {
    const img = document.createElement('img');
    img.src = cachedThumb;
    img.alt = name || 'Lampiran';
    img.style.cssText = 'max-width:100%;max-height:74dvh;object-fit:contain;border-radius:8px;';
    bodyEl.appendChild(img);
  } else if (isImg && fileId) {
    const img = document.createElement('img');
    img.src = `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1600`;
    img.alt = name || 'Lampiran';
    img.style.cssText = 'max-width:100%;max-height:74dvh;object-fit:contain;border-radius:8px;';
    let stage = 0;
    img.onerror = () => {
      stage += 1;
      if (stage === 1) img.src = `https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}=w1600`;
      else { img.onerror = null; mountIframeFallback(); }
    };
    bodyEl.appendChild(img);
  } else {
    mountIframeFallback();
  }
  modal.classList.remove('hidden');
}

document.addEventListener('click', (e) => {
  const thumb = e.target.closest?.('#support-attach-thumb, #admin-chat-attach-thumb');
  if (thumb && thumb.src) {
    e.preventDefault();
    const modal = $('modal-attachment-preview');
    const titleEl = $('att-preview-title');
    const bodyEl = $('att-preview-body');
    if (modal && bodyEl) {
      if (titleEl) titleEl.textContent = $('support-attach-name')?.textContent || $('admin-chat-attach-name')?.textContent || 'Pratinjau';
      bodyEl.innerHTML = '';
      const img = document.createElement('img');
      img.src = thumb.src;
      img.alt = 'Pratinjau';
      img.style.cssText = 'max-width:100%;max-height:74dvh;object-fit:contain;border-radius:8px;';
      bodyEl.appendChild(img);
      modal.classList.remove('hidden');
    }
    return;
  }
  const btn = e.target.closest?.('.chat-bubble-thumb-btn');
  if (btn) {
    e.preventDefault();
    openAttachmentPreviewModal_(
      btn.getAttribute('data-att-id') || '',
      btn.getAttribute('data-att-url') || '',
      btn.getAttribute('data-att-name') || 'Lampiran',
      btn.getAttribute('data-att-mime') || ''
    );
    return;
  }
  if (e.target.closest?.('#btn-att-preview-close') || e.target === $('modal-attachment-preview')) {
    const m = $('modal-attachment-preview');
    if (m) m.classList.add('hidden');
    if ($('att-preview-body')) $('att-preview-body').innerHTML = '';
  }
});

function clearPendingSupportAttachment() {
  pendingSupportAttachment = null;
  if ($('support-attach-input')) $('support-attach-input').value = '';
  const thumb = $('support-attach-thumb');
  if (thumb) {
    thumb.src = '';
    thumb.classList.add('hidden');
  }
  if ($('support-attach-preview')) $('support-attach-preview').classList.add('hidden');
}

function reconcileChatThread_(containerEl, msgs, opts = {}) {
  if (!containerEl) return;
  const isAdmin = Boolean(opts.isAdmin);
  const allowEnhanced = isAdmin || isBeta103b2Active();
  const emptyText = opts.emptyText || 'Belum ada pesan. Kirim pesan untuk menghubungi Admin.';
  if (!msgs || !msgs.length) {
    if (containerEl.dataset.renderedSig === `__empty__:${emptyText}`) return;
    containerEl.dataset.renderedSig = `__empty__:${emptyText}`;
    containerEl.innerHTML = `<div class="muted" style="font-size:0.82rem">${escapeHtml(emptyText)}</div>`;
    return;
  }

  const sig = `${allowEnhanced ? 1 : 0}|` + msgs.map((m) => `${m.id || ''}:${extractDriveFileId_(m)}:${m.message || ''}`).join('|');
  if (containerEl.dataset.renderedSig === sig) return;
  const wasEmpty = containerEl.querySelectorAll('.chat-bubble').length === 0;
  containerEl.dataset.renderedSig = sig;

  const emptyEl = containerEl.querySelector('.muted');
  if (emptyEl) emptyEl.remove();

  const existingMap = new Map();
  Array.from(containerEl.children).forEach((child) => {
    const id = child.getAttribute('data-msg-id');
    if (id) existingMap.set(id, child);
  });

  const validIds = new Set(msgs.map((m) => m.id));
  existingMap.forEach((el, id) => {
    if (!validIds.has(id) && !id.startsWith('temp_')) {
      el.remove();
      existingMap.delete(id);
    }
  });

  const ownSender = isAdmin ? 'admin' : 'user';
  let appended = false;
  msgs.forEach((m) => {
    const rawId = extractDriveFileId_(m);
    const topicText = m.sender !== 'admin' ? String(m.topic || '').trim() : '';
    const isSelf = isAdmin ? m.sender === 'admin' : m.sender === 'user';
    const bubbleClass = `chat-bubble ${isSelf ? 'from-user' : 'from-admin'}`;
    const senderLabel = m.sender === 'admin' ? 'Admin' : (isAdmin ? escapeHtml(opts.userName || 'Member') : 'Anda');
    const metaText = `${senderLabel} • ${String(m.created_at || '').slice(0, 16).replace('T', ' ')}`;
    const contentSig = `${allowEnhanced ? 1 : 0}|${m.message || ''}|${rawId}|${m.attachment_name || ''}`;

    let el = existingMap.get(m.id);
    if (!el && m.sender === ownSender) {
      const tempEl = containerEl.querySelector('.chat-bubble[data-msg-id^="temp_"]');
      if (tempEl) {
        el = tempEl;
        el.setAttribute('data-msg-id', m.id);
        existingMap.set(m.id, el);
      }
    }
    if (el) {
      if (el.dataset.contentSig !== contentSig) {
        const textEl = el.querySelector('.chat-bubble-text');
        const hasThumbImg = el.querySelector('img.chat-bubble-thumb-img');
        if (textEl && hasThumbImg && rawId && hasThumbImg.dataset.attId === rawId) {
          textEl.textContent = m.message || '';
          const btn = el.querySelector('.chat-bubble-thumb-btn');
          if (btn) {
            btn.setAttribute('data-att-id', rawId);
            btn.setAttribute('data-att-url', String(m.attachment_url || ''));
            btn.setAttribute('data-att-mime', String(m.attachment_mime || ''));
          }
          const metaEl = el.querySelector('.chat-bubble-meta');
          if (metaEl) metaEl.textContent = metaText;
          el.dataset.contentSig = contentSig;
        } else {
          el.className = bubbleClass;
          el.innerHTML = `
            ${topicText ? `<div class="chat-bubble-topic"><strong>${escapeHtml(topicText)}</strong></div>` : ''}
            <div class="chat-bubble-text">${escapeHtml(m.message)}</div>
            ${renderChatAttachmentHtml_(m, allowEnhanced)}
            <span class="chat-bubble-meta">${escapeHtml(metaText)}</span>
          `;
          el.dataset.contentSig = contentSig;
        }
      }
    } else {
      el = document.createElement('div');
      el.className = bubbleClass;
      el.setAttribute('data-msg-id', m.id);
      el.dataset.contentSig = contentSig;
      el.innerHTML = `
        ${topicText ? `<div class="chat-bubble-topic"><strong>${escapeHtml(topicText)}</strong></div>` : ''}
        <div class="chat-bubble-text">${escapeHtml(m.message)}</div>
        ${renderChatAttachmentHtml_(m, allowEnhanced)}
        <span class="chat-bubble-meta">${escapeHtml(metaText)}</span>
      `;
      containerEl.appendChild(el);
      appended = true;
    }
  });

  containerEl.querySelectorAll('.chat-bubble[data-msg-id^="temp_"]').forEach((t) => {
    if (!validIds.has(t.getAttribute('data-msg-id'))) t.remove();
  });

  if (wasEmpty || appended) {
    scrollChatToBottom_(containerEl);
  }
}

function scrollChatToBottom_(containerEl) {
  if (!containerEl) return;
  const doScroll = () => {
    containerEl.scrollTop = containerEl.scrollHeight;
  };
  doScroll();
  requestAnimationFrame(doScroll);
  setTimeout(doScroll, 80);
  containerEl.querySelectorAll('img.chat-bubble-thumb-img').forEach((img) => {
    if (!img.complete && !img.dataset.scrollBound) {
      img.dataset.scrollBound = '1';
      img.addEventListener('load', doScroll, { once: true });
    }
  });
}

function mergePendingChatTemps_(serverMsgs, currentMsgs, prefix) {
  const temps = (Array.isArray(currentMsgs) ? currentMsgs : []).filter((m) => String(m?.id || '').startsWith(prefix));
  if (!temps.length) return Array.isArray(serverMsgs) ? serverMsgs : [];
  const merged = (Array.isArray(serverMsgs) ? serverMsgs : []).slice();
  temps.forEach((t) => {
    const dup = merged.some((s) => s.sender === t.sender && s.message === t.message && Math.abs(Date.parse(s.created_at || 0) - Date.parse(t.created_at || 0)) < 20000);
    if (!dup) merged.push(t);
  });
  return merged;
}

function initV2SettingsAccordion_() {
  if (!isBeta200Active()) return;
  const panels = document.querySelectorAll('#view-settings .settings-grid > article.panel');
  panels.forEach((panel, idx) => {
    if (panel.dataset.v2AccInit) return;
    const h3 = panel.querySelector(':scope > h3');
    if (!h3) return;
    panel.dataset.v2AccInit = '1';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'v2-acc-head';
    h3.replaceWith(btn);
    btn.appendChild(h3);
    btn.insertAdjacentHTML('beforeend', '<svg class="v2-acc-chevron" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>');
    if (idx > 1) panel.classList.add('v2-acc-collapsed');
    btn.addEventListener('click', () => {
      if (typeof isBeta600Active === 'function' && isBeta600Active() && panel.closest('#v6-settings-groups')) return;
      panel.classList.toggle('v2-acc-collapsed');
    });
  });
}

function renderMemberSupportMessages(msgs) {
  reconcileChatThread_($('support-chat-thread'), msgs, {
    isAdmin: false,
    emptyText: 'Belum ada pesan. Kirim pesan untuk menghubungi Admin.',
  });
}

async function loadMemberSupportChat() {
  const threadEl = $('support-chat-thread');
  if (!threadEl) return;
  if (!state.token || !isOnlineMode()) {
    threadEl.dataset.renderedSig = '';
    threadEl.innerHTML = '<div class="muted" style="font-size:0.82rem">Chat Support Admin membutuhkan koneksi internet &amp; akun login.</div>';
    return;
  }
  let hasCache = false;
  try {
    const cached = JSON.parse(localStorage.getItem(getMemberSupportCacheKey()) || 'null');
    if (Array.isArray(cached) && cached.length) {
      memberSupportMessages = cached;
      renderMemberSupportMessages(memberSupportMessages);
      hasCache = true;
    }
  } catch {}
  if (!hasCache) {
    threadEl.dataset.renderedSig = '';
    threadEl.innerHTML = '<div class="muted" style="font-size:0.82rem">Memuat riwayat percakapan...</div>';
  }
  try {
    const res = await apiCall('getSupportChat');
    memberSupportMessages = mergePendingChatTemps_(res.messages || [], memberSupportMessages, 'temp_usr_');
    try { localStorage.setItem(getMemberSupportCacheKey(), JSON.stringify(memberSupportMessages)); } catch {}
    updateSupportUnreadBadges(0);
    renderMemberSupportMessages(memberSupportMessages);
  } catch (err) {
    if (!hasCache) {
      threadEl.dataset.renderedSig = '';
      threadEl.innerHTML = `<div class="muted" style="font-size:0.82rem">${escapeHtml(err.message || 'Gagal memuat chat.')}</div>`;
    }
  }
}

function openSupportModal() {
  const sumEl = $('support-user-summary');
  if (sumEl) {
    const name = state.user?.name || 'Guest / Demo';
    const email = state.user?.email || '-';
    const tier = getUserTier().toUpperCase();
    sumEl.innerHTML = `
      <div style="min-width:0;text-align:left">
        <strong style="display:block;font-size:0.9rem;line-height:1.25">${escapeHtml(name)}</strong>
        <span class="muted" style="display:block;font-size:0.78rem;word-break:break-all">${escapeHtml(email)}</span>
      </div>
      <span class="badge income" style="flex-shrink:0">${escapeHtml(tier)}</span>
    `;
  }
  clearPendingSupportAttachment();
  const canAttachDrive = isBeta103b2Active() && getTierRank() >= 2;
  $('support-attach-wrap')?.classList.toggle('hidden', !canAttachDrive);
  syncSearchSelect($('support-topic'));
  if ($('support-note')) $('support-note').value = '';
  openModal('modal-support');
  scrollChatToBottom_($('support-chat-thread'));
  loadMemberSupportChat();
}

function bindReportsAndMoreEvents() {
  const moreBtn = $('btn-mobile-more');
  const morePop = $('mobile-more-popover');
  if (moreBtn && morePop) {
    moreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = morePop.classList.contains('hidden');
      morePop.classList.toggle('hidden', !willOpen);
      moreBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
    morePop.querySelectorAll('[data-more-view]').forEach((item) => {
      item.addEventListener('click', () => {
        morePop.classList.add('hidden');
        moreBtn.setAttribute('aria-expanded', 'false');
        switchView(item.dataset.moreView);
      });
    });
    $('btn-more-support')?.addEventListener('click', () => {
      morePop.classList.add('hidden');
      moreBtn.setAttribute('aria-expanded', 'false');
      openSupportModal();
    });
    $('btn-topbar-support')?.addEventListener('click', openSupportModal);
    $('btn-v4-lh-theme')?.addEventListener('click', () => {
      document.querySelector('[data-theme-toggle]')?.click();
      $('v4-landscape-hub')?.classList.remove('is-open');
      $('btn-v4-landscape-hub')?.setAttribute('aria-expanded', 'false');
    });
    $('btn-v4-lh-support')?.addEventListener('click', () => {
      $('v4-landscape-hub')?.classList.remove('is-open');
      $('btn-v4-landscape-hub')?.setAttribute('aria-expanded', 'false');
      openSupportModal();
    });
    $('btn-v4-landscape-hub')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const hub = $('v4-landscape-hub');
      if (!hub) return;
      const open = hub.classList.toggle('is-open');
      $('btn-v4-landscape-hub')?.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', (e) => {
      const hub = $('v4-landscape-hub');
      if (hub && hub.classList.contains('is-open') && !hub.contains(e.target)) {
        hub.classList.remove('is-open');
        $('btn-v4-landscape-hub')?.setAttribute('aria-expanded', 'false');
      }
    });
    $('btn-v2-settings-support')?.addEventListener('click', openSupportModal);
    $('btn-v2-dash-add-tx')?.addEventListener('click', () => openTxModal());
    $('btn-v2-dash-scan')?.addEventListener('click', () => {
      openTxModal();
      $('tx-receipt-camera')?.click();
    });
    $('btn-tx-scan-v2')?.addEventListener('click', () => {
      openTxModal();
      $('tx-receipt-camera')?.click();
    });
    $('btn-v2-tx-filter')?.addEventListener('click', () => {
      const open = $('tx-riwayat-toolbar')?.classList.toggle('is-filter-open');
      $('btn-v2-tx-filter')?.classList.toggle('active', Boolean(open));
    });
    $('btn-v2-tx-export')?.addEventListener('click', () => {
      const open = $('tx-riwayat-toolbar')?.classList.toggle('is-export-open');
      $('btn-v2-tx-export')?.classList.toggle('active', Boolean(open));
    });
    initV2SettingsAccordion_();
    document.addEventListener('click', (e) => {
      if (!morePop.classList.contains('hidden') && !morePop.contains(e.target) && e.target !== moreBtn && !moreBtn.contains(e.target)) {
        morePop.classList.add('hidden');
        moreBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  $('btn-support-attach')?.addEventListener('click', () => {
    if (getTierRank() < 2) return;
    if (!String(state.user?.drive_folder_id || '').trim()) {
      showToast('Link Folder Google Drive belum dipasang. Silakan pasang di menu Pengaturan -> Profil Akun terlebih dahulu.', 'warning');
      return;
    }
    $('support-attach-input')?.click();
  });

  $('support-attach-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      pendingSupportAttachment = await fileToChatAttachment_(file);
      if ($('support-attach-name')) $('support-attach-name').textContent = file.name;
      const thumb = $('support-attach-thumb');
      if (thumb) {
        if (String(pendingSupportAttachment.mimeType || '').startsWith('image/')) {
          thumb.src = `data:${pendingSupportAttachment.mimeType};base64,${pendingSupportAttachment.base64}`;
          thumb.classList.remove('hidden');
        } else {
          thumb.src = '';
          thumb.classList.add('hidden');
        }
      }
      $('support-attach-preview')?.classList.remove('hidden');
    } catch (err) {
      clearPendingSupportAttachment();
      showToast(err.message, 'error');
    }
  });

  $('btn-support-attach-clear')?.addEventListener('click', clearPendingSupportAttachment);

  $('support-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const topic = $('support-topic')?.value || 'Bantuan Aplikasi';
    const noteEl = $('support-note');
    const note = (noteEl?.value || '').trim();
    const att = (isBeta103b2Active() && getTierRank() >= 2) ? pendingSupportAttachment : null;
    if (!note && !att) {
      showToast('Tulis pesan atau lampirkan file terlebih dahulu.', 'info');
      return;
    }
    if (att && !String(state.user?.drive_folder_id || '').trim()) {
      showToast('Link Folder Google Drive belum dipasang. Silakan pasang di menu Pengaturan -> Profil Akun terlebih dahulu.', 'warning');
      return;
    }
    if (!state.token || !isOnlineMode()) {
      window.open('https://t.me/managemoney_support_bot', '_blank', 'noopener,noreferrer');
      return;
    }
    const localThumb = (att && String(att.mimeType || '').startsWith('image/'))
      ? `data:${att.mimeType};base64,${att.base64}`
      : '';
    const tempId = `temp_usr_${Date.now()}`;
    const tempMsg = {
      id: tempId,
      sender: 'user',
      topic,
      message: note || `[Lampiran] ${att.filename}`,
      attachment_name: att ? att.filename : '',
      attachment_url: att ? 'temp://uploading' : '',
      attachment_file_id: '',
      attachment_mime: att ? att.mimeType : '',
      local_thumb: localThumb,
      created_at: new Date().toISOString(),
    };
    if (noteEl) noteEl.value = '';
    clearPendingSupportAttachment();
    memberSupportMessages.push(tempMsg);
    renderMemberSupportMessages(memberSupportMessages);

    try {
      const res = await apiCall('sendSupportMessage', {
        topic,
        message: note,
        attachment: att || undefined,
      });
      const idx = memberSupportMessages.findIndex((m) => m.id === tempId);
      if (res && res.item) {
        if (localThumb) {
          res.item.local_thumb = localThumb;
          if (res.item.attachment_file_id) {
            window._chatThumbCache.set(res.item.attachment_file_id, localThumb);
          }
        }
        if (idx >= 0) memberSupportMessages[idx] = res.item;
        else memberSupportMessages.push(res.item);
      }
      try { localStorage.setItem(getMemberSupportCacheKey(), JSON.stringify(memberSupportMessages)); } catch {}
      renderMemberSupportMessages(memberSupportMessages);
    } catch (err) {
      memberSupportMessages = memberSupportMessages.filter((m) => m.id !== tempId);
      if (noteEl && !noteEl.value) noteEl.value = note;
      renderMemberSupportMessages(memberSupportMessages);
      showToast(err.message || 'Gagal mengirim pesan.', 'error');
    }
  });

  $('rep-period')?.addEventListener('change', () => {
    const isCustom = $('rep-period').value === 'custom';
    $('rep-custom-dates')?.classList.toggle('hidden', !isCustom);
    if (isCustom && !$('rep-start').value) {
      const now = new Date();
      $('rep-start').value = toLocalDateKey(new Date(now.getFullYear(), now.getMonth(), 1));
      $('rep-end').value = toLocalDateKey(now);
    }
    renderReportsView();
  });
  ['rep-start', 'rep-end', 'rep-inc-summary', 'rep-inc-tx', 'rep-inc-assets', 'rep-inc-budgets'].forEach((id) => {
    $(id)?.addEventListener('change', renderReportsView);
  });

  $('btn-rep-download-pdf')?.addEventListener('click', () => {
    try {
      const snap = buildReportSnapshot();
      const doc = generateReportPdfDoc(snap);
      doc.save(`Laporan-Keuangan-${snap.startKey}_${snap.endKey}.pdf`);
      showToast('Laporan PDF ber-watermark berhasil diunduh.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
  $('btn-rep-download-xlsx')?.addEventListener('click', () => {
    try {
      const snap = buildReportSnapshot();
      const wb = generateReportWorkbook(snap);
      window.XLSX.writeFile(wb, `Laporan-Keuangan-${snap.startKey}_${snap.endKey}.xlsx`);
      showToast('Laporan Excel berhasil diunduh.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
  $('btn-rep-send-email')?.addEventListener('click', (e) => sendReportByEmail(e.currentTarget));
  $('btn-rep-save-auto')?.addEventListener('click', (e) => saveReportPrefs(e.currentTarget));
  $('btn-drive-folder-info')?.addEventListener('click', () => {
    showToast(
      'Isi kolom ini dengan Link atau ID folder Google Drive pribadi Anda. Pastikan folder tersebut sudah diatur akses berbagi menjadi "Siapa saja yang memiliki link" dengan izin "Editor" agar aplikasi dapat menyimpan file ke folder tersebut.',
      'info',
      { title: 'Info Folder Penyimpanan Drive', sticky: true }
    );
  });
}

let _deferredPwaPrompt = null;

function initPwaInstallPrompt() {
  if (isAdminRouteActive()) return;
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (isStandalone) return;
  if (localStorage.getItem('mm_pwa_dismiss') === 'never') return;
  if (Number(localStorage.getItem('mm_pwa_later_ts') || 0) > Date.now()) return;
  const isMobile = window.innerWidth < 900 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  if (!isMobile) return;

  const modal = $('modal-pwa-install');
  if (!modal) return;

  const showPwaModal = (platform) => {
    if (!modal.classList.contains('hidden')) return;
    $('pwa-android-body')?.classList.toggle('hidden', platform !== 'android');
    $('pwa-ios-body')?.classList.toggle('hidden', platform !== 'ios');
    modal.classList.remove('hidden');
  };

  const dismissLater = () => {
    localStorage.setItem('mm_pwa_later_ts', String(Date.now() + 7 * 24 * 60 * 60 * 1000));
    modal.classList.add('hidden');
  };

  $('btn-pwa-later')?.addEventListener('click', dismissLater);
  $('btn-pwa-close-x')?.addEventListener('click', dismissLater);
  $('btn-pwa-never')?.addEventListener('click', () => {
    localStorage.setItem('mm_pwa_dismiss', 'never');
    modal.classList.add('hidden');
  });

  $('btn-pwa-install-now')?.addEventListener('click', async () => {
    if (!_deferredPwaPrompt) return dismissLater();
    try {
      _deferredPwaPrompt.prompt();
      await _deferredPwaPrompt.userChoice;
    } catch {}
    _deferredPwaPrompt = null;
    modal.classList.add('hidden');
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    _deferredPwaPrompt = e;
    setTimeout(() => showPwaModal('android'), 1200);
  });

  const isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent || '') && !window.MSStream;
  if (isIos) {
    setTimeout(() => {
      if (!_deferredPwaPrompt) showPwaModal('ios');
    }, 1800);
  }
}

// --- Interactive App Onboarding Tour (Per-Menu & Per-Tab) ---
const TOUR_DONE_KEY = 'mm_app_tour_done';
const TOUR_CTX_PREFIX = 'mm_tour_ctx_';
let _tourIdx = 0;
let _activeTourKey = 'dashboard';
let _pendingTourKey = '';

const TOUR_CATALOG = {
  dashboard_v3: [
    {
      selectors: ['#v3-hero-avatar', '.kpi-card.highlight'],
      title: 'Saldo Aktif, Profil & Status AI',
      desc: 'Lihat total saldo, status hemat/normal/boros harian di bawah nominal, atau ketuk foto profil untuk membuka Pengaturan.',
    },
    {
      selectors: ['#v3-quick-tiles'],
      title: 'Aksi Cepat: Catat, Tabungan & Rencana',
      desc: 'Catat transaksi (manual, foto struk AI, atau Voice AI), kelola Tabungan Pribadi/Bersama, dan atur Anggaran Bulanan.',
    },
    {
      selectors: ['#btn-v3-clown-analyze', '#v3-chart-switcher'],
      title: 'Analisa AI & Grafik Arus Kas',
      desc: 'Klik Analisa Clown untuk audit keuangan oleh AI, dan geser antara grafik Arus Kas (Garis/Lilin) atau Kategori.',
    },
    {
      selectors: ['.mobile-bottom-nav', '.sidebar-nav'],
      title: 'Navigasi Utama (5 Menu)',
      desc: 'Berpindah cepat antara Beranda, Transaksi (Riwayat, Talangan, Langganan, Kwitansi), Dompet & Aset, Laporan, dan Pengaturan.',
    },
    {
      selectors: ['#btn-topbar-support'],
      title: 'Mode Gelap/Terang & Bantuan Admin',
      desc: 'Atur tema terang/gelap serta warna aplikasi di Pengaturan, atau hubungi Admin kapan saja lewat tombol Support.',
    },
  ],
  dashboard_v2: [
    {
      selectors: ['#v2-dash-quick-actions', '.kpi-grid'],
      title: 'Selamat Datang di Tampilan Baru v2.0',
      desc: 'Gunakan tombol besar Catat Transaksi & Scan Struk langsung dari Beranda tanpa ribet.',
    },
    {
      selectors: ['.mobile-bottom-nav'],
      title: 'Dock Navigasi Baru (4 + 1)',
      desc: '4 menu utama (Beranda, Mutasi/Catatan, Aset/Dompet, Rencana) digabung dalam 1 pill di kiri agar mudah dijangkau.',
    },
    {
      selectors: ['#btn-mobile-settings-v2', '.topbar-profile-pill'],
      title: 'Pengaturan & Laporan di Circle Kanan',
      desc: 'Ketuk tombol bulat Atur di kanan bawah untuk membuka Pengaturan, Laporan Keuangan, Tema Galaxy, & Bantuan Admin.',
    },
    {
      selectors: ['#btn-topbar-support', '#btn-v2-settings-support'],
      title: 'Bantuan & Aduan Admin',
      desc: 'Butuh bantuan atau mau lapor kendala? Ketuk ikon chat di kanan atas atau di menu Pengaturan.',
    },
  ],
  dashboard: [
    {
      selectors: ['#btn-sync-data', '.topbar-actions'],
      title: 'Filter Tanggal & Sinkronisasi',
      desc: 'Pilih bulan/tanggal untuk memfilter ringkasan, lalu ketuk ikon reload untuk menyegarkan data terbaru.',
    },
    {
      selectors: ['#btn-toggle-balance'],
      title: 'Sembunyikan / Tampilkan Angka',
      desc: 'Ketuk ikon mata ini untuk menyembunyikan atau menampilkan nominal saldo, mutasi, dan aset secara real-time.',
    },
    {
      selectors: ['#btn-mobile-fab-tx', '#btn-quick-tx'],
      title: 'Catat Cepat & Scan Struk Clown',
      desc: 'Catat pemasukan/pengeluaran dengan cepat, atau foto struk belanja agar otomatis terbaca oleh Clown.',
    },
    {
      selectors: ['.bottom-nav-btn[data-view="wallets"]', '.nav-item[data-view="wallets"]'],
      title: 'Dompet, RDPU & Portofolio Aset',
      desc: 'Kelola saldo dompet, RDPU, serta pantau pergerakan harga saham IDX, US, dan Crypto secara live.',
    },
    {
      selectors: ['#btn-mobile-more', '.nav-item[data-view="reports"]'],
      title: 'Rencana, Laporan & Support',
      desc: 'Atur Anggaran & Target, unduh/kirim email Laporan PDF ber-watermark & Excel otomatis tiap tanggal 1, atau chat Support Admin.',
    },
    {
      selectors: ['.topbar-gear-btn', '.nav-item[data-view="settings"]'],
      title: 'Pengaturan & Tutorial',
      desc: 'Ubah tema tampilan, atur link folder Google Drive, atau putar ulang panduan aplikasi ini kapan saja.',
    },
  ],
  transactions: [
    {
      selectors: ['#tx-search-input', '#view-transactions .toolbar-filters'],
      title: 'Cari & Filter Mutasi',
      desc: 'Cari transaksi berdasarkan judul, tipe pemasukan/pengeluaran/transfer, atau kategori tertentu.',
    },
    {
      selectors: ['#btn-export-pdf', '#btn-export-excel'],
      title: 'Unduh Excel & PDF Ber-Watermark',
      desc: 'Ekspor riwayat mutasi sesuai filter aktif ke format Excel atau PDF ber-watermark.',
    },
    {
      selectors: ['#view-transactions [data-jump-view="documents"]'],
      title: 'Tab Kwitansi & Langganan',
      desc: 'Ketuk tab ini untuk membuka arsip bukti kwitansi dan pengelola tagihan langganan bersama.',
    },
    {
      selectors: ['#btn-tab-talangan'],
      title: 'Tab Talangan Teman',
      desc: 'Catat uang yang ditalangkan ke teman tanpa mencemari pengeluaran pribadi Anda.',
    },
  ],
  'budgets:goals': [
    {
      selectors: ['[data-goals-tab="pribadi"]', '[data-goals-tab="bersama"]'],
      title: 'Tabungan Pribadi & Bersama',
      desc: 'Pilih antara target tabungan pribadi atau tabungan patungan bersama pengguna lain.',
    },
    {
      selectors: ['#btn-add-goal', '#btn-add-goal-shared'],
      title: 'Tambah Target Dana',
      desc: 'Buat target tabungan baru dan catat progres setorannya setiap saat.',
    },
  ],
  'documents:archive': [
    {
      selectors: ['#btn-add-doc'],
      title: 'Upload Bukti & Kwitansi',
      desc: 'Simpan foto kwitansi atau dokumen keuangan penting langsung ke folder Google Drive Anda.',
    },
    {
      selectors: ['[data-doc-tab="subs"]'],
      title: 'Tab Langganan Bersama',
      desc: 'Kelola tagihan rutin (streaming, internet, dll) dan bagi porsi bayar dengan anggota.',
    },
  ],
  'documents:subs': [
    {
      selectors: ['#btn-add-sub'],
      title: 'Buat Langganan Bersama',
      desc: 'Catat tagihan langganan rutin, undang anggota via kode, dan pantau status lunas tiap bulan.',
    },
  ],
  'transactions:subs': [
    {
      selectors: ['#btn-add-sub', '#btn-join-sub-shared'],
      title: 'Langganan Bersama & Kode Invite',
      desc: 'Buat tagihan langganan rutin atau gabung tagihan teman menggunakan kode undangan 6 digit.',
    },
  ],
  'transactions:receipts': [
    {
      selectors: ['#btn-add-doc', '#doc-search'],
      title: 'Arsip Kwitansi & Bukti',
      desc: 'Upload foto kwitansi ke Google Drive dan cari dokumen berdasarkan nama atau tanggal.',
    },
  ],
  'wallets:list': [
    {
      selectors: ['.v3-ws-add-btn', '#btn-add-wallet', '#wallets-grid'],
      title: 'Kelola Dompet & Kartu',
      desc: 'Tambah rekening bank, e-wallet, atau kas tunai serta pantau total saldo seluruh dompet Anda.',
    },
  ],
  'wallets:portfolio': [
    {
      selectors: ['#btn-add-asset', '#wallets-panel-portfolio .asset-kpi-main'],
      title: 'Portofolio Aset Saya',
      desc: 'Pantau nilai aset saham IDX, US, dan Crypto beserta total modal dan untung/rugi secara live.',
    },
  ],
  'wallets:market': [
    {
      selectors: ['#wallets-panel-market'],
      title: 'Pantau Aset & Harga Pasar',
      desc: 'Pantau pergerakan saham/aset incaran dan beli langsung ke portofolio saat momennya pas.',
    },
  ],
  'budgets:limit': [
    {
      selectors: ['#btn-add-budget', '#budgets-grid'],
      title: 'Anggaran Bulanan per Kategori',
      desc: 'Tetapkan batas pengeluaran bulanan di tiap kategori agar keuangan tetap terkontrol.',
    },
  ],
  reports: [
    {
      selectors: ['#rep-period', '#view-reports .rep-check-list'],
      title: 'Pilih Periode & Cakupan Data',
      desc: 'Tentukan rentang waktu laporan dan centang bagian data yang ingin disertakan.',
    },
    {
      selectors: ['#btn-rep-send-email', '#btn-rep-download-pdf'],
      title: 'Unduh & Kirim ke Email',
      desc: 'Unduh PDF ber-watermark / Excel langsung, atau kirim laporan lengkap ke email beserta analisa AI.',
    },
    {
      selectors: ['#btn-rep-save-auto'],
      title: 'Kirim Otomatis Tiap Tanggal 1',
      desc: 'Aktifkan agar setiap tanggal 1 server otomatis mengirim laporan penuh bulan lalu + saran AI bulan berikutnya.',
    },
  ],
  settings: [
    {
      selectors: ['#btn-drive-folder-info', '#set-drive-folder'],
      title: 'Folder Google Drive Pribadi',
      desc: 'Masukkan Link/ID folder Google Drive (izin Editor) untuk menyimpan bukti transaksi dan backup Anda.',
    },
    {
      selectors: ['#set-ui-style', '#btn-save-setup'],
      title: 'Tema, Bahasa & Mata Uang',
      desc: 'Sesuaikan gaya tampilan (Neumorphism, Liquid Glass, Glasses Bubble, Hand-drawn, GTA VI), bahasa, dan mata uang lalu simpan.',
    },
    {
      selectors: ['#btn-replay-tour'],
      title: 'Putar Ulang Semua Tutorial',
      desc: 'Klik tombol ini kapan saja untuk mengulang panduan di semua menu dan tab dari awal.',
    },
  ],
};

function getTourSteps() {
  const key = (_activeTourKey === 'dashboard' && typeof isBeta300Active === 'function' && isBeta300Active())
    ? 'dashboard_v3'
    : ((_activeTourKey === 'dashboard' && isBeta200Active()) ? 'dashboard_v2' : _activeTourKey);
  const list = TOUR_CATALOG[key] || TOUR_CATALOG.dashboard;
  const visible = list.filter((step) => findVisibleTourTarget(step.selectors) !== null);
  return visible.length ? visible : list;
}

function getActiveContextTourKey(viewName) {
  if (viewName === 'transactions') {
    if (typeof activeTxSubtab !== 'undefined') {
      if (activeTxSubtab === 'talangan') return 'transactions:talangan';
      if (activeTxSubtab === 'subs') return 'transactions:subs';
      if (activeTxSubtab === 'receipts') return 'transactions:receipts';
    }
    if (isTourCtxDone('transactions') && !isTourCtxDone('transactions:talangan_intro')) {
      return 'transactions:talangan_intro';
    }
    return 'transactions';
  }
  if (viewName === 'wallets') {
    const activeTab = document.querySelector('[data-wallets-tab].active')?.dataset.walletsTab || 'list';
    return `wallets:${activeTab}`;
  }
  if (viewName === 'budgets') {
    const activeTab = document.querySelector('[data-budget-tab].active')?.dataset.budgetTab || 'limit';
    return `budgets:${activeTab}`;
  }
  if (viewName === 'documents') {
    const activeTab = document.querySelector('[data-doc-tab].active')?.dataset.docTab || 'archive';
    return `documents:${activeTab}`;
  }
  return viewName || 'dashboard';
}

const TOUR_V2_DONE_KEY = 'mm_tour_v2_done';

function isTourCtxDone(ctxKey) {
  if (ctxKey === 'dashboard' && isBeta200Active()) {
    return localStorage.getItem(TOUR_V2_DONE_KEY) === '1';
  }
  if (ctxKey === 'dashboard' && localStorage.getItem(TOUR_DONE_KEY) === '1') return true;
  return localStorage.getItem(`${TOUR_CTX_PREFIX}${ctxKey}`) === '1';
}

function markTourCtxDone(ctxKey) {
  localStorage.setItem(`${TOUR_CTX_PREFIX}${ctxKey}`, '1');
  if (ctxKey === 'dashboard') {
    localStorage.setItem(TOUR_DONE_KEY, '1');
    if (isBeta200Active()) localStorage.setItem(TOUR_V2_DONE_KEY, '1');
  }
}

function resetAllAppTours() {
  localStorage.removeItem(TOUR_DONE_KEY);
  localStorage.removeItem(TOUR_V2_DONE_KEY);
  Object.keys(localStorage).forEach((k) => {
    if (k.startsWith(TOUR_CTX_PREFIX)) localStorage.removeItem(k);
  });
  Object.keys(TOUR_CATALOG).forEach((k) => localStorage.removeItem(`${TOUR_CTX_PREFIX}${k}`));
}

function findVisibleTourTarget(selectors) {
  for (const sel of selectors) {
    let el = document.querySelector(sel);
    if (!el) continue;
    if (el.classList && el.classList.contains('ss-native')) {
      const wrap = el.closest('.ss-wrap');
      if (wrap) el = wrap.querySelector('.ss-trigger') || wrap;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return el;
  }
  return null;
}

function renderTourStep() {
  const overlay = $('tour-overlay');
  const spotlight = $('tour-spotlight');
  const tooltip = $('tour-tooltip');
  if (!overlay || !spotlight || !tooltip) return;

  const steps = getTourSteps();
  const step = steps[_tourIdx];
  if (!step) return closeAppTour(true);

  const target = findVisibleTourTarget(step.selectors);
  if (!target) return closeAppTour(false);
  const preRect = target.getBoundingClientRect();
  if ((preRect.top < 60 || preRect.bottom > window.innerHeight - 80) && typeof target.scrollIntoView === 'function') {
    target.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' });
  }

  const positionTour = () => {
    const pad = 6;
    const rect = target.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return closeAppTour(false);
    const oRect = overlay.getBoundingClientRect();
    const relLeft = rect.left - oRect.left;
    const relTop = rect.top - oRect.top;
    const vw = oRect.width || window.innerWidth;
    const vh = oRect.height || window.innerHeight;
    const sl = Math.max(4, relLeft - pad);
    const st = Math.max(4, relTop - pad);
    const sw = Math.min(vw - 8, rect.width + pad * 2);
    const sh = Math.min(vh - 8, rect.height + pad * 2);

    spotlight.style.left = `${sl}px`;
    spotlight.style.top = `${st}px`;
    spotlight.style.width = `${sw}px`;
    spotlight.style.height = `${sh}px`;

    $('tour-step-badge').textContent = `${_tourIdx + 1} / ${steps.length}`;
    $('tour-title').textContent = step.title;
    $('tour-desc').textContent = step.desc;
    $('btn-tour-prev').disabled = _tourIdx === 0;
    $('btn-tour-next').textContent = _tourIdx === steps.length - 1 ? 'Selesai' : 'Lanjut';

    const dotsEl = $('tour-dots');
    if (dotsEl) {
      dotsEl.innerHTML = steps.map((_, i) => `<span class="tour-dot ${i === _tourIdx ? 'active' : ''}"></span>`).join('');
    }

    const ttW = Math.min(330, vw - 24);
    const ttH = tooltip.offsetHeight || 165;
    const spaceBelow = vh - (st + sh);
    const topPos = spaceBelow >= ttH + 18
      ? st + sh + 12
      : Math.max(12, st - ttH - 12);
    const leftPos = Math.max(12, Math.min(vw - ttW - 12, sl + sw / 2 - ttW / 2));
    tooltip.style.top = `${topPos}px`;
    tooltip.style.left = `${leftPos}px`;
  };

  requestAnimationFrame(() => requestAnimationFrame(positionTour));
}

function closeAppTour(markDone = true) {
  $('tour-overlay')?.classList.add('hidden');
  if (markDone) markTourCtxDone(_activeTourKey);
}

function hasOpenBlockingModal() {
  return Boolean(document.querySelector('.modal:not(.hidden)'));
}

function flushPendingContextTour() {
  if (!_pendingTourKey) return;
  const key = _pendingTourKey;
  _pendingTourKey = '';
  startContextTour(key, false);
}

function startContextTour(ctxKey, force = false) {
  if (isAdminRouteActive()) return;
  if ($('app-view')?.classList.contains('hidden')) return;
  if (!TOUR_CATALOG[ctxKey]) return;
  const expectedPrefix = ctxKey.split(':')[0];
  if (state.currentView !== expectedPrefix) return;
  if (!force && isTourCtxDone(ctxKey)) return;
  if (!force && hasOpenBlockingModal()) {
    _pendingTourKey = ctxKey;
    return;
  }
  if (!force && !$('tour-overlay')?.classList.contains('hidden')) return;
  _pendingTourKey = '';
  _activeTourKey = ctxKey;
  _tourIdx = 0;
  $('tour-overlay')?.classList.remove('hidden');
  renderTourStep();
}

function triggerViewContextTour(viewName) {
  if (state.currentView !== viewName) return;
  const ctxKey = getActiveContextTourKey(viewName);
  startContextTour(ctxKey, false);
}

function startAppTour(force = false) {
  if (force) {
    resetAllAppTours();
    _pendingTourKey = '';
    if (state.currentView !== 'dashboard') switchView('dashboard');
    setTimeout(() => startContextTour('dashboard', true), 260);
    return;
  }
  const activeView = state.currentView || 'dashboard';
  triggerViewContextTour(activeView);
}

function bindTourEvents() {
  $('btn-tour-skip')?.addEventListener('click', () => closeAppTour(true));
  $('btn-tour-prev')?.addEventListener('click', () => {
    if (_tourIdx > 0) {
      _tourIdx -= 1;
      renderTourStep();
    }
  });
  $('btn-tour-next')?.addEventListener('click', () => {
    const steps = getTourSteps();
    if (_tourIdx < steps.length - 1) {
      _tourIdx += 1;
      renderTourStep();
    } else {
      closeAppTour(true);
    }
  });
  $('btn-replay-tour')?.addEventListener('click', () => startAppTour(true));
  document.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    const walTab = e.target.closest('[data-wallets-tab]');
    if (walTab && state.currentView === 'wallets') {
      setTimeout(() => startContextTour(`wallets:${walTab.dataset.walletsTab}`, false), 300);
      return;
    }
    const budTab = e.target.closest('[data-budget-tab]');
    if (budTab && state.currentView === 'budgets') {
      setTimeout(() => startContextTour(`budgets:${budTab.dataset.budgetTab}`, false), 300);
      return;
    }
    const docTab = e.target.closest('[data-doc-tab]');
    if (docTab && state.currentView === 'documents') {
      setTimeout(() => startContextTour(`documents:${docTab.dataset.docTab}`, false), 300);
      return;
    }
    const txSub = e.target.closest('[data-tx-subtab]');
    if (txSub && state.currentView === 'transactions') {
      const sub = txSub.dataset.txSubtab || 'riwayat';
      if (sub === 'talangan') markTourCtxDone('transactions:talangan_intro');
      const ctx = sub === 'riwayat' ? 'transactions' : `transactions:${sub}`;
      setTimeout(() => startContextTour(ctx, false), 300);
    }
  });
  window.addEventListener('resize', () => {
    if (!$('tour-overlay')?.classList.contains('hidden')) renderTourStep();
  });
}

const BIOMETRIC_VAULT_KEY = 'mm_biometric_vault_v1';

function isWebAuthnSupported() {
  return Boolean(window.PublicKeyCredential && navigator.credentials && typeof navigator.credentials.create === 'function');
}

function bufToB64Url(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64UrlToBuf(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const str = (b64 + pad).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(str);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

function getBiometricVault() {
  try {
    const raw = localStorage.getItem(BIOMETRIC_VAULT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveBiometricVault(vault) {
  try {
    localStorage.setItem(BIOMETRIC_VAULT_KEY, JSON.stringify(vault));
  } catch {}
}

function clearBiometricVault() {
  try {
    localStorage.removeItem(BIOMETRIC_VAULT_KEY);
  } catch {}
}

function syncBiometricVaultSession(token, user) {
  const vault = getBiometricVault();
  if (vault && user?.id && vault.userId === user.id) {
    saveBiometricVault({ ...vault, token, user, email: user.email || vault.email });
  }
}

function isBiometricEnabledFor(userId) {
  const vault = getBiometricVault();
  return Boolean(isBeta102Active() && vault && vault.credIdB64 && vault.userId && (!userId || vault.userId === userId));
}

async function registerBiometricDevice() {
  if (!isWebAuthnSupported()) throw new Error('Perangkat/browser ini belum mendukung WebAuthn Biometrik.');
  if (!state.user?.id || !state.token) throw new Error('Login terlebih dahulu untuk mendaftarkan biometrik.');
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const userBytes = new TextEncoder().encode(String(state.user.id));
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: 'E-Management Money', id: location.hostname },
      user: {
        id: userBytes,
        name: state.user.email || state.user.id,
        displayName: state.user.name || state.user.email || 'Member',
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60000,
      attestation: 'none',
    },
  });
  if (!cred || !cred.rawId) throw new Error('Pendaftaran biometrik dibatalkan.');
  saveBiometricVault({
    credIdB64: bufToB64Url(cred.rawId),
    userId: state.user.id,
    email: state.user.email || '',
    token: state.token,
    user: state.user,
    createdAt: Date.now(),
  });
}

async function verifyBiometricPrompt() {
  const vault = getBiometricVault();
  if (!vault || !vault.credIdB64) throw new Error('Biometrik belum terdaftar di perangkat ini.');
  if (!isWebAuthnSupported()) throw new Error('Perangkat tidak mendukung biometrik.');
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      rpId: location.hostname,
      allowCredentials: [{
        type: 'public-key',
        id: b64UrlToBuf(vault.credIdB64),
      }],
      userVerification: 'required',
      timeout: 60000,
    },
  });
  if (!assertion) throw new Error('Verifikasi biometrik gagal.');
  return vault;
}

function renderBiometricUi() {
  const betaOn = isBeta102Active() && getTierRank() >= 2;
  const card = $('set-biometric-card');
  const toggle = $('set-biometric-toggle');
  const statusEl = $('set-biometric-status');
  const loginBtn = $('btn-biometric-login');
  const vault = getBiometricVault();
  const enabled = isBiometricEnabledFor(state.user?.id);

  if (card) {
    card.hidden = !betaOn;
    card.classList.toggle('hidden', !betaOn);
  }
  if (toggle) {
    toggle.checked = enabled;
    toggle.disabled = !isWebAuthnSupported();
  }
  if (statusEl) {
    if (!isWebAuthnSupported()) {
      statusEl.textContent = 'Browser/perangkat ini tidak mendukung biometrik WebAuthn';
    } else if (enabled) {
      statusEl.textContent = `Aktif untuk ${vault?.email || 'akun ini'}`;
    } else {
      statusEl.textContent = 'Belum terdaftar di perangkat ini';
    }
  }
  if (loginBtn) {
    const canBioLogin = Boolean(betaOn && vault && vault.credIdB64 && vault.token && vault.user && isWebAuthnSupported());
    loginBtn.hidden = !canBioLogin;
    loginBtn.classList.toggle('hidden', !canBioLogin);
  }
}

function bindBiometricAndOfflineEvents() {
  $('set-biometric-toggle')?.addEventListener('change', async (e) => {
    const checked = Boolean(e.target.checked);
    if (!checked) {
      clearBiometricVault();
      renderBiometricUi();
      showToast('Kunci biometrik perangkat dinonaktifkan.', 'info');
      return;
    }
    try {
      await registerBiometricDevice();
      renderBiometricUi();
      showToast('Biometrik berhasil didaftarkan untuk perangkat ini!', 'success');
    } catch (err) {
      e.target.checked = false;
      renderBiometricUi();
      showToast(String(err.message || 'Gagal mendaftarkan biometrik.'), 'error');
    }
  });

  $('btn-biometric-login')?.addEventListener('click', async () => {
    try {
      const vault = await verifyBiometricPrompt();
      setSession(vault.token, vault.user);
      showToast('Verifikasi biometrik berhasil!', 'success');
      await enterApp();
    } catch (err) {
      showToast(String(err.message || 'Verifikasi biometrik gagal atau dibatalkan.'), 'error');
    }
  });

  $('btn-bio-unlock')?.addEventListener('click', async () => {
    try {
      await verifyBiometricPrompt();
      const overlay = $('biometric-lock-overlay');
      if (overlay) {
        overlay.hidden = true;
        overlay.classList.add('hidden');
      }
      showToast('Aplikasi dibuka.', 'success');
    } catch (err) {
      showToast(String(err.message || 'Verifikasi biometrik dibatalkan.'), 'error');
    }
  });

  $('btn-bio-fallback-logout')?.addEventListener('click', () => {
    const overlay = $('biometric-lock-overlay');
    if (overlay) {
      overlay.hidden = true;
      overlay.classList.add('hidden');
    }
    logout();
  });

  window.addEventListener('online', () => {
    updateOfflineUiIndicators();
    if (isBeta102Active()) {
      showToast('Koneksi kembali online.', 'success');
      flushOfflineSyncQueue();
    }
  });

  window.addEventListener('offline', () => {
    updateOfflineUiIndicators();
    if (isBeta102Active()) {
      showToast('Koneksi terputus. Mode Offline aktif (antrean sinkron siap).', 'info');
    }
  });
}

function maybeShowBiometricLockOnStartup() {
  if (!state.token || !state.user || !isBiometricEnabledFor(state.user.id)) return;
  const overlay = $('biometric-lock-overlay');
  const userEl = $('bio-lock-user');
  if (userEl) {
    userEl.textContent = `Verifikasi Face ID / Sidik Jari untuk membuka akun ${state.user.email || ''}.`;
  }
  if (overlay) {
    overlay.hidden = false;
    overlay.classList.remove('hidden');
    setTimeout(() => {
      verifyBiometricPrompt().then(() => {
        overlay.hidden = true;
        overlay.classList.add('hidden');
      }).catch(() => {});
    }, 250);
  }
}

function initV2LayoutGrouping_() {
  const settingsView = $('view-settings');
  if (settingsView && !settingsView.dataset.v2Grouped) {
    settingsView.dataset.v2Grouped = '1';
    const panels = Array.from(settingsView.querySelectorAll('.panel'));
    if (panels.length >= 3) {
      const tabs = [
        { id: 'all', label: 'Semua' },
        { id: 'profile', label: 'Profil & Paket' },
        { id: 'display', label: 'Tampilan' },
        { id: 'security', label: 'Keamanan & Sync' },
      ];
      const bar = document.createElement('div');
      bar.className = 'subtabs v2-settings-subtabs';
      bar.innerHTML = tabs.map((tb, i) => `<button type="button" class="subtab-btn${i === 0 ? ' active' : ''}" data-v2-settab="${tb.id}">${tb.label}</button>`).join('');
      const header = settingsView.querySelector('.view-header');
      if (header && header.parentNode === settingsView) {
        header.insertAdjacentElement('afterend', bar);
      } else {
        settingsView.prepend(bar);
      }
      panels.forEach((p) => {
        const txt = (p.textContent || '').toLowerCase();
        let grp = 'profile';
        if (txt.includes('tema') || txt.includes('bahasa') || txt.includes('font') || txt.includes('tampilan')) grp = 'display';
        else if (txt.includes('sandi') || txt.includes('biometrik') || txt.includes('reset') || txt.includes('hapus') || txt.includes('sync')) grp = 'security';
        p.dataset.v2SetGroup = grp;
      });
      bar.addEventListener('click', (ev) => {
        const btn = ev.target.closest('[data-v2-settab]');
        if (!btn) return;
        const target = btn.dataset.v2Settab;
        bar.querySelectorAll('[data-v2-settab]').forEach((b) => b.classList.toggle('active', b === btn));
        panels.forEach((p) => {
          p.classList.toggle('hidden', target !== 'all' && p.dataset.v2SetGroup !== target);
        });
      });
    }
  }
}

document.addEventListener('click', (ev) => {
  const cfBtn = ev.target.closest('[data-cashflow-mode]');
  if (cfBtn) {
    const next = cfBtn.dataset.cashflowMode === 'candle' ? 'candle' : 'wave';
    if (localStorage.getItem('mm_cashflow_chart_mode') !== next) {
      try { localStorage.setItem('mm_cashflow_chart_mode', next); } catch {}
      renderCashflowChart();
    }
  }
});

let _txVoiceState = null;

function restoreTxVoiceBtn_(btn) {
  if (!btn) return;
  btn.classList.remove('is-recording');
  btn.disabled = false;
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10v4"/><path d="M6 6v12"/><path d="M10 3v18"/><path d="M14 8v8"/><path d="M18 5v14"/><path d="M22 10v4"/></svg><span>Voice</span>';
}

function stopTxVoiceRecording_(cancelOnly = false) {
  const st = _txVoiceState;
  if (!st) return;
  if (st.timerId) {
    clearTimeout(st.timerId);
    st.timerId = null;
  }
  if (cancelOnly) st.cancelled = true;
  if (st.speech) {
    try { st.speech.onresult = null; st.speech.onerror = null; st.speech.stop(); } catch {}
    st.speech = null;
  }
  if (st.recorder && st.recorder.state !== 'inactive') {
    try { st.recorder.stop(); } catch {}
  } else if (st.stream) {
    try { st.stream.getTracks().forEach((tr) => tr.stop()); } catch {}
    st.stream = null;
  }
  if (cancelOnly) {
    restoreTxVoiceBtn_(st.btn);
    _txVoiceState = null;
  } else if (!st.recorder && st._speechFinalize) {
    st._speechFinalize();
  }
}

async function toggleTxVoiceRecording_(btn, parseTextFn, applyParsedFn) {
  if (_txVoiceState && _txVoiceState.active) {
    stopTxVoiceRecording_(false);
    return;
  }
  if (getTierRank() < 2 && !isDemoPreview()) {
    showToast('Fitur rekam suara (Voice) tersedia untuk Paket Medium & Extra.', 'info');
    return;
  }
  const hasMedia = Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined');
  const SpeechCtor = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
  if (!hasMedia && !SpeechCtor) {
    showToast('Browser Anda tidak mendukung fitur rekam suara.', 'error');
    return;
  }

  const statusEl = $('tx-voice-status');
  const setStatus = (msg, visible = true) => {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.classList.toggle('hidden', !visible);
  };

  setStatus('Mengaktifkan mikrofon...');
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10v4"/><path d="M6 6v12"/><path d="M10 3v18"/><path d="M14 8v8"/><path d="M18 5v14"/><path d="M22 10v4"/></svg><span>Siap...</span>';

  const st = {
    active: true,
    cancelled: false,
    btn,
    stream: null,
    recorder: null,
    speech: null,
    chunks: [],
    transcript: '',
    mimeType: 'audio/webm',
    timerId: null,
    finishPromise: null,
  };
  _txVoiceState = st;

  if (hasMedia) {
    try {
      st.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (st.cancelled) {
        try { st.stream.getTracks().forEach((tr) => tr.stop()); } catch {}
        st.stream = null;
        return;
      }
      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      let recOpts = {};
      if (typeof MediaRecorder.isTypeSupported === 'function') {
        const picked = preferredTypes.find((mt) => MediaRecorder.isTypeSupported(mt));
        if (picked) recOpts.mimeType = picked;
      }
      recOpts.audioBitsPerSecond = 32000;
      let recorder;
      try {
        recorder = new MediaRecorder(st.stream, recOpts);
      } catch {
        recorder = new MediaRecorder(st.stream);
      }
      st.mimeType = String(recorder.mimeType || recOpts.mimeType || 'audio/webm').split(';')[0].trim() || 'audio/webm';
      st.recorder = recorder;
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) st.chunks.push(ev.data);
      };
      st.finishPromise = new Promise((resolve) => {
        recorder.onstop = () => {
          if (st.stream) {
            try { st.stream.getTracks().forEach((tr) => tr.stop()); } catch {}
            st.stream = null;
          }
          resolve();
        };
      });
      recorder.start(250);
    } catch (micErr) {
      if (st.stream) {
        try { st.stream.getTracks().forEach((tr) => tr.stop()); } catch {}
        st.stream = null;
      }
      st.recorder = null;
      if (!SpeechCtor) {
        _txVoiceState = null;
        restoreTxVoiceBtn_(btn);
        const errMsg = micErr?.name === 'NotAllowedError'
          ? 'Izin mikrofon ditolak. Aktifkan izin mikrofon di pengaturan browser Anda.'
          : (micErr?.message || 'Mikrofon tidak dapat diakses pada perangkat/browser ini.');
        setStatus(errMsg);
        showToast(errMsg, 'error');
        return;
      }
    }
  }

  if (!st.recorder && SpeechCtor) {
    try {
      const rec = new SpeechCtor();
      rec.lang = 'id-ID';
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (ev) => {
        let txt = '';
        for (let i = 0; i < ev.results.length; i++) {
          txt += (ev.results[i][0]?.transcript || '') + ' ';
        }
        st.transcript = txt.replace(/\s+/g, ' ').trim();
        if (st.transcript && st.active) {
          setStatus(`Terdengar: "${st.transcript}" (tekan Stop jika selesai)`);
        }
      };
      rec.onerror = () => {};
      rec.start();
      st.speech = rec;
    } catch {
      _txVoiceState = null;
      restoreTxVoiceBtn_(btn);
      setStatus('', false);
      showToast('Mikrofon atau pengenalan suara gagal dimulai.', 'error');
      return;
    }
  }

  btn.classList.add('is-recording');
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg><span>Stop</span>';
  setStatus('Merekam suara... Sebut transaksi (cth: "Bakso 25 ribu QRIS Jago"), tekan Stop bila selesai.');

  const finalizeVoice = async () => {
    st.active = false;
    if (st.finishPromise) await st.finishPromise;
    if (st.cancelled) {
      _txVoiceState = null;
      restoreTxVoiceBtn_(btn);
      setStatus('', false);
      return;
    }
    btn.classList.remove('is-recording');
    let audioBase64 = '';
    if (st.chunks.length && typeof FileReader !== 'undefined') {
      try {
        const blob = new Blob(st.chunks, { type: st.mimeType });
        audioBase64 = await new Promise((resolve) => {
          const fr = new FileReader();
          fr.onloadend = () => {
            const out = String(fr.result || '');
            const idx = out.indexOf('base64,');
            resolve(idx >= 0 ? out.slice(idx + 7) : '');
          };
          fr.onerror = () => resolve('');
          fr.readAsDataURL(blob);
        });
      } catch {}
    }
    const capturedText = String(st.transcript || '').trim();
    _txVoiceState = null;
    if (!audioBase64 && !capturedText) {
      restoreTxVoiceBtn_(btn);
      setStatus('', false);
      showToast('Suara tidak terdengar. Ulangi lebih dekat ke mikrofon.', 'info');
      return;
    }
    setStatus(capturedText ? `Menganalisa AI: "${capturedText}"` : 'Menerjemahkan suara transaksi dengan AI...');
    try {
      await withSubmitLock(btn, 'Proses AI...', async () => {
        if (audioBase64) {
          const res = await apiCall('aiAssist', {
            provider: 'gemini',
            mode: 'parse_voice',
            audio_base64: audioBase64,
            mime_type: st.mimeType,
            text: capturedText,
            categories: getMasterList('categories'),
            wallets: getAiWalletsList(),
          });
          if (res && res.parsed) {
            applyParsedFn(res.parsed, capturedText || 'Rekaman Suara', 'Transaksi diisi dari Voice AI. Cek lalu Simpan.');
            setStatus(capturedText ? `Terisi dari suara: "${capturedText}"` : 'Form berhasil diisi dari Voice AI.');
            return;
          }
          if (capturedText) {
            await parseTextFn(capturedText, btn, false);
            setStatus(`Terisi dari suara: "${capturedText}"`);
            return;
          }
          throw new Error('Deploy versi terbaru Code.gs di Google Apps Script untuk parsing audio langsung.');
        }
        await parseTextFn(capturedText, btn, false);
        setStatus(`Terisi dari suara: "${capturedText}"`);
      });
    } catch (err) {
      if (capturedText && typeof parseTextFn === 'function') {
        try {
          await parseTextFn(capturedText, btn, false);
          setStatus(`Terisi dari suara: "${capturedText}"`);
          restoreTxVoiceBtn_(btn);
          return;
        } catch {}
      }
      showToast(err?.message || 'Gagal memproses suara transaksi.', 'error');
      setStatus(err?.message || 'Gagal memproses suara transaksi.');
    } finally {
      restoreTxVoiceBtn_(btn);
    }
  };

  if (st.recorder) {
    const origStop = st.recorder.onstop;
    st.recorder.onstop = () => {
      if (typeof origStop === 'function') origStop();
      finalizeVoice();
    };
  } else {
    st._speechFinalize = finalizeVoice;
  }

  st.timerId = setTimeout(() => {
    if (_txVoiceState === st && st.active) {
      stopTxVoiceRecording_(false);
    }
  }, 20000);
}

function applyV3AccentColor(hexInput) {
  const root = document.documentElement;
  if (!root || typeof isBeta300Active !== 'function' || !isBeta300Active()) return;
  const defaultHex = (typeof isBeta600Active === 'function' && isBeta600Active()) ? '#ea580c' : '#1e3a8a';
  const raw = String(hexInput || localStorage.getItem('mm_v3_accent_color') || defaultHex).trim();
  const hex = /^#[0-9a-f]{6}$/i.test(raw) ? raw.toLowerCase() : defaultHex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const mix = (tr, tg, tb, ratio) => {
    const nr = Math.round(r * (1 - ratio) + tr * ratio);
    const ng = Math.round(g * (1 - ratio) + tg * ratio);
    const nb = Math.round(b * (1 - ratio) + tb * ratio);
    return `#${[nr, ng, nb].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  };
  const isDark = root.getAttribute('data-theme') === 'dark';
  const lightTint = mix(255, 255, 255, 0.24);
  const midShade = mix(0, 0, 0, 0.14);
  const darkShade = mix(0, 0, 0, 0.36);
  const deepShade = mix(0, 0, 0, 0.56);
  if (isDark) {
    const bright = mix(255, 255, 255, 0.38);
    root.style.setProperty('--v3-primary', bright);
    root.style.setProperty('--v3-primary-dark', lightTint);
    root.style.setProperty('--v3-primary-soft', `rgba(${r}, ${g}, ${b}, 0.26)`);
    root.style.setProperty('--v3-border', `rgba(${r}, ${g}, ${b}, 0.32)`);
    root.style.setProperty('--v3-header-grad', `linear-gradient(155deg, ${hex} 0%, ${darkShade} 55%, ${deepShade} 100%)`);
    root.style.setProperty('--v3-tile-tint', `linear-gradient(135deg, ${midShade} 0%, ${darkShade} 100%)`);
  } else {
    root.style.setProperty('--v3-primary', hex);
    root.style.setProperty('--v3-primary-dark', darkShade);
    root.style.setProperty('--v3-primary-soft', `rgba(${r}, ${g}, ${b}, 0.13)`);
    root.style.setProperty('--v3-border', `rgba(${r}, ${g}, ${b}, 0.15)`);
    root.style.setProperty('--v3-header-grad', `linear-gradient(155deg, ${lightTint} 0%, ${hex} 52%, ${darkShade} 100%)`);
    root.style.setProperty('--v3-tile-tint', `linear-gradient(135deg, ${mix(255, 255, 255, 0.32)} 0%, ${hex} 100%)`);
  }
  root.style.setProperty('--v3-header-shadow', `0 12px 30px rgba(${r}, ${g}, ${b}, 0.26)`);
  root.style.setProperty('--primary', isDark ? mix(255, 255, 255, 0.38) : hex);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', isDark ? darkShade : hex);
}

function getV4DemoFamilyData_() {
  const mKey = (state.selectedMonth || new Date().toISOString().slice(0, 7)).slice(0, 7);
  return {
    group: {
      id: 'fam_demo',
      name: 'Keluarga Harmonis',
      invite_code: 'FAM246',
      max_members: 5,
      role: 'host',
      member_profiles: [
        { id: 'u1', name: state.user?.name || 'Suami (Host)', role: 'host' },
        { id: 'u2', name: 'Istri', role: 'member' },
      ],
    },
    wallets: [
      { id: 'fw_1', name: 'Rekening Rumah Tangga', type: 'bank', initial_balance: 8500000, created_by_name: 'Suami' },
      { id: 'fw_2', name: 'Kas Belanja Tunai', type: 'cash', initial_balance: 1500000, created_by_name: 'Istri' },
    ],
    bills: [
      { id: 'fb_1', title: 'Listrik PLN Pascabayar', category: 'Tagihan & Utilitas', amount: 420000, due_day: 10, last_paid_month: mKey, last_paid_by_name: state.user?.name || 'Suami', last_paid_at: new Date().toISOString() },
      { id: 'fb_2', title: 'WiFi Rumah', category: 'Tagihan & Utilitas', amount: 350000, due_day: 15, last_paid_month: '', last_paid_by_name: '', last_paid_at: '' },
    ],
    transactions: [
      { id: 'ft_1', type: 'expense', date: new Date().toISOString().slice(0, 10), title: 'Belanja Mingguan Pasar', wallet_id: 'fw_2', amount: 265000, paid_by_name: 'Istri' },
      { id: 'ft_2', type: 'expense', date: new Date().toISOString().slice(0, 10), title: 'Bayar Listrik PLN Pascabayar', wallet_id: 'fw_1', amount: 420000, paid_by_name: state.user?.name || 'Suami' },
    ],
  };
}

function syncV4ModeSwitcher_() {
  const famWrap = $('v4-family-workspace');
  const kasPanel = $('dash-panel-kas');
  if (!famWrap || !kasPanel) return;
  const v4On = typeof isBeta400Active === 'function' && isBeta400Active();
  const inFam = v4On && state.currentView === 'dashboard' && state.v4Mode === 'family';
  document.body?.classList?.toggle('v4-in-family', inFam);
  $('btn-v4-mobile-family')?.classList.toggle('active', inFam);
  $('btn-v4-sidebar-family')?.classList.toggle('active', inFam);
  if (inFam) {
    document.querySelectorAll('.sidebar-nav .nav-item, .mobile-bottom-nav:not(.admin-bottom-nav) .bottom-nav-btn').forEach((b) => {
      b.classList.remove('active', 'is-lens-hover');
    });
    if ($('page-title')) $('page-title').textContent = 'Mode Family';
  } else if (v4On && state.currentView === 'dashboard') {
    document.querySelectorAll('.sidebar-nav .nav-item[data-view="dashboard"], .mobile-bottom-nav:not(.admin-bottom-nav) .bottom-nav-btn[data-view="dashboard"]').forEach((b) => b.classList.add('active'));
    if ($('page-title')) $('page-title').textContent = 'Beranda';
  }
  famWrap.classList.toggle('hidden', !inFam);
  kasPanel.classList.toggle('hidden', inFam);
  if (inFam) renderV4FamilyWorkspace_();
  if (v4On && typeof updateLiquidDockPill === 'function') {
    updateLiquidDockPill('.mobile-bottom-nav:not(.admin-bottom-nav)', !_isEnteringApp);
  }
}

let _v4FamLastSyncAt = 0;
let _v4InflightFamPromise = null;
async function loadV4FamilyData_(silent = false) {
  if (isDemoPreview()) {
    state.familyData = getV4DemoFamilyData_();
    state.familyGroup = state.familyData.group;
    renderV4FamilyWorkspace_();
    return;
  }
  if (silent && state.familyData?.group && (Date.now() - _v4FamLastSyncAt) < 60000) {
    return;
  }
  if (_v4InflightFamPromise) return _v4InflightFamPromise;
  _v4InflightFamPromise = (async () => {
    try {
      const res = await apiCall('getFamilyData', {});
      state.familyGroup = res.group || null;
      state.familyData = {
        group: res.group || null,
        wallets: res.wallets || [],
        transactions: res.transactions || [],
        bills: res.bills || [],
      };
      _v4FamLastSyncAt = Date.now();
      try { localStorage.setItem('mm_v4_family_cache_v1', JSON.stringify(state.familyData)); } catch {}
      renderV4FamilyWorkspace_();
    } catch (err) {
      if (!silent) showToast(err?.message || 'Gagal memuat data Family.', 'error');
    } finally {
      _v4InflightFamPromise = null;
    }
  })();
  return _v4InflightFamPromise;
}

function renderV4FamilyWorkspace_() {
  const setupCard = $('v4-fam-setup-card');
  const activeWrap = $('v4-fam-active-wrap');
  if (!setupCard || !activeWrap) return;
  if (isDemoPreview() && !state.familyData?.group) {
    state.familyData = getV4DemoFamilyData_();
    state.familyGroup = state.familyData.group;
  }
  const group = state.familyData?.group || state.familyGroup || null;
  if (!group) {
    setupCard.classList.remove('hidden');
    activeWrap.classList.add('hidden');
    const isHostTier = getTierRank() >= 4;
    setupCard.innerHTML = `
      <h3 style="margin-bottom:6px">Sinkronisasi Keluarga (Maks 5 User)</h3>
      <p class="muted" style="font-size:0.82rem;margin-bottom:14px">${isHostTier
        ? 'Buat Grup Keluarga untuk membagikan kode undangan ke pasangan/anggota (maks 5 user), atau gabung ke grup yang sudah ada.'
        : 'Masukkan kode undangan 6 digit dari pemilik Paket Family untuk mengakses Kas & Tagihan Keluarga.'}</p>
      ${isHostTier ? `
        <div class="field-row" style="margin-bottom:12px">
          <div class="field"><label for="v4-fam-create-name">Nama Grup Keluarga</label><input id="v4-fam-create-name" type="text" placeholder="Contoh: Keluarga Ahmad" value="Keluarga ${escapeHtml(state.user?.name || 'Kami')}"/></div>
          <div class="field" style="justify-content:flex-end"><button type="button" id="btn-v4-fam-create" class="btn btn-primary">Buat Grup Keluarga</button></div>
        </div>
      ` : ''}
      <div class="field-row">
        <div class="field"><label for="v4-fam-join-code">Gabung dengan Kode Undangan</label><input id="v4-fam-join-code" type="text" maxlength="6" placeholder="Contoh: ABC123" style="text-transform:uppercase"/></div>
        <div class="field" style="justify-content:flex-end"><button type="button" id="btn-v4-fam-join" class="btn btn-outline">Gabung Grup</button></div>
      </div>
    `;
    $('btn-v4-fam-create')?.addEventListener('click', async (ev) => {
      const btn = ev.currentTarget;
      const name = ($('v4-fam-create-name')?.value || '').trim();
      if (!name) return showToast('Nama grup keluarga wajib diisi.', 'error');
      await withSubmitLock(btn, 'Membuat...', async () => {
        try {
          await apiCall('createFamilyGroup', { name });
          await loadV4FamilyData_();
          showToast('Grup Keluarga berhasil dibuat!', 'success');
        } catch (err) { showToast(err?.message || 'Gagal membuat grup.', 'error'); }
      });
    });
    $('btn-v4-fam-join')?.addEventListener('click', async (ev) => {
      const btn = ev.currentTarget;
      const code = ($('v4-fam-join-code')?.value || '').trim().toUpperCase();
      if (!code || code.length < 6) return showToast('Masukkan kode undangan 6 digit.', 'error');
      await withSubmitLock(btn, 'Bergabung...', async () => {
        try {
          await apiCall('joinFamilyGroup', { invite_code: code });
          await loadV4FamilyData_();
          showToast('Berhasil bergabung ke Grup Keluarga!', 'success');
        } catch (err) { showToast(err?.message || 'Gagal bergabung.', 'error'); }
      });
    });
    return;
  }

  setupCard.classList.add('hidden');
  activeWrap.classList.remove('hidden');

  const members = Array.isArray(group.member_profiles) ? group.member_profiles : [];
  const isHost = group.role === 'host' || group.owner_user_id === state.user?.id;
  const headerEl = $('v4-fam-header-card');
  if (headerEl) {
    headerEl.innerHTML = `
      <div class="v4-fam-hero-row1">
        <div class="v4-fam-hero-title">
          <span class="v4-fam-kicker">Buku Kas Keluarga • ${members.length}/${group.max_members || 5} Anggota</span>
          <div style="display:flex;align-items:center;gap:8px">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;opacity:0.95"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            <strong class="v4-fam-title">${escapeHtml(group.name || 'Grup Keluarga')}</strong>
            ${isHost ? `<button type="button" id="btn-v4-fam-rename" class="v4-fam-rename-btn" aria-label="Ubah Nama Grup" title="Ubah Nama Grup"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>` : ''}
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
          <button type="button" id="btn-v4-fam-copy-code" class="v4-fam-code-pill" title="Salin Kode Undangan" aria-label="Salin Kode Undangan" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;color:#ffffff">
            <strong class="mono">${escapeHtml(group.invite_code || '-')}</strong>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          </button>
          <button type="button" id="btn-v4-fam-leave" class="btn btn-sm" title="${isHost ? 'Bubarkan Grup' : 'Keluar Grup'}" aria-label="${isHost ? 'Bubarkan Grup' : 'Keluar Grup'}" style="width:34px;height:34px;padding:0;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:rgba(239,68,68,0.28);color:#fff;border:1px solid rgba(252,165,165,0.45)">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          </button>
        </div>
      </div>
      <div class="v4-fam-hero-row2" style="display:flex;align-items:center;justify-content:space-between;gap:10px">
        <div class="v4-fam-members-row" style="flex:1;min-width:0">
          ${members.map((m) => `<span class="v4-fam-member-chip">${escapeHtml(m.name || m.email || 'Anggota')} ${m.role === 'host' ? '(Host)' : ''}</span>`).join('')}
        </div>
        <button type="button" id="btn-v4-fam-refresh" class="btn btn-sm" title="Sync Data Keluarga" aria-label="Sync Data Keluarga" style="width:34px;height:34px;padding:0;border-radius:50%;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;background:#10b981;color:#fff;border:none">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>
        </button>
      </div>
    `;
    $('btn-v4-fam-rename')?.addEventListener('click', () => {
      const inp = $('v4-fam-rename-input');
      if (inp) inp.value = group.name || '';
      openModal('modal-v4-fam-rename');
      setTimeout(() => inp?.focus(), 60);
    });
    const saveRenameBtn = $('btn-v4-fam-rename-save');
    if (saveRenameBtn && !saveRenameBtn.dataset.bound) {
      saveRenameBtn.dataset.bound = '1';
      saveRenameBtn.addEventListener('click', async () => {
        const nextName = ($('v4-fam-rename-input')?.value || '').trim();
        if (!nextName) return showToast('Nama grup tidak boleh kosong.', 'error');
        await withSubmitLock(saveRenameBtn, 'Menyimpan...', async () => {
          try {
            if (!isDemoPreview()) await apiCall('renameFamilyGroup', { name: nextName });
            if (state.familyGroup) state.familyGroup.name = nextName;
            if (state.familyData?.group) state.familyData.group.name = nextName;
            closeModal('modal-v4-fam-rename');
            renderV4FamilyWorkspace_();
            showToast('Nama grup keluarga diperbarui.', 'success');
          } catch (err) { showToast(err?.message || 'Gagal mengubah nama grup.', 'error'); }
        });
      });
    }
    $('btn-v4-fam-copy-code')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(group.invite_code || '');
        showToast(`Kode Family ${group.invite_code} disalin!`, 'success');
      } catch {
        showToast(`Kode Family: ${group.invite_code}`, 'info');
      }
    });
    $('btn-v4-fam-refresh')?.addEventListener('click', (ev) => withSubmitLock(ev.currentTarget, 'Sync...', () => loadV4FamilyData_()));
    $('btn-v4-fam-leave')?.addEventListener('click', async (ev) => {
      const btn = ev.currentTarget;
      const ok = await confirmAction(isHost ? 'Bubarkan Grup Keluarga?' : 'Keluar dari Grup?', isHost ? 'Semua anggota akan terputus dari sinkronisasi grup ini.' : 'Anda dapat bergabung lagi menggunakan kode baru.');
      if (!ok) return;
      await withSubmitLock(btn, 'Memproses...', async () => {
        try {
          if (!isDemoPreview()) await apiCall('leaveFamilyGroup', {});
          state.familyGroup = null;
          state.familyData = { group: null, wallets: [], transactions: [], bills: [] };
          renderV4FamilyWorkspace_();
          showToast(isHost ? 'Grup keluarga dibubarkan.' : 'Keluar dari grup keluarga.', 'success');
        } catch (err) { showToast(err?.message || 'Gagal memproses.', 'error'); }
      });
    });
  }

  const wallets = (state.familyData?.wallets || []).slice().sort((a, b) => (Number(a.sort_order ?? 9999) - Number(b.sort_order ?? 9999)));
  const txs = state.familyData?.transactions || [];
  const bills = state.familyData?.bills || [];
  const curMonth = new Date().toISOString().slice(0, 7);

  const billsEl = $('v4-fam-bills-list');
  if (billsEl) {
    billsEl.innerHTML = bills.length ? bills.map((b) => {
      const paidThisMonth = String(b.last_paid_month || '') === curMonth;
      return `
        <div class="v4-fam-item" data-v4-bill-row="${escapeHtml(b.id)}">
          <div class="v4-fam-item-top">
            <strong class="v4-fam-item-title">${escapeHtml(b.title)}</strong>
            <div class="v4-fam-item-right">
              <strong class="mono">${formatBalanceDisplay(Number(b.amount || 0))}</strong>
              ${paidThisMonth
                ? `<span class="badge income">Terbayar</span>`
                : `<button type="button" class="btn btn-sm btn-primary" data-v4-pay-bill="${escapeHtml(b.id)}">Bayar</button>`}
              <button type="button" class="btn btn-sm btn-danger-outline v4-fam-del-icon-btn" data-v4-del-bill="${escapeHtml(b.id)}" aria-label="Hapus Tagihan" title="Hapus Tagihan"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg></button>
            </div>
          </div>
          <div class="v4-fam-item-meta">
            ${paidThisMonth
              ? `<span class="badge income">Lunas • Dibayar oleh ${escapeHtml(b.last_paid_by_name || 'Anggota')}</span>`
              : `<span class="badge pending">Belum Dibayar • Tgl ${Number(b.due_day || 1)}</span>`}
          </div>
          <div class="v4-fam-bill-pay-picker hidden" data-v4-bill-picker="${escapeHtml(b.id)}"></div>
        </div>
      `;
    }).join('') : '<p class="muted" style="font-size:0.82rem">Belum ada tagihan rutin keluarga (Listrik, Air, WiFi). Klik + Tagihan.</p>';
  }

  const walletBalMap = {};
  wallets.forEach((w) => { walletBalMap[w.id] = Number(w.initial_balance || 0); });
  txs.forEach((tx) => {
    const amt = Number(tx.amount || 0);
    if (tx.type === 'income' && walletBalMap[tx.wallet_id] !== undefined) walletBalMap[tx.wallet_id] += amt;
    else if (tx.type === 'expense' && walletBalMap[tx.wallet_id] !== undefined) walletBalMap[tx.wallet_id] -= amt;
    else if (tx.type === 'transfer') {
      if (walletBalMap[tx.wallet_id] !== undefined) walletBalMap[tx.wallet_id] -= amt;
      if (walletBalMap[tx.target_wallet_id] !== undefined) walletBalMap[tx.target_wallet_id] += amt;
    }
  });

  const walletsEl = $('v4-fam-wallets-list');
  if (walletsEl) {
    walletsEl.innerHTML = wallets.length ? wallets.map((w) => {
      const canDel = String(w.created_by_user_id || group.owner_user_id || '') === String(state.user?.id || '');
      return `
      <div class="v4-fam-wallet-card" data-wallet-id="${escapeHtml(w.id)}">
        <div class="v4-fam-wallet-head">
          <span style="font-size:0.74rem;opacity:0.85">${escapeHtml(w.name)}</span>
          ${canDel ? `<button type="button" class="v4-fam-wallet-del" data-v4-del-wallet="${escapeHtml(w.id)}" aria-label="Hapus Dompet Bersama" title="Hapus Dompet Bersama"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>` : ''}
        </div>
        <strong class="mono" style="display:block;font-size:1.15rem;margin-top:4px">${formatBalanceDisplay(walletBalMap[w.id] ?? 0)}</strong>
        <span style="font-size:0.7rem;opacity:0.78">Dibuat oleh ${escapeHtml(w.created_by_name || 'Host')}</span>
      </div>
    `;
    }).join('') : '<p class="muted" style="font-size:0.82rem">Belum ada dompet bersama. Klik + Dompet.</p>';
  }

  const txWalletSel = $('v4-fam-tx-wallet');
  const txTargetSel = $('v4-fam-tx-target-wallet');
  const walletOptsHtml = wallets.length
    ? wallets.map((w) => `<option value="${escapeHtml(w.id)}">${escapeHtml(w.name)}</option>`).join('')
    : '<option value="">Kas Bersama</option>';
  if (txWalletSel) {
    txWalletSel.innerHTML = walletOptsHtml;
    if (typeof syncSearchSelect === 'function') syncSearchSelect(txWalletSel);
  }
  if (txTargetSel) {
    txTargetSel.innerHTML = walletOptsHtml;
    if (wallets.length > 1) txTargetSel.value = wallets[1].id;
    if (typeof syncSearchSelect === 'function') syncSearchSelect(txTargetSel);
  }

  const txCatSel = $('v4-fam-tx-category');
  if (txCatSel) {
    const cats = typeof getMasterList === 'function' ? getMasterList('categories') : ['Makan & Minum', 'Belanja Harian', 'Tagihan & Utilitas', 'Lainnya'];
    const prevCat = txCatSel.value;
    txCatSel.innerHTML = cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    if (prevCat && cats.includes(prevCat)) txCatSel.value = prevCat;
    if (typeof syncSearchSelect === 'function') syncSearchSelect(txCatSel);
  }

  const txEl = $('v4-fam-tx-list');
  if (txEl) {
    txEl.innerHTML = txs.length ? txs.slice(0, 20).map((tx) => {
      const dateStr = typeof formatDate === 'function' ? formatDate(toLocalDateKey(tx.date || tx.created_at)) : String(tx.date || '').slice(0, 10);
      const timeStr = typeof getTxEffectiveTimeKey === 'function' ? getTxEffectiveTimeKey(tx) : '';
      return `
      <div class="v4-fam-item">
        <div class="v4-fam-item-top">
          <strong class="v4-fam-item-title">${escapeHtml(tx.title)}</strong>
          <div class="v4-fam-item-right">
            <strong class="mono ${tx.type === 'income' ? 'text-emerald' : (tx.type === 'transfer' ? '' : 'text-rose')}">${tx.type === 'income' ? '+' : (tx.type === 'transfer' ? '⇄ ' : '-')}${formatTxAmountDisplay(tx.amount)}</strong>
            <button type="button" class="btn btn-sm btn-danger-outline v4-fam-del-icon-btn" data-v4-del-tx="${escapeHtml(tx.id)}" aria-label="Hapus Transaksi" title="Hapus Transaksi"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg></button>
          </div>
        </div>
        <div class="v4-fam-item-meta">
          <span>${escapeHtml(dateStr)}${timeStr ? ` • ${escapeHtml(timeStr)}` : ''}</span>
          ${tx.category ? `<span class="badge neutral">${escapeHtml(tx.category)}</span>` : ''}
          <span class="badge neutral">Oleh: ${escapeHtml(tx.paid_by_name || 'Anggota')}</span>
        </div>
      </div>
    `;
    }).join('') : '<p class="muted" style="font-size:0.82rem">Belum ada transaksi keluarga.</p>';
  }
}

function initBeta400FamilyFeatures_() {
  const openV4FamilyMode_ = () => {
    state.v4Mode = 'family';
    localStorage.setItem('mm_v4_mode', 'family');
    if (state.currentView !== 'dashboard' && typeof switchView === 'function') switchView('dashboard');
    else syncV4ModeSwitcher_();
    $('sidebar')?.classList.remove('open');
    loadV4FamilyData_(true);
  };
  $('btn-v4-mobile-family')?.addEventListener('click', openV4FamilyMode_);
  $('btn-v4-sidebar-family')?.addEventListener('click', openV4FamilyMode_);
  document.querySelectorAll('[data-view="dashboard"], [data-jump-view="dashboard"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.v4Mode = 'personal';
      localStorage.setItem('mm_v4_mode', 'personal');
      syncV4ModeSwitcher_();
    });
  });
  $('v4-fam-tx-type-buttons')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-v4-tx-type]');
    if (!btn) return;
    const tp = btn.dataset.v4TxType || 'expense';
    if ($('v4-fam-tx-type')) $('v4-fam-tx-type').value = tp;
    document.querySelectorAll('#v4-fam-tx-type-buttons [data-v4-tx-type]').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    const isTrf = tp === 'transfer';
    $('v4-fam-tx-target-wallet-wrap')?.classList.toggle('hidden', !isTrf);
    if ($('v4-fam-tx-wallet-label')) $('v4-fam-tx-wallet-label').textContent = isTrf ? 'Dompet Asal' : 'Dompet';
  });

  $('btn-v4-fam-add-bill')?.addEventListener('click', () => $('v4-fam-bill-form-wrap')?.classList.toggle('hidden'));
  $('btn-v4-fam-bill-cancel')?.addEventListener('click', () => $('v4-fam-bill-form-wrap')?.classList.add('hidden'));
  $('btn-v4-fam-bill-save')?.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    const title = ($('v4-fam-bill-title')?.value || '').trim();
    const amount = parseRupiah($('v4-fam-bill-amount')?.value || 0);
    const due_day = Number($('v4-fam-bill-due')?.value || 10);
    if (!title || amount <= 0) return showToast('Nama tagihan dan nominal wajib diisi.', 'error');
    if (isBeta400Active() && !isDemoPreview()) {
      const prevBills = (state.familyData?.bills || []).slice();
      const billId = makeV4ClientId_('fbl');
      state.familyData = state.familyData || { group: state.familyGroup, wallets: [], transactions: [], bills: [] };
      state.familyData.bills.push({ id: billId, family_id: state.familyGroup?.id || '', title, amount, due_day, last_paid_month: '', created_at: new Date().toISOString() });
      $('v4-fam-bill-form-wrap')?.classList.add('hidden');
      if ($('v4-fam-bill-title')) $('v4-fam-bill-title').value = '';
      if ($('v4-fam-bill-amount')) $('v4-fam-bill-amount').value = '';
      renderV4FamilyWorkspace_();
      persistV4Snapshot_();
      showToast('Tagihan keluarga ditambahkan.', 'success');
      enqueueV4Sync_(async () => {
        const res = await apiCall('upsertFamilyBill', { id: billId, title, amount, due_day, _isNew: true });
        if (res?.bill) {
          const bi = (state.familyData?.bills || []).findIndex((x) => x.id === billId);
          if (bi !== -1) state.familyData.bills[bi] = res.bill;
          persistV4Snapshot_();
        }
      }, () => { state.familyData.bills = prevBills; }, { onRollbackRender: renderV4FamilyWorkspace_ });
      return;
    }
    await withSubmitLock(btn, 'Menyimpan...', async () => {
      try {
        if (isDemoPreview()) {
          state.familyData.bills.push({ id: 'fb_' + Date.now(), title, amount, due_day, last_paid_month: '' });
        } else {
          await apiCall('upsertFamilyBill', { title, amount, due_day });
          await loadV4FamilyData_(true);
        }
        $('v4-fam-bill-form-wrap')?.classList.add('hidden');
        if ($('v4-fam-bill-title')) $('v4-fam-bill-title').value = '';
        if ($('v4-fam-bill-amount')) $('v4-fam-bill-amount').value = '';
        renderV4FamilyWorkspace_();
        showToast('Tagihan keluarga ditambahkan.', 'success');
      } catch (err) { showToast(err?.message || 'Gagal menambah tagihan.', 'error'); }
    });
  });

  $('btn-v4-fam-add-wallet')?.addEventListener('click', () => $('v4-fam-wallet-form-wrap')?.classList.toggle('hidden'));
  $('btn-v4-fam-wallet-cancel')?.addEventListener('click', () => $('v4-fam-wallet-form-wrap')?.classList.add('hidden'));
  $('btn-v4-fam-wallet-save')?.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    const name = ($('v4-fam-wallet-name')?.value || '').trim();
    const initial_balance = parseRupiah($('v4-fam-wallet-bal')?.value || 0);
    if (!name) return showToast('Nama dompet bersama wajib diisi.', 'error');
    if (isBeta400Active() && !isDemoPreview()) {
      const prevWallets = (state.familyData?.wallets || []).slice();
      const wId = makeV4ClientId_('fwl');
      state.familyData = state.familyData || { group: state.familyGroup, wallets: [], transactions: [], bills: [] };
      state.familyData.wallets.push({ id: wId, family_id: state.familyGroup?.id || '', name, initial_balance, created_by_user_id: state.user?.id || '', created_by_name: state.user?.name || 'Host', created_at: new Date().toISOString() });
      $('v4-fam-wallet-form-wrap')?.classList.add('hidden');
      if ($('v4-fam-wallet-name')) $('v4-fam-wallet-name').value = '';
      renderV4FamilyWorkspace_();
      persistV4Snapshot_();
      showToast('Dompet bersama ditambahkan.', 'success');
      enqueueV4Sync_(async () => {
        const res = await apiCall('upsertFamilyWallet', { id: wId, name, initial_balance, _isNew: true });
        if (res?.wallet) {
          const wi = (state.familyData?.wallets || []).findIndex((x) => x.id === wId);
          if (wi !== -1) state.familyData.wallets[wi] = res.wallet;
          persistV4Snapshot_();
        }
      }, () => { state.familyData.wallets = prevWallets; }, { onRollbackRender: renderV4FamilyWorkspace_ });
      return;
    }
    await withSubmitLock(btn, 'Menyimpan...', async () => {
      try {
        if (isDemoPreview()) {
          state.familyData.wallets.push({ id: 'fw_' + Date.now(), name, initial_balance, created_by_name: state.user?.name || 'Host' });
        } else {
          await apiCall('upsertFamilyWallet', { name, initial_balance });
          await loadV4FamilyData_(true);
        }
        $('v4-fam-wallet-form-wrap')?.classList.add('hidden');
        if ($('v4-fam-wallet-name')) $('v4-fam-wallet-name').value = '';
        renderV4FamilyWorkspace_();
        showToast('Dompet bersama ditambahkan.', 'success');
      } catch (err) { showToast(err?.message || 'Gagal menambah dompet.', 'error'); }
    });
  });

  const syncV4FamTxDateTime_ = () => {
    const dEl = $('v4-fam-tx-date');
    const dLbl = $('v4-fam-tx-date-label');
    const tEl = $('v4-fam-tx-time');
    const tLbl = $('v4-fam-tx-time-label');
    if (dEl && !dEl.value) dEl.value = toLocalDateKey(new Date());
    if (dEl && dLbl) dLbl.textContent = typeof formatDate === 'function' ? formatDate(dEl.value) : dEl.value;
    if (tEl && !tEl.value) tEl.value = toLocalTimeKey(new Date()) || '00:00';
    if (tEl && tLbl) tLbl.textContent = tEl.value || '00:00';
  };
  const stepV4FamTxDate_ = (delta) => {
    const dEl = $('v4-fam-tx-date');
    if (!dEl) return;
    const base = dEl.value || toLocalDateKey(new Date());
    const dt = new Date(base + 'T00:00:00');
    dt.setDate(dt.getDate() + delta);
    dEl.value = toLocalDateKey(dt);
    syncV4FamTxDateTime_();
  };
  $('btn-v4-fam-tx-date-prev')?.addEventListener('click', () => stepV4FamTxDate_(-1));
  $('btn-v4-fam-tx-date-next')?.addEventListener('click', () => stepV4FamTxDate_(1));
  $('v4-fam-tx-date')?.addEventListener('change', syncV4FamTxDateTime_);
  $('v4-fam-tx-time')?.addEventListener('change', syncV4FamTxDateTime_);
  $('v4-fam-tx-time')?.addEventListener('input', syncV4FamTxDateTime_);
  $('btn-v4-fam-add-tx')?.addEventListener('click', () => {
    $('v4-fam-tx-form-wrap')?.classList.toggle('hidden');
    if ($('v4-fam-tx-date')) $('v4-fam-tx-date').value = toLocalDateKey(new Date());
    if ($('v4-fam-tx-time')) $('v4-fam-tx-time').value = toLocalTimeKey(new Date()) || '00:00';
    syncV4FamTxDateTime_();
  });
  $('btn-v4-fam-tx-cancel')?.addEventListener('click', () => $('v4-fam-tx-form-wrap')?.classList.add('hidden'));
  $('btn-v4-fam-tx-save')?.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    const type = $('v4-fam-tx-type')?.value || 'expense';
    const wallet_id = $('v4-fam-tx-wallet')?.value || '';
    const target_wallet_id = type === 'transfer' ? ($('v4-fam-tx-target-wallet')?.value || '') : '';
    const category = $('v4-fam-tx-category')?.value || 'Lainnya';
    const title = ($('v4-fam-tx-title')?.value || '').trim();
    const amount = parseRupiah($('v4-fam-tx-amount')?.value || 0);
    const txDate = $('v4-fam-tx-date')?.value || toLocalDateKey(new Date());
    const txTime = $('v4-fam-tx-time')?.value || toLocalTimeKey(new Date()) || '00:00';
    const txDateTime = `${txDate}T${txTime}:00`;
    if (!title || amount <= 0) return showToast('Keterangan dan nominal wajib diisi.', 'error');
    if (type === 'transfer' && (!wallet_id || !target_wallet_id || wallet_id === target_wallet_id)) {
      return showToast('Pilih dompet asal dan dompet tujuan yang berbeda.', 'error');
    }
    if (isBeta400Active() && !isDemoPreview()) {
      const prevTxs = (state.familyData?.transactions || []).slice();
      const txId = makeV4ClientId_('ftx');
      state.familyData = state.familyData || { group: state.familyGroup, wallets: [], transactions: [], bills: [] };
      state.familyData.transactions.unshift({ id: txId, family_id: state.familyGroup?.id || '', type, wallet_id, target_wallet_id, category, title, amount, date: txDateTime, paid_by_user_id: state.user?.id || '', paid_by_name: state.user?.name || 'Anggota', created_at: new Date().toISOString() });
      $('v4-fam-tx-form-wrap')?.classList.add('hidden');
      if ($('v4-fam-tx-title')) $('v4-fam-tx-title').value = '';
      if ($('v4-fam-tx-amount')) $('v4-fam-tx-amount').value = '';
      renderV4FamilyWorkspace_();
      persistV4Snapshot_();
      showToast('Transaksi keluarga dicatat.', 'success');
      enqueueV4Sync_(async () => {
        const res = await apiCall('upsertFamilyTx', { id: txId, type, wallet_id, target_wallet_id, category, title, amount, date: txDate, time: txTime, _isNew: true });
        if (res?.transaction) {
          const ti = (state.familyData?.transactions || []).findIndex((x) => x.id === txId);
          if (ti !== -1) state.familyData.transactions[ti] = res.transaction;
          persistV4Snapshot_();
        }
      }, () => { state.familyData.transactions = prevTxs; }, { onRollbackRender: renderV4FamilyWorkspace_ });
      return;
    }
    await withSubmitLock(btn, 'Menyimpan...', async () => {
      try {
        if (isDemoPreview()) {
          state.familyData.transactions.unshift({ id: 'ft_' + Date.now(), type, wallet_id, target_wallet_id, category, title, amount, date: txDateTime, paid_by_name: state.user?.name || 'Host' });
        } else {
          await apiCall('upsertFamilyTx', { type, wallet_id, target_wallet_id, category, title, amount, date: txDate, time: txTime });
          await loadV4FamilyData_(true);
        }
        $('v4-fam-tx-form-wrap')?.classList.add('hidden');
        if ($('v4-fam-tx-title')) $('v4-fam-tx-title').value = '';
        if ($('v4-fam-tx-amount')) $('v4-fam-tx-amount').value = '';
        renderV4FamilyWorkspace_();
        showToast('Transaksi keluarga dicatat.', 'success');
      } catch (err) { showToast(err?.message || 'Gagal mencatat transaksi.', 'error'); }
    });
  });

  const walletsListEl = $('v4-fam-wallets-list');
  if (walletsListEl && !walletsListEl.dataset.dragInit) {
    walletsListEl.dataset.dragInit = '1';
    let holdTimer = 0, dragCard = null, targetCard = null, startX = 0, startY = 0;
    const clearDrag = () => {
      clearTimeout(holdTimer); holdTimer = 0;
      if (dragCard) {
        dragCard.classList.remove('is-dragging');
        dragCard.style.transform = '';
      }
      if (targetCard) targetCard.classList.remove('is-drag-over');
      walletsListEl.style.touchAction = '';
      dragCard = null; targetCard = null;
    };
    walletsListEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('[data-v4-del-wallet]')) return;
      const card = e.target.closest('.v4-fam-wallet-card[data-wallet-id]');
      if (!card) return;
      startX = e.clientX; startY = e.clientY;
      holdTimer = setTimeout(() => {
        dragCard = card;
        card.classList.add('is-dragging');
        walletsListEl.style.touchAction = 'none';
        try { navigator.vibrate?.(15); } catch {}
      }, 280);
    }, { passive: true });
    walletsListEl.addEventListener('touchmove', (e) => {
      if (dragCard && e.cancelable) e.preventDefault();
    }, { passive: false });
    walletsListEl.addEventListener('pointermove', (e) => {
      if (!dragCard) {
        if (holdTimer && (Math.abs(e.clientX - startX) > 10 || Math.abs(e.clientY - startY) > 10)) {
          clearTimeout(holdTimer); holdTimer = 0;
        }
        return;
      }
      const dy = e.clientY - startY;
      dragCard.style.transform = `translate3d(0, ${Math.round(dy)}px, 0) scale(1.02)`;
      dragCard.style.pointerEvents = 'none';
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.v4-fam-wallet-card[data-wallet-id]');
      dragCard.style.pointerEvents = '';
      if (targetCard && targetCard !== el) targetCard.classList.remove('is-drag-over');
      targetCard = (el && el !== dragCard) ? el : null;
      if (targetCard) targetCard.classList.add('is-drag-over');
    }, { passive: true });
    const endDrag = () => {
      if (!dragCard) { clearDrag(); return; }
      const fromId = dragCard.dataset.walletId;
      const toId = targetCard?.dataset?.walletId;
      clearDrag();
      if (!fromId || !toId || fromId === toId) return;
      const list = (state.familyData?.wallets || []).slice().sort((a, b) => (Number(a.sort_order ?? 9999) - Number(b.sort_order ?? 9999)));
      const fromIdx = list.findIndex((x) => x.id === fromId);
      const toIdx = list.findIndex((x) => x.id === toId);
      if (fromIdx < 0 || toIdx < 0) return;
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      list.forEach((w, i) => { w.sort_order = i; });
      state.familyData.wallets = list;
      renderV4FamilyWorkspace_();
      if (!isDemoPreview()) apiCall('reorderFamilyWallets', { order: list.map((w) => w.id) }).catch(() => {});
    };
    walletsListEl.addEventListener('pointerup', endDrag, { passive: true });
    walletsListEl.addEventListener('pointercancel', clearDrag, { passive: true });
  }

  $('v4-family-workspace')?.addEventListener('click', async (e) => {
    const payBillBtn = e.target.closest('[data-v4-pay-bill]');
    if (payBillBtn) {
      const billId = payBillBtn.dataset.v4PayBill;
      const wallets = state.familyData?.wallets || [];
      if (!wallets.length) return showToast('Buat dompet bersama terlebih dahulu.', 'error');
      const picker = document.querySelector(`[data-v4-bill-picker="${billId}"]`);
      if (!picker) return;
      picker.innerHTML = `
        <div style="display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap">
          <select class="v4-fam-pay-wallet-sel" style="flex:1;min-width:140px">${wallets.map((w) => `<option value="${escapeHtml(w.id)}">${escapeHtml(w.name)}</option>`).join('')}</select>
          <button type="button" class="btn btn-sm btn-primary" data-v4-confirm-pay-bill="${escapeHtml(billId)}">Bayar</button>
          <button type="button" class="btn btn-sm btn-outline" data-v4-cancel-pay-bill="${escapeHtml(billId)}">Batal</button>
        </div>
      `;
      picker.classList.remove('hidden');
      return;
    }

    const cancelPayBtn = e.target.closest('[data-v4-cancel-pay-bill]');
    if (cancelPayBtn) {
      document.querySelector(`[data-v4-bill-picker="${cancelPayBtn.dataset.v4CancelPayBill}"]`)?.classList.add('hidden');
      return;
    }

    const confirmPayBtn = e.target.closest('[data-v4-confirm-pay-bill]');
    if (confirmPayBtn) {
      const billId = confirmPayBtn.dataset.v4ConfirmPayBill;
      const picker = document.querySelector(`[data-v4-bill-picker="${billId}"]`);
      const walletId = picker?.querySelector('.v4-fam-pay-wallet-sel')?.value || '';
      if (!walletId) return showToast('Pilih dompet terlebih dahulu.', 'error');
      const curMonth = new Date().toISOString().slice(0, 7);
      if (isBeta400Active() && !isDemoPreview()) {
        const prevBills = (state.familyData?.bills || []).map((x) => ({ ...x }));
        const prevTxs = (state.familyData?.transactions || []).slice();
        const b = state.familyData?.bills?.find((x) => x.id === billId);
        if (b) {
          b.last_paid_month = curMonth;
          b.last_paid_by_name = state.user?.name || 'Anggota';
          state.familyData.transactions.unshift({ id: makeV4ClientId_('ftx'), type: 'expense', wallet_id: walletId, category: b.category || 'Tagihan & Utilitas', title: 'Bayar ' + b.title, amount: b.amount, date: toLocalDateKey(new Date()), paid_by_name: state.user?.name || 'Anggota', created_at: new Date().toISOString() });
        }
        renderV4FamilyWorkspace_();
        persistV4Snapshot_();
        showToast('Tagihan ditandai Terbayar & notifikasi dikirim.', 'success');
        enqueueV4Sync_(async () => {
          const res = await apiCall('payFamilyBill', { bill_id: billId, month: curMonth, wallet_id: walletId });
          if (res?.bill) {
            const bi = state.familyData.bills.findIndex((x) => x.id === billId);
            if (bi !== -1) state.familyData.bills[bi] = res.bill;
          }
          if (res?.transaction && state.familyData.transactions[0]?.title === ('Bayar ' + (b?.title || ''))) {
            state.familyData.transactions[0] = res.transaction;
          }
          persistV4Snapshot_();
        }, () => {
          state.familyData.bills = prevBills;
          state.familyData.transactions = prevTxs;
        }, { onRollbackRender: renderV4FamilyWorkspace_ });
        return;
      }
      await withSubmitLock(confirmPayBtn, 'Membayar...', async () => {
        try {
          if (isDemoPreview()) {
            const b = state.familyData.bills.find((x) => x.id === billId);
            if (b) {
              b.last_paid_month = curMonth;
              b.last_paid_by_name = state.user?.name || 'Host';
              state.familyData.transactions.unshift({ id: 'ft_' + Date.now(), type: 'expense', wallet_id: walletId, title: 'Bayar ' + b.title, amount: b.amount, date: toLocalDateKey(new Date()), paid_by_name: state.user?.name || 'Host' });
            }
          } else {
            await apiCall('payFamilyBill', { bill_id: billId, month: curMonth, wallet_id: walletId });
            await loadV4FamilyData_(true);
          }
          renderV4FamilyWorkspace_();
          showToast('Tagihan ditandai Terbayar & notifikasi dikirim.', 'success');
        } catch (err) { showToast(err?.message || 'Gagal membayar tagihan.', 'error'); }
      });
      return;
    }

    const moveWalletBtn = e.target.closest('[data-v4-move-wallet]');
    if (moveWalletBtn) {
      const id = moveWalletBtn.dataset.v4MoveWallet;
      const dir = Number(moveWalletBtn.dataset.dir || 0);
      const list = (state.familyData?.wallets || []).slice().sort((a, b) => (Number(a.sort_order ?? 9999) - Number(b.sort_order ?? 9999)));
      const idx = list.findIndex((x) => x.id === id);
      const nextIdx = idx + dir;
      if (idx < 0 || nextIdx < 0 || nextIdx >= list.length) return;
      const [moved] = list.splice(idx, 1);
      list.splice(nextIdx, 0, moved);
      list.forEach((w, i) => { w.sort_order = i; });
      state.familyData.wallets = list;
      renderV4FamilyWorkspace_();
      if (!isDemoPreview()) apiCall('reorderFamilyWallets', { order: list.map((w) => w.id) }).catch(() => {});
      return;
    }

    const delWalletBtn = e.target.closest('[data-v4-del-wallet]');
    if (delWalletBtn) {
      const id = delWalletBtn.dataset.v4DelWallet;
      const w = (state.familyData?.wallets || []).find((x) => x.id === id);
      let bal = Number(w?.initial_balance || 0);
      (state.familyData?.transactions || []).forEach((t) => {
        const amt = Number(t.amount || 0);
        if (t.type === 'income' && t.wallet_id === id) bal += amt;
        else if (t.type === 'expense' && t.wallet_id === id) bal -= amt;
        else if (t.type === 'transfer') {
          if (t.wallet_id === id) bal -= amt;
          if (t.target_wallet_id === id) bal += amt;
        }
      });
      if (bal > 0) return showToast('Dompet tidak dapat dihapus karena masih memiliki saldo.', 'error');
      if (!(await confirmAction('Hapus Dompet Bersama?', 'Dompet bersama ini akan dihapus permanen.'))) return;
      if (isBeta400Active() && !isDemoPreview()) {
        const prevWallets = (state.familyData?.wallets || []).slice();
        state.familyData.wallets = prevWallets.filter((x) => x.id !== id);
        renderV4FamilyWorkspace_();
        persistV4Snapshot_();
        showToast('Dompet bersama dihapus.', 'success');
        enqueueV4Sync_(() => apiCall('deleteFamilyWallet', { id }), () => { state.familyData.wallets = prevWallets; }, { onRollbackRender: renderV4FamilyWorkspace_ });
        return;
      }
      await withSubmitLock(delWalletBtn, 'Menghapus...', async () => {
        try {
          if (isDemoPreview()) {
            state.familyData.wallets = state.familyData.wallets.filter((x) => x.id !== id);
          } else {
            await apiCall('deleteFamilyWallet', { id });
            await loadV4FamilyData_(true);
          }
          renderV4FamilyWorkspace_();
          showToast('Dompet bersama dihapus.', 'success');
        } catch (err) { showToast(err?.message || 'Gagal menghapus dompet.', 'error'); }
      });
      return;
    }

    const delBillBtn = e.target.closest('[data-v4-del-bill]');
    if (delBillBtn) {
      const id = delBillBtn.dataset.v4DelBill;
      if (!(await confirmAction('Hapus Tagihan Keluarga?', 'Tagihan rutin keluarga ini akan dihapus.'))) return;
      if (isBeta400Active() && !isDemoPreview()) {
        const prevBills = (state.familyData?.bills || []).slice();
        state.familyData.bills = prevBills.filter((x) => x.id !== id);
        renderV4FamilyWorkspace_();
        persistV4Snapshot_();
        showToast('Tagihan keluarga dihapus.', 'success');
        enqueueV4Sync_(() => apiCall('deleteFamilyBill', { id }), () => { state.familyData.bills = prevBills; }, { onRollbackRender: renderV4FamilyWorkspace_ });
        return;
      }
      await withSubmitLock(delBillBtn, 'Menghapus...', async () => {
        try {
          if (isDemoPreview()) {
            state.familyData.bills = state.familyData.bills.filter((x) => x.id !== id);
          } else {
            await apiCall('deleteFamilyBill', { id });
            await loadV4FamilyData_(true);
          }
          renderV4FamilyWorkspace_();
          showToast('Tagihan keluarga dihapus.', 'success');
        } catch (err) { showToast(err?.message || 'Gagal menghapus tagihan.', 'error'); }
      });
      return;
    }

    const delTxBtn = e.target.closest('[data-v4-del-tx]');
    if (delTxBtn) {
      const id = delTxBtn.dataset.v4DelTx;
      if (!(await confirmAction('Hapus Transaksi Keluarga?', 'Catatan transaksi keluarga ini akan dihapus.'))) return;
      if (isBeta400Active() && !isDemoPreview()) {
        const prevTxs = (state.familyData?.transactions || []).slice();
        state.familyData.transactions = prevTxs.filter((x) => x.id !== id);
        renderV4FamilyWorkspace_();
        persistV4Snapshot_();
        showToast('Transaksi keluarga dihapus.', 'success');
        enqueueV4Sync_(() => apiCall('deleteFamilyTx', { id }), () => { state.familyData.transactions = prevTxs; }, { onRollbackRender: renderV4FamilyWorkspace_ });
        return;
      }
      await withSubmitLock(delTxBtn, 'Menghapus...', async () => {
        try {
          if (isDemoPreview()) {
            state.familyData.transactions = state.familyData.transactions.filter((x) => x.id !== id);
          } else {
            await apiCall('deleteFamilyTx', { id });
            await loadV4FamilyData_(true);
          }
          renderV4FamilyWorkspace_();
          showToast('Transaksi keluarga dihapus.', 'success');
        } catch (err) { showToast(err?.message || 'Gagal menghapus transaksi.', 'error'); }
      });
    }
  });
  syncV4ModeSwitcher_();
  if (typeof isBeta400Active === 'function' && isBeta400Active() && state.v4Mode === 'family' && state.token && !isDemoPreview() && navigator.onLine) {
    loadV4FamilyData_(true);
  }
}

(function init() {
  lockInspectAndContextMenu();
  lockMobileZoom();
  const savedTheme = localStorage.getItem(THEME_KEY) ||
    (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const savedUiStyle = localStorage.getItem(UI_STYLE_KEY) || 'neumorphism';
  const savedFontSize = isBeta300Active() ? 'small' : (localStorage.getItem('mm_font_size') || 'large');
  applyTheme(savedTheme);
  document.querySelectorAll('select option[value="gtavi"]').forEach((opt) => {
    const v101On = isV101Active();
    opt.hidden = !v101On;
    opt.disabled = !v101On;
  });
  document.querySelectorAll('select option[value="aurora"]').forEach((opt) => {
    const v2On = isBeta200Active();
    opt.hidden = !v2On;
    opt.disabled = !v2On;
  });
  applyUiStyle(savedUiStyle);
  applyFontSize(savedFontSize);
  bindRupiahInputs();
  initAllSearchSelects();
  applyDynamicMasters();
  bindEvents();
  bindReportsAndMoreEvents();
  bindTourEvents();

function bindV3Events_() {
  $('v3-chart-switcher')?.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-v3-dash-chart]');
    if (!btn) return;
    const mode = btn.dataset.v3DashChart === 'category' ? 'category' : 'cashflow';
    const grid = $('v3-dash-chart-grid');
    if (grid) grid.setAttribute('data-v3-chart-mode', mode);
    $('v3-chart-switcher')?.querySelectorAll('[data-v3-dash-chart]').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    if (mode === 'cashflow' && typeof renderCashflowChart === 'function') {
      renderCashflowChart();
    }
  });

  if (typeof window !== 'undefined' && !window._v3ChartResizeBound) {
    window._v3ChartResizeBound = true;
    let resizeT = null;
    window.addEventListener('resize', () => {
      if (typeof isBeta300Active !== 'function' || !isBeta300Active()) return;
      clearTimeout(resizeT);
      resizeT = setTimeout(() => {
        if (state.currentView === 'dashboard' && typeof renderCashflowChart === 'function') {
          renderCashflowChart();
        }
      }, 150);
    });
  }

  $('v3-tx-type-buttons')?.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-v3-tx-type]');
    if (!btn) return;
    const sel = $('tx-type');
    if (!sel) return;
    sel.value = btn.dataset.v3TxType || 'expense';
    syncSearchSelect(sel);
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    syncV3TxTypeButtons_();
  });

  const openProfileSettings = () => {
    if (typeof switchView === 'function') switchView('settings');
  };
  $('sidebar-user-chip')?.addEventListener('click', openProfileSettings);
  $('v3-hero-avatar')?.addEventListener('click', openProfileSettings);
  $('sidebar-user-chip')?.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      openProfileSettings();
    }
  });
  $('v3-hero-avatar')?.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      openProfileSettings();
    }
  });

  const renderV3ClownLines_ = (rawText) => {
    const out = $('v3-clown-result');
    if (!out) return;
    const lines = String(rawText || '-')
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((s) => s.trim().replace(/^#{1,6}\s+/, '').replace(/\*\*\*(.+?)\*\*\*/g, '$1').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*/g, ''))
      .filter(Boolean);
    if (!lines.length) {
      out.textContent = '-';
      return;
    }
    out.innerHTML = lines.map((line) => {
      const isBullet = /^[-•]\s+/.test(line);
      const clean = isBullet ? line.replace(/^[-•]\s+/, '') : line;
      return `<div class="ai-line">${isBullet ? '<span>•</span>' : ''}<span>${escapeHtml(clean)}</span></div>`;
    }).join('');
  };

  try {
    const cachedClown = JSON.parse(localStorage.getItem('mm_v3_clown_cache') || 'null');
    if (cachedClown && cachedClown.reply && cachedClown.month === (state.selectedMonth || '').slice(0, 7)) {
      renderV3ClownLines_(cachedClown.reply);
      $('v3-clown-card')?.classList.remove('hidden');
      $('btn-v3-clown-clear')?.classList.remove('hidden');
      if ($('v3-clown-status-tag') && cachedClown.timeLabel) {
        $('v3-clown-status-tag').textContent = `Analisa terakhir • ${cachedClown.timeLabel}`;
      }
    }
  } catch {}

  $('btn-v3-clown-clear')?.addEventListener('click', () => {
    try { localStorage.removeItem('mm_v3_clown_cache'); } catch {}
    $('v3-clown-card')?.classList.add('hidden');
    $('btn-v3-clown-clear')?.classList.add('hidden');
    if ($('v3-clown-result')) $('v3-clown-result').textContent = '';
    if ($('v3-clown-status-tag')) $('v3-clown-status-tag').textContent = 'Audit jujur & pedas oleh AI';
  });

  $('btn-v3-clown-analyze')?.addEventListener('click', async () => {
    if (getTierRank() < 3 && !isDemoPreview()) {
      showToast('Fitur Analisa AI Clown tersedia khusus Paket Extra.', 'info');
      return;
    }
    const btn = $('btn-v3-clown-analyze');
    const cardEl = $('v3-clown-card');
    const clearBtn = $('btn-v3-clown-clear');
    const animEl = $('v3-clown-anim');
    const resEl = $('v3-clown-result');
    const tagEl = $('v3-clown-status-tag');
    if (cardEl) cardEl.classList.remove('hidden');
    if (clearBtn) clearBtn.classList.add('hidden');
    if (animEl) animEl.classList.remove('hidden');
    if (resEl) resEl.classList.add('hidden');
    let hasAnalysis = false;
    try {
      const prev = JSON.parse(localStorage.getItem('mm_v3_clown_cache') || 'null');
      hasAnalysis = Boolean(prev && prev.reply && prev.month === (state.selectedMonth || '').slice(0, 7));
    } catch {}
    await withSubmitLock(btn, 'Menganalisa...', async () => {
      try {
        const res = await apiCall('aiAssist', {
          provider: getAiProvider(),
          persona: 'clown',
          mode: 'finance_chat',
          lang: typeof getEffectiveLang === 'function' ? getEffectiveLang() : 'id',
          question: 'Analisa menyeluruh kondisi keuangan saya bulan ini berdasarkan pemasukan, pengeluaran, saving rate, dana darurat, dan kategori terboros. Berikan 3-5 poin ringkas yang jujur dan actionable.',
          context: buildAiFinanceContext(),
        });
        const replyText = String(res?.reply || '-');
        const curMonthKey = (state.selectedMonth || '').slice(0, 7) || new Date().toISOString().slice(0, 7);
        const timeLbl = toLocalTimeKey(new Date()) || 'Baru saja';
        try {
          localStorage.setItem('mm_v3_clown_cache', JSON.stringify({ month: curMonthKey, reply: replyText, timeLabel: timeLbl }));
        } catch {}
        renderV3ClownLines_(replyText);
        if (tagEl) tagEl.textContent = `Analisa terbaru • ${timeLbl}`;
        hasAnalysis = true;
      } catch (err) {
        showToast(err?.message || 'Gagal menjalankan analisa Clown.', 'error');
      } finally {
        if (animEl) animEl.classList.add('hidden');
        if (hasAnalysis) {
          if (resEl) resEl.classList.remove('hidden');
          if (clearBtn) clearBtn.classList.remove('hidden');
        } else if (cardEl) {
          cardEl.classList.add('hidden');
        }
      }
    });
  });

  $('btn-v3-tile-savings')?.addEventListener('click', () => {
    if (typeof switchView === 'function') switchView('budgets');
    document.querySelector('[data-budget-tab="goals"]')?.click();
  });

  $('btn-v3-tile-plans')?.addEventListener('click', () => {
    if (typeof switchView === 'function') switchView('budgets');
    document.querySelector('[data-budget-tab="limit"]')?.click();
  });

  const colorInput = $('set-v3-accent-color');
  const syncV3ColorSwatches = (hex) => {
    const norm = String(hex || '#1e3a8a').toLowerCase();
    if (colorInput) colorInput.value = norm;
    document.querySelectorAll('#v3-color-presets [data-v3-color]').forEach((sw) => {
      sw.classList.toggle('active', String(sw.dataset.v3Color || '').toLowerCase() === norm);
    });
  };
  const defaultAccent = (typeof isBeta600Active === 'function' && isBeta600Active()) ? '#ea580c' : '#1e3a8a';
  syncV3ColorSwatches(localStorage.getItem('mm_v3_accent_color') || defaultAccent);
  if (typeof applyV3AccentColor === 'function') applyV3AccentColor();
  document.querySelectorAll('#v3-color-presets [data-v3-color]').forEach((sw) => {
    sw.addEventListener('click', () => {
      const hex = sw.dataset.v3Color || '#1e3a8a';
      localStorage.setItem('mm_v3_accent_color', hex);
      syncV3ColorSwatches(hex);
      if (typeof applyV3AccentColor === 'function') applyV3AccentColor(hex);
    });
  });
  colorInput?.addEventListener('input', (ev) => {
    const hex = ev.target.value || '#1e3a8a';
    localStorage.setItem('mm_v3_accent_color', hex);
    syncV3ColorSwatches(hex);
    if (typeof applyV3AccentColor === 'function') applyV3AccentColor(hex);
  });

  $('btn-v3-clown-chat')?.addEventListener('click', () => {
    $('btn-open-ai-modal')?.click();
  });

  const todayStr = toLocalDateKey(new Date());
  if ($('v3-tx-date-filter') && !$('v3-tx-date-filter').value) {
    $('v3-tx-date-filter').value = todayStr;
    $('v3-tx-date-filter').dataset.v3Inited = '1';
  }
  if ($('v3-doc-date-filter') && !$('v3-doc-date-filter').value) {
    $('v3-doc-date-filter').value = todayStr;
    $('v3-doc-date-filter').dataset.v3Inited = '1';
  }
  syncV3DateLabels_();

  $('v3-tx-date-filter')?.addEventListener('change', (ev) => {
    state.selectedDate = ev.target.value || '';
    syncV3DateLabels_();
    if (typeof renderTransactions === 'function') renderTransactions();
  });

  $('v3-doc-date-filter')?.addEventListener('change', (ev) => {
    state.selectedDate = ev.target.value || '';
    syncV3DateLabels_();
    if (typeof renderDocuments === 'function') renderDocuments();
  });

  const stepV3Date_ = (inpId, deltaDays, onRender) => {
    const inp = $(inpId);
    if (!inp) return;
    const baseStr = inp.value || toLocalDateKey(new Date());
    const [yy, mm, dd] = baseStr.split('-').map((n) => parseInt(n, 10));
    const dt = (yy && mm && dd) ? new Date(yy, mm - 1, dd) : new Date();
    dt.setDate(dt.getDate() + deltaDays);
    const nextStr = toLocalDateKey(dt);
    inp.value = nextStr;
    state.selectedDate = nextStr;
    syncV3DateLabels_();
    if (typeof onRender === 'function') onRender();
  };

  $('btn-v3-tx-date-prev')?.addEventListener('click', () => stepV3Date_('v3-tx-date-filter', -1, renderTransactions));
  $('btn-v3-tx-date-next')?.addEventListener('click', () => stepV3Date_('v3-tx-date-filter', 1, renderTransactions));
  $('btn-v3-doc-date-prev')?.addEventListener('click', () => stepV3Date_('v3-doc-date-filter', -1, renderDocuments));
  $('btn-v3-doc-date-next')?.addEventListener('click', () => stepV3Date_('v3-doc-date-filter', 1, renderDocuments));

  const stepTxModalDate_ = (deltaDays) => {
    const inp = $('tx-date');
    if (!inp) return;
    const baseStr = inp.value || toLocalDateKey(new Date());
    const [yy, mm, dd] = baseStr.split('-').map((n) => parseInt(n, 10));
    const dt = (yy && mm && dd) ? new Date(yy, mm - 1, dd) : new Date();
    dt.setDate(dt.getDate() + deltaDays);
    inp.value = toLocalDateKey(dt);
    syncV3TxModalDateLabel_();
  };
  $('btn-tx-date-prev')?.addEventListener('click', () => stepTxModalDate_(-1));
  $('btn-tx-date-next')?.addEventListener('click', () => stepTxModalDate_(1));
  $('tx-date')?.addEventListener('change', () => syncV3TxModalDateLabel_());
  $('tx-time')?.addEventListener('change', () => syncV3TxModalTimeLabel_());
  $('tx-time')?.addEventListener('input', () => syncV3TxModalTimeLabel_());

  $('btn-v3-tx-date-clear')?.addEventListener('click', () => {
    const inp = $('v3-tx-date-filter');
    if (inp) inp.value = '';
    state.selectedDate = '';
    syncV3DateLabels_();
    if (typeof renderTransactions === 'function') renderTransactions();
  });

  $('btn-v3-doc-date-clear')?.addEventListener('click', () => {
    const inp = $('v3-doc-date-filter');
    if (inp) inp.value = '';
    state.selectedDate = '';
    syncV3DateLabels_();
    if (typeof renderDocuments === 'function') renderDocuments();
  });

  const handleSilentRefresh = async (btn) => {
    if (!btn) return;
    btn.disabled = true;
    try {
      await loadAllData(false, true);
      showToast('Data diperbarui.', 'success');
    } catch (err) {
      showToast(err?.message || 'Gagal memuat ulang data.', 'error');
    } finally {
      btn.disabled = false;
    }
  };
  $('btn-v3-tx-refresh')?.addEventListener('click', (e) => handleSilentRefresh(e.currentTarget));
  $('btn-v3-doc-refresh')?.addEventListener('click', (e) => handleSilentRefresh(e.currentTarget));
}

  bindBiometricAndOfflineEvents();
  bindV3Events_();
  $('talangan-search')?.addEventListener('input', () => renderTalanganHistoryTable());
  initPwaInstallPrompt();
  bindAdminEvents();
  initReferralCapture();
  $('btn-copy-ref-code')?.addEventListener('click', async () => {
    const code = $('set-ref-code')?.textContent?.trim() || '';
    if (!code || code === '-') return;
    try {
      await navigator.clipboard.writeText(code);
      showToast(`Kode referral ${code} disalin.`, 'success');
    } catch {
      showToast(`Kode referral: ${code}`, 'info');
    }
  });
  $('btn-copy-ref-link')?.addEventListener('click', async () => {
    const code = $('set-ref-code')?.textContent?.trim() || '';
    if (!code || code === '-') return;
    const url = `https://e-management.my.id/?ref=${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Link referral disalin! Bagikan ke teman Anda.', 'success');
    } catch {
      showToast(url, 'info');
    }
  });
  updateModeIndicators();
  initBeta400FamilyFeatures_();
  const mStartSel = $('set-month-start-day');
  if (mStartSel && !mStartSel.dataset.inited) {
    mStartSel.dataset.inited = '1';
    mStartSel.innerHTML = Array.from({ length: 31 }, (_, i) => {
      const d = i + 1;
      return `<option value="${d}">Tanggal ${d}${d === 1 ? ' (Default)' : ''}</option>`;
    }).join('');
    mStartSel.value = String(getMonthStartDay_());
    if (typeof syncSearchSelect === 'function') syncSearchSelect(mStartSel);
    mStartSel.addEventListener('change', async () => {
      const dVal = Math.max(1, Math.min(31, parseInt(mStartSel.value || '1', 10) || 1));
      try {
        localStorage.setItem('mm_month_start_day', String(dVal));
        localStorage.removeItem('mm_v6_ai_sts_v1');
      } catch {}
      if (state.user) {
        state.user = Object.assign({}, state.user, { month_start_day: dVal });
        try { localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(state.user)); } catch {}
      }
      state._mutRev = (state._mutRev || 0) + 1;
      if (typeof renderDashboard === 'function') renderDashboard();
      if (typeof renderReportsView === 'function') renderReportsView();
      if (typeof window.mmRenderV6Beta === 'function') window.mmRenderV6Beta();
      if (isOnlineMode() && state.token) {
        try {
          const res = await apiCall('updateProfile', { month_start_day: dVal });
          if (res?.user) {
            state.user = Object.assign({}, state.user, res.user, { month_start_day: dVal });
            try { localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(state.user)); } catch {}
          }
        } catch {}
      }
      if (typeof swReg !== 'undefined' && swReg && state.token) {
        subscribeWebPush(swReg).catch(() => {});
      }
      showToast(`Siklus awal bulan diatur ke tanggal ${dVal}.`, 'success');
    });
  }
  renderBiometricUi();
  loadPublicPricing();
  initServiceWorkerNotifications();
  if (isAdminRouteActive()) {
    showAdminView();
  } else if (state.token && state.user) {
    maybeShowBiometricLockOnStartup();
    enterApp().then(() => {
      pollNotifications();
      clearStaleAiDailyAnalysis();
      scheduleAiDailyAnalysis();
      setTimeout(() => startAppTour(false), 1100);
    });
  }

  // Floating Another Apps FAB close on outside click
  document.addEventListener('click', (e) => {
    const otherAppsWrap = $('other-apps-fab');
    const otherAppsBtn = $('btn-other-apps-fab');
    const otherAppsMenu = $('other-apps-menu');
    if (!otherAppsWrap || !otherAppsBtn || !otherAppsMenu) return;
    if (!otherAppsMenu.classList.contains('hidden') && !otherAppsWrap.contains(e.target)) {
      otherAppsMenu.classList.add('hidden');
      otherAppsMenu.setAttribute('aria-hidden', 'true');
      otherAppsBtn.setAttribute('aria-expanded', 'false');
    }
  });
})();
