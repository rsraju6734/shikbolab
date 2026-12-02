// ShikboLab: backend/apps-script/security.gs এর টেস্ট (Google ছাড়াই, Node এ নকল Utilities/CacheService দিয়ে)
// চালানো:  node tools/gs-security-test.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
function check(name, cond, info) {
  if (cond) { pass++; console.log('  ✅ ' + name); } else { fail++; console.log('  ❌ ' + name + (info !== undefined ? '  →  ' + JSON.stringify(info) : '')); }
}

// Apps Script এর মতো: byte array = signed (-128..127)
const toBuf = b => Buffer.from(Array.isArray(b) ? b.map(x => x & 255) : String(b), Array.isArray(b) ? undefined : 'utf8');
const toSigned = buf => [...buf].map(x => (x > 127 ? x - 256 : x));
let now = 1_800_000_000_000;
const cache = new Map();
const props = { PASSWORD_PEPPER: 'test-pepper-0123456789abcdef', ADMIN_TOKEN: 'admin-token-0123456789abcdef', ADMIN_TOTP_SECRET: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', WEBHOOK_SECRET: 'whsec-0123456789abcdef' };
const logs = [];
const ctx = {
  Utilities: {
    MacAlgorithm: { HMAC_SHA_256: 'sha256', HMAC_SHA_1: 'sha1' }, DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
    computeHmacSignature: (alg, v, k) => toSigned(crypto.createHmac(alg, toBuf(k)).update(toBuf(v)).digest()),
    computeDigest: (alg, s) => toSigned(crypto.createHash(alg).update(String(s), 'utf8').digest()),
    newBlob: s => ({ getBytes: () => toSigned(Buffer.from(String(s), 'utf8')) }),
    getUuid: () => crypto.randomUUID()
  },
  CacheService: { getScriptCache: () => ({
    get: k => { const e = cache.get(k); return e && e.exp > now ? e.v : null; },
    put: (k, v, sec) => cache.set(k, { v: String(v), exp: now + (sec || 600) * 1000 }),
    remove: k => cache.delete(k) }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null }) },
  UrlFetchApp: { fetch: () => { throw new Error('no network in tests'); } },
  console: { error: m => logs.push(m), log() {} },
  Date: { now: () => now }, Math, JSON, String, Error, parseInt
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'backend', 'apps-script', 'security.gs'), 'utf8'), ctx, { filename: 'security.gs' });
const G = ctx;
const sha = s => crypto.createHash('sha256').update('sl|' + s).digest('hex');

console.log('\n১. পাসওয়ার্ড সংরক্ষণ');
const ch = sha('Secret123');
const st = G.slHashPassword(ch);
check('জমা মান লবণসহ v2$salt$hash রূপে', /^v2\$[0-9a-f]{32}\$[0-9a-f]{64}$/.test(st), st);
check('জমা মান ব্রাউজারের hash থেকে আলাদা (pass-the-hash বন্ধ)', !st.includes(ch));
check('একই পাসওয়ার্ড দুবার ভিন্ন মান (লবণ কাজ করছে)', G.slHashPassword(ch) !== st);
check('সঠিক পাসওয়ার্ড মেলে', G.slVerifyPassword(ch, st).ok === true);
check('ভুল পাসওয়ার্ড মেলে না', G.slVerifyPassword(sha('Secret124'), st).ok === false);
check('জমা মান নিজেই পাঠালে লগইন হয় না (শিট চুরি হলে)', G.slVerifyPassword(st.split('$')[2], st).ok === false);
const legacy = G.slVerifyPassword(ch, ch);
check('পুরোনো সারি মেলে এবং upgrade চায়', legacy.ok === true && legacy.upgrade === true, legacy);
props.PASSWORD_PEPPER = '';
let threw = false; try { G.slHashPassword(ch); } catch (e) { threw = true; }
check('PASSWORD_PEPPER না থাকলে চুপচাপ দুর্বল hash না বানিয়ে থেমে যায়', threw);
props.PASSWORD_PEPPER = 'test-pepper-0123456789abcdef';
check('সময়-নিরপেক্ষ তুলনা ঠিক কাজ করে', G.slSafeEqual('abc', 'abc') && !G.slSafeEqual('abc', 'abd') && !G.slSafeEqual('abc', 'abcd'));

