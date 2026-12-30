/* ==========================================================================
   E-Management Money — v6.0.0-beta.1 Module
   Strictly gated behind isBeta600Active() so v1–v5 remain untouched.
   ========================================================================== */
(function () {
  'use strict';

  const V6_STATE = {
    mounted: false,
    active: false,
    manualCategoryLocked: false,
    origSettingsOrder: [],
    origSubsParent: null,
    origSubsNext: null,
    origRecParent: null,
    origRecNext: null,
    origTalLabel: '',
    origBudgetLimitLabel: '',
    origBudgetGoalsLabel: '',
    origFabSvg: '',
    origThemeClickWired: false,
    fabIntercepted: false,
    autoCatWired: false,
    budgetSubsWired: false,
  };

  function el(id) {
    return document.getElementById(id);
  }

  function isV6Active() {
    return typeof isBeta600Active === 'function' && isBeta600Active();
  }

  function esc(val) {
    if (typeof escapeHtml === 'function') return escapeHtml(val);
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtBal(n) {
    if (typeof formatBalanceDisplay === 'function') return formatBalanceDisplay(n);
    if (typeof formatMoney === 'function') return formatMoney(n);
    return `Rp ${Math.round(Number(n || 0)).toLocaleString('id-ID')}`;
  }

  function fmtMoney(n) {
    if (typeof formatMoney === 'function') return formatMoney(n);
    return `Rp ${Math.round(Number(n || 0)).toLocaleString('id-ID')}`;
  }

  function todayStr() {
    if (typeof toLocalDateKey === 'function') return toLocalDateKey(new Date());
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getMonthStartDaySafe() {
    try {
      if (typeof getMonthStartDay_ === 'function') {
        const v = parseInt(getMonthStartDay_(), 10);
        if (v >= 1 && v <= 31) return v;
      }
      const raw = parseInt(localStorage.getItem('mm_month_start_day') || '1', 10);
      return raw >= 1 && raw <= 31 ? raw : 1;
    } catch {
      return 1;
    }
  }

  function getDaysLeftInCycle() {
    const startDay = getMonthStartDaySafe();
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let nextReset = new Date(now.getFullYear(), now.getMonth(), Math.min(startDay, new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()));
    if (nextReset <= today) {
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      const maxD = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate();
      nextReset = new Date(nextMonth.getFullYear(), nextMonth.getMonth(), Math.min(startDay, maxD));
    }
    const diff = Math.round((nextReset - today) / 86400000);
    return Math.max(1, diff);
  }

  function getWalletBalancesSafe() {
    try {
      if (typeof computeWalletBalances === 'function') return computeWalletBalances() || {};
    } catch {}
    return {};
  }

  function isInvestmentWallet(w) {
    if (!w) return false;
    const t = String(w.type || '').toLowerCase();
    const n = String(w.name || '').toLowerCase();
    return t === 'investment' || t === 'investasi' || t === 'rdpu' || /\brdpu\b|reksadana|saham/.test(n);
  }

  function getTotalDebtRemaining() {
    const list = Array.isArray(state?.debts) ? state.debts : [];
    return list.reduce((sum, d) => {
      if (String(d?.status || '') === 'paid') return sum;
      return sum + Math.max(0, Number(d?.remaining_amount || 0));
    }, 0);
  }

  function getMonthlyDebtObligation() {
    const list = Array.isArray(state?.debts) ? state.debts : [];
    return list.reduce((sum, d) => {
      if (String(d?.status || '') === 'paid') return sum;
      const rem = Math.max(0, Number(d?.remaining_amount || 0));
      const inst = Math.max(0, Number(d?.monthly_installment || 0));
      return sum + Math.min(rem, inst);
    }, 0);
  }

  function getUnpaidRecurringTotal() {
    try {
      const list = typeof getRecurringList === 'function'
        ? getRecurringList()
        : JSON.parse(localStorage.getItem('mm_recurring_v1') || '[]');
      if (!Array.isArray(list)) return 0;
      const ym = todayStr().slice(0, 7);
      return list.reduce((sum, r) => {
        if (!r || r.active === false) return sum;
        if (String(r.last_paid_month || r.lastPaidMonth || '') === ym) return sum;
        if (String(r.type || 'expense') === 'income') return sum;
        return sum + Math.max(0, Number(r.amount || 0));
      }, 0);
    } catch {
      return 0;
    }
  }

  function getTotalAssetsValue() {
    const balances = getWalletBalancesSafe();
    const walletTotal = (state?.wallets || []).reduce((s, w) => s + Number(balances[w.id] || 0), 0);
    const holdingsTotal = (state?.assets || []).reduce((s, a) => {
      if ((a.kind || 'holding') !== 'holding') return s;
      const q = state?.assetQuotes?.[String(a.symbol || '').toUpperCase()];
      const unitPrice = Number(q?.price || a.buy_price || 0);
      const isUsd = a.market === 'global' || a.market === 'crypto';
      const rate = isUsd ? Number(state?.usdIdrRate || 16000) : 1;
      return s + Math.max(0, Number(a.qty || 0)) * unitPrice * rate;
    }, 0);
    return walletTotal + holdingsTotal;
  }

  /* ------------------------------------------------------------------
   * 1. Topbar 3-Icon Actions (AI Clown, Bell, Avatar Menu)
   * ------------------------------------------------------------------ */
  function ensureTopbarActions() {
    if (el('v6-topbar-actions')) return;
    const topbarRow = document.querySelector('.topbar .topbar-row');
    if (!topbarRow) return;

    const wrap = document.createElement('div');
    wrap.id = 'v6-topbar-actions';
    wrap.innerHTML = `
      <button type="button" id="v6-tb-ai" class="v6-tb-icon" aria-label="Asisten AI Clown" title="Asisten AI Clown">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 3l.6 1.6L21 5.2l-1.4.6L19 7.4l-.6-1.6L17 5.2l1.4-.6L19 3z"/></svg>
      </button>
      <button type="button" id="v6-tb-bell" class="v6-tb-icon" aria-label="Notifikasi" title="Notifikasi">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
        <span id="v6-tb-bell-badge" class="v6-tb-badge v6-hidden">0</span>
      </button>
      <button type="button" id="v6-tb-avatar" class="v6-tb-icon v6-tb-avatar" aria-label="Menu Akun" title="Menu Akun">
        <span id="v6-tb-avatar-inner">U</span>
      </button>
      <div id="v6-notif-popover" class="v6-popover v6-hidden" role="menu">
        <div class="v6-popover-head">
          <strong>Notifikasi &amp; Pengingat</strong>
          <span id="v6-notif-sub">Ringkasan terbaru</span>
        </div>
        <div id="v6-notif-list" class="v6-notif-list"></div>
        <button type="button" class="v6-popover-item" id="v6-notif-goto-plans">Buka Tagihan &amp; Langganan</button>
      </div>
      <div id="v6-avatar-popover" class="v6-popover v6-hidden" role="menu">
        <div class="v6-popover-head">
          <strong id="v6-av-name">Pengguna</strong>
          <span id="v6-av-email">-</span>
        </div>
        <button type="button" class="v6-popover-item v6-hidden" id="v6-av-family">Mode Family</button>
        <button type="button" class="v6-popover-item" id="v6-av-theme">Ganti Tema (Terang / Gelap)</button>
        <button type="button" class="v6-popover-item" id="v6-av-reports">Laporan Keuangan</button>
        <button type="button" class="v6-popover-item" id="v6-av-settings">Pengaturan</button>
        <button type="button" class="v6-popover-item" id="v6-av-support">Bantuan &amp; Aduan Admin</button>
        <button type="button" class="v6-popover-item danger" id="v6-av-logout">Keluar Akun</button>
      </div>
    `;
    topbarRow.appendChild(wrap);

    const closeAllPops = () => {
      el('v6-notif-popover')?.classList.add('v6-hidden');
      el('v6-avatar-popover')?.classList.add('v6-hidden');
    };

    el('v6-tb-ai').addEventListener('click', () => {
      closeAllPops();
      if (typeof getTierRank === 'function' && getTierRank() < 3) {
        if (typeof showToast === 'function') showToast('Asisten AI Clown tersedia pada paket Extra & Family.', 'info');
        return;
      }
      el('btn-open-ai-modal')?.click();
    });

    el('v6-tb-bell').addEventListener('click', (e) => {
      e.stopPropagation();
      const pop = el('v6-notif-popover');
      const open = pop.classList.contains('v6-hidden');
      closeAllPops();
      if (open) {
        renderNotifPopover();
        pop.classList.remove('v6-hidden');
      }
    });

    el('v6-tb-avatar').addEventListener('click', (e) => {
      e.stopPropagation();
      const pop = el('v6-avatar-popover');
      const open = pop.classList.contains('v6-hidden');
      closeAllPops();
      if (open) {
        syncAvatarMenu();
        pop.classList.remove('v6-hidden');
      }
    });

    el('v6-notif-goto-plans').addEventListener('click', () => {
      closeAllPops();
      switchView('budgets');
      activateBudgetTab('subs');
    });

    el('v6-av-theme').addEventListener('click', () => {
      closeAllPops();
      const cur = localStorage.getItem('mm_theme') || document.documentElement.getAttribute('data-theme') || 'light';
      const next = cur === 'dark' ? 'light' : 'dark';
      if (typeof applyTheme === 'function') applyTheme(next);
      else document.querySelector('[data-theme-toggle]')?.click();
      syncAvatarMenu();
    });

    el('v6-av-family').addEventListener('click', () => {
      closeAllPops();
      el('btn-v4-mobile-family')?.click();
    });

    el('v6-av-reports').addEventListener('click', () => {
      closeAllPops();
      switchView('reports');
    });

    el('v6-av-settings').addEventListener('click', () => {
      closeAllPops();
      switchView('settings');
    });

    el('v6-av-support').addEventListener('click', () => {
      closeAllPops();
      if (typeof openSupportModal === 'function') openSupportModal();
    });

    el('v6-av-logout').addEventListener('click', () => {
      closeAllPops();
      el('btn-settings-logout')?.click();
    });

    document.addEventListener('click', (e) => {
      if (!wrap.contains(e.target)) closeAllPops();
    });
  }

  function syncAvatarMenu() {
    const inner = el('v6-tb-avatar-inner');
    const nameEl = el('v6-av-name');
    const emailEl = el('v6-av-email');
    const themeBtn = el('v6-av-theme');
    const u = state?.user || {};
    const initial = String(u.name || u.email || 'U').trim().charAt(0).toUpperCase() || 'U';
    if (inner) {
      if (u.avatar_url) {
        inner.innerHTML = `<img src="${esc(u.avatar_url)}" alt="Avatar"/>`;
      } else {
        inner.textContent = initial;
      }
    }
    const famSrc = el('btn-v4-mobile-family');
    const famItem = el('v6-av-family');
    if (famItem) {
      const famOk = Boolean(famSrc) && getComputedStyle(famSrc).display !== 'none' || (famSrc && !famSrc.hidden && typeof getTierRank === 'function' && getTierRank() >= 4);
      famItem.classList.toggle('v6-hidden', !famOk);
      famItem.textContent = state?.v4Mode === 'family' ? 'Kembali ke Mode Pribadi' : 'Mode Family';
    }
    if (nameEl) nameEl.textContent = u.name || 'Pengguna';
    if (emailEl) emailEl.textContent = u.email || '-';
    if (themeBtn) {
      const cur = document.documentElement.getAttribute('data-theme') || 'light';
      themeBtn.textContent = cur === 'dark' ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap';
    }
  }

  function collectV6NotifItems() {
    const items = [];
    (state?.notifications || []).forEach((n) => {
      items.push({ title: n.title || 'Notifikasi', body: n.body || '' });
    });
    const pendingTal = (state?.transactions || []).filter(
      (t) => t.category === 'Talangan' && String(t.status || '').toLowerCase() === 'pending'
    );
    if (pendingTal.length > 0) {
      const sum = pendingTal.reduce((s, t) => s + Number(t.amount || 0), 0);
      items.push({
        title: `${pendingTal.length} Talangan Belum Diganti`,
        body: `Total ${fmtMoney(sum)} menunggu pelunasan.`,
      });
    }
    const todayD = new Date().getDate();
    (state?.debts || []).forEach((d) => {
      if (String(d.status || '') === 'paid') return;
      const due = parseInt(d.due_day || 0, 10);
      if (due >= 1 && due <= 31) {
        const diff = due - todayD;
        if (diff >= 0 && diff <= 5) {
          items.push({
            title: `Cicilan Segera Jatuh Tempo: ${d.title}`,
            body: `Tgl ${due} • ${fmtMoney(d.monthly_installment || 0)}`,
          });
        }
      }
    });
    return items;
  }

  function renderNotifPopover() {
    const items = collectV6NotifItems();
    const badge = el('v6-tb-bell-badge');
    if (badge) {
      badge.textContent = items.length > 9 ? '9+' : String(items.length);
      badge.classList.toggle('v6-hidden', items.length === 0);
    }
    const list = el('v6-notif-list');
    const sub = el('v6-notif-sub');
    if (sub) sub.textContent = items.length ? `${items.length} item perlu perhatian` : 'Semua aman terkendali';
    if (!list) return;
    if (!items.length) {
      list.innerHTML = `<div class="v6-notif-item"><span>Tidak ada notifikasi atau tagihan mendesak saat ini.</span></div>`;
      return;
    }
    list.innerHTML = items.slice(0, 12).map((it) => `
      <div class="v6-notif-item">
        <strong>${esc(it.title)}</strong>
        <span>${esc(it.body)}</span>
      </div>
    `).join('');
  }

  /* ------------------------------------------------------------------
   * 2. FAB Quick Action Sheet (Manual, Scan AI, Voice AI, Catat Hutang)
   * ------------------------------------------------------------------ */
  function ensureFabSheet() {
    if (!el('v6-fab-sheet')) {
      const sheet = document.createElement('div');
      sheet.id = 'v6-fab-sheet';
      sheet.className = 'v6-hidden';
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-modal', 'true');
      sheet.innerHTML = `
        <div class="v6-fab-sheet-card">
          <div class="v6-fab-sheet-head">
            <strong>Catat Cepat <span class="v6-badge-beta">v6</span></strong>
            <button type="button" class="icon-btn" id="v6-fab-close" aria-label="Tutup">&times;</button>
          </div>
          <div class="v6-fab-grid">
            <button type="button" class="v6-fab-opt" data-v6-fab="manual">
              <span class="v6-fab-opt-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span>
              <strong>Catat Manual</strong>
              <span>Pemasukan, keluar, transfer</span>
            </button>
            <button type="button" class="v6-fab-opt" data-v6-fab="scan">
              <span class="v6-fab-opt-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7V5a2 2 0 0 1 2-2h2M16 3h2a2 2 0 0 1 2 2v2M4 17v2a2 2 0 0 0 2 2h2M16 21h2a2 2 0 0 0 2-2v-2"/><path d="M7 12h10"/></svg></span>
              <strong>Scan Struk AI</strong>
              <span>Foto nota otomatis terisi</span>
            </button>
            <button type="button" class="v6-fab-opt" data-v6-fab="voice">
              <span class="v6-fab-opt-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg></span>
              <strong>Suara AI</strong>
              <span>Ucapkan transaksi langsung</span>
            </button>
            <button type="button" class="v6-fab-opt" data-v6-fab="debt">
              <span class="v6-fab-opt-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg></span>
              <strong>Catat Hutang</strong>
              <span>PayLater, kartu kredit, KPR</span>
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(sheet);

      const closeSheet = () => sheet.classList.add('v6-hidden');
      el('v6-fab-close').addEventListener('click', closeSheet);
      sheet.addEventListener('click', (e) => {
        if (e.target === sheet) closeSheet();
      });
      sheet.querySelectorAll('[data-v6-fab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.v6Fab;
          closeSheet();
          if (mode === 'manual') {
            if (typeof openTxModal === 'function') openTxModal();
          } else if (mode === 'scan') {
            if (typeof openTxModal === 'function') openTxModal();
            setTimeout(() => el('btn-tx-scan-ai')?.click(), 180);
          } else if (mode === 'voice') {
            if (typeof openTxModal === 'function') openTxModal();
            setTimeout(() => el('btn-tx-voice-ai')?.click(), 180);
          } else if (mode === 'debt') {
            openDebtModal();
          }
        });
      });
    }

    if (!V6_STATE.fabIntercepted) {
      const fabBtn = el('btn-mobile-fab-tx');
      if (fabBtn) {
        V6_STATE.fabIntercepted = true;
        fabBtn.addEventListener('click', (e) => {
          if (!isV6Active()) return;
          e.preventDefault();
          e.stopImmediatePropagation();
          el('v6-fab-sheet')?.classList.remove('v6-hidden');
        }, true);
      }
    }
  }

  /* ------------------------------------------------------------------
   * 3. Dashboard: Safe-to-Spend + Quick-Add 1-Tap Templates
   * ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------
   * 3. Stitched Leather Pocket Wallet Card (Beranda & Aset/Dompet)
   * ------------------------------------------------------------------ */
  const POCKET_EYE_OPEN = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 12s4-7 10.5-7 10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const POCKET_EYE_CLOSED = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6.5 0-10.5-7-10.5-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 5c6.5 0 10.5 7 10.5 7a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

  function buildPocketWalletHtml(wallets, balances, opts = {}) {
    const list = Array.isArray(wallets) ? wallets : [];
    const maxShow = opts.maxCards > 0 ? opts.maxCards : list.length;
    const shown = list.slice(0, maxShow);
    const total = list.reduce((s, w) => s + Number(balances[w.id] || 0), 0);
    const selectedId = opts.selectedId || '';
    const isHidden = Boolean(state?.hideBalance);

    const cardsHtml = shown.length
      ? shown.map((w, idx) => {
          const bal = Number(balances[w.id] || 0);
          const selCls = selectedId && w.id === selectedId ? 'is-selected' : '';
          const bankTag = w.bank_name && String(w.bank_name).toLowerCase() !== String(w.name || '').toLowerCase()
            ? `<small class="v6-pc-bank">${esc(w.bank_name)}</small>`
            : '';
          return `<button type="button" class="v6-pocket-card v6-pc-${idx % 5} ${selCls}" data-v6-pocket-wallet="${esc(w.id)}">
            <span class="v6-pc-left"><span class="v6-pc-name">${esc(w.name || 'Dompet')}</span>${bankTag}</span>
            <span class="v6-pc-bal mono">${fmtBal(bal)}</span>
          </button>`;
        }).join('')
      : `<div class="v6-pocket-card v6-pc-0">
          <span class="v6-pc-left"><span class="v6-pc-name">Belum ada dompet</span></span>
          <span class="v6-pc-bal mono">${fmtBal(0)}</span>
        </div>`;

    const extraCount = list.length > maxShow ? list.length - maxShow : 0;
    const subLabel = extraCount > 0
      ? `Total Saldo · +${extraCount} dompet lainnya`
      : 'Total Saldo';

    let pillHtml = '';
    if (opts.showHematPill) {
      const srcPill = el('v3-daily-ai-pill');
      const pillText = (el('v3-daily-ai-label')?.textContent || 'Hemat').trim();
      const cls = srcPill?.classList.contains('status-boros')
        ? 'is-boros'
        : (srcPill?.classList.contains('status-normal') ? 'is-normal' : 'is-hemat');
      pillHtml = `<button type="button" class="v6-pocket-pill ${cls}" data-v6-pocket-ai="1">${esc(pillText)}</button>`;
    }

    return `
      <div class="v6-pocket-wrap">
        <div class="v6-pocket-back">
          <div class="v6-pocket-cards">${cardsHtml}</div>
          <div class="v6-pocket-flap">
            <svg class="v6-pocket-notch" viewBox="0 0 340 24" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0,24 L0,16 Q0,8 10,8 L84,8 Q98,8 106,3 Q112,0 120,0 L220,0 Q228,0 234,3 Q242,8 256,8 L330,8 Q340,8 340,16 L340,24 Z" fill="#1B2D15"/>
            </svg>
            <div class="v6-pocket-flap-inner">
              <div class="v6-pocket-total mono">${fmtBal(total)}</div>
              <div class="v6-pocket-sub">${esc(subLabel)}</div>
              ${pillHtml}
              <button type="button" class="v6-pocket-eye-btn" data-v6-pocket-eye="1" aria-label="Sembunyikan / Tampilkan Saldo" title="Sembunyikan / Tampilkan Saldo">
                ${isHidden ? POCKET_EYE_CLOSED : POCKET_EYE_OPEN}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function ensureDashboardCards() {
    const kasPanel = el('dash-panel-kas') || el('view-dashboard');
    if (!kasPanel) return;
    const kpiGrid = kasPanel.querySelector('.kpi-grid');
    let pocket = el('v6-dash-pocket');
    if (!pocket) {
      pocket = document.createElement('section');
      pocket.id = 'v6-dash-pocket';
      pocket.className = 'v6-dash-pocket';
    }
    let sts = el('v6-sts-card');
    if (!sts) {
      sts = document.createElement('section');
      sts.id = 'v6-sts-card';
      sts.className = 'v6-sts-card';
    }
    let qt = el('v6-qt-strip');
    if (!qt) {
      qt = document.createElement('section');
      qt.id = 'v6-qt-strip';
      qt.className = 'v6-qt-strip';
    }
    if (kpiGrid && kpiGrid.parentNode === kasPanel) {
      if (pocket.nextSibling !== kpiGrid) kasPanel.insertBefore(pocket, kpiGrid);
      if (sts.previousSibling !== kpiGrid) kasPanel.insertBefore(sts, kpiGrid.nextSibling);
      if (qt.previousSibling !== sts) kasPanel.insertBefore(qt, sts.nextSibling);
    } else {
      if (pocket.parentNode !== kasPanel) kasPanel.insertBefore(pocket, kasPanel.firstChild);
      if (sts.previousSibling !== pocket) kasPanel.insertBefore(sts, pocket.nextSibling);
      if (qt.previousSibling !== sts) kasPanel.insertBefore(qt, sts.nextSibling);
    }
  }

  function renderDashPocket() {
    const host = el('v6-dash-pocket');
    if (!host || !isV6Active()) return;
    const wallets = Array.isArray(state?.wallets) ? state.wallets : [];
    const balances = getWalletBalancesSafe();
    const total = wallets.reduce((s, w) => s + Number(balances[w.id] || 0), 0);
    const isHidden = Boolean(state?.hideBalance);

    const srcPill = el('v3-daily-ai-pill');
    const pillText = (el('v3-daily-ai-label')?.textContent || 'Hemat').trim();
    const pillCls = srcPill?.classList.contains('status-boros')
      ? 'is-boros'
      : (srcPill?.classList.contains('status-normal') ? 'is-normal' : 'is-hemat');

    host.innerHTML = `
      <div class="v6-dash-balance-card">
        <div class="v6-dbc-top">
          <span class="v6-dbc-label">Total Saldo (${wallets.length} Dompet)</span>
          <button type="button" class="v6-pocket-pill ${pillCls}" data-v6-pocket-ai="1">${esc(pillText)}</button>
        </div>
        <div class="v6-dbc-row">
          <strong class="v6-dbc-total mono">${fmtBal(total)}</strong>
          <button type="button" class="v6-pocket-eye-btn" data-v6-pocket-eye="1" aria-label="Sembunyikan / Tampilkan Saldo" title="Sembunyikan / Tampilkan Saldo">
            ${isHidden ? POCKET_EYE_CLOSED : POCKET_EYE_OPEN}
          </button>
        </div>
      </div>
    `;
    host.querySelector('[data-v6-pocket-eye]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      el('btn-toggle-balance')?.click();
      setTimeout(() => {
        if (isV6Active()) {
          renderDashPocket();
          renderWalletsPocket();
        }
      }, 40);
    });
    host.querySelector('[data-v6-pocket-ai]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      el('v3-daily-ai-pill')?.click();
    });
  }

  function ensureWalletsPocket() {
    const panel = el('wallets-panel-list');
    const grid = el('wallets-grid');
    if (!panel || !grid) return;
    let host = el('v6-wallets-pocket');
    if (!host) {
      host = document.createElement('div');
      host.id = 'v6-wallets-pocket';
      host.className = 'v6-wallets-pocket';
      panel.insertBefore(host, grid);
    }
  }

  function renderWalletsPocket() {
    ensureWalletsPocket();
    const host = el('v6-wallets-pocket');
    if (!host || !isV6Active()) return;
    const wallets = Array.isArray(state?.wallets) ? state.wallets : [];
    const balances = getWalletBalancesSafe();
    const primaryId = localStorage.getItem('mm_v5_primary_wallet') || (wallets[0]?.id || '');
    if (!state.v5SelectedWalletId || !wallets.some((w) => w.id === state.v5SelectedWalletId)) {
      state.v5SelectedWalletId = primaryId;
    }
    const selId = state.v5SelectedWalletId || '';
    const selWallet = wallets.find((w) => w.id === selId) || wallets[0] || null;
    const isPrimary = selWallet && selWallet.id === primaryId;

    // Order so the selected wallet sits at the bottom of the stack (in front, right above the flap)
    const orderedWallets = selWallet
      ? [...wallets.filter((w) => w.id !== selWallet.id), selWallet]
      : wallets;

    const barHtml = selWallet
      ? `<div class="v6-pocket-bar">
          <div class="v6-pb-info">
            <strong>${esc(selWallet.name)}${isPrimary ? ' ★' : ''}</strong>
            <span class="mono">${fmtBal(balances[selWallet.id] || 0)}</span>
          </div>
          <div class="v6-pb-actions">
            <button type="button" class="btn btn-outline v6-btn-sm" id="v6-wb-primary">${isPrimary ? 'Utama' : 'Set Utama'}</button>
            <button type="button" class="btn btn-outline v6-btn-sm" id="v6-wb-edit">Edit</button>
            <button type="button" class="btn btn-outline v6-btn-sm is-danger" id="v6-wb-del">Hapus</button>
            <button type="button" class="btn btn-primary v6-btn-sm" id="v6-wb-add">+ Dompet</button>
          </div>
        </div>`
      : `<div class="v6-pocket-bar">
          <div class="v6-pb-info"><strong>Belum ada dompet</strong><span>Tambahkan rekening atau kas tunai pertama</span></div>
          <div class="v6-pb-actions">
            <button type="button" class="btn btn-primary v6-btn-sm" id="v6-wb-add">+ Dompet</button>
          </div>
        </div>`;

    host.innerHTML = buildPocketWalletHtml(orderedWallets, balances, {
      selectedId: selId,
      showHematPill: false,
    }) + barHtml;

    host.querySelector('[data-v6-pocket-eye]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      el('btn-toggle-balance')?.click();
      setTimeout(() => {
        if (isV6Active()) {
          renderWalletsPocket();
          renderDashPocket();
        }
      }, 40);
    });
    host.querySelectorAll('[data-v6-pocket-wallet]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.v6PocketWallet;
        if (!id) return;
        state.v5SelectedWalletId = id;
        try { localStorage.setItem('mm_v5_primary_wallet', id); } catch {}
        const txWal = el('tx-wallet');
        if (txWal && Array.from(txWal.options).some((o) => o.value === id)) {
          txWal.value = id;
          if (typeof syncSearchSelect === 'function') syncSearchSelect(txWal);
        }
        const hiddenSlide = document.querySelector(`#wallets-grid [data-v5-select-wallet="${CSS.escape(id)}"]`);
        if (hiddenSlide) hiddenSlide.click();
        else if (typeof renderWallets === 'function') renderWallets();
        renderWalletsPocket();
      });
    });
    el('v6-wb-primary')?.addEventListener('click', () => {
      if (!selWallet) return;
      const src = document.querySelector(`#wallets-grid [data-v5-primary-wallet="${CSS.escape(selWallet.id)}"]`);
      if (src) src.click();
      else {
        localStorage.setItem('mm_v5_primary_wallet', selWallet.id);
        if (typeof renderWallets === 'function') renderWallets();
      }
      setTimeout(renderWalletsPocket, 30);
    });
    el('v6-wb-edit')?.addEventListener('click', () => {
      if (!selWallet) return;
      document.querySelector(`#wallets-grid [data-edit-wallet="${CSS.escape(selWallet.id)}"]`)?.click();
    });
    el('v6-wb-del')?.addEventListener('click', () => {
      if (!selWallet) return;
      document.querySelector(`#wallets-grid [data-del-wallet="${CSS.escape(selWallet.id)}"]`)?.click();
    });
    el('v6-wb-add')?.addEventListener('click', () => {
      el('btn-add-wallet')?.click();
    });
  }

  function renderSafeToSpend() {
    const card = el('v6-sts-card');
    if (!card || !isV6Active()) return;
    const balances = getWalletBalancesSafe();
    const liquid = (state?.wallets || []).reduce((sum, w) => {
      if (isInvestmentWallet(w)) return sum;
      return sum + Number(balances[w.id] || 0);
    }, 0);
    const unpaidRec = getUnpaidRecurringTotal();
    const debtMonthly = getMonthlyDebtObligation();
    const obligations = unpaidRec + debtMonthly;
    const daysLeft = getDaysLeftInCycle();
    const safeTotal = Math.max(0, liquid - obligations);
    const safeDaily = Math.floor(safeTotal / daysLeft);
    const pct = liquid > 0 ? Math.max(0, Math.min(100, Math.round((safeTotal / liquid) * 100))) : 0;
    const netWorth = getTotalAssetsValue() - getTotalDebtRemaining();

    card.innerHTML = `
      <div class="v6-sts-top">
        <div>
          <div class="v6-sts-eyebrow">Aman Belanja Hari Ini <span class="v6-badge-beta">v6</span></div>
          <div class="v6-sts-daily">${fmtBal(safeDaily)} <small>/ hari</small></div>
        </div>
        <span class="v6-sts-pill">${daysLeft} hari menuju tgl ${getMonthStartDaySafe()}</span>
      </div>
      <div class="v6-sts-bar"><span style="width:${pct}%"></span></div>
      <div class="v6-sts-meta">
        <span>Saldo Harian: <b>${fmtBal(liquid)}</b></span>
        <span>Tagihan &amp; Cicilan: <b class="${obligations > 0 ? 'is-neg' : ''}">${fmtBal(obligations)}</b></span>
        <span>Sisa Bebas: <b>${fmtBal(safeTotal)}</b></span>
        <span>Net Worth: <b>${fmtBal(netWorth)}</b></span>
      </div>
    `;
  }

  function renderQuickTemplates() {
    const strip = el('v6-qt-strip');
    if (!strip || !isV6Active()) return;
    const tpls = Array.isArray(state?.quickTemplates) ? state.quickTemplates : [];
    const chipsHtml = tpls.map((t) => {
      const incCls = t.type === 'income' ? 'is-income' : '';
      const sign = t.type === 'income' ? '+' : '-';
      return `<button type="button" class="v6-qt-chip ${incCls}" data-v6-qt-run="${esc(t.id)}">
        <span>${esc(t.icon || '⚡')}</span>
        <span>${esc(t.title)}</span>
        <small>${sign}${fmtMoney(t.amount || 0)}</small>
      </button>`;
    }).join('');

    strip.innerHTML = `
      <div class="v6-qt-head">
        <span>Catat Cepat 1-Tap</span>
        <button type="button" class="v6-qt-manage-btn" id="v6-qt-open-mgr">${tpls.length ? 'Kelola' : '+ Buat Template'}</button>
      </div>
      <div class="v6-qt-list">
        ${chipsHtml}
        <button type="button" class="v6-qt-chip is-add" id="v6-qt-add-chip">+ Template Baru</button>
      </div>
    `;

    el('v6-qt-open-mgr')?.addEventListener('click', () => openTemplateModal());
    el('v6-qt-add-chip')?.addEventListener('click', () => openTemplateModal());
    strip.querySelectorAll('[data-v6-qt-run]').forEach((btn) => {
      btn.addEventListener('click', () => runQuickTemplate(btn.dataset.v6QtRun));
    });
  }

  async function runQuickTemplate(tplId) {
    const tpl = (state?.quickTemplates || []).find((t) => t.id === tplId);
    if (!tpl) return;
    const walletId = tpl.wallet_id || (state?.wallets?.[0]?.id || '');
    if (!walletId) {
      if (typeof showToast === 'function') showToast('Buat dompet terlebih dahulu sebelum memakai template.', 'error');
      return;
    }
    const amt = Math.max(0, Number(tpl.amount || 0));
    if (tpl.type === 'expense') {
      const balances = getWalletBalancesSafe();
      const avail = Number(balances[walletId] || 0);
      if (amt > avail) {
        if (typeof showToast === 'function') showToast(`Saldo dompet tidak cukup (${fmtMoney(avail)}).`, 'error');
        return;
      }
    }
    const candidate = {
      type: tpl.type || 'expense',
      date: new Date().toISOString(),
      title: tpl.title,
      amount: amt,
      category: tpl.category || 'Lainnya',
      wallet_id: walletId,
      target_wallet_id: '',
      payment_method: tpl.payment_method || 'Tunai',
      status: 'Lunas',
      notes: tpl.notes || 'Dicatat via Template 1-Tap',
    };
    const ok = await window.mmCheckV6DuplicateTx(candidate);
    if (!ok) return;
    try {
      const res = await apiCall('upsertItem', { module: 'transactions', item: candidate });
      if (res?.item) {
        state.transactions.push(res.item);
        if (typeof renderAll === 'function') renderAll();
        if (typeof showToast === 'function') showToast(`"${tpl.title}" tercatat!`, 'success');
      }
    } catch (err) {
      if (typeof showToast === 'function') showToast(err?.message || 'Gagal mencatat template.', 'error');
    }
  }

  function ensureTemplateModal() {
    if (el('modal-v6-template')) return;
    const m = document.createElement('div');
    m.id = 'modal-v6-template';
    m.className = 'modal hidden';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.innerHTML = `
      <div class="modal-card sm v6-modal-scroll">
        <div class="modal-header">
          <h3 style="margin:0">Template Cepat 1-Tap</h3>
          <button type="button" class="icon-btn" id="v6-tpl-close" aria-label="Tutup">&times;</button>
        </div>
        <form id="v6-tpl-form" class="stack-form">
          <input type="hidden" id="v6-tpl-id"/>
          <div class="field-row">
            <div class="field" style="flex:0 0 74px">
              <label for="v6-tpl-icon">Ikon</label>
              <input id="v6-tpl-icon" type="text" maxlength="4" value="☕" placeholder="☕"/>
            </div>
            <div class="field" style="flex:1">
              <label for="v6-tpl-title">Nama Transaksi</label>
              <input id="v6-tpl-title" type="text" required placeholder="Kopi Susu / Parkir"/>
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label for="v6-tpl-type">Tipe</label>
              <select id="v6-tpl-type">
                <option value="expense">Pengeluaran</option>
                <option value="income">Pemasukan</option>
              </select>
            </div>
            <div class="field">
              <label for="v6-tpl-amount">Nominal (Rp)</label>
              <input id="v6-tpl-amount" type="number" min="0" required placeholder="25000"/>
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label for="v6-tpl-category">Kategori</label>
              <select id="v6-tpl-category"></select>
            </div>
            <div class="field">
              <label for="v6-tpl-wallet">Dompet</label>
              <select id="v6-tpl-wallet"></select>
            </div>
          </div>
          <div class="btn-row" style="justify-content:flex-end">
            <button type="button" class="btn btn-outline" id="v6-tpl-reset">Reset</button>
            <button type="submit" class="btn btn-primary" id="v6-tpl-save">Simpan Template</button>
          </div>
        </form>
        <div id="v6-tpl-mgr-list" class="v6-tpl-mgr-list"></div>
      </div>
    `;
    document.body.appendChild(m);
    el('v6-tpl-close').addEventListener('click', () => closeModal('modal-v6-template'));
    el('v6-tpl-reset').addEventListener('click', () => {
      el('v6-tpl-form').reset();
      el('v6-tpl-id').value = '';
      el('v6-tpl-icon').value = '☕';
    });
    el('v6-tpl-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const item = {
        id: el('v6-tpl-id').value || undefined,
        icon: (el('v6-tpl-icon').value || '⚡').trim(),
        title: el('v6-tpl-title').value.trim(),
        type: el('v6-tpl-type').value,
        amount: Math.max(0, Number(el('v6-tpl-amount').value || 0)),
        category: el('v6-tpl-category').value || 'Lainnya',
        wallet_id: el('v6-tpl-wallet').value || '',
        payment_method: 'Tunai',
        notes: '',
      };
      if (!item.title) return;
      try {
        const res = await apiCall('upsertItem', { module: 'quick_templates', item });
        if (res?.item) {
          const list = Array.isArray(state.quickTemplates) ? state.quickTemplates : (state.quickTemplates = []);
          const idx = list.findIndex((x) => x.id === res.item.id);
          if (idx !== -1) list[idx] = res.item;
          else list.push(res.item);
          el('v6-tpl-form').reset();
          el('v6-tpl-id').value = '';
          el('v6-tpl-icon').value = '☕';
          renderTemplateMgrList();
          renderQuickTemplates();
          if (typeof showToast === 'function') showToast('Template disimpan.', 'success');
        }
      } catch (err) {
        if (typeof showToast === 'function') showToast(err?.message || 'Gagal menyimpan template.', 'error');
      }
    });
  }

  function populateSelectFromSource(targetSel, sourceSel) {
    if (!targetSel) return;
    if (sourceSel && sourceSel.options && sourceSel.options.length) {
      targetSel.innerHTML = Array.from(sourceSel.options)
        .map((o) => `<option value="${esc(o.value)}">${esc(o.text)}</option>`).join('');
    }
  }

  function openTemplateModal() {
    ensureTemplateModal();
    populateSelectFromSource(el('v6-tpl-category'), el('tx-category'));
    populateSelectFromSource(el('v6-tpl-wallet'), el('tx-wallet'));
    renderTemplateMgrList();
    openModal('modal-v6-template');
  }

  function renderTemplateMgrList() {
    const listEl = el('v6-tpl-mgr-list');
    if (!listEl) return;
    const tpls = Array.isArray(state?.quickTemplates) ? state.quickTemplates : [];
    if (!tpls.length) {
      listEl.innerHTML = `<div class="muted" style="font-size:0.78rem;text-align:center;padding:10px">Belum ada template tersimpan.</div>`;
      return;
    }
    listEl.innerHTML = tpls.map((t) => `
      <div class="v6-tpl-mgr-row">
        <div><strong>${esc(t.icon || '⚡')} ${esc(t.title)}</strong><div class="muted" style="font-size:0.72rem">${t.type === 'income' ? 'Masuk' : 'Keluar'} • ${fmtMoney(t.amount || 0)} • ${esc(t.category || '-')}</div></div>
        <button type="button" class="btn btn-outline v6-btn-sm" data-v6-tpl-del="${esc(t.id)}">Hapus</button>
      </div>
    `).join('');
    listEl.querySelectorAll('[data-v6-tpl-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.v6TplDel;
        try {
          await apiCall('deleteItem', { module: 'quick_templates', id });
          state.quickTemplates = (state.quickTemplates || []).filter((x) => x.id !== id);
          renderTemplateMgrList();
          renderQuickTemplates();
          if (typeof showToast === 'function') showToast('Template dihapus.', 'info');
        } catch (err) {
          if (typeof showToast === 'function') showToast(err?.message || 'Gagal menghapus template.', 'error');
        }
      });
    });
  }

  /* ------------------------------------------------------------------
   * 4. Tracker Hutang & Cicilan + Net Worth (Mutasi -> Talangan & Hutang)
   * ------------------------------------------------------------------ */
  function ensureDebtPanel() {
    if (el('v6-debt-panel')) return;
    const host = el('tx-talangan-history-panel') || el('view-transactions');
    if (!host) return;
    const card = document.createElement('section');
    card.id = 'v6-debt-panel';
    card.className = 'v6-debt-card v6-hidden';
    card.innerHTML = `
      <div class="v6-debt-head">
        <h3>Hutang &amp; Cicilan <span class="v6-badge-beta">v6</span></h3>
        <div class="v6-debt-head-actions">
          <button type="button" class="btn btn-primary v6-btn-sm" id="v6-btn-add-debt">+ Catat Hutang</button>
        </div>
      </div>
      <div id="v6-networth-bar" class="v6-networth-bar"></div>
      <div id="v6-debt-list" class="v6-debt-list"></div>
    `;
    if (host.parentNode) host.parentNode.insertBefore(card, host.nextSibling);
    else host.appendChild(card);

    el('v6-btn-add-debt')?.addEventListener('click', () => openDebtModal());
  }

  function renderDebts() {
    ensureDebtPanel();
    const panel = el('v6-debt-panel');
    if (!panel || !isV6Active()) return;
    const show = typeof activeTxSubtab !== 'undefined' && activeTxSubtab === 'talangan';
    panel.classList.toggle('v6-hidden', !show);

    const totalAssets = getTotalAssetsValue();
    const totalDebt = getTotalDebtRemaining();
    const netWorth = totalAssets - totalDebt;
    const nwBar = el('v6-networth-bar');
    if (nwBar) {
      nwBar.innerHTML = `
        <div class="v6-nw-stat"><span>Total Aset</span><strong>${fmtBal(totalAssets)}</strong></div>
        <div class="v6-nw-stat is-debt"><span>Sisa Hutang</span><strong>${fmtBal(totalDebt)}</strong></div>
        <div class="v6-nw-stat is-net"><span>Net Worth</span><strong>${fmtBal(netWorth)}</strong></div>
      `;
    }

    const listEl = el('v6-debt-list');
    if (!listEl) return;
    const debts = Array.isArray(state?.debts) ? state.debts : [];
    if (!debts.length) {
      listEl.innerHTML = `<div id="v6-debt-empty">Belum ada catatan hutang / cicilan. Tambahkan PayLater, Kartu Kredit, atau KPR agar Net Worth akurat.</div>`;
      return;
    }
    listEl.innerHTML = debts.map((d) => {
      const total = Math.max(0, Number(d.total_amount || 0));
      const rem = Math.max(0, Number(d.remaining_amount || 0));
      const isPaid = String(d.status || '') === 'paid' || rem <= 0;
      const pct = total > 0 ? Math.max(0, Math.min(100, Math.round(((total - rem) / total) * 100))) : (isPaid ? 100 : 0);
      const tenor = Math.max(0, Number(d.tenor_months || 0));
      const paidInst = Math.max(0, Number(d.paid_installments || 0));
      const dueLabel = d.due_day ? `Jatuh tempo tgl ${esc(d.due_day)}` : 'Tanpa tgl rutin';
      return `
        <div class="v6-debt-item ${isPaid ? 'is-paid' : ''}">
          <div class="v6-debt-row">
            <div>
              <div class="v6-debt-title">${esc(d.title)}${isPaid ? ' ✓' : ''}</div>
              <div class="v6-debt-sub">${esc(d.debt_type || 'Cicilan')}${d.lender ? ` • ${esc(d.lender)}` : ''} • ${dueLabel}</div>
            </div>
            <div class="v6-debt-amt">${fmtBal(rem)}<small>${tenor ? `${paidInst}/${tenor} bln` : `${pct}% lunas`}</small></div>
          </div>
          <div class="v6-debt-prog"><span style="width:${pct}%"></span></div>
          <div class="v6-debt-actions">
            <span class="muted" style="font-size:0.73rem">Cicilan: ${fmtBal(d.monthly_installment || 0)}/bln</span>
            <div class="v6-debt-btns">
              ${isPaid ? '' : `<button type="button" class="btn btn-primary v6-btn-sm" data-v6-debt-pay="${esc(d.id)}">Bayar Cicilan</button>`}
              <button type="button" class="btn btn-outline v6-btn-sm" data-v6-debt-edit="${esc(d.id)}">Ubah</button>
              <button type="button" class="btn btn-outline v6-btn-sm" data-v6-debt-del="${esc(d.id)}">Hapus</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-v6-debt-pay]').forEach((b) => {
      b.addEventListener('click', () => openDebtPayModal(b.dataset.v6DebtPay));
    });
    listEl.querySelectorAll('[data-v6-debt-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const d = (state?.debts || []).find((x) => x.id === b.dataset.v6DebtEdit);
        if (d) openDebtModal(d);
      });
    });
    listEl.querySelectorAll('[data-v6-debt-del]').forEach((b) => {
      b.addEventListener('click', async () => {
        const id = b.dataset.v6DebtDel;
        const ok = typeof confirmAction === 'function'
          ? await confirmAction('Hapus Catatan Hutang?', 'Data hutang ini akan dihapus permanen.')
          : true;
        if (!ok) return;
        try {
          await apiCall('deleteItem', { module: 'debts', id });
          state.debts = (state.debts || []).filter((x) => x.id !== id);
          renderDebts();
          renderSafeToSpend();
          if (typeof showToast === 'function') showToast('Catatan hutang dihapus.', 'info');
        } catch (err) {
          if (typeof showToast === 'function') showToast(err?.message || 'Gagal menghapus hutang.', 'error');
        }
      });
    });
  }

  function ensureDebtModal() {
    if (el('modal-v6-debt')) return;
    const m = document.createElement('div');
    m.id = 'modal-v6-debt';
    m.className = 'modal hidden';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.innerHTML = `
      <div class="modal-card sm v6-modal-scroll">
        <div class="modal-header">
          <h3 id="v6-debt-modal-title" style="margin:0">Catat Hutang / Cicilan</h3>
          <button type="button" class="icon-btn" id="v6-debt-close" aria-label="Tutup">&times;</button>
        </div>
        <form id="v6-debt-form" class="stack-form">
          <input type="hidden" id="v6-debt-id"/>
          <div class="field"><label for="v6-debt-title">Nama Hutang / Cicilan</label><input id="v6-debt-title" type="text" required placeholder="KPR Rumah / PayLater HP"/></div>
          <div class="field-row">
            <div class="field"><label for="v6-debt-type">Jenis</label>
              <select id="v6-debt-type">
                <option value="PayLater">PayLater</option>
                <option value="Kartu Kredit">Kartu Kredit</option>
                <option value="KPR">KPR</option>
                <option value="Kredit Kendaraan">Kredit Kendaraan</option>
                <option value="Pinjaman Pribadi">Pinjaman Pribadi</option>
              </select>
            </div>
            <div class="field"><label for="v6-debt-lender">Pemberi Pinjaman</label><input id="v6-debt-lender" type="text" placeholder="BCA / SPayLater"/></div>
          </div>
          <div class="field-row">
            <div class="field"><label for="v6-debt-total">Total Hutang (Rp)</label><input id="v6-debt-total" type="number" min="0" required/></div>
            <div class="field"><label for="v6-debt-rem">Sisa Hutang (Rp)</label><input id="v6-debt-rem" type="number" min="0" required/></div>
          </div>
          <div class="field-row">
            <div class="field"><label for="v6-debt-inst">Cicilan / Bulan (Rp)</label><input id="v6-debt-inst" type="number" min="0" required/></div>
            <div class="field"><label for="v6-debt-due">Tgl Jatuh Tempo</label><input id="v6-debt-due" type="number" min="1" max="31" placeholder="25"/></div>
          </div>
          <div class="field-row">
            <div class="field"><label for="v6-debt-tenor">Tenor (bulan)</label><input id="v6-debt-tenor" type="number" min="0" placeholder="12"/></div>
            <div class="field"><label for="v6-debt-paid-inst">Sudah Bayar (bln)</label><input id="v6-debt-paid-inst" type="number" min="0" value="0"/></div>
          </div>
          <div class="field"><label for="v6-debt-notes">Catatan</label><input id="v6-debt-notes" type="text" placeholder="Opsional"/></div>
          <div class="btn-row" style="justify-content:flex-end">
            <button type="button" class="btn btn-outline" id="v6-debt-cancel">Batal</button>
            <button type="submit" class="btn btn-primary">Simpan</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(m);
    const hide = () => closeModal('modal-v6-debt');
    el('v6-debt-close').addEventListener('click', hide);
    el('v6-debt-cancel').addEventListener('click', hide);
    el('v6-debt-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const rem = Math.max(0, Number(el('v6-debt-rem').value || 0));
      const item = {
        id: el('v6-debt-id').value || undefined,
        title: el('v6-debt-title').value.trim(),
        debt_type: el('v6-debt-type').value,
        lender: el('v6-debt-lender').value.trim(),
        total_amount: Math.max(0, Number(el('v6-debt-total').value || 0)),
        remaining_amount: rem,
        monthly_installment: Math.max(0, Number(el('v6-debt-inst').value || 0)),
        due_day: el('v6-debt-due').value ? Number(el('v6-debt-due').value) : '',
        tenor_months: Number(el('v6-debt-tenor').value || 0),
        paid_installments: Number(el('v6-debt-paid-inst').value || 0),
        status: rem <= 0 ? 'paid' : 'active',
        notes: el('v6-debt-notes').value.trim(),
      };
      try {
        const res = await apiCall('upsertItem', { module: 'debts', item });
        if (res?.item) {
          const list = Array.isArray(state.debts) ? state.debts : (state.debts = []);
          const idx = list.findIndex((x) => x.id === res.item.id);
          if (idx !== -1) list[idx] = res.item;
          else list.push(res.item);
          hide();
          renderDebts();
          renderSafeToSpend();
          if (typeof showToast === 'function') showToast('Catatan hutang disimpan.', 'success');
        }
      } catch (err) {
        if (typeof showToast === 'function') showToast(err?.message || 'Gagal menyimpan hutang.', 'error');
      }
    });
  }

  function openDebtModal(existing = null) {
    ensureDebtModal();
    el('v6-debt-form').reset();
    el('v6-debt-modal-title').textContent = existing ? 'Ubah Hutang / Cicilan' : 'Catat Hutang / Cicilan';
    el('v6-debt-id').value = existing?.id || '';
    el('v6-debt-title').value = existing?.title || '';
    el('v6-debt-type').value = existing?.debt_type || 'PayLater';
    el('v6-debt-lender').value = existing?.lender || '';
    el('v6-debt-total').value = existing?.total_amount ?? '';
    el('v6-debt-rem').value = existing?.remaining_amount ?? '';
    el('v6-debt-inst').value = existing?.monthly_installment ?? '';
    el('v6-debt-due').value = existing?.due_day ?? '';
    el('v6-debt-tenor').value = existing?.tenor_months ?? '';
    el('v6-debt-paid-inst').value = existing?.paid_installments ?? 0;
    el('v6-debt-notes').value = existing?.notes || '';
    openModal('modal-v6-debt');
  }

  function ensureDebtPayModal() {
    if (el('modal-v6-debt-pay')) return;
    const m = document.createElement('div');
    m.id = 'modal-v6-debt-pay';
    m.className = 'modal hidden';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.innerHTML = `
      <div class="modal-card sm">
        <div class="modal-header">
          <h3 id="v6-dp-title" style="margin:0">Bayar Cicilan</h3>
          <button type="button" class="icon-btn" id="v6-dp-close" aria-label="Tutup">&times;</button>
        </div>
        <form id="v6-dp-form" class="stack-form">
          <input type="hidden" id="v6-dp-id"/>
          <div class="field"><label for="v6-dp-amount">Nominal Pembayaran (Rp)</label><input id="v6-dp-amount" type="number" min="1" required/></div>
          <div class="field"><label for="v6-dp-wallet">Bayar dari Dompet</label><select id="v6-dp-wallet" required></select></div>
          <label style="display:flex;align-items:center;gap:8px;font-size:0.82rem">
            <input id="v6-dp-record-tx" type="checkbox" checked/> Catat juga sebagai transaksi pengeluaran
          </label>
          <div class="btn-row" style="justify-content:flex-end">
            <button type="button" class="btn btn-outline" id="v6-dp-cancel">Batal</button>
            <button type="submit" class="btn btn-primary">Konfirmasi Bayar</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(m);
    const hide = () => closeModal('modal-v6-debt-pay');
    el('v6-dp-close').addEventListener('click', hide);
    el('v6-dp-cancel').addEventListener('click', hide);
    el('v6-dp-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = el('v6-dp-id').value;
      const debt = (state?.debts || []).find((x) => x.id === id);
      if (!debt) return;
      const payAmt = Math.max(1, Number(el('v6-dp-amount').value || 0));
      const walletId = el('v6-dp-wallet').value;
      const recTx = el('v6-dp-record-tx').checked;
      if (recTx && walletId) {
        const balances = getWalletBalancesSafe();
        const avail = Number(balances[walletId] || 0);
        if (payAmt > avail) {
          if (typeof showToast === 'function') showToast(`Saldo dompet tidak cukup (${fmtMoney(avail)}).`, 'error');
          return;
        }
      }
      const nextRem = Math.max(0, Number(debt.remaining_amount || 0) - payAmt);
      const updated = {
        ...debt,
        remaining_amount: nextRem,
        paid_installments: Number(debt.paid_installments || 0) + 1,
        status: nextRem <= 0 ? 'paid' : 'active',
      };
      try {
        const res = await apiCall('upsertItem', { module: 'debts', item: updated });
        if (res?.item) {
          const idx = state.debts.findIndex((x) => x.id === id);
          if (idx !== -1) state.debts[idx] = res.item;
        }
        if (recTx && walletId) {
          const txRes = await apiCall('upsertItem', {
            module: 'transactions',
            item: {
              type: 'expense',
              date: new Date().toISOString(),
              title: `Cicilan: ${debt.title}`,
              amount: payAmt,
              category: 'Tagihan & Utilitas',
              wallet_id: walletId,
              target_wallet_id: '',
              payment_method: 'Transfer',
              status: 'Lunas',
              notes: `Pembayaran cicilan ${debt.lender || debt.debt_type || ''}`.trim(),
            },
          });
          if (txRes?.item) state.transactions.push(txRes.item);
        }
        hide();
        if (typeof renderAll === 'function') renderAll();
        if (typeof showToast === 'function') showToast(nextRem <= 0 ? `Selamat! "${debt.title}" lunas.` : 'Pembayaran cicilan dicatat.', 'success');
      } catch (err) {
        if (typeof showToast === 'function') showToast(err?.message || 'Gagal mencatat pembayaran.', 'error');
      }
    });
  }

  function openDebtPayModal(debtId) {
    const debt = (state?.debts || []).find((x) => x.id === debtId);
    if (!debt) return;
    ensureDebtPayModal();
    el('v6-dp-id').value = debt.id;
    el('v6-dp-title').textContent = `Bayar: ${debt.title}`;
    el('v6-dp-amount').value = Math.min(Number(debt.remaining_amount || 0), Number(debt.monthly_installment || debt.remaining_amount || 0));
    populateSelectFromSource(el('v6-dp-wallet'), el('tx-wallet'));
    openModal('modal-v6-debt-pay');
  }



  /* ------------------------------------------------------------------
   * 6. Auto-Categorisasi & Deteksi Duplikat
   * ------------------------------------------------------------------ */
  const KEYWORD_RULES = [
    { re: /\b(gojek|goride|gocar|grab|grabcar|grabbike|maxim|indrive|bensin|pertamina|shell|spbu|parkir|tol|etoll|mrt|lrt|krl|transjakarta|kereta|tiket pesawat)\b/i, cat: /transport|ojek|kendaraan/i },
    { re: /\b(kopi|coffee|makan|warteg|bakso|mie|soto|nasi|cafe|resto|restoran|gofood|grabfood|shopeefood|indomaret|alfamart|supermarket|sarapan|lunch|dinner|snack|jajan|boba)\b/i, cat: /makan|minum|konsumsi|food/i },
    { re: /\b(pln|listrik|pdam|air|wifi|indihome|biznet|pulsa|kuota|paket data|telkomsel|indosat|xl|smartfren|bpjs|iuran|sewa|kos|kontrakan)\b/i, cat: /tagihan|utilitas|listrik|operasional/i },
    { re: /\b(apotek|kimia farma|dokter|rumah sakit|rs|obat|klinik|vitamin|halodoc|lab)\b/i, cat: /kesehatan|medis/i },
    { re: /\b(netflix|spotify|youtube|bioskop|cgv|xxi|game|steam|playstation|liburan|hotel|wisata)\b/i, cat: /hiburan|rekreasi/i },
    { re: /\b(gaji|salary|bonus|thr|dividen|freelance|fee|komisi|omzet)\b/i, cat: /gaji|pendapatan|penjualan/i },
    { re: /\b(infaq|sedekah|zakat|donasi|sumbangan|wakaf|amal)\b/i, cat: /sosial|hibah|donasi/i },
  ];

  function suggestCategory(title) {
    const clean = String(title || '').trim().toLowerCase();
    const sel = el('tx-category');
    if (clean.length < 3 || !sel) return '';
    const options = Array.from(sel.options).map((o) => o.value).filter(Boolean);
    if (!options.length) return '';

    // 1. Check past transactions frequency
    const freq = {};
    (state?.transactions || []).forEach((tx) => {
      const tTitle = String(tx?.title || '').trim().toLowerCase();
      if (!tTitle || !tx?.category) return;
      if (tTitle === clean || (clean.length >= 4 && tTitle.includes(clean))) {
        freq[tx.category] = (freq[tx.category] || 0) + 1;
      }
    });
    const bestHist = Object.entries(freq).sort((a, b) => b[1] - a[1])[0];
    if (bestHist && options.includes(bestHist[0])) return bestHist[0];

    // 2. Fallback keyword rules
    for (const rule of KEYWORD_RULES) {
      if (rule.re.test(clean)) {
        const hit = options.find((opt) => rule.cat.test(opt));
        if (hit) return hit;
      }
    }
    return '';
  }

  function wireAutoCategorize() {
    if (V6_STATE.autoCatWired) return;
    const titleInp = el('tx-title');
    const catSel = el('tx-category');
    if (!titleInp || !catSel) return;
    V6_STATE.autoCatWired = true;

    catSel.addEventListener('change', () => {
      V6_STATE.manualCategoryLocked = true;
      el('v6-autocat-badge')?.remove();
    });

    const resetLock = () => {
      V6_STATE.manualCategoryLocked = false;
      el('v6-autocat-badge')?.remove();
    };
    el('tx-form')?.addEventListener('reset', resetLock);

    titleInp.addEventListener('input', () => {
      if (!isV6Active() || V6_STATE.manualCategoryLocked) return;
      if (el('tx-id')?.value) return; // don't override when editing existing tx
      const hit = suggestCategory(titleInp.value);
      if (!hit || catSel.value === hit) return;
      catSel.value = hit;
      if (typeof syncSearchSelect === 'function') syncSearchSelect(catSel);
      const lbl = document.querySelector('label[for="tx-category"]');
      if (lbl && !el('v6-autocat-badge')) {
        const b = document.createElement('span');
        b.id = 'v6-autocat-badge';
        b.className = 'v6-autocat-badge';
        b.textContent = 'Auto';
        lbl.appendChild(b);
      }
    });
  }

  window.mmCheckV6DuplicateTx = async function (candidate) {
    if (!isV6Active() || !candidate) return true;
    const cDate = String(candidate.date || '').slice(0, 10);
    const cAmt = Math.round(Number(candidate.amount || 0));
    const cWallet = String(candidate.wallet_id || '');
    const cType = String(candidate.type || '');
    if (!cDate || cAmt <= 0 || !cWallet) return true;

    const dup = (state?.transactions || []).find((t) =>
      String(t.date || '').slice(0, 10) === cDate &&
      Math.round(Number(t.amount || 0)) === cAmt &&
      String(t.wallet_id || '') === cWallet &&
      String(t.type || '') === cType
    );
    if (!dup) return true;
    const msg = `Ada transaksi serupa pada ${cDate} sebesar ${fmtMoney(cAmt)} ("${dup.title || '-'}"). Tetap simpan?`;
    if (typeof confirmAction === 'function') {
      return await confirmAction('Transaksi Mirip Terdeteksi', msg);
    }
    return window.confirm(msg);
  };

  /* ------------------------------------------------------------------
   * 7. Rencana 3rd Tab: Tagihan & Langganan (hosts #doc-panel-subs + #recurring-panel)
   * ------------------------------------------------------------------ */
  function activateBudgetTab(target) {
    const view = el('view-budgets');
    if (!view) return;
    view.querySelectorAll('[data-budget-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.budgetTab === target);
    });
    el('budget-panel-limit')?.classList.toggle('hidden', target !== 'limit');
    el('budget-panel-goals')?.classList.toggle('hidden', target !== 'goals');
    el('budget-panel-subs')?.classList.toggle('hidden', target !== 'subs');
    if (target === 'subs') {
      const subsPanel = el('doc-panel-subs');
      if (subsPanel) subsPanel.classList.remove('hidden');
      const recPanel = el('recurring-panel');
      if (recPanel) recPanel.classList.remove('hidden');
      if (typeof renderSubscriptions === 'function') renderSubscriptions();
      if (typeof renderRecurringReminders === 'function') renderRecurringReminders();
    }
  }

  function mountBudgetSubsTab() {
    const view = el('view-budgets');
    if (!view) return;
    const tabBar = view.querySelector('.subtabs');
    if (!tabBar) return;

    const limBtn = tabBar.querySelector('[data-budget-tab="limit"]');
    const goalBtn = tabBar.querySelector('[data-budget-tab="goals"]');
    if (limBtn) {
      if (!V6_STATE.origBudgetLimitLabel) V6_STATE.origBudgetLimitLabel = limBtn.textContent;
      limBtn.textContent = 'Anggaran';
    }
    if (goalBtn) {
      if (!V6_STATE.origBudgetGoalsLabel) V6_STATE.origBudgetGoalsLabel = goalBtn.textContent;
      goalBtn.textContent = 'Tabungan';
    }

    if (!el('v6-budget-tab-subs')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'v6-budget-tab-subs';
      btn.className = 'subtab-btn';
      btn.dataset.budgetTab = 'subs';
      btn.textContent = 'Tagihan';
      tabBar.appendChild(btn);
      btn.addEventListener('click', () => {
        if (!isV6Active()) return;
        activateBudgetTab('subs');
      });
    } else {
      el('v6-budget-tab-subs').textContent = 'Tagihan';
      el('v6-budget-tab-subs').classList.remove('v6-hidden');
    }

    if (!V6_STATE.budgetSubsWired) {
      V6_STATE.budgetSubsWired = true;
      tabBar.querySelectorAll('[data-budget-tab="limit"], [data-budget-tab="goals"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isV6Active()) el('budget-panel-subs')?.classList.add('hidden');
        });
      });
    }

    let panel = el('budget-panel-subs');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'budget-panel-subs';
      panel.className = 'hidden';
      const goalsPanel = el('budget-panel-goals');
      if (goalsPanel && goalsPanel.parentNode) goalsPanel.parentNode.insertBefore(panel, goalsPanel.nextSibling);
      else view.appendChild(panel);
    }

    const subsPanel = el('doc-panel-subs');
    if (subsPanel && subsPanel.parentNode !== panel) {
      if (!V6_STATE.origSubsParent) {
        V6_STATE.origSubsParent = subsPanel.parentNode;
        V6_STATE.origSubsNext = subsPanel.nextSibling;
      }
      panel.appendChild(subsPanel);
    }

    const recPanel = el('recurring-panel');
    if (recPanel && recPanel.parentNode !== panel) {
      if (!V6_STATE.origRecParent) {
        V6_STATE.origRecParent = recPanel.parentNode;
        V6_STATE.origRecNext = recPanel.nextSibling;
      }
      panel.appendChild(recPanel);
    }

    const subsActive = el('v6-budget-tab-subs')?.classList.contains('active');
    panel.classList.toggle('hidden', !subsActive);
  }

  function unmountBudgetSubsTab() {
    const view = el('view-budgets');
    const limBtn = view?.querySelector('[data-budget-tab="limit"]');
    const goalBtn = view?.querySelector('[data-budget-tab="goals"]');
    if (limBtn && V6_STATE.origBudgetLimitLabel) limBtn.textContent = V6_STATE.origBudgetLimitLabel;
    if (goalBtn && V6_STATE.origBudgetGoalsLabel) goalBtn.textContent = V6_STATE.origBudgetGoalsLabel;

    el('v6-budget-tab-subs')?.classList.add('v6-hidden');
    el('budget-panel-subs')?.classList.add('hidden');

    const subsPanel = el('doc-panel-subs');
    if (subsPanel && V6_STATE.origSubsParent) {
      V6_STATE.origSubsParent.insertBefore(subsPanel, V6_STATE.origSubsNext);
    }
    const recPanel = el('recurring-panel');
    if (recPanel && V6_STATE.origRecParent) {
      V6_STATE.origRecParent.insertBefore(recPanel, V6_STATE.origRecNext);
    }
  }

  /* ------------------------------------------------------------------
   * 8. Settings 4-Group Accordion (Lossless Mount / Unmount)
   * ------------------------------------------------------------------ */
  function mountSettingsGroups() {
    const grid = document.querySelector('#view-settings > .settings-grid');
    if (!grid || el('v6-settings-groups')) return;

    const children = Array.from(grid.children).filter((c) => c.classList.contains('panel'));
    if (!children.length) return;
    V6_STATE.origSettingsOrder = children;

    const findCard = (test) => children.find((c) => test(c));
    const groupDefs = [
      {
        title: 'Akun & Keamanan',
        sub: 'Profil, password, lisensi, biometrik & referral',
        open: true,
        nodes: [
          findCard((c) => c.id === 'settings-avatar-wrap' || c.querySelector('#btn-upload-avatar')),
          findCard((c) => c.querySelector('#password-form, #new-password, #old-password') || /Ubah Password/i.test(c.textContent)),
          findCard((c) => c.id === 'set-biometric-card' || /Biometrik/i.test(c.querySelector('h3')?.textContent || '')),
          findCard((c) => c.id === 'set-plan-badge' || c.querySelector('#set-plan-details') || /Paket & Lisensi/i.test(c.querySelector('h3')?.textContent || '')),
          findCard((c) => c.id === 'set-referral-card' || c.querySelector('#btn-copy-ref-code')),
        ],
      },
      {
        title: 'Preferensi Keuangan',
        sub: 'Siklus tanggal gajian, mata uang & tampilan',
        open: false,
        nodes: [
          findCard((c) => c.id === 'font-size-switch' || c.querySelector('#set-month-start-day, #btn-save-setup') || /Setup & Management/i.test(c.querySelector('h3')?.textContent || '')),
        ],
      },
      {
        title: 'Aplikasi & Notifikasi',
        sub: 'Izin kamera, notifikasi Web Push, versi & beta',
        open: false,
        nodes: [
          findCard((c) => c.id === 'settings-permissions-wrap' || c.querySelector('#btn-perm-notif')),
          findCard((c) => c.id === 'btn-version-changelog' || c.querySelector('#btn-check-app-update')),
        ],
      },
      {
        title: 'Data & Bantuan',
        sub: 'Backup, ekspor laporan & reset akun',
        open: false,
        nodes: [
          findCard((c) => c.id === 'settings-backup-wrap' || c.querySelector('#btn-backup-excel')),
          findCard((c) => c.querySelector('#btn-reset-demo')),
        ],
      },
    ];

    const used = new Set();
    const wrap = document.createElement('div');
    wrap.id = 'v6-settings-groups';
    const chevronSvg = '<svg class="v6-settings-chevron" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>';

    groupDefs.forEach((def) => {
      const det = document.createElement('details');
      det.className = 'v6-settings-group';
      if (def.open) det.open = true;
      det.innerHTML = `
        <summary class="v6-settings-group-head">
          <div><strong>${esc(def.title)}</strong><span>${esc(def.sub)}</span></div>
          ${chevronSvg}
        </summary>
        <div class="v6-settings-group-body"></div>
      `;
      const body = det.querySelector('.v6-settings-group-body');
      def.nodes.forEach((n) => {
        if (n && !used.has(n)) {
          used.add(n);
          body.appendChild(n);
        }
      });
      if (body.children.length > 0) wrap.appendChild(det);
    });

    // Any remaining ungrouped card goes into Data & Bantuan
    const lastBody = wrap.lastElementChild?.querySelector('.v6-settings-group-body');
    children.forEach((c) => {
      if (!used.has(c) && lastBody) lastBody.appendChild(c);
    });

    grid.appendChild(wrap);
  }

  function unmountSettingsGroups() {
    const grid = document.querySelector('#view-settings > .settings-grid');
    const wrap = el('v6-settings-groups');
    if (!grid || !wrap) return;
    V6_STATE.origSettingsOrder.forEach((node) => {
      if (node) grid.appendChild(node);
    });
    wrap.remove();
  }

  function toggleGyroRowHidden(hide) {
    const btn = el('btn-perm-gyro');
    if (!btn) return;
    const row = btn.closest('.perm-item, .setting-row, .perm-row') || btn.parentElement;
    if (row) row.classList.toggle('v6-gyro-row-hidden', Boolean(hide));
  }

  function updateFabIcon(v6On) {
    const fab = el('btn-mobile-fab-tx');
    if (!fab) return;
    if (v6On) {
      if (!V6_STATE.origFabSvg) V6_STATE.origFabSvg = fab.innerHTML;
      fab.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
    } else if (V6_STATE.origFabSvg) {
      fab.innerHTML = V6_STATE.origFabSvg;
    }
  }

  function updateTalanganTabLabel(v6On) {
    const lbl = document.querySelector('#btn-tab-talangan .v3-label');
    if (!lbl) return;
    if (!V6_STATE.origTalLabel) V6_STATE.origTalLabel = lbl.textContent;
    lbl.textContent = v6On ? 'Talangan & Hutang' : V6_STATE.origTalLabel;
  }

  /* ------------------------------------------------------------------
   * 9. Public Lifecycle Hooks (called by app.js)
   * ------------------------------------------------------------------ */
  window.mmOnV6ViewChange = function (viewName) {
    if (!isV6Active()) {
      document.body.classList.remove('v6-hide-period');
      return;
    }
    const hidePeriod = viewName === 'wallets' || viewName === 'budgets' || viewName === 'settings';
    document.body.classList.toggle('v6-hide-period', hidePeriod);
    if (viewName === 'dashboard') {
      ensureDashboardCards();
      renderDashPocket();
      renderSafeToSpend();
      renderQuickTemplates();
    } else if (viewName === 'wallets') {
      ensureWalletsPocket();
      renderWalletsPocket();
    } else if (viewName === 'transactions') {
      mountBudgetSubsTab();
      renderDebts();
    } else if (viewName === 'budgets') {
      mountBudgetSubsTab();
    }
    renderNotifPopover();
    syncAvatarMenu();
  };

  window.mmOnV6TxSubtab = function () {
    if (!isV6Active()) return;
    const subsPanel = el('doc-panel-subs');
    if (subsPanel && subsPanel.closest('#view-transactions')) {
      mountBudgetSubsTab();
    }
    renderDebts();
  };

  window.mmRenderV6Beta = function () {
    if (!isV6Active()) return;
    if (!V6_STATE.mounted) window.mmSyncV6Beta(true);
    ensureDashboardCards();
    renderDashPocket();
    renderWalletsPocket();
    renderSafeToSpend();
    renderQuickTemplates();
    renderDebts();
    renderNotifPopover();
    syncAvatarMenu();
  };

  window.mmSyncV6Beta = function (active) {
    V6_STATE.active = Boolean(active);
    if (active) {
      ensureTopbarActions();
      ensureFabSheet();
      ensureDashboardCards();
      ensureWalletsPocket();
      ensureDebtPanel();
      mountBudgetSubsTab();
      mountSettingsGroups();
      wireAutoCategorize();
      toggleGyroRowHidden(true);
      updateTalanganTabLabel(true);
      updateFabIcon(true);
      V6_STATE.mounted = true;

      el('v6-topbar-actions')?.classList.remove('v6-hidden');
      el('v6-dash-pocket')?.classList.remove('v6-hidden');
      el('v6-wallets-pocket')?.classList.remove('v6-hidden');
      el('v6-sts-card')?.classList.remove('v6-hidden');
      el('v6-qt-strip')?.classList.remove('v6-hidden');

      window.mmRenderV6Beta();
      window.mmOnV6ViewChange(state?.currentView || 'dashboard');
    } else {
      V6_STATE.mounted = false;
      document.body.classList.remove('v6-hide-period');
      el('v6-topbar-actions')?.classList.add('v6-hidden');
      el('v6-fab-sheet')?.classList.add('v6-hidden');
      el('v6-dash-pocket')?.classList.add('v6-hidden');
      el('v6-wallets-pocket')?.classList.add('v6-hidden');
      el('v6-sts-card')?.classList.add('v6-hidden');
      el('v6-qt-strip')?.classList.add('v6-hidden');
      el('v6-debt-panel')?.classList.add('v6-hidden');
      el('v6-autocat-badge')?.remove();
      unmountBudgetSubsTab();
      unmountSettingsGroups();
      toggleGyroRowHidden(false);
      updateTalanganTabLabel(false);
      updateFabIcon(false);
    }
  };

  // Auto-mount if page reloaded while v6 beta is already active
  if (isV6Active()) {
    window.mmSyncV6Beta(true);
  }
})();
