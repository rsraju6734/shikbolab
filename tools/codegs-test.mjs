// ShikboLab: backend/apps-script/Code.gs এর পূর্ণ টেস্ট (Google ছাড়াই, Node এ নকল Sheet/Cache/Properties দিয়ে)
// চালানো:  node tools/codegs-test.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
function check(name, cond, info) {
  if (cond) { pass++; console.log('  ✅ ' + name); } else { fail++; console.log('  ❌ ' + name + (info !== undefined ? '  →  ' + JSON.stringify(info).slice(0, 300) : '')); }
}

const toBuf = b => Buffer.from(Array.isArray(b) ? b.map(x => x & 255) : String(b), Array.isArray(b) ? undefined : 'utf8');
const toSigned = buf => [...buf].map(x => (x > 127 ? x - 256 : x));
let now = 1_800_000_000_000;
let cache, props, sheets, logs, mails, fetches = [], fetchMock = () => ({ code: 404, body: '' });

function makeSheet() {
  const rows = [];
  return {
    rows,
    getLastRow: () => rows.length,
    getRange: (r, c, n, m) => ({
      getValues: () => rows.slice(r - 1, r - 1 + n).map(x => x.slice(0, m).concat(Array(Math.max(0, m - x.length)).fill(''))),
      setValues: v => { v.forEach((row, i) => { rows[r - 1 + i] = row.slice(); }); },
      getValue: () => (rows[r - 1] || [])[c - 1] ?? '',
      setValue: v => { rows[r - 1] = rows[r - 1] || []; rows[r - 1][c - 1] = v; }
    }),
    appendRow: row => rows.push(row.slice()),
    deleteRow: r => rows.splice(r - 1, 1),
    deleteRows: (r, n) => rows.splice(r - 1, n)
  };
}
function fresh() {
  cache = new Map(); props = {}; sheets = {}; logs = []; mails = [];
  const ctx = {
    Utilities: {
      MacAlgorithm: { HMAC_SHA_256: 'sha256', HMAC_SHA_1: 'sha1' }, DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeHmacSignature: (alg, v, k) => toSigned(crypto.createHmac(alg, toBuf(k)).update(toBuf(v)).digest()),
      computeHmacSha256Signature: (v, k) => toSigned(crypto.createHmac('sha256', String(k)).update(String(v)).digest()),
      computeDigest: (alg, s) => toSigned(crypto.createHash(alg).update(String(s), 'utf8').digest()),
      base64Encode: b => toBuf(b).toString('base64'),
      newBlob: s => ({ getBytes: () => toSigned(Buffer.from(String(s), 'utf8')) }),
      getUuid: () => crypto.randomUUID()
    },
    CacheService: { getScriptCache: () => ({
      get: k => { const e = cache.get(k); return e && e.exp > now ? e.v : null; },
      put: (k, v, sec) => cache.set(k, { v: String(v), exp: now + Math.min(sec || 600, 21600) * 1000 }),
      remove: k => cache.delete(k),
      getAll: ks => { const o = {}; ks.forEach(k => { const e = cache.get(k); if (e && e.exp > now) o[k] = e.v; }); return o; },
      putAll: (o, sec) => Object.keys(o).forEach(k => cache.set(k, { v: String(o[k]), exp: now + Math.min(sec || 600, 21600) * 1000 })) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = makeSheet()) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ text: t, setMimeType() { return this; } }) },
    UrlFetchApp: { fetch: (u, o) => { fetches.push(u); const x = fetchMock(u, o); return { getResponseCode: () => x.code, getContentText: () => x.body }; } },
    MailApp: { sendEmail: (...a) => mails.push(a), getRemainingDailyQuota: () => 100 },
    Logger: { log: m => logs.push(String(m)) },
    Date: Object.assign(function (...a) { return new Date(...(a.length ? a : [now])); }, { now: () => now }),
    Math, JSON, String, Number, Error, parseInt, Array, Object
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'backend', 'apps-script', 'Code.gs'), 'utf8'), ctx, { filename: 'Code.gs' });
  return ctx;
}
let G = fresh();
const rawCall = b => JSON.parse(G.doPost({ postData: { contents: JSON.stringify(b) } }).text);
const lastCode = () => { const m = mails[mails.length - 1]; const x = m && /(\d{6})/.exec(m[1]); return x ? x[1] : ''; };
/* পুরোনো টেস্টের সাইন আপ: আগে যাচাই কোড চেয়ে ইমেইল থেকে কোড নিয়ে পাঠায় (code না দিলে) */
const call = b => { if (b.a === 'signup' && !('code' in b)) { rawCall({ a: 'vcode', email: b.email, dev: b.dev }); b = { ...b, code: lastCode() }; } return rawCall(b); };
const ch = pw => crypto.createHash('sha256').update('sl|' + pw).digest('hex');
const dev = { id: 'devABCDEF12', n: 'টেস্ট' };
const accRow = em => { const r = sheets.acc.rows.find(x => x[0] === em); return r && JSON.parse(r[1]); };
function b32(s) { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = ''; for (const c of s) bits += A.indexOf(c).toString(2).padStart(5, '0'); const out = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(out); }
function totp(secret, t = now) { const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(Math.floor(t / 30000))); const h = crypto.createHmac('sha1', b32(secret)).update(msg).digest(); const o = h[19] & 15; return String(((h.readUInt32BE(o) & 0x7fffffff) % 1e6)).padStart(6, '0'); }

console.log('\n১. সেটআপের আগে');
check('ADMIN_TOKEN না বসালে অ্যাডমিন বন্ধ', /বসানো হয়নি/.test(call({ a: 'adm_list', k: 'CHANGE_ME_TOKEN' }).err));
check('ADMIN_TOKEN না বসালে adm_login বন্ধ', call({ a: 'adm_login', k: 'CHANGE_ME_TOKEN' }).ok === false);
let r = call({ a: 'signup', email: 'A@t.test', hash: ch('Secret123'), name: 'আ', kind: 'student', dev });
check('pepper ছাড়া সাইনআপ চলে (পুরনো v1 পদ্ধতি)', r.ok && !!r.tok, r);
check('গ্রাহক উত্তরে pw/ses/hash নেই', !('pw' in r.acc) && !('ses' in r.acc) && !('hash' in r.acc));
const v1 = accRow('a@t.test').pw;
check('v1: জমা মান ব্রাউজারের hash থেকে আলাদা', v1 && v1.h !== ch('Secret123') && !v1.v);

