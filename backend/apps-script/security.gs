/* ===== ShikboLab: Apps Script নিরাপত্তা সাহায্যকারী (security.gs) =====
   লাইভ Code.gs এ এই ফাইলটা আলাদা ফাইল হিসেবে যোগ করো (script.google.com → + → Script → নাম security)।
   তারপর Code.gs এর route() এ নিচের "কীভাবে লাগাবে" অংশের মতো ডাকো।
   টেস্ট: node tools/gs-security-test.mjs  (Google ছাড়াই লোকালি চলে)

   Script Properties এ যা লাগবে (কোডে কখনো লিখবে না):
     PASSWORD_PEPPER   ৩২+ এলোমেলো অক্ষর, একবার বসালে আর বদলাবে না
     ADMIN_TOKEN       ৩২+ এলোমেলো অক্ষর
     ADMIN_TOTP_SECRET base32 (Google Authenticator), slNewTotpSecret() চালিয়ে বানাও
     TURNSTILE_SECRET  (ঐচ্ছিক) Cloudflare Turnstile এর secret key
     WEBHOOK_SECRET    (ঐচ্ছিক, পেমেন্ট গেটওয়ে এলে)

   কীভাবে লাগাবে (সংক্ষেপে):
     doPost:   try { ... } catch (e) { r = slError(e); }            // কাঁচা exception আর ক্লায়েন্টে যাবে না
     signup:   if (!slCaptchaOk(b.cf)) return {ok:false, err:'বট যাচাই ব্যর্থ'};
               o.hash = slHashPassword(b.hash);
     login:    var g = slLoginAllowed(email); if (!g.ok) return g;
               var v = slVerifyPassword(b.hash, o.hash);
               if (!v.ok) { slLoginFailed(email); return {ok:false, err:'ইমেইল বা পাসওয়ার্ড ভুল'}; }  // দুই ক্ষেত্রেই একই বার্তা
               slLoginSucceeded(email); if (v.upgrade) { o.hash = slHashPassword(b.hash); putAcc(...); }
     admin:    if (!slAdminOk(b.k, b.otp)) return {ok:false, err:'অনুমতি নেই'};   // টোকেন + TOTP, lockout সহ
     rst_req:  if (!slRateLimit('rst:' + email, 3, 3600)) return {ok:true};    // বার্তা একই, যাতে অ্যাকাউন্ট আছে কিনা বোঝা না যায়
*/

var SL_SEC = { ITER: 2000, LOCK_MAX: 5, LOCK_SEC: 900, ADMIN_MAX: 5, ADMIN_LOCK_SEC: 3600 };

function slProp_(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }
function slHex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function slBytes_(s) { return Utilities.newBlob(String(s)).getBytes(); }

