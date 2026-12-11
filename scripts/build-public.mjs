import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { transformSync } from 'esbuild';
import JavaScriptObfuscator from 'javascript-obfuscator';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'public-dist');

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

function obfuscateJsCode(src) {
  const min = transformSync(src, {
    loader: 'js',
    minify: true,
    target: 'es2020',
  }).code;

  return JavaScriptObfuscator.obfuscate(min, {
    compact: true,
    identifierNamesGenerator: 'hexadecimal',
    renameGlobals: false,
    stringArray: true,
    stringArrayEncoding: ['base64'],
    stringArrayThreshold: 0.75,
    rotateStringArray: true,
    splitStrings: true,
    splitStringsChunkLength: 12,
    controlFlowFlattening: false,
    deadCodeInjection: false,
    selfDefending: false,
    debugProtection: false,
    disableConsoleOutput: false,
  }).getObfuscatedCode();
}

function minifyHtml(html) {
  const withObfScripts = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (m, attrs, code) => {
    if (/\bsrc\s*=/i.test(attrs) || !code.trim()) return m;
    return `<script${attrs}>${obfuscateJsCode(code)}</script>`;
  });
  return withObfScripts
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .trim();
}

function buildJs(relPath) {
  const src = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  const obf = obfuscateJsCode(src);

  const dest = path.join(OUT, relPath);
  fs.writeFileSync(dest, obf, 'utf8');
  execSync(`node --check "${dest}"`, { stdio: 'inherit' });
  console.log(`✓ JS ${relPath}: ${(src.length / 1024).toFixed(1)}KB -> ${(obf.length / 1024).toFixed(1)}KB`);
}

function buildCss(relPath) {
  const src = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  const min = transformSync(src, {
    loader: 'css',
    minify: true,
  }).code;
  fs.writeFileSync(path.join(OUT, relPath), min, 'utf8');
  console.log(`✓ CSS ${relPath}: ${(src.length / 1024).toFixed(1)}KB -> ${(min.length / 1024).toFixed(1)}KB`);
}

function buildHtml(relPath) {
  const src = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  const min = minifyHtml(src);
  const dest = path.join(OUT, relPath);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, min, 'utf8');
  console.log(`✓ HTML ${relPath}: ${(src.length / 1024).toFixed(1)}KB -> ${(min.length / 1024).toFixed(1)}KB`);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

for (const item of [
  'CNAME',
  'manifest.webmanifest',
  'admin-manifest.webmanifest',
  'apple-touch-icon.png',
  'admin-apple-touch-icon.png',
  'sw.js',
  'version.json',
  'assets',
  'adminLogin',
]) {
  const src = path.join(ROOT, item);
  if (fs.existsSync(src)) copyRecursive(src, path.join(OUT, item));
}

buildJs('i18n.js');
fs.mkdirSync(path.join(OUT, 'src'), { recursive: true });
buildJs('src/idb-cache.js');
buildJs('src/ihsg.js');
buildJs('app.js');
buildCss('styles.css');
buildCss('styles-v2.css');
buildCss('styles-v3.css');
buildHtml('index.html');
buildHtml('adminLogin/index.html');

function buildServiceWorker() {
  const rel = 'sw.js';
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const buildId = process.env.BUILD_ID || `${new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}-${execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim()}`;
  fs.writeFileSync(path.join(OUT, rel), src.replace('__BUILD_ID__', buildId), 'utf8');
  console.log(`✓ SW cache version: ${buildId}`);
}

buildServiceWorker();