console.log('\n২. setupSecurity');
G.setupSecurity();
check('PASSWORD_PEPPER, ADMIN_TOKEN, ADMIN_TOTP_SECRET তৈরি', props.PASSWORD_PEPPER?.length >= 32 && props.ADMIN_TOKEN?.length === 40 && /^[A-Z2-7]{32}$/.test(props.ADMIN_TOTP_SECRET), props);
const snap = JSON.stringify(props);
G.setupSecurity();
check('আবার চালালে কিছুই বদলায় না (pepper নিরাপদ)', JSON.stringify(props) === snap);
check('log এ টোকেন ও setup key দেখায়', logs.some(l => l.includes(props.ADMIN_TOKEN)) && logs.some(l => l.includes(props.ADMIN_TOTP_SECRET)));

console.log('\n৩. গ্রাহক লগইন ও পাসওয়ার্ড');
r = call({ a: 'login', email: 'a@t.test', hash: ch('Secret123'), dev });
check('সঠিক পাসওয়ার্ডে লগইন', r.ok && !!r.tok, r);
const v2 = accRow('a@t.test').pw;
check('লগইনের পর v1 → v2 (pepper সহ) এ উঠে গেছে', v2.v === 2 && v2.h !== v1.h);
check('v2 তেও সঠিক পাসওয়ার্ড চলে', call({ a: 'login', email: 'a@t.test', hash: ch('Secret123'), dev }).ok);
const wrong = call({ a: 'login', email: 'a@t.test', hash: ch('Wrong999'), dev });
const nouser = call({ a: 'login', email: 'nobody@t.test', hash: ch('Wrong999'), dev });
check('ভুল পাসওয়ার্ড আর অচেনা ইমেইলে হুবহু একই বার্তা (enumeration বন্ধ)', wrong.err === nouser.err && wrong.badcred && nouser.badcred, [wrong.err, nouser.err]);
check('জমা v2 মান নিজেই পাঠালে লগইন হয় না', !call({ a: 'login', email: 'a@t.test', hash: v2.h.slice(0, 64), dev }).ok);
for (let i = 0; i < 8; i++) call({ a: 'login', email: 'b@t.test', hash: ch('x' + i), dev });
check('৮ বার ভুলের পর ১৫ মিনিট লক', call({ a: 'login', email: 'b@t.test', hash: ch('y'), dev }).locked === true);
// খুব পুরনো সারি: শুধু ব্রাউজারের hash জমা
sheets.acc.appendRow(['old@t.test', JSON.stringify({ email: 'old@t.test', name: 'পুরনো', kind: 'student', hash: ch('OldPass1'), members: [], reqs: [], pays: [] }), '', now]);
r = call({ a: 'login', email: 'old@t.test', hash: ch('OldPass1'), dev });
check('খুব পুরনো (hash-only) অ্যাকাউন্ট লগইন করে v2 তে ওঠে', r.ok && accRow('old@t.test').pw?.v === 2 && !accRow('old@t.test').hash, accRow('old@t.test'));

console.log('\n৪. অ্যাডমিন ২-ধাপ যাচাই');
const T = props.ADMIN_TOKEN, S = props.ADMIN_TOTP_SECRET;
check('শুধু টোকেন (কোড ছাড়া) দিয়ে adm_login হয় না', call({ a: 'adm_login', k: T }).ok === false);
check('শুধু টোকেন দিয়ে সরাসরি adm_list হয় না', (r = call({ a: 'adm_list', k: T })).ok === false && r.admout, r);
r = call({ a: 'adm_login', k: T, otp: totp(S) });
check('টোকেন + সঠিক কোডে অ্যাডমিন সেশন পাওয়া যায়', r.ok && /^[0-9a-f]{64}$/.test(r.as) && r.mfa === true, r);
const AS = r.as;
check('সেশন চাবি দিয়ে adm_list চলে, তাতে pw/ses নেই', (r = call({ a: 'adm_list', as: AS })).ok && r.acc.every(a => !a.pw && !a.ses), r);
check('একই কোড দ্বিতীয়বার চলে না (replay)', call({ a: 'adm_login', k: T, otp: totp(S) }).ok === false);
check('ভুল টোকেন + সঠিক কোড চলে না', call({ a: 'adm_login', k: T + 'x', otp: totp(S, now + 30000) }).ok === false);
check('বানানো সেশন চাবি চলে না', call({ a: 'adm_list', as: 'f'.repeat(64) }).admout === true);
r = call({ a: 'adm_cfg', as: AS, pay: { bkash: '01700-000000<script>', nagad: '', wa: '' } });
check('adm_cfg চলে এবং নম্বর থেকে বাজে অক্ষর বাদ যায়', r.ok && r.pay.bkash === '01700000000', r);
call({ a: 'adm_logout', as: AS });
check('লগআউটের পর সেশন চাবি বাতিল', call({ a: 'adm_list', as: AS }).ok === false);
now += 60000;
const AS2 = call({ a: 'adm_login', k: T, otp: totp(S) }).as;
now += 6 * 3600 * 1000 + 1000;
check('৬ ঘণ্টা পরে সেশন নিজে থেকে বাতিল', call({ a: 'adm_list', as: AS2 }).ok === false);
for (let i = 0; i < 10; i++) call({ a: 'adm_login', k: 'bad-token-xxxxxxxx', otp: '000000' });
now += 30000;
check('১০ বার ভুলের পর সঠিক তথ্যেও ১৫ মিনিট লক', call({ a: 'adm_login', k: T, otp: totp(S) }).ok === false);
now += 16 * 60000;
check('লক শেষে আবার ঢোকা যায়', call({ a: 'adm_login', k: T, otp: totp(S) }).ok === true);
check('admin log শিটে লগইন/ব্যর্থতা লেখা থাকে', sheets.log.rows.some(x => x[1] === 'admin_login') && sheets.log.rows.some(x => x[1] === 'admin_login_fail'));