/* সময়-নিরপেক্ষ তুলনা: অক্ষর মিলতে কত সময় লাগল দেখে অনুমান করা যায় না */
function slSafeEqual(a, b) {
  a = String(a); b = String(b);
  var d = a.length ^ b.length, n = Math.max(a.length, b.length);
  for (var i = 0; i < n; i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

function slRandomHex(nBytes) {
  var s = '';
  while (s.length < nBytes * 2) s += Utilities.getUuid().replace(/-/g, '');
  return s.slice(0, nBytes * 2);
}

/* ---------- ১. পাসওয়ার্ড: লবণ (salt) + pepper + বারবার HMAC ---------- */
// ব্রাউজার SHA-256("sl|"+পাসওয়ার্ড) পাঠায়। সার্ভার সেটাকে আবার লবণসহ ২০০০ বার HMAC করে রাখে।
// শিট চুরি হলেও জমা মানটা দিয়ে লগইন করা যায় না (pass-the-hash বন্ধ), আর pepper ছাড়া crack করা যায় না।
function slDerive_(clientHash, salt) {
  var pepper = slProp_('PASSWORD_PEPPER');
  if (pepper.length < 16) throw new Error('PASSWORD_PEPPER সেট করা নেই');
  var key = slBytes_(pepper + '|' + salt), x = slBytes_(String(clientHash));
  for (var i = 0; i < SL_SEC.ITER; i++) x = Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_256, x, key);
  return slHex_(x);
}
function slHashPassword(clientHash) {
  if (!/^[0-9a-f]{64}$/.test(String(clientHash))) throw new Error('bad hash');
  var salt = slRandomHex(16);
  return 'v2$' + salt + '$' + slDerive_(clientHash, salt);
}
/* {ok, upgrade}: পুরোনো সারি (শুধু SHA-256) মিললে upgrade=true, তখন নতুন করে slHashPassword() দিয়ে সেভ করবে */
function slVerifyPassword(clientHash, stored) {
  stored = String(stored || ''); clientHash = String(clientHash || '');
  if (!/^[0-9a-f]{64}$/.test(clientHash)) return { ok: false };
  var p = stored.split('$');
  if (p[0] === 'v2' && p.length === 3) return { ok: slSafeEqual(slDerive_(clientHash, p[1]), p[2]), upgrade: false };
  if (/^[0-9a-f]{64}$/.test(stored)) return { ok: slSafeEqual(clientHash, stored), upgrade: true };
  return { ok: false };
}

/* ---------- ২. রেট-লিমিট ও brute-force lockout ---------- */
// Apps Script ক্লায়েন্টের IP দেয় না, তাই সীমা প্রতি ইমেইল/কাজ অনুযায়ী (+ একটা সার্বিক সীমা)।
function slRateLimit(key, max, windowSec) {
  var c = CacheService.getScriptCache(), k = 'rl:' + key, n = +(c.get(k) || 0);
  if (n >= max) return false;
  c.put(k, String(n + 1), windowSec);
  return true;
}
function slLoginAllowed(email) {
  var c = CacheService.getScriptCache();
  if (+(c.get('lf:' + email) || 0) >= SL_SEC.LOCK_MAX) return { ok: false, locked: true, err: 'অনেকবার ভুল হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করো।' };
  if (!slRateLimit('login:all', 300, 60)) return { ok: false, err: 'সার্ভার ব্যস্ত, একটু পরে চেষ্টা করো।' };
  return { ok: true };
}
function slLoginFailed(email) {
  var c = CacheService.getScriptCache(), k = 'lf:' + email;
  c.put(k, String(+(c.get(k) || 0) + 1), SL_SEC.LOCK_SEC);
}
function slLoginSucceeded(email) { CacheService.getScriptCache().remove('lf:' + email); }

/* ---------- ৩. সেশন টোকেন (র‍্যান্ডম, মেয়াদসহ; শিটে শুধু hash থাকে) ---------- */
function slNewSession(ttlDays) {
  var tok = slRandomHex(32);
  return { tok: tok, store: { h: slSha256(tok), exp: Date.now() + (ttlDays || 30) * 864e5 } };
}
function slSessionOk(tok, store) {
  return !!(store && store.h && store.exp > Date.now() && slSafeEqual(slSha256(String(tok || '')), store.h));
}
function slSha256(s) { return slHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)); }

