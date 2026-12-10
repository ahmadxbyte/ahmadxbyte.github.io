import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execSync } from 'node:child_process';
import { transformSync } from 'esbuild';

const ROOT = process.cwd();
const useDist = process.argv.includes('--dist');
const BASE = useDist ? path.join(ROOT, 'public-dist') : ROOT;

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

// 1. Syntax check all JS files
const jsFiles = ['i18n.js', 'app.js', 'sw.js'];
const srcDir = path.join(BASE, 'src');
if (fs.existsSync(srcDir)) {
  for (const f of fs.readdirSync(srcDir)) {
    if (f.endsWith('.js')) jsFiles.push(path.join('src', f));
  }
}
for (const rel of jsFiles) {
  const full = path.join(BASE, rel);
  if (fs.existsSync(full)) {
    execSync(`node --check "${full}"`, { stdio: 'inherit' });
  }
}
console.log(`✓ Syntax check passed (${jsFiles.length} JS files, target=${useDist ? 'public-dist' : 'source'})`);

// 2. CSS syntax check via esbuild
for (const cssRel of ['styles.css', 'styles-v2.css', 'styles-v3.css']) {
  const cssPath = path.join(BASE, cssRel);
  if (fs.existsSync(cssPath)) {
    const cssSrc = fs.readFileSync(cssPath, 'utf8');
    transformSync(cssSrc, { loader: 'css', minify: true });
  }
}
console.log('✓ CSS parse & minify check passed (styles.css, styles-v2.css & styles-v3.css)');

// 3. i18n parity check (only on un-obfuscated source)
const html = fs.readFileSync(path.join(BASE, 'index.html'), 'utf8');
if (!useDist) {
  const i18nSrc = fs.readFileSync(path.join(ROOT, 'i18n.js'), 'utf8');
  const dict = vm.runInNewContext(`${i18nSrc}; I18N_DICT;`, {
    localStorage: { getItem: () => 'id', setItem: () => {} },
    document: { documentElement: {} },
  });
  const langs = Object.keys(dict);
  const idKeys = Object.keys(dict.id);
  for (const l of langs) {
    const missing = idKeys.filter((k) => !(k in dict[l]));
    assert(missing.length === 0, `i18n missing keys in ${l}: ${missing.join(', ')}`);
  }
  const htmlKeys = [...new Set([...html.matchAll(/data-i18n(?:-(?:placeholder|title|aria))?=["']([^"']+)["']/g)].map((m) => m[1]))];
  const missingHtml = htmlKeys.filter((k) => !(k in dict.id));
  assert(missingHtml.length === 0, `HTML data-i18n missing in dict.id: ${missingHtml.join(', ')}`);
  console.log(`✓ i18n parity passed (${langs.length} langs, ${idKeys.length} keys, ${htmlKeys.length} HTML bindings)`);
}