console.log('\n৫. পুরনো নিয়ম (২-ধাপ চালুর আগে)');
G = fresh(); props.ADMIN_TOKEN = 'legacy-token-123456';
check('TOTP না থাকলে টোকেন দিয়ে adm_list চলে (কিছু ভাঙে না)', call({ a: 'adm_list', k: 'legacy-token-123456' }).ok === true);
r = call({ a: 'adm_login', k: 'legacy-token-123456' });
check('TOTP না থাকলে adm_login শুধু টোকেনে সেশন দেয় (mfa=false)', r.ok && r.mfa === false, r);
check('ভুল টোকেন বাতিল', call({ a: 'adm_list', k: 'legacy-token-12345X' }).ok === false);

console.log('\n৬. পেমেন্ট অনুরোধ ও error');
G = fresh(); G.setupSecurity();
r = call({ a: 'signup', email: 'p@t.test', hash: ch('Secret123'), name: 'প', kind: 'student', dev });
r = call({ a: 'pay', email: 'p@t.test', tok: r.tok, dev, plan: 'student', period: 'month', price: -5e9, trx: ' ab12-cd34<x> ', method: 'bkash', from: '01712345678', bands: ['c910'] });
const req = r.acc && r.acc.reqs[0];
check('TrxID বড় হাতের অক্ষর-সংখ্যায় পরিষ্কার, দাম সীমার মধ্যে', req && req.trx === 'AB12CD34X' && req.price === 0 && req.status === 'pending', req);
props.PASSWORD_PEPPER = '';
r = call({ a: 'login', email: 'p@t.test', hash: ch('Secret123'), dev });
check('ভেতরের ভুলে গ্রাহক শুধু সাধারণ বার্তা + কোড পায়', r.ok === false && /কোড [0-9a-f]{8}/.test(r.err) && !/PEPPER|stack|Error/.test(r.err), r);
check('বিস্তারিত শুধু সার্ভার log এ', logs.some(l => /PASSWORD_PEPPER/.test(l)));
check('অনেক বড় অনুরোধ বাতিল', JSON.parse(G.doPost({ postData: { contents: 'x'.repeat(300001) } }).text).ok === false);

console.log('\n৭. লাইভ কনটেন্ট (অ্যাডমিন প্যানেল → সাইট)');
G = fresh(); G.setupSecurity();
const get = q => JSON.parse(G.doGet({ parameter: q }).text);
check('কিছু প্রকাশ না হলে v=0 (সাইট content.js চালায়)', get({ a: 'content' }).v === 0);
const AS3 = call({ a: 'adm_login', k: props.ADMIN_TOKEN, otp: totp(props.ADMIN_TOTP_SECRET) }).as;
const big = { v: 1, classes: [], subjects: [{ k: 'x', name: 'বিষয় 🧪' }], chapters: {}, questions: Array.from({ length: 900 }, (_, i) => ({ id: 'q' + i, q: 'প্রশ্ন ' + i + ' 🔬 '.repeat(90) })), announcements: [{ id: 'a1', title: 'নোটিশ' }] };
check('লগইন ছাড়া প্রকাশ করা যায় না', call({ a: 'adm_content', c: big }).ok === false);
check('শুধু টোকেন দিয়ে প্রকাশ করা যায় না', call({ a: 'adm_content', k: props.ADMIN_TOKEN, c: big }).ok === false);
check('ভুল গঠন বাতিল', call({ a: 'adm_content', as: AS3, c: { subjects: 'x' } }).ok === false && call({ a: 'adm_content', as: AS3, c: [1] }).ok === false);
r = call({ a: 'adm_content', as: AS3, c: big });
check('অ্যাডমিন সেশনে বড় কনটেন্ট (৩০০KB+, ইমোজিসহ) প্রকাশ হয়', r.ok && r.v > 0 && JSON.stringify(big).length > 300000, r);
const v1c = r.v;
let g = get({ a: 'content' });
check('সাইট নতুন কনটেন্ট হুবহু পায় (টুকরো জোড়া ঠিক)', g.ok && g.v === v1c && JSON.stringify(g.c) === JSON.stringify(big));
check('শিটে কয়েক টুকরোয় রাখা, কোনো ঘর ৫০,০০০ অক্ষরের বেশি নয়', sheets.cms.rows.length > 1 && sheets.cms.rows.every(x => String(x[1]).length <= 50000));
check('একই ভার্সন থাকলে শুধু same=true (ডেটা আবার পাঠায় না)', (g = get({ a: 'content', v: String(v1c) })).same === true && !g.c);
cache.clear();
check('Cache মুছে গেলেও শিট থেকে পড়ে', JSON.stringify(get({ a: 'content' }).c) === JSON.stringify(big));
now += 30000;
const as4 = call({ a: 'adm_login', k: props.ADMIN_TOKEN, otp: totp(props.ADMIN_TOTP_SECRET) }).as;
const small = { v: 1, subjects: [{ k: 'y', name: 'নতুন' }] };
now += 1000; r = call({ a: 'adm_content', as: as4, c: small });
check('দ্বিতীয় প্রকাশে ভার্সন বাড়ে', r.ok && r.v > v1c && get({ a: 'content' }).c.subjects[0].k === 'y');
r = call({ a: 'adm_content_undo', as: as4 });
check('আগের ভার্সনে ফেরো: পুরনোটা লাইভ হয়', r.ok && get({ a: 'content' }).c.subjects[0].k === 'x' && r.c.subjects[0].k === 'x');
r = call({ a: 'adm_content_undo', as: as4 });
check('আবার চাপলে এখনকারটায় ফেরে (redo)', r.ok && get({ a: 'content' }).c.subjects[0].k === 'y');
check('সাধারণ অনুরোধ ৩০০KB এর বেশি হলে বাতিল', call({ a: 'login', email: 'z@t.test', hash: 'x'.repeat(310000) }).err === 'অনুরোধ অনেক বড়');
check('প্রকাশের লগ শিটে থাকে', sheets.log.rows.some(x => x[1] === 'adm_content') && sheets.log.rows.some(x => x[1] === 'adm_content_undo'));