console.log('\n২. brute-force lockout ও রেট-লিমিট');
for (let i = 0; i < 5; i++) G.slLoginFailed('v@t.test');
check('৫ বার ভুলের পর অ্যাকাউন্ট ১৫ মিনিট লক', G.slLoginAllowed('v@t.test').ok === false);
check('অন্য অ্যাকাউন্ট লক হয় না', G.slLoginAllowed('w@t.test').ok === true);
now += 16 * 60 * 1000;
check('১৫ মিনিট পরে আবার চেষ্টা করা যায়', G.slLoginAllowed('v@t.test').ok === true);
let okN = 0; for (let i = 0; i < 5; i++) if (G.slRateLimit('rst:v@t.test', 3, 3600)) okN++;
check('রিসেট-অনুরোধ ঘণ্টায় ৩টার বেশি নয়', okN === 3, okN);

console.log('\n৩. সেশন টোকেন');
const s = G.slNewSession(30);
check('টোকেন ৬৪ hex অক্ষর, শিটে শুধু hash', /^[0-9a-f]{64}$/.test(s.tok) && s.store.h !== s.tok);
check('সঠিক টোকেন গ্রহণ', G.slSessionOk(s.tok, s.store));
check('ভুল টোকেন বাতিল', !G.slSessionOk(s.tok.replace(/.$/, c => (c === '0' ? '1' : '0')), s.store));
now += 31 * 864e5;
check('মেয়াদ শেষে টোকেন বাতিল', !G.slSessionOk(s.tok, s.store));

console.log('\n৪. অ্যাডমিন MFA (TOTP, RFC 6238 টেস্ট-ভেক্টর)');
check('RFC 6238: T=59 → 287082', G.slTotpAt_(props.ADMIN_TOTP_SECRET, Math.floor(59 / 30)) === '287082');
check('RFC 6238: T=1111111109 → 081804', G.slTotpAt_(props.ADMIN_TOTP_SECRET, Math.floor(1111111109 / 30)) === '081804');
check('RFC 6238: T=1234567890 → 005924', G.slTotpAt_(props.ADMIN_TOTP_SECRET, Math.floor(1234567890 / 30)) === '005924');
const code = G.slTotpAt_(props.ADMIN_TOTP_SECRET, Math.floor(now / 30000));
check('টোকেন + সঠিক OTP = অ্যাডমিন', G.slAdminOk(props.ADMIN_TOKEN, code) === true);
check('একই OTP দ্বিতীয়বার চলে না (replay)', G.slAdminOk(props.ADMIN_TOKEN, code) === false);
check('শুধু টোকেন (OTP ছাড়া) যথেষ্ট নয়', G.slAdminOk(props.ADMIN_TOKEN, '') === false);
for (let i = 0; i < 5; i++) G.slAdminOk('wrong-token', '000000');
now += 30000;
const code2 = G.slTotpAt_(props.ADMIN_TOTP_SECRET, Math.floor(now / 30000));
check('বারবার ভুলের পর সঠিক তথ্যেও ১ ঘণ্টা লক', G.slAdminOk(props.ADMIN_TOKEN, code2) === false);
check('নতুন TOTP secret ৩২ অক্ষরের base32', /^[A-Z2-7]{32}$/.test(G.slNewTotpSecret()));

console.log('\n৫. Webhook স্বাক্ষর ও replay');
const body = '{"trx":"ABC123","amount":99}', ts = String(Math.floor(now / 1000));
const sig = crypto.createHmac('sha256', props.WEBHOOK_SECRET).update(ts + '.' + body).digest('hex');
check('সঠিক স্বাক্ষর গ্রহণ', G.slWebhookOk(body, ts, sig, 'n1', now) === true);
check('একই webhook আবার পাঠালে বাতিল (replay)', G.slWebhookOk(body, ts, sig, 'n1', now) === false);
check('body বদলালে বাতিল', G.slWebhookOk(body.replace('99', '1'), ts, sig, 'n2', now) === false);
check('৫ মিনিটের পুরোনো হলে বাতিল', G.slWebhookOk(body, ts, sig, 'n3', now + 6 * 60000) === false);
check('স্বাক্ষর ছাড়া বাতিল', G.slWebhookOk(body, ts, '', 'n4', now) === false);

console.log('\n৬. নিরাপদ error');
const er = G.slError(new Error('Sheet "acc" row 12: secret detail'));
check('ক্লায়েন্ট বার্তায় ভেতরের বিস্তারিত নেই', er.ok === false && !/Sheet|row|secret/.test(er.err), er);
check('বিস্তারিত শুধু সার্ভার log এ', logs.some(l => /secret detail/.test(l)));

console.log(`\nফলাফল: ${pass} পাস, ${fail} ফেল`);
process.exit(fail ? 1 : 0);