// 4. Headless boot & render verification for BOTH v1.0.3 and v2.0.0-beta.1
async function verifyBoot(versionLabel, extraStorage = {}, envOpts = {}) {
  const allIds = [...new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map((m) => m[1]))];
  const makeClassList = () => {
    const s = new Set();
    return {
      add: (...a) => a.forEach((x) => s.add(x)),
      remove: (...a) => a.forEach((x) => s.delete(x)),
      toggle: (x, f) => {
        if (f === undefined) s.has(x) ? s.delete(x) : s.add(x);
        else if (f) s.add(x);
        else s.delete(x);
      },
      contains: (x) => s.has(x),
    };
  };
  const makeEl = (tag = 'div', id = '', withParent = true) => {
    const el = {
      tagName: tag.toUpperCase(),
      id,
      value: id.startsWith('tx-filter-') ? 'all' : '',
      textContent: '',
      innerHTML: '',
      className: '',
      style: { setProperty: () => {}, removeProperty: () => {} },
      dataset: {},
      attributes: {},
      children: [],
      options: [{ value: 'all', text: 'All' }],
      selectedIndex: 0,
      classList: makeClassList(),
      parentNode: null,
      setAttribute(k, v) { this.attributes[k] = String(v); },
      getAttribute(k) { return this.attributes[k] || null; },
      removeAttribute(k) { delete this.attributes[k]; },
      addEventListener() {},
      removeEventListener() {},
      appendChild(c) { this.children.push(c); return c; },
      insertBefore(n) { return n; },
      replaceWith() {},
      insertAdjacentHTML() {},
      remove() {},
      closest() { return null; },
      querySelector() { return makeEl('div', '', false); },
      querySelectorAll() { return []; },
      getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 40, right: 100, bottom: 40 }; },
      focus() {},
      click() {},
      reset() {},
    };
    if (withParent) el.parentNode = makeEl('div', '', false);
    return el;
  };
  const byId = new Map();
  allIds.forEach((id) => byId.set(id, makeEl('div', id)));
  const store = new Map([
    ['mm_auth_token', 'tok_verify'],
    ['mm_auth_user', JSON.stringify({ id: 'u_verify', name: 'Verifier', email: 'v@e.id', tier: 'extra' })],
    ...Object.entries(extraStorage),
  ]);
  const errors = [];
  const ctx = {
    console: { ...console, error: (...a) => errors.push(a.join(' ')) },
    Math, Date, JSON, Number, String, Boolean, Array, Object, Set, Map, RegExp, Error, Promise,
    URLSearchParams, URL, TextDecoder,
    atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
    requestAnimationFrame: () => 0,
    addEventListener: () => {},
    removeEventListener: () => {},
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    innerWidth: envOpts.innerWidth || 1280,
    innerHeight: envOpts.innerHeight || 800,
    navigator: { onLine: true, userAgent: envOpts.userAgent || 'Mozilla/5.0', clipboard: { writeText: async () => {} }, serviceWorker: null },
    location: { origin: 'https://e-management.my.id', hostname: 'e-management.my.id', pathname: '/', search: '', hash: '' },
    history: { replaceState: () => {}, pushState: () => {} },
    matchMedia: () => ({ matches: false, addEventListener: () => {} }),
    fetch: async () => ({
      ok: true,
      json: async () => ({
        ok: true,
        data: {
          wallets: [
            { id: 'w1', name: 'BCA Utama', bank_name: 'BCA', initial_balance: 500000 },
            { id: 'w2', name: 'Cash', bank_name: 'CASH', type: 'cash', initial_balance: 150000 },
          ],
          transactions: [{ id: 't1', date: new Date().toISOString().slice(0, 10), type: 'income', title: 'Gaji', amount: 100000, wallet_id: 'w1', category: 'Gaji' }],
          budgets: [], goals: [], documents: [],
          assets: [{ id: 'a1', market: 'idx', symbol: 'BBCA.JK', name: 'BCA', qty: 10, avg_price: 9000 }],
        },
      }),
    }),
    document: {
      documentElement: makeEl('html'),
      head: makeEl('head'),
      body: makeEl('body'),
      getElementById: (id) => byId.get(id) || null,
      querySelector: () => null,
      querySelectorAll: () => [],
      createElement: (tag) => makeEl(tag),
      addEventListener: () => {},
    },
  };
  ctx.window = ctx;
  ctx.self = ctx;

  const scripts = ['i18n.js'];
  if (fs.existsSync(path.join(BASE, 'src'))) {
    for (const f of fs.readdirSync(path.join(BASE, 'src')).sort()) {
      if (f.endsWith('.js')) scripts.push(path.join('src', f));
    }
  }
  scripts.push('app.js');

  const bundle = scripts.map((rel) => fs.readFileSync(path.join(BASE, rel), 'utf8')).join('\n;\n');
  vm.runInNewContext(bundle, ctx);
  await new Promise((r) => setTimeout(r, 120));

  assert(errors.length === 0, `[${versionLabel}] console.error during boot: ${errors.join(' | ')}`);
  assert(byId.get('cashflow-chart').innerHTML.length > 100, `[${versionLabel}] cashflow-chart empty`);
  assert(byId.get('tx-table-body').innerHTML.length > 100, `[${versionLabel}] tx-table-body empty`);
  assert(byId.get('wallets-grid').innerHTML.length > 100, `[${versionLabel}] wallets-grid empty`);
  assert(byId.get('portfolio-list').innerHTML.length > 100, `[${versionLabel}] portfolio-list empty`);

  if (versionLabel.startsWith('v5.')) {
    assert(byId.get('wallets-grid').innerHTML.includes('v5-wallets-slider'), `[${versionLabel}] missing v5-wallets-slider`);
    assert(byId.get('wallets-grid').innerHTML.includes('v5-wallet-card'), `[${versionLabel}] missing v5-wallet-card`);
    assert(byId.get('tx-table-body').innerHTML.includes('v5-tx-card'), `[${versionLabel}] missing v5-tx-card`);
  } else if (versionLabel.startsWith('v3.') || versionLabel.startsWith('v4.')) {
    assert(byId.get('wallets-grid').innerHTML.includes('v3-wallet-summary'), `[${versionLabel}] missing v3-wallet-summary`);
    assert(byId.get('wallets-grid').innerHTML.includes('is-stacked'), `[${versionLabel}] missing is-stacked`);
  } else if (versionLabel.startsWith('v2.')) {
    assert(byId.get('wallets-grid').innerHTML.includes('v2-fan-deck'), `[${versionLabel}] missing v2-fan-deck`);
    assert(byId.get('wallets-grid').innerHTML.includes('v2-wallet-card'), `[${versionLabel}] missing v2-wallet-card`);
  } else {
    assert(byId.get('wallets-grid').innerHTML.includes('is-stacked'), `[${versionLabel}] missing is-stacked`);
  }

  for (const v of ['transactions', 'wallets', 'budgets', 'reports', 'documents', 'settings', 'dashboard']) {
    vm.runInNewContext(`if (typeof switchView === 'function') switchView('${v}');`, ctx);
  }
  vm.runInNewContext(`showLoading('Sync','Test'); hideLoading();`, ctx);
  assert(byId.get('modal-loading').classList.contains('is-closing'), `[${versionLabel}] hideLoading missing smooth is-closing`);
  await new Promise((r) => setTimeout(r, 260));
  assert(byId.get('modal-loading').classList.contains('hidden'), `[${versionLabel}] hideLoading did not finish hiding`);
  assert(errors.length === 0, `[${versionLabel}] console.error during E2E checks: ${errors.join(' | ')}`);
  console.log(`✓ Boot & E2E verified for ${versionLabel}`);
}