/* ---------- ক্লাসভিত্তিক স্টুডেন্ট অ্যাকাউন্ট ---------- */
const dv2 = { id: 'devCLS000002', n: 'ক্লাস' };
now += 3600e3; r = call({ a: 'signup', email: 'cls@t.test', hash: ch('Secret123'), name: 'ক', kind: 'student', dev: dv2, bands: ['c8'] });
check('সাইন আপে স্টুডেন্টের ক্লাস জমা হয়', r.ok && JSON.stringify(r.acc.bands) === '["c8"]');
const tk2 = r.tok;
r = call({ a: 'pay', email: 'cls@t.test', tok: tk2, dev: dv2, plan: 'student', period: 'month', price: 89, trx: 'TRX12345', method: 'bkash', from: '01712345678', bands: ['c1112'] });
check('অন্য ক্লাসের স্টুডেন্ট প্ল্যান চাওয়া যায় না', r.ok === false && /নিজের ক্লাসের/.test(r.err || ''));
r = call({ a: 'pay', email: 'cls@t.test', tok: tk2, dev: dv2, plan: 'student', period: 'month', price: 89, trx: 'TRX12346', method: 'bkash', from: '01712345678', bands: ['c8'] });
check('নিজের ক্লাসের প্ল্যান চাওয়া যায়', r.ok === true);
check('ক্লাস একবার ঠিক হলে নিজে বদলানো যায় না', call({ a: 'setcls', email: 'cls@t.test', tok: tk2, bands: ['c6'] }).ok === false);
const dv3 = { id: 'devCLS000003', n: 'পুরোনো' };
r = call({ a: 'signup', email: 'old@t.test', hash: ch('Secret123'), name: 'প', kind: 'student', dev: dv3 });
check('ক্লাস ছাড়া সাইন আপও চলে (পুরোনো ক্লায়েন্ট)', r.ok && !r.acc.bands);
const tk3 = r.tok;
check('ভুল ক্লাস দিয়ে setcls বাতিল', call({ a: 'setcls', email: 'old@t.test', tok: tk3, bands: ['c99'] }).ok === false);
r = call({ a: 'setcls', email: 'old@t.test', tok: tk3, bands: ['c910'] });
check('পুরোনো অ্যাকাউন্ট একবার ক্লাস ঠিক করতে পারে', r.ok && JSON.stringify(r.acc.bands) === '["c910"]');
check('লগইন ছাড়া setcls চলে না', call({ a: 'setcls', email: 'old@t.test', bands: ['c6'] }).ok === false);

/* ---------- অ্যাকাউন্ট খোলার যাচাই কোড ---------- */
console.log('\nযাচাই কোড');
const dv4 = { id: 'devVER000004', n: 'যাচাই' };
now += 3600e3;
check('কোড ছাড়া সাইন আপ চলে না', rawCall({ a: 'signup', email: 'v1@t.test', hash: ch('Secret123'), name: 'ভ', kind: 'student', dev: dv4, bands: ['c6'] }).badcode === true);
let mc = mails.length;
r = rawCall({ a: 'vcode', email: 'V1@t.test', dev: dv4 });
check('ইমেইলে কোড যায়', r.ok && r.via === 'mail' && mails.length === mc + 1 && mails[mc][0] === 'v1@t.test' && /^\d{6}$/.test(lastCode()), r);
const cV1 = lastCode(), wrongV = cV1 === '000000' ? '111111' : '000000';
check('ভুল কোডে সাইন আপ বাতিল', rawCall({ a: 'signup', email: 'v1@t.test', hash: ch('Secret123'), name: 'ভ', kind: 'student', dev: dv4, bands: ['c6'], code: wrongV }).badcode === true);
r = rawCall({ a: 'signup', email: 'v1@t.test', hash: ch('Secret123'), name: 'ভ', kind: 'student', dev: dv4, bands: ['c6'], code: cV1 });
check('সঠিক কোডে অ্যাকাউন্ট খোলে, verified=mail', r.ok && accRow('v1@t.test').verified === 'mail', r);
check('একই কোড দ্বিতীয়বার চলে না', rawCall({ a: 'signup', email: 'v1@t.test', code: cV1, hash: ch('Secret123'), name: 'ভ', kind: 'student', dev: dv4, bands: ['c6'] }).ok === false);
check('অ্যাকাউন্ট থাকলে কোড পাঠায় না', rawCall({ a: 'vcode', email: 'v1@t.test', dev: dv4 }).exists === true);
rawCall({ a: 'vcode', email: 'v2@t.test', dev: dv4 }); const cV2 = lastCode(), w2 = cV2 === '000000' ? '111111' : '000000';
for (let i = 0; i < 5; i++) rawCall({ a: 'signup', email: 'v2@t.test', hash: ch('Secret123'), name: 'ভ', kind: 'student', dev: dv4, bands: ['c6'], code: w2 });
check('৫ বার ভুলের পর সঠিক কোডও আর চলে না', rawCall({ a: 'signup', email: 'v2@t.test', hash: ch('Secret123'), name: 'ভ', kind: 'student', dev: dv4, bands: ['c6'], code: cV2 }).ok === false);
rawCall({ a: 'vcode', email: 'v3@t.test', dev: dv4 }); const cV3 = lastCode();
now += 11 * 60e3;
check('১০ মিনিট পর কোডের মেয়াদ শেষ', rawCall({ a: 'signup', email: 'v3@t.test', hash: ch('Secret123'), name: 'ভ', kind: 'student', dev: dv4, bands: ['c6'], code: cV3 }).ok === false);
const dv5 = { id: 'devVER000005', n: 'বারবার' };
rawCall({ a: 'vcode', email: 'v4@t.test', dev: dv5 }); rawCall({ a: 'vcode', email: 'v4@t.test', dev: dv5 }); rawCall({ a: 'vcode', email: 'v4@t.test', dev: dv5 });
check('এক ঘণ্টায় একই ইমেইলে ৩ বারের বেশি কোড নয়', /অনেকবার/.test(rawCall({ a: 'vcode', email: 'v4@t.test', dev: dv5 }).err || ''));
check('ডিভাইস ছাড়া কোড চাওয়া যায় না', rawCall({ a: 'vcode', email: 'v5@t.test' }).ok === false);

