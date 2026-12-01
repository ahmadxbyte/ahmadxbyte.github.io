// --- v2.0.0-beta.1 IHSG (^JKSE) Wave & Candlestick Chart (Extra Tier) ---
var ihsgChartState_ = {
  mode: localStorage.getItem('mm_ihsg_chart_mode') === 'candle' ? 'candle' : 'wave',
  loading: false,
  data: null,
  error: '',
  lastFetchedAt: 0,
};

function isIhsgEligible_() {
  return typeof isBeta200Active === 'function'
    && isBeta200Active()
    && typeof getTierRank === 'function'
    && getTierRank() >= 3;
}

function buildIhsgOhlc_(stock) {
  if (Array.isArray(stock?.ohlc) && stock.ohlc.length >= 2) {
    return stock.ohlc.map((bar) => ({
      t: Number(bar.t || 0),
      o: Number(bar.o ?? bar.c ?? 0),
      h: Number(bar.h ?? Math.max(bar.o || 0, bar.c || 0)),
      l: Number(bar.l ?? Math.min(bar.o || 0, bar.c || 0)),
      c: Number(bar.c ?? bar.o ?? 0),
    }));
  }
  const spark = Array.isArray(stock?.sparkline) ? stock.sparkline.map(Number).filter((n) => !Number.isNaN(n)) : [];
  if (spark.length < 2) return [];
  return spark.map((close, idx) => {
    const prev = idx > 0 ? spark[idx - 1] : close * 0.997;
    const span = Math.max(Math.abs(close - prev) * 0.45, close * 0.0025);
    return {
      t: 0,
      o: prev,
      h: Math.max(prev, close) + span,
      l: Math.min(prev, close) - span,
      c: close,
    };
  });
}