await verifyBoot('v1.0.3', { mm_installed_version: '1.0.3' });
await verifyBoot('v2.0.0-beta.1', {
  mm_beta_optin: '1',
  mm_installed_beta_version: '2.0.0-beta.1',
  mm_ui_style: 'aurora',
  mm_theme: 'dark',
});
await verifyBoot('v2.0.0-beta.2', {
  mm_beta_optin: '1',
  mm_installed_beta_version: '2.0.0-beta.2',
  mm_ui_style: 'aurora',
  mm_theme: 'dark',
});
await verifyBoot('v2.0.0', {
  mm_installed_version: '2.0.0',
  mm_ui_style: 'aurora',
  mm_theme: 'dark',
});
await verifyBoot('v3.0.0', {
  mm_installed_version: '3.0.0',
  mm_theme: 'light',
});
await verifyBoot('v3.0.0 (mobile)', {
  mm_installed_version: '3.0.0',
  mm_theme: 'dark',
}, {
  innerWidth: 390,
  innerHeight: 844,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.0.0 Mobile/15E148 Safari/604.1',
});
await verifyBoot('v4.0.0-beta.1', {
  mm_installed_version: '3.0.0',
  mm_beta_optin: '1',
  mm_installed_beta_version: '4.0.0-beta.1',
  mm_theme: 'light',
});
await verifyBoot('v4.0.0-beta.1 (mobile)', {
  mm_installed_version: '3.0.0',
  mm_beta_optin: '1',
  mm_installed_beta_version: '4.0.0-beta.1',
  mm_theme: 'dark',
}, {
  innerWidth: 390,
  innerHeight: 844,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.0.0 Mobile/15E148 Safari/604.1',
});
await verifyBoot('v5.0.0', {
  mm_installed_version: '5.0.0',
  mm_theme: 'light',
});
await verifyBoot('v5.0.0 (mobile)', {
  mm_installed_version: '5.0.0',
  mm_theme: 'dark',
}, {
  innerWidth: 390,
  innerHeight: 844,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.0.0 Mobile/15E148 Safari/604.1',
});
process.exit(0);