console.log('\nমোবাইল নম্বরে SMS কোড');
const dv6 = { id: 'devSMS000006', n: 'ফোন' };
check('SMS_URL না থাকলে মোবাইলে কোড বন্ধ (ইমেইল দিয়ে খুলতে বলে)', rawCall({ a: 'vcode', email: '01712345678@phone.sl', dev: dv6 }).nosms === true);
props.SMS_URL = 'https://sms.example.test/api?key=K&number={to}&message={msg}';
let smsText = '';
fetchMock = u => { if (u.startsWith('https://sms.example.test/')) { smsText = decodeURIComponent(/message=([^&]*)/.exec(u)[1]); return { code: 200, body: '{"response_code":202}' }; } return { code: 404, body: '' }; };
fetches = [];
r = rawCall({ a: 'vcode', email: '01712345678@phone.sl', dev: dv6 });
check('SMS যায় 8801XXXXXXXXX নম্বরে', r.ok && r.via === 'sms' && /number=8801712345678&/.test(fetches[0] || ''), fetches);
const cS = (/(\d{6})/.exec(smsText) || [])[1];
r = rawCall({ a: 'signup', email: '01712345678@phone.sl', hash: ch('Secret123'), name: 'ফ', kind: 'student', dev: dv6, bands: ['c910'], code: cS });
check('SMS কোডে মোবাইল নম্বরে অ্যাকাউন্ট খোলে, verified=sms', r.ok && accRow('01712345678@phone.sl').verified === 'sms', r);
props.SMS_OK_TEXT = '202';
fetchMock = () => ({ code: 200, body: '{"response_code":1003,"error":"low balance"}' });
check('SMS কোম্পানি ব্যর্থ বললে কোড পাঠানো হয়নি জানায়', /পাঠানো যায়নি/.test(rawCall({ a: 'vcode', email: '01812345678@phone.sl', dev: dv6 }).err || ''));
check('ভুল ফরম্যাটের নম্বর বাতিল', rawCall({ a: 'vcode', email: '0171234@phone.sl', dev: dv6 }).ok === false);

console.log('\nGoogle লগইন');
const dv7 = { id: 'devGGL000007', n: 'গুগল' };
const gtok = 'a'.repeat(60) + '.' + 'b'.repeat(80) + '.' + 'c'.repeat(40);
let ginfo = {};
fetchMock = u => u.startsWith('https://oauth2.googleapis.com/tokeninfo?id_token=') ? { code: 200, body: JSON.stringify(ginfo) } : { code: 404, body: '' };
check('GOOGLE_CLIENT_ID না থাকলে বন্ধ', rawCall({ a: 'gsign', cred: gtok, dev: dv7 }).ok === false);
props.GOOGLE_CLIENT_ID = 'cid.apps.googleusercontent.com';
const gok = em => ({ aud: 'cid.apps.googleusercontent.com', iss: 'https://accounts.google.com', email: em, email_verified: 'true', exp: String(Math.floor(now / 1000) + 600), name: 'গুগল ইউজার' });
ginfo = { ...gok('g1@gmail.com'), aud: 'other.apps.googleusercontent.com' };
check('অন্য অ্যাপের টোকেন বাতিল (aud)', rawCall({ a: 'gsign', cred: gtok, dev: dv7 }).ok === false);
ginfo = { ...gok('g1@gmail.com'), email_verified: 'false' };
check('যাচাই না করা ইমেইল বাতিল', rawCall({ a: 'gsign', cred: gtok, dev: dv7 }).ok === false);
ginfo = { ...gok('g1@gmail.com'), exp: String(Math.floor(now / 1000) - 5) };
check('মেয়াদ শেষ টোকেন বাতিল', rawCall({ a: 'gsign', cred: gtok, dev: dv7 }).ok === false);
check('ভুল আকারের টোকেন বাতিল', rawCall({ a: 'gsign', cred: 'abc', dev: dv7 }).ok === false);
ginfo = gok('G1@gmail.com');
r = rawCall({ a: 'gsign', cred: gtok, dev: dv7 });
check('নতুন Google ইউজার: আগে ধরন/ক্লাস চায়', r.need === 'signup' && r.email === 'g1@gmail.com' && !accRow('g1@gmail.com'), r);
r = rawCall({ a: 'gsign', cred: gtok, dev: dv7, kind: 'student', bands: ['c8'] });
check('Google দিয়ে কোড ছাড়াই অ্যাকাউন্ট খোলে, verified=google', r.ok && !!r.tok && accRow('g1@gmail.com').verified === 'google' && JSON.stringify(r.acc.bands) === '["c8"]' && r.acc.name === 'গুগল ইউজার', r);
check('Google অ্যাকাউন্টে কোনো পাসওয়ার্ড দিয়ে ঢোকা যায় না', rawCall({ a: 'login', email: 'g1@gmail.com', hash: ch('Secret123'), dev: dv7 }).ok === false);
ginfo = gok('cls@t.test');
r = rawCall({ a: 'gsign', cred: gtok, dev: dv2 });
check('আগের ইমেইল-অ্যাকাউন্টে Google দিয়ে লগইন হয়', r.ok && !!r.tok && r.acc.email === 'cls@t.test', r);
check('gsign-এ বাইরে থেকে gEmail পাঠানো যায় না (সাইন আপে কোড লাগে)', rawCall({ a: 'signup', email: 'x9@t.test', hash: ch('Secret123'), name: 'x', kind: 'student', dev: dv7, bands: ['c6'], gEmail: 'x9@t.test' }).badcode === true);

