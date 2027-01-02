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

  function fmtBalReal(n) {
    if (typeof formatMoney === 'function') return formatMoney(n);
    return `Rp ${Math.round(Number(n || 0)).toLocaleString('id-ID')}`;
  }

  function fmtBal(n) {
    if (typeof formatBalanceDisplay === 'function') return formatBalanceDisplay(n);
    return fmtBalReal(n);
  }

  function animateDigitsPerChar(node, realText, toHidden) {
    if (!node) return;
    if (node._v6DigitRaf) {
      cancelAnimationFrame(node._v6DigitRaf);
      node._v6DigitRaf = null;
    }
    const chars = Array.from(String(realText || ''));
    const digitIdxs = [];
    for (let i = 0; i < chars.length; i++) {
      if (chars[i] >= '0' && chars[i] <= '9') digitIdxs.push(i);
    }
    const finalText = toHidden ? chars.map((c) => (c >= '0' && c <= '9' ? 'x' : c)).join('') : chars.join('');
    if (!digitIdxs.length) {
      node.textContent = finalText;
      return;
    }
    const perDigitMs = Math.min(38, Math.max(20, Math.round(300 / digitIdxs.length)));
    const startTs = performance.now();
    const step = (now) => {
      const doneCount = Math.min(digitIdxs.length, Math.floor((now - startTs) / perDigitMs) + 1);
      const out = chars.slice();
      for (let k = 0; k < digitIdxs.length; k++) {
        const idx = digitIdxs[k];
        if (toHidden) {
          if (k < doneCount) out[idx] = 'x';
        } else {
          if (k >= doneCount) out[idx] = 'x';
        }
      }
      node.textContent = out.join('');
      if (doneCount < digitIdxs.length) {
        node._v6DigitRaf = requestAnimationFrame(step);
      } else {
        node.textContent = finalText;
        node._v6DigitRaf = null;
      }
    };
    node._v6DigitRaf = requestAnimationFrame(step);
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
      const selVal = parseInt(el('set-month-start-day')?.value || '', 10);
      if (selVal >= 1 && selVal <= 31) return selVal;
      const raw = parseInt(localStorage.getItem('mm_month_start_day') || '', 10);
      if (raw >= 1 && raw <= 31) return raw;
      if (typeof getMonthStartDay_ === 'function') {
        const v = parseInt(getMonthStartDay_(), 10);
        if (v >= 1 && v <= 31) return v;
      }
      return 1;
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
    const b = String(w.bank_name || '').toLowerCase();
    const hay = `${t} ${n} ${b}`;
    return t === 'investment' || t === 'investasi' || t === 'rdpu'
      || /\brdpu\b|reksadana|reksa\s*dana|saham|investasi|bibit|obligasi|deposito/.test(hay);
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
        <div class="v6-popover-head v6-notif-head">
          <div>
            <strong>Notifikasi &amp; Pengingat</strong>
            <span id="v6-notif-sub">Ringkasan terbaru</span>
          </div>
          <button type="button" class="v6-notif-read-all v6-hidden" id="v6-notif-read-all">Baca Semua</button>
        </div>
        <div id="v6-notif-list" class="v6-notif-list"></div>
        <button type="button" class="v6-popover-item" id="v6-notif-goto-plans">Buka Tagihan &amp; Langganan</button>
      </div>
      <div id="v6-avatar-popover" class="v6-popover v6-hidden" role="menu">
        <div class="v6-popover-head">
          <strong id="v6-av-name">Pengguna</strong>
          <span id="v6-av-email">-</span>
        </div>
        <button type="button" class="v6-popover-item" id="v6-av-family">Mode Family</button>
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
      activateBudgetTab('goals');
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
      if (state?.v4Mode === 'family') {
        state.v4Mode = 'personal';
        try { localStorage.setItem('mm_v4_mode', 'personal'); } catch {}
        if (typeof syncV4ModeSwitcher_ === 'function') syncV4ModeSwitcher_();
      } else {
        const famBtn = el('btn-v4-mobile-family');
        if (famBtn) {
          famBtn.click();
        } else {
          state.v4Mode = 'family';
          try { localStorage.setItem('mm_v4_mode', 'family'); } catch {}
          if (state.currentView !== 'dashboard' && typeof switchView === 'function') switchView('dashboard');
          else if (typeof syncV4ModeSwitcher_ === 'function') syncV4ModeSwitcher_();
        }
      }
      syncAvatarMenu();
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
    const uid = u.id || u.email || 'u';
    let cachedAvatar = '';
    try { cachedAvatar = localStorage.getItem(`mm_avatar_offline_v1_${uid}`) || ''; } catch {}
    const avatarSrc = (typeof getAvatarUrl === 'function' ? getAvatarUrl() : '') || u.avatar_url || u.avatar_file_id || cachedAvatar;
    const initial = String(u.name || u.email || 'U').trim().charAt(0).toUpperCase() || 'U';
    if (inner) {
      if (avatarSrc && typeof renderAvatarInto === 'function') {
        renderAvatarInto(inner, 20);
      } else if (u.avatar_url) {
        inner.innerHTML = `<img src="${esc(u.avatar_url)}" alt="Avatar"/>`;
      } else {
        inner.textContent = initial;
      }
    }
    const famSrc = el('btn-v4-mobile-family');
    const famItem = el('v6-av-family');
    if (famItem) {
      const hasFam = Boolean(el('v4-family-workspace'));
      famItem.classList.toggle('v6-hidden', !hasFam);
      famItem.textContent = state?.v4Mode === 'family' ? 'Kembali ke Mode Pribadi' : 'Mode Family';
    }
    if (nameEl) nameEl.textContent = u.name || 'Pengguna';
    if (emailEl) emailEl.textContent = u.email || '-';
    if (themeBtn) {
      const cur = document.documentElement.getAttribute('data-theme') || 'light';
      themeBtn.textContent = cur === 'dark' ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap';
    }
  }
  window.mmSyncV6Avatar = syncAvatarMenu;

  const V6_NOTIF_LOG_KEY = 'mm_v6_phone_notifs_v1';
  const V6_NOTIF_READ_KEY = 'mm_v6_read_notifs_v1';

  function readV6NotifLog() {
    try {
      const arr = JSON.parse(localStorage.getItem(V6_NOTIF_LOG_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function readV6ReadSet() {
    try {
      const arr = JSON.parse(localStorage.getItem(V6_NOTIF_READ_KEY) || '[]');
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  function saveV6ReadSet(set) {
    try {
      localStorage.setItem(V6_NOTIF_READ_KEY, JSON.stringify(Array.from(set).slice(-60)));
    } catch {}
  }

  function markV6NotifRead(key) {
    if (!key) return;
    const log = readV6NotifLog().filter((n) => (n.key || `${n.title}|${n.body}|${n.ts || ''}`) !== key);
    try { localStorage.setItem(V6_NOTIF_LOG_KEY, JSON.stringify(log)); } catch {}
    const readSet = readV6ReadSet();
    readSet.add(key);
    saveV6ReadSet(readSet);
    renderNotifPopover();
  }

  function markAllV6NotifsRead() {
    const items = collectV6NotifItems();
    const readSet = readV6ReadSet();
    items.forEach((it) => { if (it.key) readSet.add(it.key); });
    saveV6ReadSet(readSet);
    try { localStorage.setItem(V6_NOTIF_LOG_KEY, '[]'); } catch {}
    renderNotifPopover();
  }

  function pushV6NotifLog(entry) {
    if (!entry || !entry.title) return;
    try {
      const ts = Date.now();
      const title = String(entry.title);
      const body = String(entry.body || '');
      const key = `log:${ts}:${title}:${body}`;
      const list = readV6NotifLog();
      list.unshift({
        key,
        title,
        body,
        kind: String(entry.kind || 'info'),
        ts,
      });
      localStorage.setItem(V6_NOTIF_LOG_KEY, JSON.stringify(list.slice(0, 20)));
      renderNotifPopover();
    } catch {}
  }
  window.mmPushV6NotifLog = pushV6NotifLog;

  function collectV6NotifItems() {
    const readSet = readV6ReadSet();
    const items = [];
    readV6NotifLog().forEach((n) => {
      const key = n.key || `${n.title}|${n.body}|${n.ts || ''}`;
      if (!readSet.has(key)) {
        items.push({ key, title: n.title || 'Notifikasi', body: n.body || '' });
      }
    });
    (state?.notifications || []).forEach((n) => {
      const key = `srv:${n.id || n.title || ''}:${n.body || ''}`;
      if (!readSet.has(key)) {
        items.push({ key, title: n.title || 'Notifikasi', body: n.body || '' });
      }
    });
    const pendingTal = (state?.transactions || []).filter(
      (t) => t.category === 'Talangan' && String(t.status || '').toLowerCase() === 'pending'
    );
    if (pendingTal.length > 0) {
      const sum = pendingTal.reduce((s, t) => s + Number(t.amount || 0), 0);
      const key = `tal:${pendingTal.length}:${sum}`;
      if (!readSet.has(key)) {
        items.push({
          key,
          title: `${pendingTal.length} Talangan Belum Diganti`,
          body: `Total ${fmtMoney(sum)} menunggu pelunasan.`,
        });
      }
    }
    const todayD = new Date().getDate();
    (state?.debts || []).forEach((d) => {
      if (String(d.status || '') === 'paid') return;
      const due = parseInt(d.due_day || 0, 10);
      if (due >= 1 && due <= 31) {
        const diff = due - todayD;
        if (diff >= 0 && diff <= 5) {
          const key = `debt:${d.id || d.title}:${due}`;
          if (!readSet.has(key)) {
            items.push({
              key,
              title: `Cicilan Segera Jatuh Tempo: ${d.title}`,
              body: `Tgl ${due} • ${fmtMoney(d.monthly_installment || 0)}`,
            });
          }
        }
      }
    });
    const curMonth = getCurrentKantongMonthKey();
    const todayDay = new Date().getDate();
    (state?.goals || []).forEach((g) => {
      const meta = parseKantongMeta(g);
      if (meta.dueDay < 1 || meta.paidMonth === curMonth) return;
      const target = Math.max(0, Number(g.target_amount || 0));
      const amtTxt = target > 0 ? ` • ${fmtMoney(target)}` : '';
      if (todayDay >= meta.dueDay) {
        const key = `kantong-due:${g.id || g.title}:${curMonth}`;
        if (!readSet.has(key)) {
          items.push({
            key,
            title: `Tagihan Belum Dibayar: ${g.title}`,
            body: `Jatuh tempo tgl ${meta.dueDay}${amtTxt} — segera bayar!`,
          });
        }
      } else if (meta.dueDay - todayDay <= 3) {
        const key = `kantong-soon:${g.id || g.title}:${curMonth}`;
        if (!readSet.has(key)) {
          items.push({
            key,
            title: `Pengingat Tagihan: ${g.title}`,
            body: `Jatuh tempo ${meta.dueDay - todayDay} hari lagi (Tgl ${meta.dueDay})${amtTxt}.`,
          });
        }
      }
    });
    if (isTomorrowCycleStart()) {
      const startDay = getMonthStartDaySafe();
      const tm = new Date();
      tm.setDate(tm.getDate() + 1);
      const tomorrowKey = `${tm.getFullYear()}-${String(tm.getMonth() + 1).padStart(2, '0')}-${String(tm.getDate()).padStart(2, '0')}`;
      const key = `cycle-h1:${tomorrowKey}`;
      if (!readSet.has(key)) {
        items.push({
          key,
          title: `Besok Tanggal Awal Siklus (Tgl ${startDay})`,
          body: 'Siapkan pembagian gaji ke Kantong tagihan & investasi besok. Jatah harian terkunci otomatis di H+1.',
        });
      }
    }
    return items;
  }

  function checkKantongDueNotifications() {
    if (!isV6Active()) return;
    const goals = Array.isArray(state?.goals) ? state.goals : [];
    const curMonth = getCurrentKantongMonthKey();
    const now = new Date();
    const todayDay = now.getDate();
    const todayKey = `${curMonth}-${String(todayDay).padStart(2, '0')}`;
    let sentMap = {};
    try {
      sentMap = JSON.parse(localStorage.getItem('mm_v6_kantong_notif_day') || '{}') || {};
    } catch (_) {
      sentMap = {};
    }
    let changed = false;
    if (isTomorrowCycleStart()) {
      const startDay = getMonthStartDaySafe();
      const h1Key = `cycle-h1:${todayKey}`;
      if (!sentMap[h1Key]) {
        sentMap[h1Key] = 1;
        changed = true;
        const h1Title = `Besok Tanggal Awal Siklus (Tgl ${startDay})`;
        const h1Body = 'Siapkan pembagian gaji ke Kantong tagihan & investasi besok. Jatah harian terkunci otomatis di H+1.';
        if (document.visibilityState === 'visible' && typeof window.mmShowDynamicIslandNotif === 'function') {
          window.mmShowDynamicIslandNotif({
            kind: 'talangan',
            title: h1Title,
            subtitle: h1Body,
            amountText: `H-1`,
          });
        } else if (('Notification' in window) && Notification.permission === 'granted' && localStorage.getItem('mm_perm_notif') !== 'disabled') {
          try {
            new Notification(h1Title, {
              body: h1Body,
              icon: './assets/icon-192.png',
              badge: './assets/icon.svg',
              tag: h1Key,
            });
          } catch (_) {}
        }
      }
    }
    goals.forEach((g) => {
      const meta = parseKantongMeta(g);
      if (meta.dueDay < 1 || meta.paidMonth === curMonth || todayDay < meta.dueDay) return;
      const dedupeKey = `${g.id || g.title}:${todayKey}`;
      if (sentMap[dedupeKey]) return;
      sentMap[dedupeKey] = 1;
      changed = true;
      const target = Math.max(0, Number(g.target_amount || 0));
      const title = `Tagihan Belum Dibayar: ${g.title || 'Kantong'}`;
      const body = `Jatuh tempo tgl ${meta.dueDay}${target > 0 ? ` • ${fmtMoney(target)}` : ''} — segera bayar!`;
      if (document.visibilityState === 'visible' && typeof window.mmShowDynamicIslandNotif === 'function') {
        window.mmShowDynamicIslandNotif({
          kind: 'talangan',
          title,
          subtitle: `Jatuh tempo tgl ${meta.dueDay} — segera bayar!`,
          amountText: target > 0 ? fmtMoney(target) : '',
        });
      } else if (('Notification' in window) && Notification.permission === 'granted' && localStorage.getItem('mm_perm_notif') !== 'disabled') {
        try {
          new Notification(title, {
            body,
            icon: './assets/icon-192.png',
            badge: './assets/icon.svg',
            tag: `kantong-due-${g.id || g.title}-${todayKey}`,
          });
        } catch (_) {}
      }
    });
    if (changed) {
      try {
        localStorage.setItem('mm_v6_kantong_notif_day', JSON.stringify(sentMap));
      } catch (_) {}
    }
  }

  function renderNotifPopover() {
    checkKantongDueNotifications();
    const items = collectV6NotifItems();
    const badge = el('v6-tb-bell-badge');
    if (badge) {
      badge.textContent = items.length > 9 ? '9+' : String(items.length);
      badge.classList.toggle('v6-hidden', items.length === 0);
    }
    const readAllBtn = el('v6-notif-read-all');
    if (readAllBtn) {
      readAllBtn.classList.toggle('v6-hidden', items.length === 0);
      if (!readAllBtn.dataset.wired) {
        readAllBtn.dataset.wired = '1';
        readAllBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          markAllV6NotifsRead();
        });
      }
    }
    const list = el('v6-notif-list');
    const sub = el('v6-notif-sub');
    if (sub) sub.textContent = items.length ? `${items.length} belum dibaca` : 'Semua sudah dibaca';
    if (!list) return;
    if (!items.length) {
      list.innerHTML = `<div class="v6-notif-item"><span>Tidak ada notifikasi atau tagihan mendesak saat ini.</span></div>`;
      return;
    }
    list.innerHTML = items.slice(0, 12).map((it) => `
      <div class="v6-notif-item">
        <div class="v6-notif-item-text">
          <strong>${esc(it.title)}</strong>
          <span>${esc(it.body)}</span>
        </div>
        <button type="button" class="v6-notif-read-btn" data-v6-read-notif="${esc(it.key)}" title="Tandai dibaca">Dibaca</button>
      </div>
    `).join('');
    list.querySelectorAll('[data-v6-read-notif]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        markV6NotifRead(btn.getAttribute('data-v6-read-notif'));
      });
    });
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
            <strong>Catat Cepat</strong>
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
            window.__mmAutoScanReceipt = true;
            if (typeof openTxModal === 'function') openTxModal();
            const cam = el('tx-receipt-camera');
            if (cam) {
              cam.value = '';
              cam.click();
            }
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

  /* ------------------------------------------------------------------
   * Kantong (Bank Jago-style Pockets) Helpers — stored in state.goals
   * ------------------------------------------------------------------ */
  const KANTONG_META_RE = /\[kantong:([a-z_]+);due:(\d+);locked:([01])(?:;paid:([0-9-]*))?\]\s*/i;
  const KANTONG_TX_TAG_RE = /\[Kantong:\s*([^\]]+)\]/i;
  let _v6KantongFilter = 'all';

  function getCurrentKantongMonthKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function formatRpDigits(val) {
    const digits = String(val ?? '').replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
    if (!digits) return '';
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function parseRpDigits(val) {
    return Math.max(0, Number(String(val ?? '').replace(/[^0-9]/g, '')) || 0);
  }

  function wireRpInput(inp) {
    if (!inp || inp.dataset.rpWired) return;
    inp.dataset.rpWired = '1';
    inp.addEventListener('input', () => {
      const start = inp.selectionStart ?? inp.value.length;
      const digitsBefore = inp.value.slice(0, start).replace(/[^0-9]/g, '').length;
      const formatted = formatRpDigits(inp.value);
      inp.value = formatted;
      let pos = 0;
      let seen = 0;
      while (pos < formatted.length && seen < digitsBefore) {
        if (/[0-9]/.test(formatted[pos])) seen++;
        pos++;
      }
      try { inp.setSelectionRange(pos, pos); } catch (_) {}
    });
  }

  function parseKantongMeta(goal) {
    const raw = String(goal?.notes || '');
    const m = raw.match(KANTONG_META_RE);
    const type = m ? (['tagihan', 'tabungan', 'terkunci'].includes(m[1].toLowerCase()) ? m[1].toLowerCase() : 'tabungan') : 'tabungan';
    const dueDay = m ? Math.max(0, Math.min(31, Number(m[2] || 0))) : 0;
    const locked = m ? m[3] === '1' : type === 'terkunci';
    const paidMonth = m && m[4] ? m[4] : '';
    const cleanNotes = raw.replace(KANTONG_META_RE, '').trim();
    return { type, dueDay, locked, paidMonth, cleanNotes };
  }

  function buildKantongNotes(meta, cleanNotes) {
    const type = ['tagihan', 'tabungan', 'terkunci'].includes(meta?.type) ? meta.type : 'tabungan';
    const due = Math.max(0, Math.min(31, Number(meta?.dueDay || 0)));
    const locked = meta?.locked || type === 'terkunci' ? 1 : 0;
    const paid = String(meta?.paidMonth || '').trim();
    const body = String(cleanNotes || '').trim();
    return `[kantong:${type};due:${due};locked:${locked}${paid ? `;paid:${paid}` : ''}]${body ? ' ' + body : ''}`;
  }

  function getTotalKantongBalance() {
    const goals = Array.isArray(state?.goals) ? state.goals : [];
    return goals.reduce((sum, g) => sum + Math.max(0, Number(g?.current_amount || 0)), 0);
  }

  function getKantongReservedByWallet() {
    const map = {};
    const goals = Array.isArray(state?.goals) ? state.goals : [];
    goals.forEach((g) => {
      const wid = String(g?.wallet_id || '').trim();
      if (!wid) return;
      map[wid] = (map[wid] || 0) + Math.max(0, Number(g?.current_amount || 0));
    });
    return map;
  }

  function getWalletAvailableBalance(walletId, balances) {
    const bMap = balances || getWalletBalancesSafe();
    const reserved = getKantongReservedByWallet();
    return Math.max(0, Number(bMap[walletId] || 0) - Number(reserved[walletId] || 0));
  }

  function getLiquidWalletsTotal() {
    const wallets = Array.isArray(state?.wallets) ? state.wallets : [];
    const balances = getWalletBalancesSafe();
    return wallets.filter((w) => !isInvestmentWallet(w)).reduce((s, w) => s + Number(balances[w.id] || 0), 0);
  }

  function getFreeLiquidBalance() {
    return Math.max(0, getLiquidWalletsTotal() - getTotalKantongBalance());
  }

  function isKantongExpenseTx(tx) {
    if (!tx) return false;
    return KANTONG_TX_TAG_RE.test(String(tx.notes || ''));
  }

  function buildPocketWalletHtml(wallets, balances, opts = {}) {
    const list = Array.isArray(wallets) ? wallets : [];
    const maxShow = opts.maxCards > 0 ? opts.maxCards : list.length;
    const shown = list.slice(0, maxShow);
    const cashList = list.filter((w) => !isInvestmentWallet(w));
    const rawLiquidTotal = cashList.reduce((s, w) => s + Number(balances[w.id] || 0), 0);
    const kantongTotal = getTotalKantongBalance();
    const total = Math.max(0, rawLiquidTotal - kantongTotal);
    const selectedId = opts.selectedId || '';
    const isHidden = Boolean(state?.hideBalance);

    const reservedByWallet = getKantongReservedByWallet();
    const cardsHtml = shown.length
      ? shown.map((w, idx) => {
          const rawBal = Number(balances[w.id] || 0);
          const bal = isInvestmentWallet(w) ? rawBal : Math.max(0, rawBal - Number(reservedByWallet[w.id] || 0));
          const selCls = selectedId && w.id === selectedId ? 'is-selected' : '';
          const bankTag = w.bank_name && String(w.bank_name).toLowerCase() !== String(w.name || '').toLowerCase()
            ? `<small class="v6-pc-bank">${esc(w.bank_name)}</small>`
            : '';
          return `<button type="button" class="v6-pocket-card v6-pc-${idx % 5} ${selCls}" data-v6-pocket-wallet="${esc(w.id)}">
            <span class="v6-pc-left"><span class="v6-pc-name">${esc(w.name || 'Dompet')}</span>${bankTag}</span>
            <span class="v6-pc-bal mono" data-v6-real="${esc(fmtBalReal(bal))}">${fmtBal(bal)}</span>
          </button>`;
        }).join('')
      : `<div class="v6-pocket-card v6-pc-0">
          <span class="v6-pc-left"><span class="v6-pc-name">Belum ada dompet</span></span>
          <span class="v6-pc-bal mono" data-v6-real="${esc(fmtBalReal(0))}">${fmtBal(0)}</span>
        </div>`;

    const extraCount = list.length > maxShow ? list.length - maxShow : 0;
    const subLabel = extraCount > 0
      ? `Total Saldo · +${extraCount} dompet lainnya`
      : 'Total Saldo';
    const kantongSubHtml = kantongTotal > 0
      ? `<div class="v6-wb-kantong-sub">Terpisah di Kantong: <b data-v6-real="${esc(fmtBalReal(kantongTotal))}">${fmtBal(kantongTotal)}</b></div>`
      : '';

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
              <path d="M0,24 L0,16 Q0,8 10,8 L84,8 Q98,8 106,3 Q112,0 120,0 L220,0 Q228,0 234,3 Q242,8 256,8 L330,8 Q340,8 340,16 L340,24 Z" fill="#1E130E"/>
            </svg>
            <div class="v6-pocket-flap-inner">
              <div class="v6-pocket-total mono" data-v6-real="${esc(fmtBalReal(total))}">${fmtBal(total)}</div>
              <div class="v6-pocket-sub">${esc(subLabel)}</div>
              ${kantongSubHtml}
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

  function toggleBalanceDirectV6() {
    if (typeof state !== 'object') return;
    state.hideBalance = !state.hideBalance;
    state.hideTransactions = false;
    try {
      localStorage.setItem('mm_hide_balance', state.hideBalance ? '1' : '0');
      localStorage.setItem('mm_hide_transactions', '0');
    } catch {}
    if (typeof updateBalanceEyeIcon === 'function') updateBalanceEyeIcon();
    document.querySelectorAll('[data-v6-pocket-eye]').forEach((btn) => {
      btn.innerHTML = state.hideBalance ? POCKET_EYE_CLOSED : POCKET_EYE_OPEN;
      btn.classList.remove('is-popping');
      void btn.offsetWidth;
      btn.classList.add('is-popping');
    });
    const topEye = el('btn-toggle-balance');
    if (topEye) {
      topEye.classList.remove('is-popping');
      void topEye.offsetWidth;
      topEye.classList.add('is-popping');
    }
    const hideNow = Boolean(state.hideBalance);
    document.querySelectorAll('[data-v6-real]').forEach((node) => {
      const real = node.getAttribute('data-v6-real') || '';
      if (real) animateDigitsPerChar(node, real, hideNow);
    });
    const kpiEl = el('kpi-total-balance');
    if (kpiEl) {
      const wallets = Array.isArray(state?.wallets) ? state.wallets : [];
      const cashWallets = wallets.filter((w) => !isInvestmentWallet(w));
      const balances = getWalletBalancesSafe();
      const total = cashWallets.reduce((s, w) => s + Number(balances[w.id] || 0), 0);
      const realKpi = fmtBalReal(total);
      kpiEl.setAttribute('data-v6-real', realKpi);
      animateDigitsPerChar(kpiEl, realKpi, hideNow);
    }
    if (V6_STATE.balAnimTimer) clearTimeout(V6_STATE.balAnimTimer);
    V6_STATE.balAnimTimer = setTimeout(() => {
      document.querySelectorAll('.is-popping').forEach((n) => n.classList.remove('is-popping'));
      if (typeof renderPortfolioPanel === 'function') renderPortfolioPanel();
    }, 380);
  }
  window.mmToggleBalanceV6 = toggleBalanceDirectV6;

  const DI_SVGS = {
    income: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M17 7 7 17"/><path d="M17 17H7V7"/></svg>',
    expense: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>',
    transfer: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l4 4-4 4"/><path d="M3 7h18"/><path d="M7 21l-4-4 4-4"/><path d="M21 17H3"/></svg>',
    talangan: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    debt_pay: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    talangan_repay: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg>',
  };

  const DI_LABELS = {
    income: 'MASUK',
    expense: 'KELUAR',
    transfer: 'TRANSFER',
    talangan: 'TALANGAN',
    debt_pay: 'CICILAN',
    talangan_repay: 'LUNAS',
  };

  function isDynamicIslandDevice() {
    try {
      const ua = navigator.userAgent || '';
      const isIphone = /iPhone/i.test(ua);
      if (!isIphone) return false;
      const w = Math.min(window.screen?.width || 0, window.screen?.height || 0);
      const h = Math.max(window.screen?.width || 0, window.screen?.height || 0);
      const diSizes = ['393x852', '430x932', '402x874', '440x956'];
      if (diSizes.includes(`${w}x${h}`)) return true;
      const probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none';
      document.body.appendChild(probe);
      const insetTop = probe.getBoundingClientRect().height || 0;
      probe.remove();
      return insetTop >= 54;
    } catch {
      return false;
    }
  }

  function showDynamicIslandNotif(opts = {}) {
    if (!document.body) return;
    let di = el('v6-dynamic-island');
    if (!di) {
      di = document.createElement('div');
      di.id = 'v6-dynamic-island';
      di.className = 'v6-di';
      di.setAttribute('role', 'status');
      di.setAttribute('aria-live', 'polite');
      di.innerHTML = '<div class="v6-di-icon"></div><div class="v6-di-body"><div class="v6-di-head"><span class="v6-di-badge"></span><span class="v6-di-title"></span></div><div class="v6-di-sub"></div></div><div class="v6-di-amt mono"></div>';
      document.body.appendChild(di);
      di.addEventListener('click', () => {
        if (di._hideTimer) clearTimeout(di._hideTimer);
        di.classList.remove('is-expanded');
        di.classList.add('is-collapsing');
      });
    }
    di.classList.toggle('is-di-hw', isDynamicIslandDevice());
    const kind = DI_SVGS[opts.kind] ? opts.kind : 'expense';
    di.dataset.kind = kind;
    di.querySelector('.v6-di-icon').innerHTML = DI_SVGS[kind];
    const diBadgeRaw = DI_LABELS[kind] || 'INFO';
    const diTitleRaw = String(opts.title || 'Transaksi');
    const diSubRaw = String(opts.subtitle || '');
    di.querySelector('.v6-di-badge').textContent = typeof window.mmT === 'function' ? window.mmT(diBadgeRaw) : diBadgeRaw;
    di.querySelector('.v6-di-title').textContent = typeof window.mmT === 'function' ? window.mmT(diTitleRaw) : diTitleRaw;
    di.querySelector('.v6-di-sub').textContent = typeof window.mmT === 'function' ? window.mmT(diSubRaw) : diSubRaw;
    di.querySelector('.v6-di-amt').textContent = String(opts.amountText || '');

    if (di._hideTimer) clearTimeout(di._hideTimer);
    if (di._resetTimer) clearTimeout(di._resetTimer);
    di.classList.remove('is-expanded', 'is-collapsing');
    requestAnimationFrame(() => {
      di.classList.add('is-expanded');
    });
    di._hideTimer = setTimeout(() => {
      di.classList.remove('is-expanded');
      di.classList.add('is-collapsing');
      di._resetTimer = setTimeout(() => {
        di.classList.remove('is-collapsing');
      }, 360);
    }, 3400);
  }
  window.mmShowDynamicIslandNotif = showDynamicIslandNotif;

  function ensureDashboardCards() {
    const kasPanel = el('dash-panel-kas') || el('view-dashboard');
    if (!kasPanel) return;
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
    if (pocket.parentNode !== kasPanel) kasPanel.insertBefore(pocket, kasPanel.firstChild);
    if (sts.parentNode !== kasPanel) kasPanel.appendChild(sts);
  }

  function renderDashPocket() {
    const host = el('v6-dash-pocket');
    if (!host || !isV6Active()) return;
    const wallets = Array.isArray(state?.wallets) ? state.wallets : [];
    const cashWallets = wallets.filter((w) => !isInvestmentWallet(w));
    const balances = getWalletBalancesSafe();
    const rawLiquidTotal = cashWallets.reduce((s, w) => s + Number(balances[w.id] || 0), 0);
    const kantongTotal = getTotalKantongBalance();
    const total = Math.max(0, rawLiquidTotal - kantongTotal);
    const isHidden = Boolean(state?.hideBalance);

    const srcPill = el('v3-daily-ai-pill');
    const pillText = (el('v3-daily-ai-label')?.textContent || 'Hemat').trim();
    const pillCls = srcPill?.classList.contains('status-boros')
      ? 'is-boros'
      : (srcPill?.classList.contains('status-normal') ? 'is-normal' : 'is-hemat');
    const kantongPillHtml = kantongTotal > 0
      ? `<button type="button" class="v6-dbc-kantong-pill" data-v6-open-kantong="1">Kantong: <b data-v6-real="${esc(fmtBalReal(kantongTotal))}">${fmtBal(kantongTotal)}</b></button>`
      : '';

    host.innerHTML = `
      <div class="v6-dash-balance-card">
        <div class="v6-dbc-content">
          <div class="v6-dbc-top">
            <span class="v6-dbc-label">Saldo total</span>
          </div>
          <div class="v6-dbc-row">
            <strong class="v6-dbc-total mono" data-v6-real="${esc(fmtBalReal(total))}">${fmtBal(total)}</strong>
            <button type="button" class="v6-pocket-eye-btn" data-v6-pocket-eye="1" aria-label="Sembunyikan / Tampilkan Saldo" title="Sembunyikan / Tampilkan Saldo">
              ${isHidden ? POCKET_EYE_CLOSED : POCKET_EYE_OPEN}
            </button>
          </div>
          <div class="v6-dbc-foot">
            <span class="v6-dbc-sub">${cashWallets.length} Dompet Aktif</span>
            <button type="button" class="v6-pocket-pill ${pillCls}" data-v6-pocket-ai="1">${esc(pillText)}</button>
            ${kantongPillHtml}
          </div>
        </div>
        <div class="v6-dbc-art" aria-hidden="true">
          <svg viewBox="0 0 180 130" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M98 4 C118 0, 146 8, 166 22 L176 92 C154 96, 132 82, 108 86 Z" stroke="rgba(255,247,237,0.22)" stroke-width="1.4" stroke-dasharray="4 4"/>
            <path d="M46 106 C58 84, 88 76, 120 82 C136 85, 148 94, 160 112 L148 118 L140 110 L130 119 L118 111 L108 120 L96 112 L84 121 L72 112 L58 119 Z" fill="rgba(255,247,237,0.12)" stroke="rgba(255,247,237,0.88)" stroke-width="2" stroke-linejoin="round"/>
            <path d="M68 96 H120" stroke="rgba(255,247,237,0.45)" stroke-width="1.6" stroke-linecap="round"/>
            <path d="M74 103 H108" stroke="rgba(255,247,237,0.35)" stroke-width="1.6" stroke-linecap="round"/>
            <line x1="94" y1="62" x2="94" y2="82" stroke="rgba(255,247,237,0.75)" stroke-width="1.8" stroke-linecap="round"/>
            <g transform="rotate(-7 88 42)">
              <rect x="46" y="18" width="84" height="50" rx="10" fill="rgba(124,45,18,0.42)" stroke="rgba(255,247,237,0.9)" stroke-width="2"/>
              <rect x="46" y="30" width="84" height="9" fill="rgba(67,20,7,0.52)"/>
              <circle cx="62" cy="54" r="4.5" fill="rgba(255,247,237,0.9)"/>
              <circle cx="71" cy="54" r="4.5" fill="rgba(251,146,60,0.9)"/>
            </g>
            <g transform="rotate(6 146 62)">
              <rect x="122" y="42" width="46" height="36" rx="9" fill="rgba(67,20,7,0.58)" stroke="rgba(255,247,237,0.82)" stroke-width="1.8"/>
              <path d="M131 66 L139 58 L145 63 L158 51" stroke="#FED7AA" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            </g>
          </svg>
        </div>
      </div>
    `;
    host.querySelector('[data-v6-pocket-eye]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleBalanceDirectV6();
    });
    host.querySelector('[data-v6-pocket-ai]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      el('v3-daily-ai-pill')?.click();
    });
    host.querySelector('[data-v6-open-kantong]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof switchView === 'function') switchView('budgets');
      activateBudgetTab('goals');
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

    const selReserved = selWallet && !isInvestmentWallet(selWallet)
      ? Number(getKantongReservedByWallet()[selWallet.id] || 0)
      : 0;
    const selAvailBal = selWallet ? Math.max(0, Number(balances[selWallet.id] || 0) - selReserved) : 0;
    const barHtml = selWallet
      ? `<div class="v6-pocket-bar">
          <div class="v6-pb-info">
            <strong>${esc(selWallet.name)}${isPrimary ? ' ★' : ''}</strong>
            <span class="mono" data-v6-real="${esc(fmtBalReal(selAvailBal))}">${fmtBal(selAvailBal)}</span>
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
      toggleBalanceDirectV6();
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
      requestAnimationFrame(renderWalletsPocket);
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

  const CYCLE_LOCK_KEY_PREFIX = 'mm_v6_cycle_lock_v1_';

  function getCycleLockStorageKey() {
    const uid = state?.user?.id || state?.user?.email || 'local';
    return `${CYCLE_LOCK_KEY_PREFIX}${uid}`;
  }

  function getActiveCycleMeta() {
    const tKey = todayStr();
    const startDay = getMonthStartDaySafe();
    const cycle = typeof getCycleRangeForDate_ === 'function' ? getCycleRangeForDate_(tKey) : null;
    if (cycle && cycle.startKey && cycle.endKey) {
      const sp = cycle.startKey.split('-').map(Number);
      const ep = cycle.endKey.split('-').map(Number);
      const tp = tKey.split('-').map(Number);
      const startDate = new Date(sp[0], (sp[1] || 1) - 1, sp[2] || 1);
      const endDate = new Date(ep[0], (ep[1] || 1) - 1, ep[2] || 1);
      const todayDate = new Date(tp[0], (tp[1] || 1) - 1, tp[2] || 1);
      const totalDays = Math.max(1, Math.round((endDate - startDate) / 86400000) + 1);
      const daysLeft = Math.max(1, Math.round((endDate - todayDate) / 86400000) + 1);
      return { cycleId: `${cycle.startKey}|d${startDay}`, startKey: cycle.startKey, endKey: cycle.endKey, totalDays, daysLeft, startDay };
    }
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const curStart = new Date(y, now.getDate() >= startDay ? m : m - 1, startDay);
    const nextStart = new Date(curStart.getFullYear(), curStart.getMonth() + 1, startDay);
    const totalDays = Math.max(28, Math.round((nextStart - curStart) / 86400000));
    const daysLeft = Math.max(1, Math.ceil((nextStart - now) / 86400000));
    return { cycleId: `${curStart.toISOString().slice(0, 10)}|d${startDay}`, startKey: curStart.toISOString().slice(0, 10), endKey: nextStart.toISOString().slice(0, 10), totalDays, daysLeft, startDay };
  }

  function isTomorrowCycleStart() {
    const startDay = getMonthStartDaySafe();
    const tm = new Date();
    tm.setDate(tm.getDate() + 1);
    const daysInTmMonth = new Date(tm.getFullYear(), tm.getMonth() + 1, 0).getDate();
    return tm.getDate() === Math.min(startDay, daysInTmMonth);
  }

  function computeCycleNonKantongExpense(startKey, endKey) {
    const txs = Array.isArray(state?.transactions) ? state.transactions : [];
    let total = 0;
    for (let i = 0; i < txs.length; i++) {
      const tx = txs[i];
      if (!tx || tx.type !== 'expense') continue;
      if (tx.category === 'Talangan') continue;
      if (/\binvest/i.test(String(tx.category || ''))) continue;
      if (isKantongExpenseTx(tx)) continue;
      const dKey = typeof toLocalDateKey === 'function' ? toLocalDateKey(tx.date) : String(tx.date || '').slice(0, 10);
      if (dKey >= startKey && dKey <= endKey) total += Number(tx.amount || 0);
    }
    return total;
  }

  function getOrCreateCycleLock(currentFreeBalance, forceReset = false, overrideBalance = null) {
    const meta = getActiveCycleMeta();
    const tKey = todayStr();
    const key = getCycleLockStorageKey();
    let stored = null;
    try {
      stored = JSON.parse(localStorage.getItem(key) || 'null');
    } catch {}

    const cycleExpense = computeCycleNonKantongExpense(meta.startKey, tKey);
    const dynamicBasis = Math.max(0, Number(currentFreeBalance || 0)) + cycleExpense;
    const isGraceDay = tKey === meta.startKey;

    if (forceReset) {
      const lockBal = overrideBalance !== null && Number.isFinite(Number(overrideBalance))
        ? Math.max(0, Number(overrideBalance))
        : dynamicBasis;
      const entry = {
        cycleId: meta.cycleId,
        startBalance: lockBal,
        totalDays: meta.totalDays,
        lockedAt: tKey,
        manualOverride: true,
        lockedOnHPlus1: !isGraceDay,
      };
      try { localStorage.setItem(key, JSON.stringify(entry)); } catch {}
      return { ...meta, startBalance: lockBal, lockedAt: entry.lockedAt, isGraceDay: false, manualOverride: true };
    }

    if (isGraceDay) {
      if (stored && stored.cycleId === meta.cycleId && stored.manualOverride === true && Number.isFinite(Number(stored.startBalance))) {
        return { ...meta, startBalance: Math.max(0, Number(stored.startBalance)), lockedAt: stored.lockedAt || '', isGraceDay: false, manualOverride: true };
      }
      return { ...meta, startBalance: dynamicBasis, lockedAt: '', isGraceDay: true, manualOverride: false };
    }

    if (stored && stored.cycleId === meta.cycleId && (stored.lockedOnHPlus1 === true || stored.manualOverride === true) && Number.isFinite(Number(stored.startBalance))) {
      return { ...meta, startBalance: Math.max(0, Number(stored.startBalance)), lockedAt: stored.lockedAt || '', isGraceDay: false, manualOverride: Boolean(stored.manualOverride) };
    }

    const entry = {
      cycleId: meta.cycleId,
      startBalance: dynamicBasis,
      totalDays: meta.totalDays,
      lockedAt: tKey,
      lockedOnHPlus1: true,
      manualOverride: false,
    };
    try { localStorage.setItem(key, JSON.stringify(entry)); } catch {}
    return { ...meta, startBalance: dynamicBasis, lockedAt: entry.lockedAt, isGraceDay: false, manualOverride: false };
  }

  function computeTodayNonKantongExpense() {
    const tKey = todayStr();
    const txs = Array.isArray(state?.transactions) ? state.transactions : [];
    let total = 0;
    for (let i = 0; i < txs.length; i++) {
      const tx = txs[i];
      if (!tx || tx.type !== 'expense') continue;
      if (tx.category === 'Talangan') continue;
      if (isKantongExpenseTx(tx)) continue;
      const dKey = typeof toLocalDateKey === 'function' ? toLocalDateKey(tx.date) : String(tx.date || '').slice(0, 10);
      if (dKey === tKey) total += Number(tx.amount || 0);
    }
    return total;
  }

  function computeLockedDailyMetrics() {
    const freeLiquid = getFreeLiquidBalance();
    const kantongTotal = getTotalKantongBalance();
    const lock = getOrCreateCycleLock(freeLiquid, false);
    const dailyLimit = Math.floor(lock.startBalance / Math.max(1, lock.totalDays));
    const todayExpense = computeTodayNonKantongExpense();
    const remainingToday = dailyLimit - todayExpense;
    const usedPct = dailyLimit > 0 ? Math.round((todayExpense / dailyLimit) * 100) : (todayExpense > 0 ? 100 : 0);
    const status = usedPct > 100 ? 'boros' : (usedPct >= 80 ? 'mepet' : 'aman');
    return {
      freeLiquid,
      kantongTotal,
      lock,
      dailyLimit,
      todayExpense,
      remainingToday,
      usedPct,
      status,
    };
  }

  function checkDailySpendAlert(tx) {
    if (!isV6Active() || !tx || tx.type !== 'expense') return;
    if (tx.category === 'Talangan' || isKantongExpenseTx(tx)) return;
    const tKey = todayStr();
    const dKey = typeof toLocalDateKey === 'function' ? toLocalDateKey(tx.date) : String(tx.date || '').slice(0, 10);
    if (dKey !== tKey) return;

    const m = computeLockedDailyMetrics();
    if (m.dailyLimit <= 0) return;

    const tr = (s) => (typeof window.mmT === 'function' ? window.mmT(s) : s);
    let title = '';
    let body = '';
    let kind = '';
    if (m.usedPct > 100) {
      const over = Math.abs(m.remainingToday);
      title = tr('Peringatan Boros!');
      body = `Pengeluaran hari ini melebihi batas aman ${fmtBalReal(m.dailyLimit)} (+${fmtBalReal(over)})`;
      kind = 'expense';
    } else if (m.usedPct >= 80) {
      title = tr('Pengeluaran Hari Ini Mepet!');
      body = `Terpakai ${m.usedPct}% dari batas aman ${fmtBalReal(m.dailyLimit)} • Sisa ${fmtBalReal(Math.max(0, m.remainingToday))}`;
      kind = 'talangan';
    } else {
      return;
    }

    setTimeout(() => {
      if (typeof window.mmPushV6NotifLog === 'function') {
        window.mmPushV6NotifLog({ title, body, kind });
      }
      if (typeof window.mmShowDynamicIslandNotif === 'function') {
        window.mmShowDynamicIslandNotif({
          kind,
          title,
          subtitle: body,
          amountText: `${m.usedPct}%`,
        });
      } else if (typeof showToast === 'function') {
        showToast(`${title} ${body}`, m.usedPct > 100 ? 'error' : 'info');
      }
      if (m.usedPct > 100 && ('Notification' in window) && Notification.permission === 'granted' && localStorage.getItem('mm_perm_notif') !== 'disabled') {
        try {
          new Notification(title, { body, tag: `mm-v6-boros-${tKey}` });
        } catch {}
      }
    }, 950);
  }

  window.mmCheckV6DailySpendAlert = checkDailySpendAlert;
  window.mmGetV6FreeBalance = getFreeLiquidBalance;
  window.mmGetV6TotalKantong = getTotalKantongBalance;
  window.mmIsV6KantongTx = isKantongExpenseTx;
  window.mmComputeV6LockedDaily = computeLockedDailyMetrics;

  function renderSafeToSpend() {
    const card = el('v6-sts-card');
    if (!card || !isV6Active()) return;
    const m = computeLockedDailyMetrics();
    const netWorth = getTotalAssetsValue() - getTotalDebtRemaining();
    const tr = (s) => (typeof window.mmT === 'function' ? window.mmT(s) : s);

    const statusLabel = m.status === 'boros' ? 'Boros' : (m.status === 'mepet' ? 'Mepet' : 'Aman');
    const barPct = Math.max(0, Math.min(100, m.usedPct));
    const displayRemaining = m.remainingToday >= 0
      ? fmtBal(m.remainingToday)
      : `-${fmtBal(Math.abs(m.remainingToday))}`;
    const displayRealRemaining = m.remainingToday >= 0
      ? fmtBalReal(m.remainingToday)
      : `-${fmtBalReal(Math.abs(m.remainingToday))}`;
    const subStatus = m.lock.isGraceDay
      ? `Hari H Pembagian • Kunci otomatis besok (H+1)`
      : (m.status === 'boros'
          ? `Melebihi jatah ${fmtBalReal(m.dailyLimit)}/hari`
          : (m.status === 'mepet'
              ? `Hampir mencapai batas ${fmtBalReal(m.dailyLimit)}/hari`
              : `Jatah tetap ${fmtBalReal(m.dailyLimit)}/hari`));

    card.innerHTML = `
      <div class="v6-sts-top">
        <div>
          <div class="v6-sts-eyebrow">
            Aman Belanja Hari Ini
            <span class="v6-sts-status is-${m.status}">${esc(tr(statusLabel))}</span>
            <button type="button" class="v6-sts-edit-cycle" data-v6-sts-edit="1" title="Atur Saldo Siklus">Atur</button>
          </div>
          <div class="v6-sts-daily ${m.remainingToday < 0 ? 'is-over' : ''}">
            <span class="v6-sts-num" data-v6-real="${esc(displayRealRemaining)}">${displayRemaining}</span>
            <small>/ hari</small>
          </div>
        </div>
        <span class="v6-sts-pill">${m.lock.daysLeft} hari menuju tgl ${m.lock.startDay}</span>
      </div>
      <div class="v6-sts-bar is-${m.status}"><span style="width:${barPct}%"></span></div>
      <div class="v6-sts-reason">${esc(subStatus)} • Terpakai hari ini: <b data-v6-real="${esc(fmtBalReal(m.todayExpense))}">${fmtBal(m.todayExpense)}</b> (${m.usedPct}%)</div>
      <div class="v6-sts-meta">
        <span>Saldo Awal Siklus: <b data-v6-real="${esc(fmtBalReal(m.lock.startBalance))}">${fmtBal(m.lock.startBalance)}</b></span>
        <span>Dana Kantong: <b data-v6-real="${esc(fmtBalReal(m.kantongTotal))}">${fmtBal(m.kantongTotal)}</b></span>
        <span>Saldo Bebas: <b data-v6-real="${esc(fmtBalReal(m.freeLiquid))}">${fmtBal(m.freeLiquid)}</b></span>
        <span>Net Worth: <b data-v6-real="${esc(fmtBalReal(netWorth))}">${fmtBal(netWorth)}</b></span>
      </div>
    `;

    card.querySelector('[data-v6-sts-edit]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const raw = window.prompt(
        'Masukkan Saldo Bebas Awal Siklus (Rp) untuk mengunci ulang jatah harian bulan ini:',
        String(Math.round(m.freeLiquid))
      );
      if (raw === null) return;
      const num = Number(String(raw).replace(/[^0-9]/g, ''));
      if (!Number.isFinite(num) || num < 0) return;
      getOrCreateCycleLock(m.freeLiquid, true, num);
      renderSafeToSpend();
      if (typeof showToast === 'function') showToast('Saldo awal siklus diperbarui.', 'success');
    });
  }

  function populateSelectFromSource(targetSel, sourceSel) {
    if (!targetSel) return;
    if (sourceSel && sourceSel.options && sourceSel.options.length) {
      targetSel.innerHTML = Array.from(sourceSel.options)
        .map((o) => `<option value="${esc(o.value)}">${esc(o.text)}</option>`).join('');
    }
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
        <h3>Hutang &amp; Cicilan</h3>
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
        <div class="v6-nw-stat"><span>Total Aset</span><strong data-v6-real="${esc(fmtBalReal(totalAssets))}">${fmtBal(totalAssets)}</strong></div>
        <div class="v6-nw-stat is-debt"><span>Sisa Hutang</span><strong data-v6-real="${esc(fmtBalReal(totalDebt))}">${fmtBal(totalDebt)}</strong></div>
        <div class="v6-nw-stat is-net"><span>Net Worth</span><strong data-v6-real="${esc(fmtBalReal(netWorth))}">${fmtBal(netWorth)}</strong></div>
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
            <div class="v6-debt-amt"><span data-v6-real="${esc(fmtBalReal(rem))}">${fmtBal(rem)}</span><small>${tenor ? `${paidInst}/${tenor} bln` : `${pct}% lunas`}</small></div>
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
        if (typeof window.mmNotifyTxPhone === 'function') {
          window.mmNotifyTxPhone({ id: debt.id, title: debt.title, amount: payAmt, wallet_id: walletId }, { kind: 'debt_pay', remaining: nextRem });
        }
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

  function ensureKantongModals() {
    if (!el('v6-kantong-modal')) {
      const m = document.createElement('div');
      m.id = 'v6-kantong-modal';
      m.className = 'modal hidden';
      m.setAttribute('role', 'dialog');
      m.setAttribute('aria-modal', 'true');
      m.innerHTML = `
        <div class="modal-card v6-kantong-modal-card">
          <div class="panel-header" style="margin-bottom:12px">
            <h3 id="v6-km-title">Buat Kantong</h3>
            <button type="button" class="icon-btn" id="v6-km-close" aria-label="Tutup">&times;</button>
          </div>
          <form id="v6-km-form" class="v6-kantong-form">
            <input type="hidden" id="v6-km-id" value=""/>
            <div class="field">
              <label for="v6-km-name">Nama Kantong</label>
              <input id="v6-km-name" type="text" required placeholder="Misal: Kost & Listrik, Dana Hari Tua"/>
            </div>
            <div class="field">
              <label for="v6-km-type">Jenis Kantong</label>
              <select id="v6-km-type">
                <option value="tagihan">Tagihan</option>
                <option value="tabungan">Tabungan</option>
                <option value="terkunci">Terkunci</option>
              </select>
            </div>
            <div class="field">
              <label for="v6-km-wallet">Dompet Sumber</label>
              <select id="v6-km-wallet"></select>
            </div>
            <div class="form-grid-2">
              <div class="field">
                <label for="v6-km-current">Saldo Saat Ini (Rp)</label>
                <input id="v6-km-current" type="text" inputmode="numeric" placeholder="0"/>
              </div>
              <div class="field">
                <label for="v6-km-target">Target (Opsional)</label>
                <input id="v6-km-target" type="text" inputmode="numeric" placeholder="0"/>
              </div>
            </div>
            <div class="field">
              <label for="v6-km-due">Tgl Jatuh Tempo (1-31, Opsional)</label>
              <input id="v6-km-due" type="number" min="0" max="31" placeholder="0"/>
            </div>
            <div class="field">
              <label for="v6-km-notes">Catatan (Opsional)</label>
              <input id="v6-km-notes" type="text" placeholder="Keterangan singkat"/>
            </div>
            <div class="btn-row" style="justify-content:flex-end;margin-top:6px">
              <button type="button" class="btn btn-outline" id="v6-km-cancel">Batal</button>
              <button type="submit" class="btn btn-primary">Simpan Kantong</button>
            </div>
          </form>
        </div>
      `;
      document.body.appendChild(m);
      const closeKm = () => m.classList.add('hidden');
      el('v6-km-close').addEventListener('click', closeKm);
      el('v6-km-cancel').addEventListener('click', closeKm);
      m.addEventListener('click', (e) => { if (e.target === m) closeKm(); });
      wireRpInput(el('v6-km-current'));
      wireRpInput(el('v6-km-target'));
      el('v6-km-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (el('v6-km-form').dataset.busy === '1') return;
        const id = el('v6-km-id').value.trim();
        const title = el('v6-km-name').value.trim();
        if (!title) return;
        const submitBtn = el('v6-km-form').querySelector('button[type="submit"]');
        const cancelBtn = el('v6-km-cancel');
        const closeBtn = el('v6-km-close');
        const origHtml = submitBtn ? submitBtn.innerHTML : 'Simpan Kantong';
        el('v6-km-form').dataset.busy = '1';
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.innerHTML = '<span class="v6-btn-spinner" aria-hidden="true"></span><span>Memproses...</span>';
        }
        if (cancelBtn) cancelBtn.disabled = true;
        if (closeBtn) closeBtn.disabled = true;
        try {
          const type = el('v6-km-type').value || 'tabungan';
          const currentAmt = parseRpDigits(el('v6-km-current').value);
          const targetAmt = parseRpDigits(el('v6-km-target').value);
          const dueDay = Math.max(0, Math.min(31, Number(el('v6-km-due').value || 0) || 0));
          const existing = id ? (state.goals || []).find((g) => g.id === id) : null;
          const prevMeta = existing ? parseKantongMeta(existing) : null;
          const walletId = el('v6-km-wallet')?.value || existing?.wallet_id || '';
          const notes = buildKantongNotes(
            { type, dueDay, locked: type === 'terkunci', paidMonth: prevMeta?.paidMonth || '' },
            el('v6-km-notes').value
          );
          const item = {
            ...(existing || {}),
            id: id || `gl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
            title,
            wallet_id: walletId,
            target_amount: targetAmt || currentAmt,
            current_amount: currentAmt,
            notes,
          };
          await saveKantongGoal(item, !existing);
          closeKm();
        } finally {
          el('v6-km-form').dataset.busy = '0';
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = origHtml;
          }
          if (cancelBtn) cancelBtn.disabled = false;
          if (closeBtn) closeBtn.disabled = false;
        }
      });
    }

    if (!el('v6-kantong-action-modal')) {
      const a = document.createElement('div');
      a.id = 'v6-kantong-action-modal';
      a.className = 'modal hidden';
      a.setAttribute('role', 'dialog');
      a.setAttribute('aria-modal', 'true');
      a.innerHTML = `
        <div class="modal-card v6-kantong-modal-card">
          <div class="panel-header" style="margin-bottom:12px">
            <h3 id="v6-ka-title">Isi Kantong</h3>
            <button type="button" class="icon-btn" id="v6-ka-close" aria-label="Tutup">&times;</button>
          </div>
          <form id="v6-ka-form" class="v6-kantong-form">
            <input type="hidden" id="v6-ka-id" value=""/>
            <input type="hidden" id="v6-ka-mode" value="topup"/>
            <div id="v6-ka-info" class="v6-kantong-modal-info"></div>
            <div id="v6-ka-use-modes" class="subtabs hidden" style="margin-bottom:6px">
              <button type="button" class="subtab-btn active" data-ka-use="pay">Bayar Tagihan</button>
              <button type="button" class="subtab-btn" data-ka-use="return">Kembalikan ke Saldo</button>
            </div>
            <div class="field">
              <label for="v6-ka-amount">Nominal (Rp)</label>
              <input id="v6-ka-amount" type="text" inputmode="numeric" required placeholder="0"/>
            </div>
            <div class="field" id="v6-ka-wallet-field">
              <label for="v6-ka-wallet" id="v6-ka-wallet-label">Ambil dari Dompet</label>
              <select id="v6-ka-wallet"></select>
            </div>
            <div id="v6-ka-pay-fields" class="hidden">
              <div class="field">
                <label for="v6-ka-tx-title">Keterangan Transaksi</label>
                <input id="v6-ka-tx-title" type="text" placeholder="Misal: Bayar Kost Januari"/>
              </div>
            </div>
            <div class="btn-row" style="justify-content:flex-end;margin-top:6px">
              <button type="button" class="btn btn-outline" id="v6-ka-cancel">Batal</button>
              <button type="submit" class="btn btn-primary" id="v6-ka-submit">Simpan</button>
            </div>
          </form>
        </div>
      `;
      document.body.appendChild(a);
      const closeKa = () => a.classList.add('hidden');
      el('v6-ka-close').addEventListener('click', closeKa);
      el('v6-ka-cancel').addEventListener('click', closeKa);
      a.addEventListener('click', (e) => { if (e.target === a) closeKa(); });
      wireRpInput(el('v6-ka-amount'));
      a.querySelectorAll('[data-ka-use]').forEach((btn) => {
        btn.addEventListener('click', () => {
          a.querySelectorAll('[data-ka-use]').forEach((b) => b.classList.toggle('active', b === btn));
          const isPay = btn.dataset.kaUse === 'pay';
          el('v6-ka-pay-fields')?.classList.toggle('hidden', !isPay);
          el('v6-ka-wallet-field')?.classList.toggle('hidden', !isPay);
        });
      });
      el('v6-ka-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (el('v6-ka-form').dataset.busy === '1') return;
        const id = el('v6-ka-id').value;
        const mode = el('v6-ka-mode').value;
        const amount = parseRpDigits(el('v6-ka-amount').value);
        const goal = (state.goals || []).find((g) => g.id === id);
        if (!goal || amount <= 0) return;
        const submitBtn = el('v6-ka-submit');
        const cancelBtn = el('v6-ka-cancel');
        const closeBtn = el('v6-ka-close');
        const origHtml = submitBtn ? submitBtn.innerHTML : 'Simpan';
        el('v6-ka-form').dataset.busy = '1';
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.innerHTML = '<span class="v6-btn-spinner" aria-hidden="true"></span><span>Memproses...</span>';
        }
        if (cancelBtn) cancelBtn.disabled = true;
        if (closeBtn) closeBtn.disabled = true;
        try {
          const cur = Math.max(0, Number(goal.current_amount || 0));
          const meta = parseKantongMeta(goal);
          if (mode === 'topup') {
            const walletId = el('v6-ka-wallet')?.value || goal.wallet_id || '';
            const updated = { ...goal, wallet_id: walletId, current_amount: cur + amount };
            await saveKantongGoal(updated, false);
            if (typeof showToast === 'function') showToast('Dana dipisahkan ke Kantong.', 'success');
          } else {
            const useAmt = Math.min(cur, amount);
            const isPay = a.querySelector('[data-ka-use="pay"]')?.classList.contains('active');
            if (isPay) {
              const curMonth = getCurrentKantongMonthKey();
              const nextNotes = buildKantongNotes({ ...meta, paidMonth: curMonth }, meta.cleanNotes);
              const walletId = el('v6-ka-wallet')?.value || goal.wallet_id || (state.wallets?.[0]?.id || '');
              const updated = {
                ...goal,
                wallet_id: walletId || goal.wallet_id || '',
                current_amount: Math.max(0, cur - useAmt),
                notes: nextNotes,
              };
              await saveKantongGoal(updated, false);
              const txTitle = el('v6-ka-tx-title').value.trim() || `Bayar ${goal.title}`;
              const txItem = {
                id: `tra_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
                type: 'expense',
                date: todayStr(),
                title: txTitle,
                category: 'Tagihan & Utilitas',
                wallet_id: walletId,
                payment_method: 'Transfer',
                amount,
                status: 'Lunas',
                notes: `[Kantong: ${goal.title}]`,
              };
              state.transactions.push(txItem);
              if (typeof apiCall === 'function' && navigator.onLine && state?.token) {
                await apiCall('upsertItem', { module: 'transactions', item: txItem, _isNew: true }).catch(() => {});
              }
              if (typeof showToast === 'function') showToast('Pembayaran tercatat & status bulan ini Lunas.', 'success');
            } else {
              const updated = { ...goal, current_amount: Math.max(0, cur - useAmt) };
              await saveKantongGoal(updated, false);
              if (typeof showToast === 'function') showToast('Dana dikembalikan ke Saldo Bebas.', 'success');
            }
          }
          closeKa();
          if (typeof persistV4Snapshot_ === 'function') persistV4Snapshot_();
          if (typeof renderAll === 'function') renderAll();
        } finally {
          el('v6-ka-form').dataset.busy = '0';
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = origHtml;
          }
          if (cancelBtn) cancelBtn.disabled = false;
          if (closeBtn) closeBtn.disabled = false;
        }
      });
    }
  }

  async function saveKantongGoal(item, isNew) {
    if (!Array.isArray(state.goals)) state.goals = [];
    const idx = state.goals.findIndex((g) => g.id === item.id);
    if (idx !== -1) state.goals[idx] = item;
    else state.goals.push(item);
    if (typeof persistV4Snapshot_ === 'function') persistV4Snapshot_();
    if (typeof renderAll === 'function') renderAll();
    if (typeof apiCall === 'function' && navigator.onLine && state?.token && !(typeof isDemoPreview === 'function' && isDemoPreview())) {
      try {
        const res = await apiCall('upsertItem', { module: 'goals', item, _isNew: Boolean(isNew) });
        if (res?.item) {
          const i2 = state.goals.findIndex((g) => g.id === item.id);
          if (i2 !== -1) state.goals[i2] = res.item;
          if (typeof persistV4Snapshot_ === 'function') persistV4Snapshot_();
        }
      } catch (err) {
        if (typeof showToast === 'function') showToast(err?.message || 'Gagal menyimpan kantong.', 'error');
      }
    }
  }

  function openKantongModal(goal = null) {
    ensureKantongModals();
    const meta = goal ? parseKantongMeta(goal) : { type: 'tagihan', dueDay: 0, paidMonth: '', cleanNotes: '' };
    const balances = getWalletBalancesSafe();
    const cashW = (state.wallets || []).filter((w) => !isInvestmentWallet(w));
    const primaryId = localStorage.getItem('mm_v5_primary_wallet') || (cashW[0]?.id || '');
    const kmWal = el('v6-km-wallet');
    if (kmWal) {
      kmWal.innerHTML = cashW.map((w) => {
        const avail = getWalletAvailableBalance(w.id, balances);
        return `<option value="${esc(w.id)}">${esc(w.name)} (Tersedia: ${fmtBal(avail)})</option>`;
      }).join('');
      const wantId = (goal && goal.wallet_id) || primaryId;
      if (wantId && cashW.some((w) => w.id === wantId)) kmWal.value = wantId;
    }
    el('v6-km-title').textContent = goal ? 'Edit Kantong' : 'Buat Kantong';
    el('v6-km-id').value = goal ? goal.id : '';
    el('v6-km-name').value = goal ? (goal.title || '') : '';
    el('v6-km-type').value = meta.type;
    el('v6-km-current').value = goal ? formatRpDigits(Math.round(Number(goal.current_amount || 0))) : '';
    el('v6-km-target').value = goal && Number(goal.target_amount || 0) > 0 ? formatRpDigits(Math.round(Number(goal.target_amount))) : '';
    el('v6-km-due').value = meta.dueDay > 0 ? String(meta.dueDay) : '';
    el('v6-km-notes').value = meta.cleanNotes || '';
    el('v6-kantong-modal').classList.remove('hidden');
  }

  function openKantongActionModal(goal, mode) {
    ensureKantongModals();
    const cur = Math.max(0, Number(goal.current_amount || 0));
    const target = Math.max(0, Number(goal.target_amount || 0));
    const free = getFreeLiquidBalance();
    const isTopup = mode === 'topup';
    const balances = getWalletBalancesSafe();
    const cashW = (state.wallets || []).filter((w) => !isInvestmentWallet(w));
    const primaryId = localStorage.getItem('mm_v5_primary_wallet') || (cashW[0]?.id || '');
    el('v6-ka-id').value = goal.id;
    el('v6-ka-mode').value = mode;
    el('v6-ka-title').textContent = isTopup ? `Isi Kantong: ${goal.title}` : `Pakai / Bayar: ${goal.title}`;
    el('v6-ka-info').innerHTML = isTopup
      ? `Saldo Bebas: <b>${fmtBal(free)}</b> • Saldo Kantong: <b>${fmtBal(cur)}</b>`
      : `Saldo Kantong tersedia: <b>${fmtBal(cur)}</b> (tidak memotong jatah harian)`;
    const prefillAmt = isTopup ? 0 : (cur > 0 ? cur : target);
    el('v6-ka-amount').value = prefillAmt > 0 ? formatRpDigits(Math.round(prefillAmt)) : '';
    el('v6-ka-tx-title').value = `Bayar ${goal.title}`;
    const walLbl = el('v6-ka-wallet-label');
    if (walLbl) walLbl.textContent = isTopup ? 'Ambil dari Dompet' : 'Bayar dari Dompet';
    const walSel = el('v6-ka-wallet');
    if (walSel) {
      walSel.innerHTML = cashW.map((w) => {
        const avail = getWalletAvailableBalance(w.id, balances);
        return `<option value="${esc(w.id)}">${esc(w.name)} (${fmtBal(avail)})</option>`;
      }).join('');
      const wantId = goal.wallet_id || primaryId;
      if (wantId && cashW.some((w) => w.id === wantId)) walSel.value = wantId;
    }
    el('v6-ka-wallet-field')?.classList.remove('hidden');
    el('v6-ka-use-modes')?.classList.toggle('hidden', isTopup);
    el('v6-ka-pay-fields')?.classList.toggle('hidden', isTopup);
    const payBtn = document.querySelector('[data-ka-use="pay"]');
    const retBtn = document.querySelector('[data-ka-use="return"]');
    if (payBtn && retBtn) {
      payBtn.classList.add('active');
      retBtn.classList.remove('active');
    }
    el('v6-ka-submit').textContent = isTopup ? 'Isi Kantong' : 'Konfirmasi';
    el('v6-kantong-action-modal').classList.remove('hidden');
  }

  function renderKantongPanel() {
    const panel = el('v6-kantong-panel');
    if (!panel || !isV6Active()) return;
    checkKantongDueNotifications();
    const goals = Array.isArray(state?.goals) ? state.goals : [];
    const totalKantong = getTotalKantongBalance();
    const freeBal = getFreeLiquidBalance();
    const curMonth = getCurrentKantongMonthKey();
    const todayDay = new Date().getDate();
    const walletMap = {};
    (state?.wallets || []).forEach((w) => { walletMap[w.id] = w.name; });
    const filtered = goals.filter((g) => {
      if (_v6KantongFilter === 'all') return true;
      return parseKantongMeta(g).type === _v6KantongFilter;
    });

    const typeLabels = { tagihan: 'Tagihan', tabungan: 'Tabungan', terkunci: 'Terkunci' };
    const cardsHtml = filtered.length
      ? filtered.map((g) => {
          const meta = parseKantongMeta(g);
          const cur = Math.max(0, Number(g.current_amount || 0));
          const target = Math.max(0, Number(g.target_amount || 0));
          const pct = target > 0 ? Math.min(100, Math.round((cur / target) * 100)) : 0;
          let dueBadge = '';
          if (meta.dueDay > 0) {
            if (meta.paidMonth === curMonth) {
              dueBadge = '<span class="v6-k-due is-paid">Lunas</span>';
            } else if (todayDay > meta.dueDay) {
              dueBadge = `<span class="v6-k-due is-overdue">Lewat Tgl ${meta.dueDay} • Segera Bayar</span>`;
            } else if (todayDay === meta.dueDay) {
              dueBadge = '<span class="v6-k-due is-overdue">Jatuh Tempo Hari Ini</span>';
            } else if (meta.dueDay - todayDay <= 3) {
              dueBadge = `<span class="v6-k-due is-soon">H-${meta.dueDay - todayDay} (Tgl ${meta.dueDay})</span>`;
            } else {
              dueBadge = `<span class="v6-k-due">Tgl ${meta.dueDay}</span>`;
            }
          }
          const walName = g.wallet_id && walletMap[g.wallet_id] ? walletMap[g.wallet_id] : '';
          const walBadge = walName ? `<span class="v6-k-wallet">${esc(walName)}</span>` : '';
          return `
            <article class="v6-kantong-card is-${meta.type}">
              <div class="v6-k-head">
                <div>
                  <div class="v6-k-badges">
                    <span class="v6-k-type is-${meta.type}">${esc(typeLabels[meta.type] || 'Tabungan')}</span>
                    ${dueBadge}
                    ${walBadge}
                  </div>
                  <h4>${esc(g.title || 'Kantong')}</h4>
                </div>
                <div class="v6-k-amt mono" data-v6-real="${esc(fmtBalReal(cur))}">${fmtBal(cur)}</div>
              </div>
              ${target > 0 ? `
                <div class="v6-k-prog"><span style="width:${pct}%"></span></div>
                <div class="v6-k-meta"><span>Target: <b data-v6-real="${esc(fmtBalReal(target))}">${fmtBal(target)}</b></span><span>${pct}%</span></div>
              ` : ''}
              ${meta.cleanNotes ? `<p class="v6-k-note">${esc(meta.cleanNotes)}</p>` : ''}
              <div class="v6-k-actions">
                <button type="button" class="btn btn-primary v6-btn-sm v6-k-btn-isi" data-k-topup="${esc(g.id)}"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg><span>Isi</span></button>
                <button type="button" class="btn btn-outline v6-btn-sm" data-k-use="${esc(g.id)}">Pakai / Bayar</button>
                <button type="button" class="btn btn-outline v6-btn-sm" data-k-edit="${esc(g.id)}">Edit</button>
                <button type="button" class="btn btn-outline v6-btn-sm is-danger" data-k-del="${esc(g.id)}">Hapus</button>
              </div>
            </article>
          `;
        }).join('')
      : `<div class="v6-kantong-empty">Belum ada kantong. Buat kantong untuk memisahkan uang kost, listrik, air, tabungan, atau dana hari tua dari Saldo Bebas.</div>`;

    panel.innerHTML = `
      <div class="v6-kantong-hero">
        <div>
          <span class="v6-kh-label">Total Dana di Kantong</span>
          <strong class="v6-kh-val mono" data-v6-real="${esc(fmtBalReal(totalKantong))}">${fmtBal(totalKantong)}</strong>
          <span class="v6-kh-sub">${goals.length} Kantong • Saldo Bebas: <b data-v6-real="${esc(fmtBalReal(freeBal))}">${fmtBal(freeBal)}</b></span>
        </div>
        <button type="button" class="btn btn-primary v6-btn-sm" id="v6-btn-add-kantong">+ Buat Kantong</button>
      </div>
      <div class="v6-kantong-filters">
        ${['all', 'tagihan', 'tabungan', 'terkunci'].map((k) => {
          const lbl = k === 'all' ? 'Semua' : typeLabels[k];
          return `<button type="button" class="v6-kf-btn ${_v6KantongFilter === k ? 'active' : ''}" data-k-filter="${k}">${lbl}</button>`;
        }).join('')}
      </div>
      <div class="v6-kantong-grid">${cardsHtml}</div>
    `;

    el('v6-btn-add-kantong')?.addEventListener('click', () => openKantongModal(null));
    panel.querySelectorAll('[data-k-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        _v6KantongFilter = btn.dataset.kFilter || 'all';
        renderKantongPanel();
      });
    });
    panel.querySelectorAll('[data-k-topup]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = (state.goals || []).find((x) => x.id === btn.dataset.kTopup);
        if (g) openKantongActionModal(g, 'topup');
      });
    });
    panel.querySelectorAll('[data-k-use]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = (state.goals || []).find((x) => x.id === btn.dataset.kUse);
        if (g) openKantongActionModal(g, 'use');
      });
    });
    panel.querySelectorAll('[data-k-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = (state.goals || []).find((x) => x.id === btn.dataset.kEdit);
        if (g) openKantongModal(g);
      });
    });
    panel.querySelectorAll('[data-k-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.kDel;
        const ok = typeof confirmAction === 'function'
          ? await confirmAction('Hapus Kantong?', 'Saldo di dalam kantong ini akan kembali menjadi Saldo Bebas.')
          : true;
        if (!ok) return;
        state.goals = (state.goals || []).filter((x) => x.id !== id);
        if (typeof persistV4Snapshot_ === 'function') persistV4Snapshot_();
        if (typeof renderAll === 'function') renderAll();
        if (typeof apiCall === 'function' && navigator.onLine && state?.token) {
          apiCall('deleteItem', { module: 'goals', id }).catch(() => {});
        }
        if (typeof showToast === 'function') showToast('Kantong dihapus.', 'success');
      });
    });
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
      goalBtn.textContent = 'Kantong';
    }

    // Remove Patungan / Langganan / Tagihan tabs in v6 (keep v5 intact on unmount)
    el('v6-budget-tab-subs')?.classList.add('v6-hidden');
    el('budget-panel-subs')?.classList.add('hidden');
    el('recurring-panel')?.classList.add('v6-hidden');
    el('goals-subtabs')?.classList.add('v6-hidden');
    el('goals-panel-pribadi')?.classList.add('v6-hidden');
    el('goals-panel-bersama')?.classList.add('v6-hidden');

    const goalsHost = el('budget-panel-goals');
    if (goalsHost && !el('v6-kantong-panel')) {
      const kp = document.createElement('div');
      kp.id = 'v6-kantong-panel';
      kp.className = 'v6-kantong-panel';
      goalsHost.insertBefore(kp, goalsHost.firstChild);
    }
    el('v6-kantong-panel')?.classList.remove('v6-hidden');

    // Move Kantong tab before Anggaran visually in v6
    if (goalBtn && limBtn && goalBtn.compareDocumentPosition(limBtn) & Node.DOCUMENT_POSITION_PRECEDING) {
      tabBar.insertBefore(goalBtn, limBtn);
    }

    if (!V6_STATE.budgetSubsWired) {
      V6_STATE.budgetSubsWired = true;
      tabBar.querySelectorAll('[data-budget-tab="limit"], [data-budget-tab="goals"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!isV6Active()) return;
          if (btn.dataset.budgetTab === 'goals') {
            el('goals-subtabs')?.classList.add('v6-hidden');
            el('goals-panel-pribadi')?.classList.add('v6-hidden');
            el('goals-panel-bersama')?.classList.add('v6-hidden');
            renderKantongPanel();
          }
        });
      });
    }

    if (!V6_STATE.kantongInitialActivated) {
      V6_STATE.kantongInitialActivated = true;
      activateBudgetTab('goals');
    }
    renderKantongPanel();
  }

  function unmountBudgetSubsTab() {
    const view = el('view-budgets');
    const limBtn = view?.querySelector('[data-budget-tab="limit"]');
    const goalBtn = view?.querySelector('[data-budget-tab="goals"]');
    const tabBar = view?.querySelector('.subtabs');
    if (limBtn && V6_STATE.origBudgetLimitLabel) limBtn.textContent = V6_STATE.origBudgetLimitLabel;
    if (goalBtn && V6_STATE.origBudgetGoalsLabel) goalBtn.textContent = V6_STATE.origBudgetGoalsLabel;
    if (tabBar && limBtn && goalBtn) {
      tabBar.insertBefore(limBtn, goalBtn);
    }

    el('v6-kantong-panel')?.classList.add('v6-hidden');
    el('recurring-panel')?.classList.remove('v6-hidden');
    el('goals-subtabs')?.classList.remove('v6-hidden');
    el('goals-panel-pribadi')?.classList.remove('v6-hidden');
    el('goals-panel-bersama')?.classList.remove('v6-hidden');
    el('v6-budget-tab-subs')?.classList.add('v6-hidden');
    el('budget-panel-subs')?.classList.add('hidden');
    V6_STATE.kantongInitialActivated = false;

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
          n.classList.remove('v2-acc-collapsed');
          const innerHead = n.querySelector(':scope > .v2-acc-head');
          if (innerHead) innerHead.setAttribute('tabindex', '-1');
          body.appendChild(n);
        }
      });
      if (def.title === 'Aplikasi & Notifikasi' && !el('v6-webpush-card')) {
        const wpCard = document.createElement('article');
        wpCard.id = 'v6-webpush-card';
        wpCard.className = 'panel v6-settings-flat-block';
        wpCard.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
            <div>
              <strong style="font-size:0.94rem">Notifikasi Web Push</strong>
              <div id="v6-wp-status" class="muted" style="font-size:0.76rem;margin-top:2px"></div>
            </div>
            <button type="button" id="v6-btn-webpush" class="btn btn-primary v6-btn-sm">Izinkan</button>
          </div>
        `;
        body.insertBefore(wpCard, body.firstChild);
        const stEl = wpCard.querySelector('#v6-wp-status');
        const wpBtn = wpCard.querySelector('#v6-btn-webpush');
        const syncWpUi = () => {
          if (!stEl || !wpBtn) return;
          const granted = ('Notification' in window) && Notification.permission === 'granted' && localStorage.getItem('mm_perm_notif') !== 'disabled';
          stEl.textContent = granted ? 'Aktif (Web Push siap)' : 'Belum aktif';
          wpBtn.textContent = granted ? 'Nonaktifkan' : 'Izinkan';
        };
        syncWpUi();
        wpBtn?.addEventListener('click', async () => {
          if (!('Notification' in window)) {
            if (typeof showToast === 'function') showToast('Browser tidak mendukung notifikasi.', 'error');
            return;
          }
          const currentlyOn = Notification.permission === 'granted' && localStorage.getItem('mm_perm_notif') !== 'disabled';
          if (currentlyOn) {
            localStorage.setItem('mm_perm_notif', 'disabled');
            if (typeof unsubscribeWebPush === 'function' && typeof swReg !== 'undefined') {
              unsubscribeWebPush(swReg).catch(() => {});
            }
            syncWpUi();
            if (typeof showToast === 'function') showToast('Notifikasi Web Push dinonaktifkan.', 'info');
            return;
          }
          const perm = await Notification.requestPermission();
          localStorage.setItem('mm_perm_notif', perm);
          if (perm === 'granted') {
            if (typeof initServiceWorkerNotifications === 'function') await initServiceWorkerNotifications();
            if (typeof subscribeWebPush === 'function' && typeof swReg !== 'undefined') {
              await subscribeWebPush(swReg).catch(() => {});
            }
            if (typeof showToast === 'function') showToast('Notifikasi Web Push aktif!', 'success');
          } else {
            if (typeof showToast === 'function') showToast('Izin notifikasi ditolak browser.', 'error');
          }
          syncWpUi();
        });
      }
      if (body.children.length > 0) wrap.appendChild(det);
    });

    // Any remaining ungrouped card goes into Data & Bantuan
    const lastBody = wrap.lastElementChild?.querySelector('.v6-settings-group-body');
    children.forEach((c) => {
      if (!used.has(c) && lastBody) {
        c.classList.remove('v2-acc-collapsed');
        const innerHead = c.querySelector(':scope > .v2-acc-head');
        if (innerHead) innerHead.setAttribute('tabindex', '-1');
        lastBody.appendChild(c);
      }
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
  V6_STATE.lastRenderRev = -1;

  window.mmOnV6ViewChange = function (viewName) {
    if (!isV6Active()) {
      document.body.classList.remove('v6-hide-period');
      return;
    }
    const hidePeriod = viewName === 'wallets' || viewName === 'budgets' || viewName === 'settings';
    document.body.classList.toggle('v6-hide-period', hidePeriod);
    const curRev = state?._mutRev || 0;
    const dirty = V6_STATE.lastRenderRev !== curRev;
    if (viewName === 'dashboard') {
      ensureDashboardCards();
      if (dirty || !el('v6-dash-pocket')?.children.length) renderDashPocket();
      if (dirty || !el('v6-sts-card')?.children.length) renderSafeToSpend();
    } else if (viewName === 'wallets') {
      ensureWalletsPocket();
      if (dirty || !el('v6-wallets-pocket')?.children.length) renderWalletsPocket();
    } else if (viewName === 'transactions') {
      mountBudgetSubsTab();
      if (dirty || !el('v6-debt-list')?.children.length) renderDebts();
    } else if (viewName === 'budgets') {
      mountBudgetSubsTab();
    }
  };

  /* ------------------------------------------------------------------
   * 9. Asset AI Health Rating Badge & Market-Aware Next-Steps Card
   * ------------------------------------------------------------------ */
  const ASSET_AI_CACHE_KEY = 'mm_v6_asset_ai_cache_v1';
  const ASSET_AI_TTL_MS = 30 * 60 * 1000;
  const ASSET_AI_RATINGS = ['Sangat Baik', 'Baik', 'Normal', 'Jelek', 'Sangat Jelek'];
  let _assetAiInflightDigest = '';

  function ratingClassSuffix(rating) {
    switch (rating) {
      case 'Sangat Baik': return 'is-sangat-baik';
      case 'Baik': return 'is-baik';
      case 'Jelek': return 'is-jelek';
      case 'Sangat Jelek': return 'is-sangat-jelek';
      default: return 'is-normal';
    }
  }

  function ensureAssetAiElements() {
    const mainCard = document.querySelector('#wallets-panel-portfolio .asset-kpi-main');
    const grid = document.querySelector('#wallets-panel-portfolio .asset-kpi-grid');
    if (!mainCard || !grid) return null;

    let valRow = mainCard.querySelector('.v6-asset-val-row');
    const valEl = el('asset-kpi-current');
    if (!valRow && valEl) {
      valRow = document.createElement('div');
      valRow.className = 'v6-asset-val-row';
      valEl.parentNode.insertBefore(valRow, valEl);
      valRow.appendChild(valEl);
      const badge = document.createElement('span');
      badge.id = 'v6-asset-ai-badge';
      badge.className = 'v6-asset-ai-badge is-normal v6-hidden';
      badge.innerHTML = '<span class="v6-asset-ai-dot"></span><span class="v6-asset-ai-badge-text">Normal</span>';
      valRow.appendChild(badge);
    }

    let card = el('v6-asset-ai-card');
    if (!card) {
      card = document.createElement('article');
      card.id = 'v6-asset-ai-card';
      card.className = 'panel v6-asset-ai-card v6-hidden';
      card.innerHTML = `
        <div class="v6-asset-ai-head">
          <div class="v6-asset-ai-title-wrap">
            <span class="v6-asset-ai-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>
            </span>
            <strong>Analisa &amp; Saran Aset AI</strong>
            <span id="v6-asset-ai-scope" class="v6-asset-ai-scope">Semua Pasar</span>
          </div>
          <button type="button" id="v6-btn-asset-ai-refresh" class="v6-asset-ai-refresh" title="Analisa Ulang">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>
            <span>Analisa Ulang</span>
          </button>
        </div>
        <p id="v6-asset-ai-summary" class="v6-asset-ai-summary"></p>
        <div class="v6-asset-ai-steps-title">Langkah Selanjutnya</div>
        <ol id="v6-asset-ai-steps" class="v6-asset-ai-steps"></ol>
      `;
      mainCard.insertAdjacentElement('afterend', card);
      card.querySelector('#v6-btn-asset-ai-refresh')?.addEventListener('click', () => {
        renderAssetAiSection(true);
      });
    }

    return { badge: el('v6-asset-ai-badge'), card };
  }

  function unmountAssetAiElements() {
    const valRow = document.querySelector('#wallets-panel-portfolio .v6-asset-val-row');
    const valEl = el('asset-kpi-current');
    if (valRow && valEl && valRow.parentNode) {
      valRow.parentNode.insertBefore(valEl, valRow);
      valRow.remove();
    }
    el('v6-asset-ai-card')?.remove();
  }

  function collectAssetPortfolioSnapshot() {
    const marketFilter = el('asset-filter-market')?.value || 'all';
    const marketNames = {
      all: 'Semua Pasar',
      rdpu: 'RDPU',
      idx: 'Saham IDX',
      global: 'Saham Luar (US)',
      crypto: 'Crypto',
    };
    const allHoldings = Array.isArray(state?.assets)
      ? state.assets.filter((a) => (a.kind || 'holding') === 'holding')
      : [];
    const filteredHoldings = allHoldings.filter((a) => marketFilter === 'all' || a.market === marketFilter);
    const rdpuWallets = (marketFilter === 'all' || marketFilter === 'rdpu') && Array.isArray(state?.wallets)
      ? state.wallets.filter((w) => ['RDPU', 'RDPU PASAR UANG'].includes(String(w.bank_name || '').toUpperCase()))
      : [];

    const balances = typeof computeWalletBalances === 'function' ? computeWalletBalances() : {};
    const savedVals = typeof getPortfolioValues === 'function' ? getPortfolioValues() : {};
    const usdRate = Number(state?.usdIdrRate) || 16000;

    const items = [];
    let totalModal = 0;
    let totalCurrent = 0;

    rdpuWallets.forEach((w) => {
      const modal = Number(balances[w.id] || 0);
      const current = savedVals[w.id] !== undefined ? Number(savedVals[w.id]) : modal;
      if (modal <= 0 && current <= 0) return;
      const pnl = current - modal;
      const pnlPct = modal > 0 ? (pnl / modal) * 100 : 0;
      totalModal += modal;
      totalCurrent += current;
      items.push({
        symbol: String(w.name || 'RDPU'),
        market: 'rdpu',
        modal,
        current,
        pnl,
        pnlPct,
        changePct: 0,
        rsi14: null,
        ma20: 0,
        ma50: 0,
        signal: 'defensif',
      });
    });

    filteredHoldings.forEach((a) => {
      const m = typeof computeAssetMetrics === 'function' ? computeAssetMetrics(a) : null;
      if (!m) return;
      const q = m.quote || {};
      const ticker = String(a.symbol || '').replace('.JK', '').replace('-USD', '');
      totalModal += m.modalIdr;
      totalCurrent += m.currentIdr;
      items.push({
        symbol: ticker,
        rawSymbol: String(a.symbol || ''),
        market: m.market || 'idx',
        modal: m.modalIdr,
        current: m.currentIdr,
        pnl: m.pnlIdr,
        pnlPct: m.pnlPct,
        price: Number(m.livePrice || 0),
        changePct: Number(q.changePct || 0),
        rsi14: Number.isFinite(Number(q.rsi14)) && Number(q.rsi14) > 0 ? Number(q.rsi14) : null,
        ma20: Number(q.ma20 || 0),
        ma50: Number(q.ma50 || 0),
        signal: String(q.signal || 'netral').toLowerCase(),
      });
    });

    const totalPnl = totalCurrent - totalModal;
    const totalPnlPct = totalModal > 0 ? (totalPnl / totalModal) * 100 : 0;

    const byMarket = { rdpu: { modal: 0, current: 0 }, idx: { modal: 0, current: 0 }, global: { modal: 0, current: 0 }, crypto: { modal: 0, current: 0 } };
    let topWeightPct = 0;
    let bullishCount = 0;
    let bearishCount = 0;
    let overboughtCount = 0;
    let oversoldCount = 0;

    items.forEach((it) => {
      const weight = totalCurrent > 0 ? (it.current / totalCurrent) * 100 : 0;
      it.weightPct = weight;
      if (it.market !== 'rdpu' && weight > topWeightPct) topWeightPct = weight;
      if (!byMarket[it.market]) byMarket[it.market] = { modal: 0, current: 0 };
      byMarket[it.market].modal += it.modal;
      byMarket[it.market].current += it.current;
      if (it.market !== 'rdpu') {
        if (it.signal === 'naik' || (it.ma20 > 0 && it.price >= it.ma20)) bullishCount += 1;
        else if (it.signal === 'turun' || (it.ma20 > 0 && it.price < it.ma20)) bearishCount += 1;
        if (it.rsi14 !== null && it.rsi14 >= 70) overboughtCount += 1;
        if (it.rsi14 !== null && it.rsi14 <= 32) oversoldCount += 1;
      }
    });

    const activeMarkets = Object.keys(byMarket).filter((k) => byMarket[k].current > 0);
    const marketBreakdown = {};
    activeMarkets.forEach((k) => {
      const m = byMarket[k];
      marketBreakdown[k] = {
        weightPct: totalCurrent > 0 ? (m.current / totalCurrent) * 100 : 0,
        pnlPct: m.modal > 0 ? ((m.current - m.modal) / m.modal) * 100 : 0,
        pnlIdr: m.current - m.modal,
      };
    });

    const ihsg = (typeof window.ihsgChartState_ === 'object' && window.ihsgChartState_?.data)
      ? window.ihsgChartState_.data
      : null;

    // Quantitative score (0-100) grounded in return, technical breadth, diversification, and macro momentum
    const riskItems = items.filter((it) => it.market !== 'rdpu');
    const returnScore = Math.max(0, Math.min(40, 22 + totalPnlPct * 1.45));
    const techScore = riskItems.length > 0
      ? Math.max(0, Math.min(30, 15 + ((bullishCount - bearishCount) / riskItems.length) * 12 + (oversoldCount > 0 ? -1 : 0) - (overboughtCount / riskItems.length) * 4))
      : 22;
    let divScore = 10;
    if (items.length >= 6) divScore += 5;
    else if (items.length >= 3) divScore += 3;
    if (marketFilter === 'all') {
      if (activeMarkets.length >= 3) divScore += 4;
      else if (activeMarkets.length === 2) divScore += 2;
      if ((marketBreakdown.rdpu?.weightPct || 0) >= 20) divScore += 2;
    } else if (items.length >= 3) {
      divScore += 4;
    }
    if (topWeightPct > 45) divScore -= 5;
    else if (topWeightPct > 30) divScore -= 2;
    divScore = Math.max(2, Math.min(20, divScore));

    const avgChg = riskItems.length > 0
      ? riskItems.reduce((s, it) => s + it.changePct, 0) / riskItems.length
      : 0;
    const ihsgChg = (marketFilter === 'all' || marketFilter === 'idx') && ihsg && Number.isFinite(Number(ihsg.changePct))
      ? Number(ihsg.changePct)
      : avgChg;
    const macroScore = Math.max(0, Math.min(10, 5 + (avgChg * 1.1) + (ihsgChg * 0.7)));

    const totalScore = Math.round(Math.max(0, Math.min(100, returnScore + techScore + divScore + macroScore)));
    const rating = totalScore >= 80
      ? 'Sangat Baik'
      : totalScore >= 65
        ? 'Baik'
        : totalScore >= 45
          ? 'Normal'
          : totalScore >= 28
            ? 'Jelek'
            : 'Sangat Jelek';

    const byPnlAsc = items.slice().sort((a, b) => a.pnlPct - b.pnlPct);
    const byPnlDesc = items.slice().sort((a, b) => b.pnlPct - a.pnlPct);

    return {
      marketFilter,
      scopeLabel: marketNames[marketFilter] || 'Semua Pasar',
      usdRate,
      items,
      totalModal,
      totalCurrent,
      totalPnl,
      totalPnlPct,
      marketBreakdown,
      topWeightPct,
      bullishCount,
      bearishCount,
      overboughtCount,
      oversoldCount,
      ihsg,
      score: totalScore,
      rating,
      worstAsset: byPnlAsc[0] || null,
      bestAsset: byPnlDesc[0] || null,
    };
  }

  function buildFallbackAssetAdvice(snap) {
    const worst = snap.worstAsset;
    const best = snap.bestAsset;
    const rdpuW = snap.marketBreakdown.rdpu?.weightPct || 0;
    const idxInfo = snap.marketBreakdown.idx;
    const cryptoInfo = snap.marketBreakdown.crypto;
    const usInfo = snap.marketBreakdown.global;

    const pnlText = `${snap.totalPnlPct >= 0 ? '+' : ''}${snap.totalPnlPct.toFixed(1)}%`;
    let summary = '';
    if (snap.marketFilter === 'rdpu') {
      summary = `Portofolio RDPU Anda relatif stabil di ${pnlText} sebagai bantalan risiko rendah terhadap volatilitas pasar saham & kripto.`;
    } else if (snap.rating === 'Sangat Baik' || snap.rating === 'Baik') {
      summary = `Performa ${snap.scopeLabel} solid (${pnlText}) dengan tren teknikal mayoritas terjaga (${snap.bullishCount} aset positif).`;
    } else if (snap.rating === 'Normal') {
      summary = `Portofolio ${snap.scopeLabel} berada di zona wajar (${pnlText}); perlu disiplin rebalancing pada aset yang melemah.`;
    } else {
      summary = `Tekanan drawdown ${snap.scopeLabel} cukup dalam (${pnlText}) dengan ${snap.bearishCount} aset di bawah area rata-rata/tren melemah.`;
    }

    const steps = [];
    if (worst && worst.market !== 'rdpu' && worst.pnlPct <= -8) {
      const techNote = worst.rsi14 !== null && worst.rsi14 <= 35 ? ` (RSI ${worst.rsi14.toFixed(0)} jenuh jual)` : '';
      steps.push(`Evaluasi ${worst.symbol} (${worst.market.toUpperCase()} ${worst.pnlPct.toFixed(1)}%${techNote}): tahan averaging down sampai harga stabil kembali di atas MA20 dan cek fundamentalnya.`);
    } else if (worst && worst.market !== 'rdpu' && worst.pnlPct < 0) {
      steps.push(`Pantau ${worst.symbol} (${worst.pnlPct.toFixed(1)}%) — disiplin pada batas risiko dan hindari menambah posisi agresif saat momentum belum pulih.`);
    }

    if (idxInfo && idxInfo.pnlPct <= -8) {
      const ihsgText = snap.ihsg ? ` (IHSG ${Number(snap.ihsg.changePct || 0) >= 0 ? '+' : ''}${Number(snap.ihsg.changePct || 0).toFixed(2)}%)` : '';
      steps.push(`Porsi Saham IDX (${idxInfo.weightPct.toFixed(0)}%) sedang terkoreksi ${idxInfo.pnlPct.toFixed(1)}%${ihsgText}; fokuskan dana baru ke emiten berfundamental kuat secara bertahap.`);
    } else if (cryptoInfo && cryptoInfo.weightPct >= 25) {
      if (cryptoInfo.pnlPct >= 10) {
        steps.push(`Bobot Crypto cukup tinggi (${cryptoInfo.weightPct.toFixed(0)}%) dengan profit +${cryptoInfo.pnlPct.toFixed(1)}%; pertimbangkan mengunci sebagian keuntungan ke aset defensif/RDPU.`);
      } else if (cryptoInfo.pnlPct < 0) {
        steps.push(`Bobot Crypto cukup tinggi (${cryptoInfo.weightPct.toFixed(0)}%) dan sedang terkoreksi ${cryptoInfo.pnlPct.toFixed(1)}%; batasi risiko & hindari menambah posisi agresif sampai tren membaik.`);
      } else {
        steps.push(`Bobot Crypto cukup tinggi (${cryptoInfo.weightPct.toFixed(0)}%); jaga manajemen risiko ketat karena volatilitas tinggi.`);
      }
    } else if (usInfo && usInfo.weightPct > 0) {
      steps.push(`Perhatikan eksposur kurs USD/IDR (${Math.round(snap.usdRate).toLocaleString('id-ID')}) pada aset US (${usInfo.weightPct.toFixed(0)}%) sebelum menambah posisi baru.`);
    }

    if (best && best.market !== 'rdpu' && best.pnlPct >= 15) {
      const obNote = best.rsi14 !== null && best.rsi14 >= 70 ? ` (RSI ${best.rsi14.toFixed(0)} jenuh beli)` : '';
      steps.push(`Amankan sebagian keuntungan ${best.symbol} (+${best.pnlPct.toFixed(1)}%${obNote}) dengan trailing stop atau realokasi ke pos yang masih defensif.`);
    } else if (snap.marketFilter === 'all' && rdpuW < 25) {
      steps.push(`Bantalan RDPU saat ini ${rdpuW.toFixed(0)}%; jaga minimal 20–30% agar tetap fleksibel saat pasar terkoreksi.`);
    } else if (snap.topWeightPct > 35) {
      steps.push(`Konsentrasi aset terbesar mencapai ${snap.topWeightPct.toFixed(0)}%; sebar risiko agar portofolio tidak bertumpu pada satu instrumen.`);
    }

    if (steps.length < 3) {
      steps.push('Lakukan evaluasi berkala setelah Refresh Harga Live dan patuhi rencana alokasi bulanan tanpa keputusan emosional.');
    }
    return {
      rating: snap.rating,
      summary,
      next_steps: steps.slice(0, 3),
      source: 'quant',
    };
  }

  function applyAssetAiUi(snap, advice, loading) {
    const els = ensureAssetAiElements();
    if (!els || !els.badge || !els.card) return;
    const tr = (s) => (typeof window.mmT === 'function' ? window.mmT(s) : s);

    if (!snap.items.length) {
      els.badge.classList.add('v6-hidden');
      els.card.classList.remove('v6-hidden');
      el('v6-asset-ai-scope').textContent = tr(snap.scopeLabel);
      el('v6-asset-ai-summary').textContent = tr('Belum ada aset untuk dianalisa.');
      el('v6-asset-ai-steps').innerHTML = `<li>${esc(tr('Tambahkan aset pertama agar AI dapat menganalisa kondisi portofolio & pasar Anda.'))}</li>`;
      return;
    }

    const rating = ASSET_AI_RATINGS.includes(advice.rating) ? advice.rating : snap.rating;
    els.badge.className = `v6-asset-ai-badge ${ratingClassSuffix(rating)}`;
    els.badge.innerHTML = `<span class="v6-asset-ai-dot"></span><span class="v6-asset-ai-badge-text">${esc(tr(rating))}</span>`;
    els.badge.title = `${tr('Analisa & Saran Aset AI')} (${snap.score}/100)`;

    els.card.classList.remove('v6-hidden');
    el('v6-asset-ai-scope').textContent = tr(snap.scopeLabel);
    const btn = el('v6-btn-asset-ai-refresh');
    if (btn) btn.classList.toggle('is-loading', Boolean(loading));

    const summaryEl = el('v6-asset-ai-summary');
    if (summaryEl) {
      summaryEl.textContent = loading
        ? `${tr('Menganalisa portofolio & pasar...')} ${advice.summary}`
        : advice.summary;
    }
    const stepsEl = el('v6-asset-ai-steps');
    if (stepsEl) {
      const list = Array.isArray(advice.next_steps) ? advice.next_steps.slice(0, 3) : [];
      stepsEl.innerHTML = list.map((s) => `<li>${esc(s)}</li>`).join('');
    }
  }

  async function renderAssetAiSection(force = false) {
    if (!isV6Active()) return;
    const els = ensureAssetAiElements();
    if (!els) return;

    const snap = collectAssetPortfolioSnapshot();
    const fallback = buildFallbackAssetAdvice(snap);
    if (!snap.items.length) {
      applyAssetAiUi(snap, fallback, false);
      return;
    }

    const lang = typeof getEffectiveLang === 'function' ? getEffectiveLang() : 'id';
    const digest = JSON.stringify({
      m: snap.marketFilter,
      l: lang,
      c: Math.round(snap.totalCurrent / 1000),
      o: Math.round(snap.totalModal / 1000),
      a: snap.items.slice(0, 12).map((i) => [i.symbol, Math.round(i.pnlPct), i.signal]),
    });

    let cache = null;
    try {
      cache = JSON.parse(localStorage.getItem(ASSET_AI_CACHE_KEY) || 'null');
    } catch {}

    if (!force && cache && cache.digest === digest && cache.advice && (Date.now() - Number(cache.savedAt || 0)) < ASSET_AI_TTL_MS) {
      applyAssetAiUi(snap, cache.advice, false);
      return;
    }

    applyAssetAiUi(snap, fallback, false);

    const canCallAi = typeof apiCall === 'function'
      && navigator.onLine
      && state?.token
      && !(typeof isDemoPreview === 'function' && isDemoPreview())
      && typeof getTierRank === 'function'
      && getTierRank() >= 3;

    if (!canCallAi) return;
    if (_assetAiInflightDigest === digest && !force) return;

    _assetAiInflightDigest = digest;
    applyAssetAiUi(snap, fallback, true);

    const langName = lang === 'en' ? 'English' : (lang === 'ja' ? 'Japanese' : 'Bahasa Indonesia');
    const allocLine = Object.entries(snap.marketBreakdown)
      .map(([k, v]) => `${k.toUpperCase()}: bobot ${v.weightPct.toFixed(1)}%, PnL ${v.pnlPct >= 0 ? '+' : ''}${v.pnlPct.toFixed(1)}%`)
      .join(' | ');
    const holdingsLines = snap.items
      .slice()
      .sort((a, b) => b.current - a.current)
      .slice(0, 10)
      .map((i) => {
        const rsi = i.rsi14 !== null ? i.rsi14.toFixed(0) : '-';
        const maTrend = i.ma20 > 0 ? (i.price >= i.ma20 ? 'di atas MA20' : 'di bawah MA20') : '-';
        return `- ${i.symbol} (${i.market.toUpperCase()}): bobot ${i.weightPct.toFixed(1)}%, PnL ${i.pnlPct >= 0 ? '+' : ''}${i.pnlPct.toFixed(1)}%, 1D ${i.changePct >= 0 ? '+' : ''}${i.changePct.toFixed(2)}%, RSI14=${rsi}, ${maTrend}, sinyal=${i.signal}`;
      })
      .join('\n');
    const ihsgLine = snap.ihsg
      ? `IHSG live: ${snap.ihsg.price || '-'} (${Number(snap.ihsg.changePct || 0) >= 0 ? '+' : ''}${Number(snap.ihsg.changePct || 0).toFixed(2)}%, RSI=${snap.ihsg.rsi14 || '-'}, sinyal=${snap.ihsg.signal || '-'})`
      : 'IHSG: data live belum dimuat';

    const prompt = [
      `Kamu adalah analis portofolio investasi disiplin. Analisa secara objektif berdasarkan kondisi pasar nyata (bukan asal).`,
      `Fokus pasar: ${snap.scopeLabel}. Kurs USD/IDR: Rp ${Math.round(snap.usdRate).toLocaleString('id-ID')}. ${ihsgLine}.`,
      `Total Nilai: Rp ${Math.round(snap.totalCurrent).toLocaleString('id-ID')}, Modal: Rp ${Math.round(snap.totalModal).toLocaleString('id-ID')}, PnL: ${snap.totalPnlPct >= 0 ? '+' : ''}${snap.totalPnlPct.toFixed(1)}%.`,
      `Alokasi pasar: ${allocLine}.`,
      `Daftar aset utama:\n${holdingsLines}`,
      `Pertimbangkan karakter tiap pasar (IDX & makro IHSG, Saham US & risiko kurs USD/IDR, Crypto volatilitas tinggi & manajemen risiko, RDPU yield stabil/bantalan kas).`,
      `Tulis summary (1 kalimat tajam berbasis data) dan tepat 3 next_steps konkret menyebut ticker & alasan teknikal/alokasi dalam bahasa ${langName}.`,
      `Field "rating" WAJIB tepat salah satu dari: "Sangat Baik", "Baik", "Normal", "Jelek", "Sangat Jelek".`,
      `Balas HANYA JSON valid tanpa markdown: {"rating":"...","summary":"...","next_steps":["...","...","..."]}`,
    ].join('\n');

    try {
      const res = await apiCall('aiAssist', {
        provider: typeof getAiProvider === 'function' ? getAiProvider() : 'openai',
        mode: 'finance_chat',
        lang,
        question: prompt,
        context: typeof buildAiFinanceContext === 'function' ? buildAiFinanceContext() : '',
      });
      const rawReply = String(res?.reply || '').trim();
      const jsonMatch = rawReply.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        const validRating = ASSET_AI_RATINGS.includes(parsed.rating) ? parsed.rating : snap.rating;
        const summary = String(parsed.summary || '').trim() || fallback.summary;
        const steps = Array.isArray(parsed.next_steps)
          ? parsed.next_steps.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 3)
          : fallback.next_steps;
        const advice = { rating: validRating, summary, next_steps: steps.length ? steps : fallback.next_steps, source: 'ai' };
        try {
          localStorage.setItem(ASSET_AI_CACHE_KEY, JSON.stringify({ digest, savedAt: Date.now(), advice }));
        } catch {}
        if (_assetAiInflightDigest === digest) {
          applyAssetAiUi(snap, advice, false);
        }
        return;
      }
      applyAssetAiUi(snap, fallback, false);
    } catch {
      applyAssetAiUi(snap, fallback, false);
    } finally {
      if (_assetAiInflightDigest === digest) _assetAiInflightDigest = '';
    }
  }

  window.mmRenderV6AssetAi = renderAssetAiSection;
  window.mmCollectV6AssetSnap = collectAssetPortfolioSnapshot;
  window.mmFallbackV6AssetAdvice = buildFallbackAssetAdvice;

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
    V6_STATE.lastRenderRev = state?._mutRev || 0;
    ensureDashboardCards();
    renderDashPocket();
    renderWalletsPocket();
    renderSafeToSpend();
    renderDebts();
    renderNotifPopover();
    syncAvatarMenu();
    try { renderKantongPanel(); } catch {}
    try { renderAssetAiSection(false); } catch {}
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

      const loaderIcon = document.querySelector('#modal-loading .v3-loader-center');
      if (loaderIcon && !loaderIcon.dataset.v6Cash) {
        loaderIcon.dataset.v6Cash = '1';
        loaderIcon.innerHTML = '<svg viewBox="0 0 64 64" width="36" height="36" aria-hidden="true"><path d="M16 18 C8 18 4 22 4 28 L4 36 C4 30 8 26 16 26 Z" fill="#FDBA74"/><path d="M4 28 C4 36 10 40 20 40 L25 40 L25 48 L18 48 C8 48 4 42 4 36 Z" fill="#FFFFFF"/><circle cx="12" cy="37" r="4.5" fill="#EA580C"/><text x="12" y="39.2" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="6.5" fill="#FFFFFF">$</text><text x="27" y="45" font-family="system-ui,sans-serif" font-weight="900" font-size="22" letter-spacing="-0.8" fill="#FFFFFF">ash</text></svg>';
      }

      if (typeof applyV3AccentColor === 'function') {
        applyV3AccentColor('#ea580c');
      }

      el('v6-topbar-actions')?.classList.remove('v6-hidden');
      el('v6-dash-pocket')?.classList.remove('v6-hidden');
      el('v6-wallets-pocket')?.classList.remove('v6-hidden');
      el('v6-sts-card')?.classList.remove('v6-hidden');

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
      unmountAssetAiElements();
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