function buildIhsgSvg_(candles, mode, isUp) {
  const W = 600;
  const H = 170;
  const padX = 14;
  const padY = 16;
  const plotW = W - padX * 2;
  const plotH = H - padY * 2;
  const lows = candles.map((b) => b.l);
  const highs = candles.map((b) => b.h);
  const minVal = Math.min(...lows);
  const maxVal = Math.max(...highs);
  const range = Math.max(maxVal - minVal, 1);
  const toY = (v) => padY + plotH - ((v - minVal) / range) * plotH;

  const gridLines = [0.2, 0.5, 0.8].map((r) => {
    const y = (padY + plotH * r).toFixed(1);
    return `<line x1="${padX}" y1="${y}" x2="${W - padX}" y2="${y}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="4 4"/>`;
  }).join('');

  if (mode === 'candle') {
    const step = plotW / candles.length;
    const bodyW = Math.max(4, Math.min(14, step * 0.56));
    const bars = candles.map((b, i) => {
      const cx = padX + step * i + step / 2;
      const yH = toY(b.h);
      const yL = toY(b.l);
      const yO = toY(b.o);
      const yC = toY(b.c);
      const bull = b.c >= b.o;
      const color = bull ? '#10b981' : '#ef4444';
      const top = Math.min(yO, yC);
      const bodyH = Math.max(2.5, Math.abs(yC - yO));
      return `
        <line x1="${cx.toFixed(1)}" y1="${yH.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${yL.toFixed(1)}" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>
        <rect x="${(cx - bodyW / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${bodyW.toFixed(1)}" height="${bodyH.toFixed(1)}" rx="2" fill="${color}"/>
      `;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${gridLines}${bars}</svg>`;
  }

  const pts = candles.map((b, i) => ({
    x: padX + (candles.length === 1 ? plotW / 2 : (i / (candles.length - 1)) * plotW),
    y: toY(b.c),
  }));
  let pathD = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i === 0 ? i : i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    pathD += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  const strokeColor = isUp === true ? '#10b981' : isUp === false ? '#ef4444' : '#8b5cf6';
  const gradId = `ihsgWaveGrad_${Math.random().toString(36).slice(2, 8)}`;
  const lastPt = pts[pts.length - 1];
  const areaD = `${pathD} L ${lastPt.x.toFixed(1)} ${H - padY} L ${pts[0].x.toFixed(1)} ${H - padY} Z`;

  return `
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      ${gridLines}
      <path d="${areaD}" fill="url(#${gradId})"/>
      <path d="${pathD}" fill="none" stroke="${strokeColor}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${lastPt.x.toFixed(1)}" cy="${lastPt.y.toFixed(1)}" r="4.5" fill="${strokeColor}" stroke="#ffffff" stroke-width="1.8"/>
    </svg>
  `;
}

function renderIhsgCard_(el) {
  if (!el) return;
  const stock = ihsgChartState_.data;
  const candles = buildIhsgOhlc_(stock);
  const priceNum = Number(stock?.price || 0);
  const changePct = Number(stock?.changePct || 0);
  const deltaClass = changePct > 0.01 ? 'up' : changePct < -0.01 ? 'down' : 'flat';
  const isUp = changePct > 0.01 ? true : changePct < -0.01 ? false : null;
  const priceText = priceNum > 0 ? priceNum.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—';
  const deltaSign = changePct > 0 ? '+' : '';
  const deltaText = stock && !stock.error ? `${deltaSign}${changePct.toFixed(2)}%` : (ihsgChartState_.loading ? 'Memuat...' : 'Siap');
  const waveIcon = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 15c2.5-6 5-6 7.5 0s5 6 7.5 0 3.5-4 5-4"/></svg>';
  const candleIcon = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v3m0 10v3M17 3v4m0 9v5"/><rect x="5" y="7" width="4" height="10" rx="1"/><rect x="15" y="7" width="4" height="9" rx="1"/></svg>';
  const refreshIcon = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>';

  let chartHtml = '';
  if (ihsgChartState_.loading && candles.length < 2) {
    chartHtml = `<div class="muted" style="padding:52px 12px;text-align:center;font-size:0.84rem">${escapeHtml(typeof t === 'function' ? t('ihsg.loading') : 'Memuat grafik IHSG (^JKSE)...')}</div>`;
  } else if (ihsgChartState_.error && candles.length < 2) {
    chartHtml = `<div class="muted" style="padding:48px 12px;text-align:center;font-size:0.84rem">${escapeHtml(ihsgChartState_.error)}</div>`;
  } else if (candles.length >= 2) {
    chartHtml = buildIhsgSvg_(candles, ihsgChartState_.mode, isUp);
  } else {
    chartHtml = '<div class="muted" style="padding:52px 12px;text-align:center;font-size:0.84rem">Belum ada data historis IHSG.</div>';
  }

  const periodLabel = candles.length >= 2
    ? (typeof t === 'function' ? t('ihsg.sessions', { count: candles.length }) : `${candles.length} sesi terakhir`)
    : 'Indeks Harga Saham Gabungan';
  const reasonText = stock?.reason ? escapeHtml(stock.reason) : 'Sumber: Yahoo Finance (^JKSE)';
  const ihsgTitle = typeof t === 'function' ? t('ihsg.title') : 'Grafik IHSG';
  const waveLabel = typeof t === 'function' ? t('ihsg.mode.wave') : 'Garis';
  const candleLabel = typeof t === 'function' ? t('ihsg.mode.candle') : 'Lilin';

  el.innerHTML = `
    <div class="v2-ihsg-head">
      <div class="v2-ihsg-title-wrap">
        <div class="v2-ihsg-title-row">
          <h3>${escapeHtml(ihsgTitle)}</h3>
          <span class="v2-ihsg-badge">^JKSE</span>
          <button type="button" class="v2-ihsg-mode-btn" data-ihsg-refresh title="Perbarui IHSG" aria-label="Perbarui IHSG">${refreshIcon}</button>
        </div>
        <div class="v2-ihsg-price-row">
          <strong class="v2-ihsg-price mono">${priceText}</strong>
          <span class="v2-ihsg-delta ${deltaClass} mono">${deltaText}</span>
        </div>
      </div>
      <div class="v2-ihsg-mode-switch" role="tablist" aria-label="Mode Grafik IHSG">
        <button type="button" class="v2-ihsg-mode-btn ${ihsgChartState_.mode === 'wave' ? 'active' : ''}" data-ihsg-mode="wave">${waveIcon}<span>${escapeHtml(waveLabel)}</span></button>
        <button type="button" class="v2-ihsg-mode-btn ${ihsgChartState_.mode === 'candle' ? 'active' : ''}" data-ihsg-mode="candle">${candleIcon}<span>${escapeHtml(candleLabel)}</span></button>
      </div>
    </div>
    <div class="v2-ihsg-chart-box">${chartHtml}</div>
    <div class="v2-ihsg-foot">
      <span>${periodLabel}</span>
      <span>${reasonText}</span>
    </div>
  `;
}

function renderAllIhsgCards_() {
  renderIhsgCard_($('v2-ihsg-portfolio-card'));
  renderIhsgCard_($('v2-ihsg-watch-card'));
}

async function loadIhsgData_(force = false) {
  if (!isIhsgEligible_() || ihsgChartState_.loading) return;
  ihsgChartState_.loading = true;
  ihsgChartState_.error = '';
  renderAllIhsgCards_();

  if ((typeof isDemoPreview === 'function' && isDemoPreview()) || (typeof isOnlineMode === 'function' && !isOnlineMode())) {
    const sampleCloses = [7120, 7158, 7142, 7190, 7225, 7208, 7246, 7275, 7252, 7298, 7334, 7318, 7360, 7392];
    ihsgChartState_.data = {
      symbol: '^JKSE',
      price: 7392.45,
      changePct: 0.43,
      reason: 'Mode Pratinjau • Di atas MA20',
      sparkline: sampleCloses,
    };
    ihsgChartState_.lastFetchedAt = Date.now();
    ihsgChartState_.loading = false;
    renderAllIhsgCards_();
    return;
  }

  try {
    const res = await apiCall('analyzeStocks', { symbols: ['^JKSE'], force: !!force });
    const item = Array.isArray(res?.stocks) ? res.stocks[0] : null;
    if (item && !item.error) {
      ihsgChartState_.data = item;
      ihsgChartState_.lastFetchedAt = Date.now();
    } else {
      ihsgChartState_.error = item?.error || 'Data IHSG belum tersedia.';
    }
  } catch (err) {
    ihsgChartState_.error = err?.message || 'Gagal memuat IHSG.';
  } finally {
    ihsgChartState_.loading = false;
    renderAllIhsgCards_();
  }
}

function syncIhsgCards_(fetchIfNeeded = false) {
  const eligible = isIhsgEligible_();
  const portCard = $('v2-ihsg-portfolio-card');
  const watchCard = $('v2-ihsg-watch-card');
  if (portCard) portCard.classList.toggle('hidden', !eligible);
  if (watchCard) watchCard.classList.toggle('hidden', !eligible);
  if (!eligible) return;
  renderAllIhsgCards_();
  const isWalletView = typeof state !== 'undefined' && state.currentView === 'wallets';
  if (!fetchIfNeeded && !isWalletView) return;
  const stale = !ihsgChartState_.data || (Date.now() - ihsgChartState_.lastFetchedAt > 180000);
  if ((fetchIfNeeded || stale) && !ihsgChartState_.loading) {
    loadIhsgData_(false);
  }
}

document.addEventListener('click', (ev) => {
  const modeBtn = ev.target.closest('[data-ihsg-mode]');
  if (modeBtn) {
    const nextMode = modeBtn.dataset.ihsgMode === 'candle' ? 'candle' : 'wave';
    if (ihsgChartState_.mode !== nextMode) {
      ihsgChartState_.mode = nextMode;
      localStorage.setItem('mm_ihsg_chart_mode', nextMode);
      renderAllIhsgCards_();
      if (typeof renderStocks === 'function') renderStocks();
      if (typeof renderPortfolioPanel === 'function') renderPortfolioPanel();
    }
    return;
  }
  if (ev.target.closest('[data-ihsg-refresh]')) {
    loadIhsgData_(true);
  }
});