console.log('\nট্রায়াল থেকে একই অ্যাকাউন্টে প্ল্যান কেনা');
const dv8 = { id: 'devTRL000008', n: 'ট্রায়াল' };
now += 3600e3;
r = call({ a: 'signup', email: 'trial@t.test', hash: ch('Secret123'), name: 'ট', kind: 'student', dev: dv8, bands: ['c910'] });
check('নতুন অ্যাকাউন্টে ৭ দিনের ট্রায়াল', r.ok && r.acc.trialEnd - now === 7 * 864e5 && !r.acc.paidUntil, r);
const tk8 = r.tok;
now += 5 * 864e5;
r = rawCall({ a: 'pay', email: 'trial@t.test', tok: tk8, dev: dv8, plan: 'student', period: 'month', price: 99, trx: 'TRIAL9999', method: 'nagad', from: '01712345678', bands: ['c910'] });
check('ট্রায়াল চলাকালীন একই অ্যাকাউন্ট থেকে প্ল্যানের অনুরোধ যায়', r.ok && r.acc.reqs[0].status === 'pending');
now += 3 * 864e5;
r = rawCall({ a: 'pay', email: 'trial@t.test', tok: tk8, dev: dv8, plan: 'student', period: 'month', price: 99, trx: 'TRIAL8888', method: 'bkash', from: '01712345678', bands: ['c910'] });
check('ট্রায়াল শেষ হওয়ার পরেও একই অ্যাকাউন্ট থেকে অনুরোধ যায়', r.ok === true);
const as9 = rawCall({ a: 'adm_login', k: props.ADMIN_TOKEN, otp: totp(props.ADMIN_TOTP_SECRET) }).as;
const rec = rawCall({ a: 'adm_list', as: as9 }).acc.find(x => x.email === 'trial@t.test');
rec.paidUntil = now + 30 * 864e5; rec.reqs = rec.reqs.map(x => ({ ...x, status: 'ok' }));
check('অ্যাডমিন অনুমোদন করে', rawCall({ a: 'adm_put', as: as9, rec }).ok === true);
r = rawCall({ a: 'sync', email: 'trial@t.test', tok: tk8, dev: dv8 });
check('একই অ্যাকাউন্টে, একই লগইনে প্ল্যান চালু হয়ে যায়', r.ok && r.acc.paidUntil > now && r.acc.email === 'trial@t.test' && JSON.stringify(r.acc.bands) === '["c910"]', r);
check('নতুন অ্যাকাউন্ট বানানো লাগেনি', sheets.acc.rows.filter(x => x[0] === 'trial@t.test').length === 1);

console.log('\n১২. ডেমো অ্যাকাউন্ট (৯০ ডিভাইস)');
const demo = G.createDemoAccount();
check('createDemoAccount ইমেইল ও পাসওয়ার্ড দেয়', demo.email === 'demo@shikbolab.app' && /^Demo-[A-Za-z0-9]{10}$/.test(demo.password), demo);
check('পাসওয়ার্ড log এ দেখায়', logs.some(l => l.includes(demo.password)));
let dOk = 0, dTok = '';
for (let i = 0; i < 90; i++) { const rr = rawCall({ a: 'login', email: demo.email, hash: ch(demo.password), dev: { id: 'demoDev' + String(i).padStart(4, '0'), n: 'ডেমো ' + i } }); if (rr.ok) { dOk++; if (i === 0) dTok = rr.tok; } }
check('৯০টি ডিভাইসে একসাথে লগইন হয়', dOk === 90, dOk);
r = rawCall({ a: 'login', email: demo.email, hash: ch(demo.password), dev: { id: 'demoDev9999', n: 'বাড়তি' } });
check('৯১তম ডিভাইস ঢুকতে পারে না', r.ok === false && r.devfull === true);
r = rawCall({ a: 'sync', email: demo.email, tok: dTok, dev: { id: 'demoDev0000' } });
check('প্রথম ডিভাইসের লগইন ৯০টির পরেও চলে', r.ok === true && r.acc.kind === 'demo' && r.acc.compUntil > now && r.acc.bands.length === 5, r);
r = rawCall({ a: 'pay', email: demo.email, tok: dTok, dev: { id: 'demoDev0000' }, plan: 'student', period: 'month', price: 99, trx: 'DEMO12345', method: 'bkash', from: '01712345678', bands: ['c910'] });
check('ডেমো থেকে কেনা যায় না', r.ok === false);
r = rawCall({ a: 'setrem', email: demo.email, tok: dTok, rem: 'x@y.test' });
check('ডেমো রিসেট-ইমেইল বদলাতে পারে না', r.ok === false);
const nm = mails.length; rawCall({ a: 'rst_req', email: demo.email });
check('ডেমোর পাসওয়ার্ড রিসেট ইমেইল যায় না', mails.length === nm);
const demo2 = G.createDemoAccount();
r = rawCall({ a: 'sync', email: demo.email, tok: dTok, dev: { id: 'demoDev0000' } });
check('আবার চালালে পাসওয়ার্ড বদলায় ও পুরোনো লগইন বন্ধ', demo2.password !== demo.password && r.ok === false);
check('ডেমো অ্যাকাউন্ট একটাই থাকে', sheets.acc.rows.filter(x => x[0] === demo.email).length === 1);

