// ShikboLab: ব্রাউজার-পাশের নিরাপত্তা টেস্ট (কোনো npm প্যাকেজ লাগে না, কোনো নেটওয়ার্ক কল হয় না)
// চালানো:  node tools/client-security-test.mjs   (DEMO_SAAS=<পুরোনো ফাইল> দিলে সেই ফাইল টেস্ট হয়)
// js/demo-saas.js একটা নকল (stub) DOM এ চালিয়ে দেখা হয়: escaping, লোগো/আপলোড যাচাই,
// HTTPS ছাড়া দুর্বল hash এ ফিরে না যাওয়া, আর সব পেজের CSP এ বিপজ্জনক কিছু নেই কিনা।
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
function check(name, cond, info) {
  if (cond) { pass++; console.log('  ✅ ' + name); } else { fail++; console.log('  ❌ ' + name + (info !== undefined ? '  →  ' + JSON.stringify(info) : '')); }
}

function load({ subtle = true } = {}) {
  const store = new Map();
  const fetchCalls = [];
  const el = () => ({ style: {}, appendChild() {}, setAttribute() {}, remove() {} });
  const doc = {
    readyState: 'complete', head: el(), body: Object.assign(el(), { hasAttribute: () => true }),
    documentElement: el(), createElement: el, querySelector: () => null, querySelectorAll: () => [],
    getElementById: () => null, addEventListener() {}, write() {}
  };
  const win = {
    document: doc, location: { pathname: '/account.html', hostname: 'example.test', search: '', hash: '' },
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    navigator: { userAgent: 'test' }, TextEncoder, Promise, JSON, Math, Date, setTimeout, clearTimeout,
    crypto: subtle ? globalThis.crypto : {},
    fetch: (u, o) => { fetchCalls.push({ u, o }); return Promise.resolve({ json: () => ({ ok: false, err: 'mock' }) }); },
    MutationObserver: function () { this.observe = () => {}; },
    SL_CONTENT: { labs: [], plans: [] }, SL_PRICES: null, CHAPTERS: []
  };
  win.window = win; win.self = win; win.top = win;
  win.FileReader = function () { win.__readerUsed = true; this.readAsDataURL = () => {}; };
  vm.createContext(win);
  vm.runInContext(fs.readFileSync(process.env.DEMO_SAAS || path.join(root, 'js', 'demo-saas.js'), 'utf8'), win, { filename: 'demo-saas.js' });
  return { SL: win.SL, win, fetchCalls };
}

console.log('\n১. HTML escaping');
let { SL } = load();
check('esc() পাঁচটা বিশেষ অক্ষর escape করে', SL.esc(`<a href="x" onclick='y'>&`) === '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;', SL.esc(`<a href="x" onclick='y'>&`));
check('esc(null) খালি লেখা দেয়', SL.esc(null) === '');

const okL = u => typeof SL.okLogo === 'function' && SL.okLogo(u);
console.log('\n২. লোগো (ছবি) যাচাই');
check('PNG data URL গ্রহণ করে', okL('data:image/png;base64,iVBORw0KGgo=') === true);
for (const bad of ['javascript:alert(1)', 'data:text/html;base64,PHNjcmlwdD4=', 'data:image/svg+xml;base64,PHN2Zz4=', '"><img src=x onerror=alert(1)>', 'https://evil.test/x.png', 'data:image/png;base64,AAA" onload="x'])
  check('প্রত্যাখ্যান: ' + bad.slice(0, 34), okL(bad) === false);
check('৪০০ KB এর বড় লোগো প্রত্যাখ্যান', okL('data:image/png;base64,' + 'A'.repeat(400000)) === false);

console.log('\n৩. আপলোড যাচাই (ধরন ও আকার)');
let env = load();
let got = 'unset';
env.SL.logoFromFile({ type: 'text/html', size: 100 }, v => { got = v; });
check('HTML ফাইল আপলোড আটকায়', got === '' && !env.win.__readerUsed, got);
got = 'unset';
env.SL.logoFromFile({ type: 'image/svg+xml', size: 100 }, v => { got = v; });
check('SVG (স্ক্রিপ্ট রাখা যায়) আটকায়', got === '' && !env.win.__readerUsed, got);
got = 'unset';
env.SL.logoFromFile({ type: 'image/png', size: 3 * 1024 * 1024 }, v => { got = v; });
check('২ MB এর বড় ছবি আটকায়', got === '' && !env.win.__readerUsed, got);
env.SL.logoFromFile({ type: 'image/png', size: 5000 }, () => {});
check('ছোট PNG পড়া শুরু হয় (canvas এ নতুন করে আঁকার জন্য)', env.win.__readerUsed === true);

console.log('\n৪. পাসওয়ার্ড hash');
const h = await SL.hash('Secret123');
check('HTTPS এ SHA-256 (৬৪ অক্ষরের hex)', /^[0-9a-f]{64}$/.test(h), h);
env = load({ subtle: false });
let rejected = false;
await env.SL.hash('Secret123').then(() => {}, () => { rejected = true; });
check('crypto.subtle না থাকলে দুর্বল djb2 hash এ ফিরে যায় না', rejected);
const lr = await env.SL.login('student@example.com', 'Secret123');
check('তখন লগইন নিরাপদ বার্তা দেয়', lr && lr.ok === false && /HTTPS/.test(lr.err), lr);
check('তখন কোনো পাসওয়ার্ড/hash সার্ভারে পাঠানো হয় না', env.fetchCalls.length === 0, env.fetchCalls.length);

console.log('\n৫. সব পেজের CSP');
const pages = [];
(function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    if (['.git', 'node_modules', '.claude'].includes(f.name)) continue;
    const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p); else if (f.name.endsWith('.html')) pages.push(p);
  }
})(root);
const bad = [];
for (const p of pages) {
  const html = fs.readFileSync(p, 'utf8');
  const m = /<meta http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html);
  const csp = m ? m[1] : '';
  const script = (/script-src ([^;]+)/.exec(csp) || [])[1] || '';
  const why = !m ? 'CSP নেই' : /unsafe-inline|unsafe-eval|\*/.test(script) ? 'script-src দুর্বল' : !/script-src-attr 'none'/.test(csp) ? "script-src-attr 'none' নেই"
    : !/object-src 'none'/.test(csp) ? "object-src 'none' নেই" : !/base-uri 'self'/.test(csp) ? 'base-uri নেই' : /\*\.supabase\.co/.test(csp) ? 'wildcard supabase' : '';
  if (why) bad.push(path.relative(root, p) + ': ' + why);
}
check(`সব ${pages.length}টি পেজে শক্ত CSP (unsafe-inline/eval/wildcard script নেই)`, bad.length === 0, bad.slice(0, 5));
const ext = pages.flatMap(p => [...fs.readFileSync(p, 'utf8').matchAll(/<script[^>]+src="(https?:)?\/\/[^"]+"/g)].map(x => path.relative(root, p)));
check('কোনো পেজে বাইরের (CDN) JavaScript নেই', ext.length === 0, ext.slice(0, 5));

console.log(`\nফলাফল: ${pass} পাস, ${fail} ফেল`);
process.exit(fail ? 1 : 0);