/* ---------- ৪. অ্যাডমিন: টোকেন + TOTP (MFA) + lockout ---------- */
function slBase32Decode_(s) {
  var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', bits = '', out = [];
  s = String(s).toUpperCase().replace(/[^A-Z2-7]/g, '');
  for (var i = 0; i < s.length; i++) bits += ('0000' + A.indexOf(s.charAt(i)).toString(2)).slice(-5);
  for (var j = 0; j + 8 <= bits.length; j += 8) { var v = parseInt(bits.substr(j, 8), 2); out.push(v > 127 ? v - 256 : v); }
  return out;
}
function slTotpAt_(secret, step) {
  var msg = [], t = step;
  for (var i = 7; i >= 0; i--) { var v = t % 256; msg[i] = v > 127 ? v - 256 : v; t = Math.floor(t / 256); }
  var h = Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_1, msg, slBase32Decode_(secret));
  var o = h[h.length - 1] & 15;
  var bin = ((h[o] & 127) << 24) | ((h[o + 1] & 255) << 16) | ((h[o + 2] & 255) << 8) | (h[o + 3] & 255);
  return ('000000' + (bin % 1000000)).slice(-6);
}
/* RFC 6238 (Google Authenticator), ±৩০ সেকেন্ড সহনশীলতা; একই কোড দুবার চলে না (replay বন্ধ) */
function slTotpOk(secret, code, nowMs) {
  code = String(code || '');
  if (!secret || !/^\d{6}$/.test(code)) return false;
  var step = Math.floor((nowMs || Date.now()) / 30000), c = CacheService.getScriptCache();
  for (var d = -1; d <= 1; d++) {
    if (slSafeEqual(slTotpAt_(secret, step + d), code)) {
      var k = 'otp:' + (step + d) + ':' + code;
      if (c.get(k)) return false;
      c.put(k, '1', 120);
      return true;
    }
  }
  return false;
}
function slAdminOk(token, otp) {
  var c = CacheService.getScriptCache(), n = +(c.get('adm:fail') || 0);
  if (n >= SL_SEC.ADMIN_MAX) return false;   // ৫ বার ভুল হলে ১ ঘণ্টা সব অ্যাডমিন লগইন বন্ধ
  var want = slProp_('ADMIN_TOKEN'), sec = slProp_('ADMIN_TOTP_SECRET');
  var ok = want.length >= 20 && slSafeEqual(String(token || ''), want) && slTotpOk(sec, otp);
  if (!ok) c.put('adm:fail', String(n + 1), SL_SEC.ADMIN_LOCK_SEC);
  return ok;
}
function slNewTotpSecret() {   // একবার হাতে চালাও, ফল Script Properties → ADMIN_TOTP_SECRET এ বসাও
  var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', h = slRandomHex(20), s = '';
  for (var i = 0; i < 32; i++) s += A.charAt(parseInt(h.substr(i, 2), 16) % 32);
  return s;
}

/* ---------- ৫. বট সুরক্ষা (Cloudflare Turnstile, সার্ভারে যাচাই) ---------- */
function slCaptchaOk(token) {
  var secret = slProp_('TURNSTILE_SECRET');
  if (!secret) return true;   // secret না বসালে বন্ধ (রিপোর্টে খোলা ঝুঁকি হিসেবে আছে)
  if (!token || String(token).length > 2048) return false;
  var r = UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',
    { method: 'post', payload: { secret: secret, response: String(token) }, muteHttpExceptions: true });
  try { return JSON.parse(r.getContentText()).success === true; } catch (e) { return false; }
}

/* ---------- ৬. Webhook স্বাক্ষর + replay সুরক্ষা ---------- */
// Apps Script doPost এ HTTP header পড়া যায় না, তাই গেটওয়েকে বলো স্বাক্ষর ও সময় query/body তে দিতে।
// স্বাক্ষর = HMAC-SHA256(WEBHOOK_SECRET, timestamp + '.' + rawBody), hex
function slWebhookOk(rawBody, ts, sig, nonce, nowMs) {
  var secret = slProp_('WEBHOOK_SECRET');
  if (secret.length < 16 || !/^\d{10,13}$/.test(String(ts)) || !/^[0-9a-f]{64}$/.test(String(sig))) return false;
  var t = String(ts).length === 10 ? +ts * 1000 : +ts;
  if (Math.abs((nowMs || Date.now()) - t) > 300000) return false;       // ৫ মিনিটের পুরোনো বা ভবিষ্যতের হলে বাতিল
  var mac = slHex_(Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_256, slBytes_(ts + '.' + rawBody), slBytes_(secret)));
  if (!slSafeEqual(mac, sig)) return false;
  var c = CacheService.getScriptCache(), k = 'wh:' + (nonce || sig);
  if (c.get(k)) return false;                                            // একই webhook দুবার চলবে না
  c.put(k, '1', 21600);
  return true;
}

/* ---------- ৭. নিরাপদ error ---------- */
// বিস্তারিত শুধু Apps Script এর Executions log এ; ক্লায়েন্ট পায় সাধারণ বার্তা + একটা রেফারেন্স কোড
function slError(e) {
  var id = slRandomHex(4);
  console.error('ERR ' + id + ': ' + (e && e.stack || e));
  return { ok: false, err: 'সার্ভারে সমস্যা হয়েছে। পরে আবার চেষ্টা করো। (কোড ' + id + ')' };
}