console.log('\n১৩. মালিকের ফুল অ্যাকাউন্ট');
let thr = ''; try { G.createFullAccount(); } catch (e) { thr = e.message; }
check('FULL_EMAIL না থাকলে চলে না', /FULL_EMAIL/.test(thr));
props.FULL_EMAIL = 'Owner@T.test'; props.FULL_PASSWORD = 'OwnerPass99';
const ow = G.createFullAccount();
check('ফুল অ্যাকাউন্ট তৈরি হয়', ow.email === 'owner@t.test' && accRow('owner@t.test').kind === 'owner');
check('FULL_PASSWORD মুছে যায়', !('FULL_PASSWORD' in props));
check('log-এ পাসওয়ার্ড নেই', !logs.some(l => l.includes('OwnerPass99')));
let oOk = 0, oTok = '';
for (let i = 0; i < 150; i++) { const rr = rawCall({ a: 'login', email: 'owner@t.test', hash: ch('OwnerPass99'), dev: { id: 'ownDev' + String(i).padStart(5, '0'), n: 'ফোন ' + i } }); if (rr.ok) { oOk++; if (i === 0) oTok = rr.tok; } }
check('১৫০টি ডিভাইসে একসাথে লগইন হয়', oOk === 150, oOk);
r = rawCall({ a: 'sync', email: 'owner@t.test', tok: oTok, dev: { id: 'ownDev00000' } });
check('প্রথম ডিভাইসের লগইন তখনও চলে, সব ক্লাস খোলা', r.ok && r.acc.compUntil > now && r.acc.bands.length === 5, r);
r = rawCall({ a: 'pay', email: 'owner@t.test', tok: oTok, dev: { id: 'ownDev00000' }, plan: 'student', period: 'month', price: 99, trx: 'OWN123456', method: 'bkash', from: '01712345678', bands: ['c910'] });
check('ফুল অ্যাকাউন্ট থেকে কেনার দরকার নেই', r.ok === false);
check('ভুল পাসওয়ার্ডে ঢোকা যায় না', rawCall({ a: 'login', email: 'owner@t.test', hash: ch('wrong-pass1'), dev: { id: 'ownDevX0001' } }).ok === false);

console.log('\n১৪. অ্যাডমিন: ইমেইল + পাসওয়ার্ড + Authenticator');
r = rawCall({ a: 'adm_login', em: 'boss@t.test', h: ch('BossPass123'), otp: totp(props.ADMIN_TOTP_SECRET, now + 60000) });
check('setupAdminLogin না চালালে ইমেইল লগইন বন্ধ', r.ok === false);
props.ADMIN_EMAIL = 'Boss@T.test'; props.ADMIN_PASSWORD = 'short1';
thr = ''; try { G.setupAdminLogin(); } catch (e) { thr = e.message; }
check('দুর্বল পাসওয়ার্ড বাতিল', /১০ অক্ষর/.test(thr));
props.ADMIN_PASSWORD = 'BossPass123';
G.setupAdminLogin();
check('ADMIN_PASSWORD মুছে যায়, শুধু hash থাকে', !('ADMIN_PASSWORD' in props) && !!props.ADMIN_PW && !props.ADMIN_PW.includes('BossPass123'));
check('log-এ অ্যাডমিন পাসওয়ার্ড নেই', !logs.some(l => l.includes('BossPass123')));
now += 120000;
r = rawCall({ a: 'adm_login', em: 'boss@t.test', h: ch('BossPass123') });
check('কোড ছাড়া ঢোকা যায় না', r.ok === false);
now += 60000;
r = rawCall({ a: 'adm_login', em: 'boss@t.test', h: ch('WrongPass123'), otp: totp(props.ADMIN_TOTP_SECRET) });
check('ভুল পাসওয়ার্ড + সঠিক কোড চলে না', r.ok === false);
now += 60000;
r = rawCall({ a: 'adm_login', em: 'other@t.test', h: ch('BossPass123'), otp: totp(props.ADMIN_TOTP_SECRET) });
check('অন্য ইমেইল চলে না', r.ok === false);
now += 60000; const nm2 = mails.length;
r = rawCall({ a: 'adm_login', em: 'BOSS@t.test', h: ch('BossPass123'), otp: totp(props.ADMIN_TOTP_SECRET) });
check('সঠিক ইমেইল + পাসওয়ার্ড + কোডে সেশন পাওয়া যায়', r.ok && /^[0-9a-f]{64}$/.test(r.as), r);
check('লগইন হলে অ্যাডমিনকে সতর্কতা ইমেইল যায়', mails.length === nm2 + 1 && mails[nm2][0] === 'boss@t.test');
check('সেশন দিয়ে অ্যাডমিন কাজ চলে', rawCall({ a: 'adm_list', as: r.as }).ok === true);
for (let i = 0; i < 10; i++) { now += 31000; rawCall({ a: 'adm_login', em: 'boss@t.test', h: ch('Nope' + i + 'x12345'), otp: '000000' }); }
now += 31000;
check('১০ বার ভুলের পর সঠিক তথ্যেও লক', rawCall({ a: 'adm_login', em: 'boss@t.test', h: ch('BossPass123'), otp: totp(props.ADMIN_TOTP_SECRET) }).ok === false);

console.log('\n১৫. WhatsApp-এ যাচাই কোড (অ্যাডমিন হাতে পাঠান)');
now += 16 * 60000; /* আগের অংশের অ্যাডমিন লক শেষ হোক */
const asW = rawCall({ a: 'adm_login', em: 'boss@t.test', h: ch('BossPass123'), otp: totp(props.ADMIN_TOTP_SECRET) });
check('অ্যাডমিন লগইন (WhatsApp কোড দেখার জন্য)', asW.ok === true, asW);
const dvw = { id: 'waDevice0001', n: 't' };
r = rawCall({ a: 'vcode', email: 'wa1@t.test', dev: dvw, via: 'wa' });
check('ইমেইলের জন্য WhatsApp কোড চলে না', r.ok === false);
const mc2 = mails.length, fc2 = fetches.length;
r = rawCall({ a: 'vcode', email: '01811111111@phone.sl', dev: dvw, via: 'wa' });
check('মোবাইল নম্বরে WhatsApp কোড অনুরোধ হয়, অ্যাডমিনের নম্বর ফেরত দেয়', r.ok && r.via === 'wa' && /^880/.test(r.wa), r);
check('ইমেইল বা SMS যায় না', mails.length === mc2 && fetches.length === fc2);
now += 60000;
let lst = rawCall({ a: 'adm_list', as: asW.as || '' });
const wq = (lst.wa || []).find(x => x.n === '01811111111');
check('অ্যাডমিন তালিকায় কোড দেখায়', !!wq && /^\d{6}$/.test(wq.code), lst.wa);
r = rawCall({ a: 'signup', email: '01811111111@phone.sl', hash: ch('Secret123'), name: 'ও', kind: 'student', bands: ['c910'], dev: dvw, code: wq ? wq.code : '' });
check('কোড দিয়ে মোবাইল অ্যাকাউন্ট খোলে', r.ok === true, r);
lst = rawCall({ a: 'adm_list', as: asW.as || '' });
check('ব্যবহারের পর কোড তালিকা থেকে সরে যায়', !(lst.wa || []).some(x => x.n === '01811111111'));
check('কোড ছাড়া বাইরে থেকে তালিকা দেখা যায় না', rawCall({ a: 'adm_list' }).ok === false);

console.log('\n১৬. পাসওয়ার্ড ভুলে গেলে (মোবাইলের অ্যাকাউন্ট, WhatsApp)');
r = rawCall({ a: 'rst_req', email: '01811111111@phone.sl' });
check('মোবাইল অ্যাকাউন্টে রিসেট অনুরোধ WhatsApp পথে যায়', r.ok && r.via === 'wa' && /^880/.test(r.wa), r);
lst = rawCall({ a: 'adm_list', as: asW.as || '' });
const rq = (lst.wa || []).find(x => x.n === '01811111111' && x.k === 'reset');
check('অ্যাডমিন তালিকায় রিসেট কোড দেখায়', !!rq, lst.wa);
check('ভুল কোডে পাসওয়ার্ড বদলায় না', rawCall({ a: 'rst_do', email: '01811111111@phone.sl', code: '000000', hash: ch('NewPass987') }).ok === false);
r = rawCall({ a: 'rst_do', email: '01811111111@phone.sl', code: rq ? rq.code : '', hash: ch('NewPass987') });
check('সঠিক কোডে নতুন পাসওয়ার্ড বসে', r.ok === true, r);
check('নতুন পাসওয়ার্ডে লগইন হয়', rawCall({ a: 'login', email: '01811111111@phone.sl', hash: ch('NewPass987'), dev: dvw }).ok === true);
check('পুরোনো পাসওয়ার্ডে আর লগইন হয় না', rawCall({ a: 'login', email: '01811111111@phone.sl', hash: ch('Secret123'), dev: dvw }).ok === false);

console.log('\n১৭. অ্যাকাউন্টের অনুরোধ (Sheet-এ জমা, অ্যাডমিন বানান)');
const dvj = { id: 'joinDev0001', n: 't' };
check('মোবাইল ছাড়া অনুরোধ হয় না', rawCall({ a: 'join_req', name: 'রহিম', phone: '123', band: 'c910', dev: dvj }).ok === false);
check('ক্লাস ছাড়া অনুরোধ হয় না', rawCall({ a: 'join_req', name: 'রহিম', phone: '01911111111', dev: dvj }).ok === false);
r = rawCall({ a: 'join_req', name: '=HYPERLINK("x")', phone: '+8801911111111', email: 'rahim@t.test', band: 'c910', kind: 'student', note: 'কোড আসছে না', dev: dvj });
check('অনুরোধ জমা হয়', r.ok === true, r);
const jr = sheets['অনুরোধ'];
check('Sheet-এ "অনুরোধ" ট্যাব ও শিরোনাম তৈরি', !!jr && jr.rows[0][0] === 'সময়' && jr.rows.length === 2);
check('নম্বর ঠিকভাবে জমা (01…)', jr.rows[1][2] === "'01911111111");
check('ফর্মুলা ঢোকানো ঠেকানো হয়', String(jr.rows[1][1]).startsWith("'="));
rawCall({ a: 'join_req', name: 'রহিম', phone: '01911111111', band: 'c910', dev: dvj }); rawCall({ a: 'join_req', name: 'রহিম', phone: '01911111111', band: 'c910', dev: dvj });
check('একই নম্বর থেকে বারবার পাঠালে আটকায়', rawCall({ a: 'join_req', name: 'রহিম', phone: '01911111111', band: 'c910', dev: dvj }).ok === false);
lst = rawCall({ a: 'adm_list', as: asW.as || '' });
const j0 = (lst.jr || []).find(x => x.email === 'rahim@t.test');
check('অ্যাডমিন তালিকায় অনুরোধ দেখায়', !!j0 && j0.email === 'rahim@t.test' && j0.st === 'নতুন', lst.jr);
check('বাইরে থেকে অবস্থা বদলানো যায় না', rawCall({ a: 'adm_req_set', row: j0 && j0.row, id: j0 && j0.id, st: 'done' }).ok === false);
check('ভুল আইডিতে বদলায় না', rawCall({ a: 'adm_req_set', as: asW.as, row: j0 && j0.row, id: 'x', st: 'done' }).ok === false);
r = rawCall({ a: 'adm_req_set', as: asW.as, row: j0 && j0.row, id: j0 && j0.id, st: 'done' });
check('অ্যাডমিন অবস্থা "অ্যাকাউন্ট দেওয়া হয়েছে" করতে পারে', r.ok === true && jr.rows[1][8] === 'অ্যাকাউন্ট দেওয়া হয়েছে', r);

console.log(`\nফলাফল: ${pass} পাস, ${fail} ফেল`);
process.exit(fail ? 1 : 0);
