/* ===== ShikboLab Cloud (Google Apps Script) =====
   এই কোড Google Sheet-কে ডাটাবেস বানায়। গ্রাহকের অ্যাকাউন্ট, সদস্য, অগ্রগতি, পেমেন্ট অনুরোধ সব এখানে জমা হয়।

   নিরাপত্তা সেটআপ (একবারই):
     ১. এই পুরো ফাইল Apps Script-এর Code.gs-এ বসাও, Save করো।
     ২. উপরের ফাংশন-তালিকা থেকে setupSecurity বেছে ▶ Run চাপো। Execution log-এ নতুন অ্যাডমিন টোকেন
        আর Google Authenticator-এর setup key দেখাবে। দুটোই নিরাপদ জায়গায় লিখে রাখো।
     ৩. Deploy → Manage deployments → ✏️ → Version: New version → Deploy।
   গোপন মানগুলো (ADMIN_TOKEN, PASSWORD_PEPPER, ADMIN_TOTP_SECRET) Script properties-এ থাকে, কোডে নয়।

   অ্যাকাউন্ট খোলার যাচাই কোড ও Google লগইন (Project Settings → Script properties):
     SMS_URL          মোবাইলে কোড পাঠানোর জন্য SMS কোম্পানির API লিংক। {to} জায়গায় নম্বর (8801XXXXXXXXX)
                      আর {msg} জায়গায় বার্তা বসে। যেমন:
                      https://bulksmsbd.net/api/smsapi?api_key=তোমার_KEY&type=text&number={to}&senderid=তোমার_ID&message={msg}
                      না বসালে শুধু ইমেইল দিয়ে অ্যাকাউন্ট খোলা যাবে।
     SMS_OK_TEXT      (ঐচ্ছিক) SMS কোম্পানির সফল উত্তরে যে লেখা থাকে, যেমন 202। দিলে উত্তরে সেটা না পেলে ব্যর্থ ধরা হবে।
     GOOGLE_CLIENT_ID Google Cloud Console-এর OAuth Client ID (….apps.googleusercontent.com)। না বসালে Google লগইন বন্ধ।
   ইমেইলে কোড পাঠাতে প্রথমবার authorizeMail ফাংশন ▶ Run করে অনুমতি দিতে হয়।
   নিচের ADMIN_TOKEN লাইনে কখনো আসল টোকেন লিখবে না। */

var ADMIN_TOKEN = 'CHANGE_ME_TOKEN';   // আসল টোকেন Script properties-এ থাকে (setupSecurity বসিয়ে দেয়)
var TRIAL_DAYS  = 7;
var DEMO_DEVICES = 90;   /* ডেমো অ্যাকাউন্টে একসাথে কয়টা ডিভাইসে লগইন থাকতে পারবে (গ্রাহকদের দেখানোর জন্য) */
var DEMO_EMAIL = 'demo@shikbolab.app';
var OWNER_DEVICES = 1000;   /* মালিকের ফুল অ্যাকাউন্ট: কার্যত সীমাহীন ডিভাইস */
var DAY = 864e5;
/* s = শিক্ষার্থী, t = শিক্ষক, d = সর্বোচ্চ কয়টা ডিভাইসে একসাথে লগইন থাকতে পারবে (এই অ্যাকাউন্টে) */
var LIM = { student:{s:1,t:0,d:2}, family:{s:4,t:0,d:4}, custom:{s:30,t:0,d:2}, school:{s:100,t:5,d:5}, school300:{s:300,t:15,d:10}, school500:{s:500,t:25,d:15}, school1000:{s:1000,t:50,d:25}, demo:{s:1,t:0,d:DEMO_DEVICES}, owner:{s:1,t:0,d:OWNER_DEVICES} };
var BANDS = ['c6','c7','c8','c910','c1112'];   /* ৬ষ্ঠ, ৭ম, ৮ম, ৯–১০, ১১–১২ (এই ক্রমে পরপর) */
var FAMILY_MAX_BANDS = 4;
var DEV_IDLE_DAYS = 30;                          /* ৩০ দিন ব্যবহার না হলে ডিভাইস নিজে থেকে বাদ */
var SUBJ = ['chemistry','physics','math','biology'];

/* ================= নিরাপত্তা (Security) ================= */
var MIN_TOKEN_LEN   = 12;     /* অ্যাডমিন টোকেন কমপক্ষে এত অক্ষর */
var LOGIN_MAX_FAIL  = 8;      /* একই ইমেইলে এতবার ভুল হলে ১৫ মিনিট বন্ধ */
var ADMIN_MAX_FAIL  = 10;     /* ভুল অ্যাডমিন টোকেন/কোড এতবার হলে ১৫ মিনিট বন্ধ */
var SIGNUP_PER_HOUR = 60;     /* ঘণ্টায় সর্বোচ্চ নতুন অ্যাকাউন্ট (সব মিলিয়ে) */
var TRIAL_PER_DEVICE = 2;     /* একটা ডিভাইস থেকে এর বেশি ফ্রি ট্রায়াল নয় */
var SES_DAYS = 90;            /* লগইন সেশন ৯০ দিন চলে */
var PW_ROUNDS = 120;          /* পুরনো পদ্ধতি (v1): শুধু পুরনো অ্যাকাউন্ট যাচাইয়ের জন্য */
var PW_ROUNDS_V2 = 300;       /* নতুন পদ্ধতি (v2): pepper সহ HMAC-SHA256 কতবার */
var ADMIN_SES_SEC = 21600;    /* অ্যাডমিন লগইন ৬ ঘণ্টা চলে, তারপর আবার টোকেন + কোড লাগে */
var RESET_MIN = 15;            /* রিসেট কোড কত মিনিট চলে */
var RESET_MAIL_PER_DAY = 80;   /* দিনে সর্বোচ্চ কয়টা রিসেট ইমেইল (Gmail-এর সীমা ১০০) */
var VCODE_MIN = 10;            /* অ্যাকাউন্ট খোলার যাচাই কোড কত মিনিট চলে */
var VMAIL_PER_DAY = 80;        /* দিনে সর্বোচ্চ কয়টা যাচাই-কোড ইমেইল */
var SMS_PER_DAY = 200;
var WA_PER_DAY = 300;           /* দিনে সর্বোচ্চ কয়টা WhatsApp কোড (অ্যাডমিন হাতে পাঠান) */
var WA_DEFAULT = '8801719531952'; /* অ্যাডমিন প্যানেলে WhatsApp নম্বর না দিলে এটা */         /* দিনে সর্বোচ্চ কয়টা যাচাই-কোড SMS (SMS-এ টাকা লাগে) */
var MAX_BODY = 300000;        /* একটা অনুরোধের সর্বোচ্চ আকার */
var MAX_BODY_ADMIN = 2000000; /* অ্যাডমিনের কনটেন্ট প্রকাশের সর্বোচ্চ আকার */
var CMS_CHUNK = 30000;        /* কনটেন্ট এই মাপে টুকরো করে রাখা হয় (শিটের ঘর ও Cache-এর সীমার নিচে) */
var BAD_CRED = 'ইমেইল বা পাসওয়ার্ড ভুল';   /* অ্যাকাউন্ট আছে কিনা বোঝা না যায়, তাই দুই ক্ষেত্রেই একই বার্তা */

function prop(k) {
  try { return PropertiesService.getScriptProperties().getProperty(k) || ''; } catch (e) { return ''; }
}
function adminToken() {
  /* Apps Script > Project Settings > Script properties-এ ADMIN_TOKEN (setupSecurity নিজে বসায়) */
  return prop('ADMIN_TOKEN') || ADMIN_TOKEN;
}
function pepper() { var p = prop('PASSWORD_PEPPER'); return p.length >= 16 ? p : ''; }
function totpSecret() { return prop('ADMIN_TOTP_SECRET'); }
function sha(str) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(str), Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function hex(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function bytesOf(s) { return Utilities.newBlob(String(s)).getBytes(); }
function safeEq(a, b) {                  /* সময় দেখে অনুমান করা যায় না এমন তুলনা */
  a = String(a); b = String(b);
  var r = a.length === b.length ? 0 : 1, n = Math.max(a.length, b.length);
  for (var i = 0; i < n; i++) r |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return r === 0;
}
function rnd() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }

/* --- সীমা (rate limit): ভুল চেষ্টা গুনে রাখি --- */
function cacheGet(k) { try { return parseInt(CacheService.getScriptCache().get(k) || '0', 10) || 0; } catch (e) { return 0; } }
function cachePut(k, n, sec) { try { CacheService.getScriptCache().put(k, String(n), sec); } catch (e) {} }
function cacheDel(k) { try { CacheService.getScriptCache().remove(k); } catch (e) {} }
function isLocked(k, max) { return cacheGet(k) >= max; }
function addFail(k, sec) { cachePut(k, cacheGet(k) + 1, sec || 900); }

/* --- পাসওয়ার্ড: ব্রাউজারের হ্যাশকে সার্ভারে আবার salt দিয়ে ঘুরিয়ে রাখি, তাই শিট ফাঁস হলেও সরাসরি লগইন করা যায় না ---
   v2: Script properties-এর PASSWORD_PEPPER সহ HMAC। শিট চুরি হলেও pepper ছাড়া পাসওয়ার্ড অনুমান করে মেলানো যায় না।
   পুরনো (v1) অ্যাকাউন্ট পরের সফল লগইনে নিজে থেকে v2-তে চলে যায়। */
function pwDerive(salt, h) {
  var x = String(h);
  for (var i = 0; i < PW_ROUNDS; i++) x = sha(salt + ':' + x);
  return x;
}
function pwDerive2(salt, h) {
  var p = pepper();
  if (!p) throw new Error('PASSWORD_PEPPER সেট করা নেই');
  var key = bytesOf(p + '|' + salt), x = bytesOf(String(h));
  for (var i = 0; i < PW_ROUNDS_V2; i++) x = Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_256, x, key);
  return hex(x);
}
function pwSet(o, h) {
  var salt = rnd().slice(0, 24);
  o.pw = pepper() ? { v:2, s:salt, h:pwDerive2(salt, h) } : { s:salt, h:pwDerive(salt, h) };
  delete o.hash;
}
function pwEq(o, h) {
  if (typeof h !== 'string') return false;
  if (o.pw && o.pw.s && o.pw.v === 2) return safeEq(pwDerive2(o.pw.s, h), o.pw.h);
  if (o.pw && o.pw.s) return safeEq(pwDerive(o.pw.s, h), o.pw.h);
  if (typeof o.hash === 'string') return safeEq(o.hash, h);
  return false;
}
function pwOld(o) { return !o.pw || (!!pepper() && o.pw.v !== 2); }

/* --- লগইন সেশন টোকেন: ব্রাউজার পাসওয়ার্ড-হ্যাশের বদলে এটা জমা রাখে --- */
function newSes(o, devId) {
  var tok = rnd(), now = Date.now();
  var list = (o.ses || []).filter(function (x) { return x.d !== devId && now - (x.t || 0) < SES_DAYS * DAY; });
  list.push({ h:sha(tok), d:String(devId || ''), t:now });
  o.ses = list.slice(-Math.max(40, devLimit(o) + 10));
  return tok;
}
function sesOk(o, tok) {
  if (typeof tok !== 'string' || tok.length < 20 || tok.length > 80) return false;
  var hh = sha(tok), now = Date.now(), ok = false;
  (o.ses || []).forEach(function (x) { if (safeEq(x.h, hh) && now - (x.t || 0) < SES_DAYS * DAY) ok = true; });
  return ok;
}
function sesDrop(o, devId) { o.ses = (o.ses || []).filter(function (x) { return x.d !== devId; }); }

/* --- অ্যাডমিন ২-ধাপ যাচাই: Google Authenticator-এর ৬ অঙ্কের কোড (RFC 6238 TOTP) --- */
function b32Decode(s) {
  var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', bits = '', out = [];
  s = String(s).toUpperCase().replace(/[^A-Z2-7]/g, '');
  for (var i = 0; i < s.length; i++) bits += ('0000' + A.indexOf(s.charAt(i)).toString(2)).slice(-5);
  for (var j = 0; j + 8 <= bits.length; j += 8) { var v = parseInt(bits.substr(j, 8), 2); out.push(v > 127 ? v - 256 : v); }
  return out;
}
function totpAt(secret, step) {
  var msg = [], t = step;
  for (var i = 7; i >= 0; i--) { var v = t % 256; msg[i] = v > 127 ? v - 256 : v; t = Math.floor(t / 256); }
  var h = Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_1, msg, b32Decode(secret));
  var o = h[h.length - 1] & 15;
  var bin = ((h[o] & 127) << 24) | ((h[o + 1] & 255) << 16) | ((h[o + 2] & 255) << 8) | (h[o + 3] & 255);
  return ('000000' + (bin % 1000000)).slice(-6);
}
function totpOk(secret, code) {           /* ±৩০ সেকেন্ড সহনশীলতা; একই কোড দুবার চলে না */
  code = String(code || '').replace(/\s/g, '');
  if (!secret || !/^\d{6}$/.test(code)) return false;
  var step = Math.floor(Date.now() / 30000);
  for (var d = -1; d <= 1; d++) {
    if (safeEq(totpAt(secret, step + d), code)) {
      var k = 'otp|' + (step + d) + '|' + code;
      if (cacheGet(k)) return false;
      cachePut(k, 1, 120);
      return true;
    }
  }
  return false;
}
/* --- অ্যাডমিন সেশন: টোকেন + কোড যাচাইয়ের পর ৬ ঘণ্টার জন্য এলোমেলো চাবি; সার্ভারে শুধু তার hash থাকে --- */
function admSesNew() { var t = rnd(); cachePut('as|' + sha(t), 1, ADMIN_SES_SEC); return t; }
function admSesOk(t) { return typeof t === 'string' && t.length >= 40 && t.length <= 80 && cacheGet('as|' + sha(t)) > 0; }
/* অ্যাডমিন অনুরোধ যাচাই। ২-ধাপ চালু থাকলে শুধু সেশন চাবি চলে; চালু না থাকলে পুরনো নিয়মে টোকেন */
function adminCheck(b, what) {
  if (admSesOk(b.as)) return null;
  if (typeof b.as === 'string' && b.as) return { ok:false, admout:true, err:'অ্যাডমিন লগইনের মেয়াদ শেষ। আবার লগইন করো।' };
  var AT = adminToken();
  if (AT === 'CHANGE_ME_TOKEN') return { ok:false, err:'ADMIN_TOKEN এখনও বসানো হয়নি (setupSecurity চালাও)' };
  if (AT.length < MIN_TOKEN_LEN) return { ok:false, err:'ADMIN_TOKEN কমপক্ষে ' + MIN_TOKEN_LEN + ' অক্ষরের হতে হবে' };
  if (isLocked('af', ADMIN_MAX_FAIL)) return { ok:false, err:'অনেকবার ভুল টোকেন দেওয়া হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করো।' };
  if (typeof b.k !== 'string' || !safeEq(b.k, AT)) { addFail('af'); audit('admin_bad_token', '', what); return { ok:false, admout:true, err:'টোকেন ভুল' }; }
  if (totpSecret()) return { ok:false, admout:true, err:'অ্যাডমিন লগইনে Authenticator কোড লাগবে। আবার লগইন করো।' };
  cacheDel('af');
  return null;
}
/* --- অ্যাডমিন: ইমেইল + পাসওয়ার্ড + Authenticator কোড দিয়ে লগইন ---
   পাসওয়ার্ড কোডে বা GitHub-এ থাকে না। Script properties-এ ADMIN_EMAIL আর ADMIN_PASSWORD বসিয়ে setupAdminLogin ▶ Run;
   সার্ভার পাসওয়ার্ডের pepper-যুক্ত hash রাখে (ADMIN_PW) আর ADMIN_PASSWORD মুছে দেয়। */
function admEmail() { return prop('ADMIN_EMAIL').trim().toLowerCase(); }
function admPwObj() { try { return JSON.parse(prop('ADMIN_PW') || 'null'); } catch (e) { return null; } }
function setupAdminLogin() {
  var em = admEmail(), pw = prop('ADMIN_PASSWORD');
  if (!pepper()) throw new Error('আগে setupSecurity একবার Run করো');
  if (!totpSecret()) throw new Error('আগে setupSecurity Run করে Google Authenticator সেট করো');
  if (!okEmail(em)) throw new Error('Script properties-এ ADMIN_EMAIL ঠিকভাবে বসাও');
  if (pw.length < 10 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) throw new Error('ADMIN_PASSWORD কমপক্ষে ১০ অক্ষরের, অক্ষর ও সংখ্যা মিলিয়ে দাও');
  var h = hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'sl|' + pw, Utilities.Charset.UTF_8)), o = {};
  pwSet(o, h);
  var P = PropertiesService.getScriptProperties();
  P.setProperty('ADMIN_PW', JSON.stringify(o.pw));
  P.deleteProperty('ADMIN_PASSWORD');
  audit('admin_pw_set', em, '');
  Logger.log('অ্যাডমিন লগইন চালু: ' + em + ' + পাসওয়ার্ড + Google Authenticator কোড। ADMIN_PASSWORD মুছে ফেলা হয়েছে।');
  return { email:em };
}
function admLoginEmail(b) {
  var em = String(b.em || '').trim().toLowerCase(), pw = admPwObj(), sec = totpSecret(), ae = admEmail();
  if (!pw || !ae || !sec) return { ok:false, err:'ইমেইল দিয়ে অ্যাডমিন লগইন এখনো চালু হয়নি (setupAdminLogin চালাও)।' };
  if (isLocked('af', ADMIN_MAX_FAIL)) return { ok:false, err:'অনেকবার ভুল চেষ্টা হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করো।' };
  var ok = okEmail(em) && safeEq(em, ae) && okHash(b.h) && pwEq({ pw:pw }, b.h);
  if (ok) ok = totpOk(sec, b.otp);      /* পাসওয়ার্ড ঠিক হলেও কোড ছাড়া ঢোকা যায় না */
  if (!ok) { addFail('af'); audit('admin_login_fail', em.slice(0, 60), 'email'); return { ok:false, err:'ইমেইল, পাসওয়ার্ড বা Authenticator কোড ভুল', mfa:true }; }
  cacheDel('af');
  audit('admin_login', ae, 'email+mfa');
  try { MailApp.sendEmail(ae, 'ShikboLab: অ্যাডমিন প্যানেলে লগইন হয়েছে', 'এইমাত্র (' + new Date().toISOString() + ') তোমার অ্যাডমিন প্যানেলে লগইন হয়েছে। এটা তুমি না হলে সাথে সাথে Apps Script-এ rotateAdminToken ও setupAdminLogin নতুন পাসওয়ার্ডে Run করো।'); } catch (e) {}
  return { ok:true, as:admSesNew(), exp:Date.now() + ADMIN_SES_SEC * 1000, mfa:true };
}
function admLogin(b) {
  if (typeof b.em === 'string' && b.em) return admLoginEmail(b);
  var AT = adminToken();
  if (AT === 'CHANGE_ME_TOKEN') return { ok:false, err:'ADMIN_TOKEN এখনও বসানো হয়নি (setupSecurity চালাও)' };
  if (AT.length < MIN_TOKEN_LEN) return { ok:false, err:'ADMIN_TOKEN কমপক্ষে ' + MIN_TOKEN_LEN + ' অক্ষরের হতে হবে' };
  if (isLocked('af', ADMIN_MAX_FAIL)) return { ok:false, err:'অনেকবার ভুল চেষ্টা হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করো।' };
  var sec = totpSecret();
  var ok = typeof b.k === 'string' && safeEq(b.k, AT);
  if (ok && sec) ok = totpOk(sec, b.otp);
  if (!ok) { addFail('af'); audit('admin_login_fail', '', ''); return { ok:false, err:sec ? 'টোকেন বা Authenticator কোড ভুল' : 'টোকেন ভুল', mfa:!!sec }; }
  cacheDel('af');
  audit('admin_login', '', sec ? 'mfa' : 'token');
  return { ok:true, as:admSesNew(), exp:Date.now() + ADMIN_SES_SEC * 1000, mfa:!!sec };
}
function admLogout(b) { if (admSesOk(b.as)) cacheDel('as|' + sha(b.as)); return { ok:true }; }

/* ▶ একবার হাতে Run করো (Apps Script এডিটরে ফাংশন বেছে)। যা আগে থেকে আছে সেটা বদলায় না, শুধু যা নেই তা বানায়। */
function setupSecurity() {
  var P = PropertiesService.getScriptProperties(), made = [];
  if (pepper() === '') { P.setProperty('PASSWORD_PEPPER', rnd()); made.push('PASSWORD_PEPPER (কখনো বদলাবে না)'); }
  var tok = prop('ADMIN_TOKEN');
  if (tok.length < 32) { tok = rnd().slice(0, 40); P.setProperty('ADMIN_TOKEN', tok); made.push('ADMIN_TOKEN'); }
  var sec = totpSecret();
  if (!sec) {
    var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', h = rnd() + rnd(); sec = '';
    for (var i = 0; i < 32; i++) sec += A.charAt(parseInt(h.substr(i * 2, 2), 16) % 32);
    P.setProperty('ADMIN_TOTP_SECRET', sec); made.push('ADMIN_TOTP_SECRET');
  }
  Logger.log('নতুন বানানো হলো: ' + (made.join(', ') || 'কিছু না, সব আগে থেকেই ছিল'));
  Logger.log('অ্যাডমিন টোকেন: ' + tok);
  Logger.log('Google Authenticator → + → Enter a setup key → Key: ' + sec + '  (ধরন: Time based)');
  Logger.log('এই দুটো লিখে রাখো, কাউকে দিও না। তারপর Deploy → Manage deployments → New version।');
}
/* ▶ অ্যাডমিন টোকেন ফাঁস হয়েছে মনে হলে এটা Run করো: নতুন টোকেন বানায়, পুরনোটা আর চলে না */
function rotateAdminToken() {
  var tok = rnd().slice(0, 40);
  PropertiesService.getScriptProperties().setProperty('ADMIN_TOKEN', tok);
  Logger.log('নতুন অ্যাডমিন টোকেন: ' + tok);
}

/* --- লগ: কে কখন কী করল (শিটের 'log' ট্যাব) --- */
function audit(ev, who, info) {
  try {
    var s = sh('log');
    s.appendRow([new Date().toISOString(), ev, String(who || '').slice(0, 80), String(info || '').slice(0, 200)]);
    if (s.getLastRow() > 1500) s.deleteRows(1, 500);
  } catch (e) {}
}
function isPhoneKey(e) { return /@phone\.sl$/.test(String(e)); }
function mailOf(o) { return (o.rem && okEmail(o.rem) && !isPhoneKey(o.rem)) ? o.rem : (isPhoneKey(o.email) ? '' : o.email); }
function authorizeMail() { return MailApp.getRemainingDailyQuota(); }   /* একবার Run করলে ইমেইল পাঠানোর অনুমতি দেওয়া হয় */
function okLogo(l) { return typeof l === 'string' && l.length < 40000 && (l === '' || /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(l)); }
/* ডিভাইস ধরে ফ্রি-ট্রায়াল গোনা */
function trialCount(devId) {
  var v = readAll(sh('dv')), r = findRow(v, devId);
  return r ? (parseInt(v[r - 1][1], 10) || 0) : 0;
}
function trialAdd(devId) {
  var s = sh('dv'), v = readAll(s), r = findRow(v, devId), n = r ? (parseInt(v[r - 1][1], 10) || 0) : 0;
  var row = [devId, n + 1, Date.now(), ''];
  if (r) s.getRange(r, 1, 1, 4).setValues([row]); else s.appendRow(row);
}

/* সাইট কনটেন্ট পড়া (সবাই পারে, লক ছাড়া, দ্রুত): ?a=content&v=<ব্রাউজারের ভার্সন> */
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.a === 'content') {
    try {
      var m = cmsGet('cur');
      if (!m) return out({ ok:true, v:0 });
      if (String(p.v || '') === String(m.v)) return out({ ok:true, v:m.v, same:true });
      return ContentService.createTextOutput('{"ok":true,"v":' + m.v + ',"c":' + m.c + '}').setMimeType(ContentService.MimeType.JSON);
    } catch (err) {
      try { Logger.log('CMS GET ERR ' + (err && err.stack || err)); } catch (x) {}
      return out({ ok:false });
    }
  }
  return out({ ok:true, msg:'ShikboLab cloud চালু আছে' });
}

/* ---------- সাইট কনটেন্ট (অ্যাডমিন প্যানেলের ক্লাস, বিষয়, অধ্যায়, লেসন, প্রশ্ন, প্ল্যান, ঘোষণা, সেটিং) ----------
   শিট 'cms': প্রতি সারি [স্লট, টুকরো, ক্রম, ভার্সন]; স্লট 'cur' = লাইভ, 'prev' = আগেরটা (এক ধাপ undo)।
   Cache-এ ভার্সন-সহ চাবিতে রাখি, তাই লেখার মাঝে পড়লেও পুরনো বা নতুন পুরোটাই পাওয়া যায়, মিশ্র নয়। */
function cmsCacheGet(slot) {
  try {
    var c = CacheService.getScriptCache(), meta = c.get('cms|' + slot);
    if (!meta) return null;
    meta = JSON.parse(meta);
    var keys = [], i;
    for (i = 0; i < meta.n; i++) keys.push('cms|' + meta.v + '|' + i);
    var got = c.getAll(keys), s = '';
    for (i = 0; i < meta.n; i++) { if (got[keys[i]] == null) return null; s += got[keys[i]]; }
    return { v:meta.v, c:s };
  } catch (e) { return null; }
}
function cmsSplit(s) {               /* টুকরো করি, কিন্তু ইমোজির মতো দুই-অংশের অক্ষর মাঝখানে কাটি না */
  var out = [], i = 0;
  while (i < s.length) {
    var j = Math.min(s.length, i + CMS_CHUNK), code = s.charCodeAt(j - 1);
    if (j < s.length && code >= 0xD800 && code <= 0xDBFF) j--;
    out.push(s.slice(i, j)); i = j;
  }
  return out;
}
function cmsCachePut(slot, v, s) {
  try {
    var c = CacheService.getScriptCache(), parts = {}, n = 0;
    cmsSplit(s).forEach(function (x) { parts['cms|' + v + '|' + (n++)] = x; });
    c.putAll(parts, 21600);
    c.put('cms|' + slot, JSON.stringify({ v:v, n:n }), 21600);
  } catch (e) {}
}
function cmsSheetGet(slot) {
  var v = readAll(sh('cms')), rows = v.filter(function (x) { return x[0] === slot; });
  if (!rows.length) return null;
  rows.sort(function (a, b) { return a[2] - b[2]; });
  var ver = rows[0][3];
  if (rows.some(function (x) { return String(x[3]) !== String(ver); })) return null;
  return { v:Number(ver), c:rows.map(function (x) { return String(x[1]); }).join('') };
}
function cmsGet(slot) {
  var m = cmsCacheGet(slot);
  if (m) return m;
  m = cmsSheetGet(slot);
  if (m) cmsCachePut(slot, m.v, m.c);
  return m;
}
function cmsWrite(cur, prev) {        /* cur/prev = {v, c} বা null */
  var s = sh('cms'), n = s.getLastRow();
  if (n) s.deleteRows(1, n);
  [['cur', cur], ['prev', prev]].forEach(function (p) {
    if (!p[1]) return;
    cmsSplit(p[1].c).forEach(function (x, k) { s.appendRow([p[0], x, k, p[1].v]); });
  });
  if (cur) cmsCachePut('cur', cur.v, cur.c); else cacheDel('cms|cur');
  if (prev) cmsCachePut('prev', prev.v, prev.c); else cacheDel('cms|prev');
}
function okContent(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return false;
  var arr = ['classes', 'subjects', 'lessons', 'labs', 'questions', 'quizzes', 'plans', 'announcements'];
  for (var i = 0; i < arr.length; i++) if (c[arr[i]] != null && !Array.isArray(c[arr[i]])) return false;
  if (c.chapters != null && (typeof c.chapters !== 'object' || Array.isArray(c.chapters))) return false;
  return true;
}
function admContent(b) {
  if (!okContent(b.c)) return { ok:false, err:'কনটেন্টের গঠন ঠিক নেই' };
  var s = JSON.stringify(b.c);
  if (s.length > MAX_BODY_ADMIN - 1000) return { ok:false, err:'কনটেন্ট অনেক বড়' };
  var cur = cmsSheetGet('cur'), v = Date.now();
  if (cur && v <= cur.v) v = cur.v + 1;
  if (cur && cur.c === s) return { ok:true, v:cur.v, same:true };
  cmsWrite({ v:v, c:s }, cur);
  audit('adm_content', '', 'v' + v + ' · ' + Math.round(s.length / 1024) + 'KB');
  return { ok:true, v:v };
}
function admContentUndo() {
  var cur = cmsSheetGet('cur'), prev = cmsSheetGet('prev');
  if (!prev) return { ok:false, err:'ফেরার মতো আগের ভার্সন নেই' };
  var v = Math.max(Date.now(), (cur ? cur.v : 0) + 1);
  cmsWrite({ v:v, c:prev.c }, cur);           /* আগেরটা লাইভ হয়, এখনকারটা prev-এ থাকে (আবার undo = redo) */
  audit('adm_content_undo', '', 'v' + v);
  return { ok:true, v:v, c:JSON.parse(prev.c) };
}

function doPost(e) {
  var lock = LockService.getScriptLock(), r;
  try {
    lock.waitLock(25000);
    var raw = (e && e.postData && e.postData.contents) || '';
    if (raw.length > MAX_BODY_ADMIN) { r = { ok:false, err:'অনুরোধ অনেক বড়' }; }
    else {
      var b = JSON.parse(raw);
      if (raw.length > MAX_BODY && String(b && b.a).indexOf('adm_') !== 0) r = { ok:false, err:'অনুরোধ অনেক বড়' };
      else r = route(b);
    }
  } catch (err) {
    var id = rnd().slice(0, 8);
    try { Logger.log('ERR ' + id + ' ' + (err && err.stack || err)); } catch (x) {}
    r = { ok:false, err:'সার্ভারে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করো। (কোড ' + id + ')' };
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
  return out(r);
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- শিট সাহায্যকারী ---------- */
function sh(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName(name);
  if (!s) s = ss.insertSheet(name);
  return s;
}
function readAll(s) {
  var n = s.getLastRow();
  if (n < 1) return [];
  return s.getRange(1, 1, n, 4).getValues();
}
function findRow(vals, key) {
  for (var i = 0; i < vals.length; i++) if (String(vals[i][0]) === key) return i + 1;
  return 0;
}
function getAcc(email) {
  var s = sh('acc'), v = readAll(s), r = findRow(v, email);
  if (!r) return null;
  var o = JSON.parse(v[r - 1][1]);
  o.logo = v[r - 1][2] || '';
  return { o:o, row:r, s:s };
}
function putAcc(o, row, s) {
  var c = JSON.parse(JSON.stringify(o)), logo = c.logo || '';
  delete c.logo;
  var rowVals = [o.email, JSON.stringify(c), logo, Date.now()];
  if (row) s.getRange(row, 1, 1, 4).setValues([rowVals]);
  else s.appendRow(rowVals);
}
function view(o) {                       // গ্রাহককে পাসওয়ার্ড-হ্যাশ ছাড়া পাঠাই
  var c = JSON.parse(JSON.stringify(o));
  delete c.hash; delete c.pw; delete c.ses; delete c.rst;
  return c;
}
function progAll(emailOnly) {
  var s = sh('prog'), v = readAll(s), res = {};
  for (var i = 0; i < v.length; i++) {
    var k = String(v[i][0]).split('|'), em = k[0], pid = k[1];
    if (emailOnly && em !== emailOnly) continue;
    var j; try { j = JSON.parse(v[i][1]); } catch (x) { continue; }
    if (emailOnly) { res[pid] = j; } else { (res[em] = res[em] || {})[pid] = j; }
  }
  return res;
}
function mergeProg(email, up) {
  if (!up || typeof up !== 'object') return;
  var s = sh('prog'), v = readAll(s);
  Object.keys(up).forEach(function (pid) {
    var add = up[pid]; if (!add || typeof add !== 'object') return;
    var key = email + '|' + pid, r = findRow(v, key), cur = {};
    if (r) { try { cur = JSON.parse(v[r - 1][1]); } catch (x) {} }
    Object.keys(add).forEach(function (file) {
      var n = add[file];
      if (!n || typeof n.pc !== 'number' || typeof n.t !== 'number') return;
      if (!cur[file] || n.pc >= cur[file].pc) cur[file] = { s:n.s, t:n.t, pc:n.pc, w:n.w || Date.now() };
    });
    var row = [key, JSON.stringify(cur), Date.now(), ''];
    if (r) { s.getRange(r, 1, 1, 4).setValues([row]); v[r - 1] = row; }
    else { s.appendRow(row); v.push(row); }
  });
}

/* ---------- যাচাই ---------- */
function okEmail(e) { return typeof e === 'string' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) && e.length < 120; }
function okHash(h) { return typeof h === 'string' && h.length >= 4 && h.length <= 80; }
function cleanMembers(kind, list, seats) {
  if (!Array.isArray(list) || list.length > 200) return null;
  var L = LIM[kind] || LIM.student, st = ((kind === 'student' || kind === 'custom') ? 1 : 0), te = 0, out2 = [];
  if (kind === 'custom') L = { s:Math.min(30, Math.max(1, parseInt(seats, 10) || 1)), t:0 };
  for (var i = 0; i < list.length; i++) {
    var m = list[i];
    if (!m || typeof m.name !== 'string' || typeof m.id !== 'string') return null;
    var role = m.role === 'teacher' ? 'teacher' : 'student';
    if (role === 'teacher') te++; else st++;
    out2.push({ id:m.id.slice(0, 30), name:m.name.slice(0, 60), role:role });
  }
  if (st > L.s || te > L.t) return null;
  return out2;
}
/* ---------- ডিভাইস লিমিট ---------- */
function okDev(d) { return !!d && typeof d.id === 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(d.id); }
function devLimit(o) { return (LIM[o.kind] || LIM.student).d; }
function devsOf(o) { var now = Date.now(); return (o.devs || []).filter(function (x) { return now - (x.t || 0) < DEV_IDLE_DAYS * DAY; }); }
/* এই ডিভাইসকে অ্যাকাউন্টে ঢোকাই। allowNew=false হলে নতুন ডিভাইস নেওয়া হয় না (সরানো ডিভাইস যেন নিজে ফিরে না আসে) */
function devEnter(o, dev, allowNew) {
  if (!okDev(dev)) return { ok:false, err:'ডিভাইস শনাক্ত করা যায়নি। পেজ রিলোড করে আবার চেষ্টা করো।' };
  var now = Date.now(), list = devsOf(o), changed = (o.devs === undefined) || list.length !== (o.devs || []).length, f = null;
  list.forEach(function (x) { if (x.id === dev.id) f = x; });
  if (f) {
    if (now - (f.t || 0) > 36e5) { f.t = now; changed = true; }
    o.devs = list; return { ok:true, changed:changed };
  }
  var legacy = (o.devs === undefined);                 // ডিভাইস-ব্যবস্থা চালুর আগের অ্যাকাউন্ট
  if (!allowNew && !legacy) return { ok:false, out:true, err:'এই ডিভাইসটি অ্যাকাউন্ট থেকে সরানো হয়েছে। আবার লগইন করো।', devs:list };
  if (list.length >= devLimit(o)) {
    return { ok:false, full:true, lim:devLimit(o), devs:list,
             err:'এই অ্যাকাউন্টে সর্বোচ্চ ' + devLimit(o) + 'টি ডিভাইসে লগইন করা যায়, লিমিট শেষ। আগের কোনো ডিভাইস সরাও।' };
  }
  list.push({ id:dev.id, n:String(dev.n || 'ডিভাইস').slice(0, 40), t:now, c:now });
  o.devs = list; return { ok:true, changed:true };
}
function devFail(d) { return { ok:false, err:d.err, devfull:!!d.full, devout:!!d.out, lim:d.lim || 0, devs:(d.devs || []).map(function (x) { return { id:x.id, n:x.n, t:x.t }; }) }; }

/* ---------- ক্লাস (ব্যান্ড) ---------- */
function cleanBands(plan, list) {
  if (!Array.isArray(list)) return null;
  var seen = {}, out = [];
  list.forEach(function (x) { if (BANDS.indexOf(x) > -1 && !seen[x]) { seen[x] = 1; out.push(x); } });
  out.sort(function (a, b) { return BANDS.indexOf(a) - BANDS.indexOf(b); });
  if (plan === 'student' || plan === 'custom') return out.length === 1 ? out : null;
  if (plan === 'family') return (out.length >= 1 && out.length <= FAMILY_MAX_BANDS) ? out : null;
  if (!out.length) return null;                        // স্কুল: পরপর ক্লাস লাগবে (যেমন ৬–১০)
  var i = BANDS.indexOf(out[0]);
  for (var k = 0; k < out.length; k++) if (out[k] !== BANDS[i + k]) return null;
  return out;
}

function auth(b) {
  var em = String(b.email || '').trim().toLowerCase();
  if (!okEmail(em)) return { err:'তথ্য ঠিক নেই' };
  var lk = 'lf|' + em;
  if (isLocked(lk, LOGIN_MAX_FAIL)) return { err:'অনেকবার ভুল চেষ্টা হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করো।', locked:true };
  var a = getAcc(em);
  if (!a) { addFail(lk); return { err:BAD_CRED, badcred:true }; }
  if (typeof b.tok === 'string' && b.tok) {
    if (sesOk(a.o, b.tok)) return { a:a };
    addFail(lk); return { err:'লগইনের মেয়াদ শেষ। আবার লগইন করো।', sesout:true };
  }
  if (okHash(b.hash) && pwEq(a.o, b.hash)) {
    cacheDel(lk);
    if (pwOld(a.o)) { pwSet(a.o, b.hash); putAcc(a.o, a.row, a.s); }   /* পুরনো অ্যাকাউন্ট নিজে থেকে নতুন নিরাপদ পদ্ধতিতে চলে যায় */
    return { a:a, byHash:true };
  }
  addFail(lk); return { err:BAD_CRED, badcred:true };
}

/* ---------- রুট ---------- */
function route(b) {
  var a = b.a;
  if (a === 'signup') return signup(b);
  if (a === 'login')  return login(b);
  if (a === 'sync')   return syncA(b);
  if (a === 'pay')    return payReq(b);
  if (a === 'cfg')    return getCfg();
  if (a === 'devrm')  return devRm(b);
  if (a === 'devout') return devOut(b);
  if (a === 'ck')     return ckGet(b);
  if (a === 'rst_req') return rstReq(b);
  if (a === 'rst_do')  return rstDo(b);
  if (a === 'setrem')  return setRem(b);
  if (a === 'setcls')  return setCls(b);
  if (a === 'vcode')   return vcodeReq(b);
  if (a === 'gsign')   return gsign(b);
  if (a === 'join_req') return joinReq(b);
  if (a === 'adm_login')  return admLogin(b);
  if (a === 'adm_logout') return admLogout(b);
  if (a === 'adm_req_set') { var dn = adminCheck(b, a); if (dn) return dn; return joinReqSet(b); }
  if (a === 'adm_list' || a === 'adm_put' || a === 'adm_del' || a === 'adm_cfg' || a === 'adm_content' || a === 'adm_content_undo') {
    var deny = adminCheck(b, a);
    if (deny) return deny;
    if (a === 'adm_list') { var L0 = admList(); L0.jr = joinReqList(); L0.wa = waList().map(function (x) { return { n:x.id.replace('@phone.sl', ''), code:x.code, t:x.t, k:x.k || 'new' }; }); return L0; }
    if (a === 'adm_content') return admContent(b);
    if (a === 'adm_content_undo') return admContentUndo();
    if (a === 'adm_put')  { audit('adm_put', b.rec && b.rec.email, ''); return admPut(b); }
    if (a === 'adm_cfg')  { audit('adm_cfg', '', ''); return setCfg(b); }
    audit('adm_del', b.email, '');
    return admDel(b);
  }
  return { ok:false, err:'অজানা অনুরোধ' };
}

// ---- পেমেন্ট নম্বর (অ্যাডমিন প্যানেল থেকে বদলানো যায়, সবাই পড়তে পারে) ----
function cleanNum(x) { return String(x || '').replace(/[^0-9+]/g, '').slice(0, 16); }
function getCfg() {
  var s = sh('cfg'), v = readAll(s), pay = { bkash:'', nagad:'', wa:'' };
  for (var i = 0; i < v.length; i++) if (v[i][0] === 'pay') { try { pay = JSON.parse(v[i][1]); } catch (e) {} }
  return { ok:true, pay:pay, cp:1 };   /* cp:1 = এই সার্ভার ক্লাসভিত্তিক প্ল্যান (৩ মাস, বার্ষিক ইত্যাদি) চেনে */
}
function setCfg(b) {
  var p = b.pay || {}, pay = { bkash:cleanNum(p.bkash), nagad:cleanNum(p.nagad), wa:cleanNum(p.wa) };
  var s = sh('cfg'), row = findRow(readAll(s), 'pay'), vals = ['pay', JSON.stringify(pay), '', Date.now()];
  if (row) s.getRange(row, 1, 1, 4).setValues([vals]); else s.appendRow(vals);
  return { ok:true, pay:pay };
}

function signup(b, gEmail) {             /* gEmail শুধু gsign() থেকে আসে (Google যাচাই করা ইমেইল); বাইরের অনুরোধ এটা দিতে পারে না */
  var email = gEmail || String(b.email || '').trim().toLowerCase();
  if (!okEmail(email)) return { ok:false, err:'সঠিক ইমেইল লেখো' };
  if (!gEmail && !okHash(b.hash)) return { ok:false, err:'পাসওয়ার্ড ঠিক নেই' };
  var name = String(b.name || '').trim().slice(0, 60);
  if (!name) return { ok:false, err:'নাম লেখো' };
  var kind = LIM[b.kind] ? b.kind : 'student';
  var school = String(b.school || '').trim().slice(0, 100);
  if (kind === 'school' && !school) return { ok:false, err:'স্কুলের নাম লেখো' };
  /* স্টুডেন্ট অ্যাকাউন্ট খোলার সময়ই নিজের ক্লাস বেছে নেয়; পরে সেই ক্লাসের দামেই প্ল্যান নেয় */
  var sBands = kind === 'student' ? cleanBands('student', b.bands) : null;
  if (isLocked('su', SIGNUP_PER_HOUR)) return { ok:false, err:'এখন অনেক সাইনআপ হচ্ছে। কিছুক্ষণ পরে আবার চেষ্টা করো।' };
  if (getAcc(email)) return { ok:false, err:'এই ইমেইলে অ্যাকাউন্ট আগেই আছে। লগইন করো।' };
  if (!gEmail && !okDev(b.dev)) return { ok:false, err:'ডিভাইসের তথ্য পাওয়া যায়নি। পেজ রিলোড করে আবার চেষ্টা করো।' };
  /* ইমেইল বা মোবাইল নম্বরটা সত্যিই তার কিনা: পাঠানো ৬ অঙ্কের কোড মিলতে হবে */
  if (!gEmail && !vcodeOk(email, b.code)) return { ok:false, err:'যাচাই কোড ভুল বা মেয়াদ শেষ। আবার কোড চাও।', badcode:true };
  var now = Date.now();
  var devId = (b.dev && okDev(b.dev)) ? b.dev.id : '';
  /* একই ডিভাইস থেকে বারবার নতুন ইমেইলে ফ্রি ট্রায়াল নেওয়া ঠেকাই (ট্রায়াল ছাড়া অ্যাকাউন্ট হবে, পরে প্ল্যান কিনতে পারবে) */
  var trialDays = (devId && trialCount(devId) >= TRIAL_PER_DEVICE) ? 0 : TRIAL_DAYS;
  var o = { email:email, name:name, kind:kind, school:school,
            logo:okLogo(b.logo) ? b.logo : '',
            created:now, trialEnd:now + trialDays * DAY, paidUntil:0, suspended:false,
            members:[], mv:0, pays:[], reqs:[] };
  if (sBands) o.bands = sBands;
  o.verified = gEmail ? 'google' : (isPhoneKey(email) ? 'sms' : 'mail');
  var rem = String(b.rem || '').trim().toLowerCase();
  if (rem && okEmail(rem) && !isPhoneKey(rem)) o.rem = rem;
  pwSet(o, gEmail ? rnd() : b.hash);       /* Google অ্যাকাউন্টের পাসওয়ার্ড কেউ জানে না; চাইলে পরে "পাসওয়ার্ড ভুলে গেছি" দিয়ে বানাতে পারে */
  o.devs = [];
  var de = devEnter(o, b.dev, true);
  if (!de.ok) return { ok:false, err:de.err };
  var tok = newSes(o, devId);
  putAcc(o, 0, sh('acc'));
  addFail('su', 3600);
  if (devId) trialAdd(devId);
  audit('signup', email, kind + ' ' + o.verified + (trialDays ? '' : ' (ট্রায়াল নয়)'));
  return { ok:true, acc:view(o), prog:{}, tok:tok };
}

function login(b) {
  var email = String(b.email || '').trim().toLowerCase();
  var r = auth({ email:email, hash:b.hash });          // লগইনে সবসময় পাসওয়ার্ড লাগে, টোকেন নয়
  if (r.err) return { ok:false, err:r.err, locked:!!r.locked, badcred:!!r.badcred };
  var de = devEnter(r.a.o, b.dev, true);
  if (!de.ok) return devFail(de);
  var tok = newSes(r.a.o, b.dev.id);
  putAcc(r.a.o, r.a.row, r.a.s);
  return { ok:true, acc:view(r.a.o), prog:progAll(email), tok:tok };
}

function syncA(b) {
  var email = String(b.email || '').trim().toLowerCase();
  var r = auth({ email:email, hash:b.hash, tok:b.tok });
  if (r.err) return { ok:false, err:r.err, sesout:!!r.sesout, locked:!!r.locked, badcred:!!r.badcred };
  var o = r.a.o, changed = false, newTok = '';
  var de = devEnter(o, b.dev, false);
  if (!de.ok) return devFail(de);
  if (de.changed) changed = true;
  if (r.byHash && okDev(b.dev)) { newTok = newSes(o, b.dev.id); changed = true; }   /* পুরনো লগইন নতুন টোকেনে চলে যায় */
  if (typeof b.mv === 'number' && b.mv > (o.mv || 0)) {
    var m = cleanMembers(o.kind, b.members, o.seats);
    if (m) { o.members = m; o.mv = b.mv; changed = true; }
  }
  if (okLogo(b.logo) && b.logo !== o.logo) { o.logo = b.logo; changed = true; }
  if (changed) putAcc(o, r.a.row, r.a.s);
  if (b.prog) mergeProg(email, b.prog);
  var res = { ok:true, acc:view(o), prog:progAll(email) };
  if (newTok) res.tok = newTok;
  return res;
}

function payReq(b) {
  var email = String(b.email || '').trim().toLowerCase();
  var r = auth({ email:email, hash:b.hash, tok:b.tok });
  if (r.err) return { ok:false, err:r.err, sesout:!!r.sesout, locked:!!r.locked, badcred:!!r.badcred };
  if (r.a.o.kind === 'demo' || r.a.o.kind === 'owner') return { ok:false, err:'এই অ্যাকাউন্টে সব আগে থেকেই খোলা, প্ল্যান কেনার দরকার নেই।' };
  var o = r.a.o, trx = String(b.trx || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 30);
  var de = devEnter(o, b.dev, false);
  if (!de.ok) return devFail(de);
  if (trx.length < 6) return { ok:false, err:'TrxID কমপক্ষে ৬ অক্ষর লেখো (শুধু ইংরেজি অক্ষর ও সংখ্যা)' };
  if (!LIM[b.plan]) return { ok:false, err:'প্ল্যান বেছে নাও' };
  var method = b.method === 'nagad' ? 'nagad' : (b.method === 'bkash' ? 'bkash' : '');
  if (!method) return { ok:false, err:'বিকাশ নাকি নগদ — সেটা বেছে নাও' };
  var from = cleanNum(b.from);
  if (from.replace(/\D/g, '').length < 10) return { ok:false, err:'যে নম্বর থেকে টাকা পাঠিয়েছ সেটা লেখো' };
  var seats = 0, subs = [];
  if (b.plan === 'custom') {
    seats = Math.min(30, Math.max(1, parseInt(b.seats, 10) || 0));
    subs = (Array.isArray(b.subs) ? b.subs : []).filter(function (x, i, arr) { return SUBJ.indexOf(x) > -1 && arr.indexOf(x) === i; });
    if (!parseInt(b.seats, 10)) return { ok:false, err:'কত জন সেটা লেখো' };
    if (!subs.length) return { ok:false, err:'কমপক্ষে একটা বিষয় বেছে নাও' };
  }
  var bands = cleanBands(b.plan, b.bands);
  if (!bands) return { ok:false, err:(b.plan === 'family' ? 'ক্লাস বেছে নাও (১ থেকে ' + FAMILY_MAX_BANDS + 'টি)' : (b.plan === 'student' || b.plan === 'custom') ? 'একটা ক্লাস বেছে নাও' : 'ক্লাসের সীমা বেছে নাও (পরপর ক্লাস, যেমন ৬–১০)') };
  if (o.kind === 'student' && b.plan === 'student' && o.bands && o.bands.length === 1 && bands[0] !== o.bands[0])
    return { ok:false, err:'স্টুডেন্ট প্ল্যান শুধু তোমার নিজের ক্লাসের জন্য নেওয়া যায়। ক্লাস বদলাতে অ্যাডমিনের সাথে যোগাযোগ করো।' };
  o.reqs = o.reqs || [];
  var pending = o.reqs.filter(function (x) { return x.status === 'pending'; }).length;
  if (pending >= 5) return { ok:false, err:'আগের অনুরোধগুলো যাচাই হওয়া পর্যন্ত অপেক্ষা করো' };
  /* দাম গ্রাহক লেখে, তাই এটা শুধু "গ্রাহকের দাবি"। অ্যাডমিন প্যানেল অনুমোদনের আগে আসল দাম আবার হিসাব করে মেলায়। */
  var price = Math.max(0, Math.min(1e6, Math.round(Number(b.price) || 0)));
  /* মেয়াদ: week, month, অথবা স্টুডেন্ট প্ল্যানে ক্লাসের নিজের প্ল্যান (cp:<id>, যেমন cp:q3)। দাম ও দিন অ্যাডমিন অনুমোদনের সময় ক্লাসের প্ল্যান থেকে হিসাব করেন */
  var per = b.period === 'week' ? 'week' : (b.plan === 'student' && /^cp:[a-z0-9_]{1,24}$/.test(String(b.period || ''))) ? String(b.period) : 'month';
  o.reqs.unshift({ id:'r' + Date.now() + Math.floor(Math.random() * 100000), t:Date.now(), plan:b.plan, period:per,
                   price:price, trx:trx, method:method, from:from, seats:seats, subs:subs, bands:bands, status:'pending' });
  o.reqs = o.reqs.slice(0, 30);
  putAcc(o, r.a.row, r.a.s);
  audit('pay_req', email, b.plan + ' ' + trx);
  return { ok:true, acc:view(o) };
}

/* ---------- অ্যাডমিন ---------- */
function admList() {
  var v = readAll(sh('acc')), list = [];
  for (var i = 0; i < v.length; i++) {
    try { var o = JSON.parse(v[i][1]); o.logo = v[i][2] || ''; delete o.pw; delete o.ses; delete o.hash; delete o.rst; list.push(o); } catch (x) {}
  }
  return { ok:true, acc:list, prog:progAll('') };
}
function admPut(b) {
  var rec = b.rec;
  if (!rec || !okEmail(rec.email)) return { ok:false, err:'তথ্য ঠিক নেই' };
  rec.email = String(rec.email).trim().toLowerCase();
  if (!okLogo(rec.logo)) rec.logo = '';
  var cur = getAcc(rec.email), newHash = okHash(rec.hash) ? rec.hash : '';
  delete rec.hash; delete rec.pw; delete rec.ses; delete rec.rst;
  if (cur) {
    var c = cur.o, map = {};
    (rec.reqs || []).forEach(function (x) { map[x.id] = x; });
    // গ্রাহকের নতুন অনুরোধ যেন হারিয়ে না যায়: সার্ভারের তালিকা রেখে শুধু অ্যাডমিনের দেওয়া স্ট্যাটাস বসাই
    var merged = (c.reqs || []).map(function (x) { var y = map[x.id]; return (y && y.status !== 'pending') ? y : x; });
    (rec.reqs || []).forEach(function (y) { if (!(c.reqs || []).some(function (x) { return x.id === y.id; })) merged.push(y); });
    rec.reqs = merged;
    if (!((rec.mv || 0) > (c.mv || 0))) { rec.members = c.members; rec.mv = c.mv; }
    if (!rec.logo) rec.logo = c.logo || '';
    if (!((rec.dv || 0) > (c.dv || 0))) { rec.devs = c.devs; rec.dv = c.dv; }   // অ্যাডমিন রিসেট না করলে সার্ভারের ডিভাইস তালিকা থাকে
    rec.pw = c.pw; rec.ses = c.ses; if (c.hash) rec.hash = c.hash; if (c.rst) rec.rst = c.rst;
    if (newHash && !pwEq(c, newHash)) { delete rec.hash; pwSet(rec, newHash); rec.ses = []; }   // অ্যাডমিন নতুন পাসওয়ার্ড দিলে সব পুরনো লগইন বন্ধ
    putAcc(rec, cur.row, cur.s);
  } else {
    if (!newHash) return { ok:false, err:'নতুন অ্যাকাউন্টে পাসওয়ার্ড লাগবে' };
    pwSet(rec, newHash); rec.ses = [];
    putAcc(rec, 0, sh('acc'));
  }
  return { ok:true, acc:view(rec) };
}
function admDel(b) {
  var email = String(b.email || '').trim().toLowerCase();
  var s = sh('acc'), v = readAll(s), r = findRow(v, email);
  if (r) s.deleteRow(r);
  var p = sh('prog'), pv = readAll(p);
  for (var i = pv.length - 1; i >= 0; i--) {
    if (String(pv[i][0]).split('|')[0] === email) p.deleteRow(i + 1);
  }
  return { ok:true };
}

/* ---------- ডিভাইস সরানো ---------- */
function devRm(b) {                       // গ্রাহক নিজের অন্য ডিভাইস সরায় (ইমেইল+পাসওয়ার্ড লাগে)
  var email = String(b.email || '').trim().toLowerCase();
  var r = auth({ email:email, hash:b.hash, tok:b.tok });
  if (r.err) return { ok:false, err:r.err, sesout:!!r.sesout, locked:!!r.locked, badcred:!!r.badcred };
  var o = r.a.o, id = String(b.rm || '');
  o.devs = (o.devs || []).filter(function (x) { return x.id !== id; });
  sesDrop(o, id);                                    // সরানো ডিভাইসের লগইনও বন্ধ
  putAcc(o, r.a.row, r.a.s);
  audit('devrm', email, id);
  return { ok:true, acc:view(o) };
}
function devOut(b) {                      // লগআউটের সময় এই ডিভাইসের জায়গা খালি করি
  var email = String(b.email || '').trim().toLowerCase();
  var r = auth({ email:email, hash:b.hash, tok:b.tok });
  if (r.err) return { ok:false, err:r.err };
  var o = r.a.o, id = String((b.dev && b.dev.id) || '');
  if (id) { if (o.devs) o.devs = o.devs.filter(function (x) { return x.id !== id; }); sesDrop(o, id); putAcc(o, r.a.row, r.a.s); }
  return { ok:true };
}


/* ---------- পাসওয়ার্ড রিসেট (ইমেইলে ৬ অঙ্কের কোড) ---------- */
function rstReq(b) {
  var email = String(b.email || '').trim().toLowerCase();
  var generic = { ok:true, msg:'অ্যাকাউন্ট থাকলে আর ইমেইল দেওয়া থাকলে কোড পাঠানো হয়েছে। ইনবক্স আর স্প্যাম দুটোই দেখো।' };
  if (!okEmail(email)) return generic;
  var k = 'rr|' + email;
  if (isLocked(k, 3)) return { ok:false, err:'অনেকবার কোড চাওয়া হয়েছে। ১ ঘণ্টা পরে আবার চেষ্টা করো।' };
  addFail(k, 3600);
  var a = getAcc(email);
  if (!a || a.o.kind === 'demo') return generic;
  var to = mailOf(a.o);
  if (!to && isPhoneKey(email)) {
    /* মোবাইলের অ্যাকাউন্ট, ইমেইল নেই: কোড অ্যাডমিন প্যানেলে যায়; ওই নম্বরের WhatsApp থেকে মেসেজ দিলে অ্যাডমিন কোড পাঠান */
    if (isLocked('wad', WA_PER_DAY)) return { ok:false, err:'আজ আর কোড দেওয়া যাচ্ছে না। কাল চেষ্টা করো।' };
    var wc = code6();
    a.o.rst = { h:sha(wc + ':' + email), t:Date.now(), n:0 };
    putAcc(a.o, a.row, a.s);
    waAdd(email, wc, 'reset'); cachePut('wad', cacheGet('wad') + 1, 86400);
    audit('reset_req', email, 'wa');
    return { ok:true, via:'wa', wa:waNum(), msg:'এই নম্বরের WhatsApp থেকে আমাদের মেসেজ পাঠাও; অ্যাডমিন ১৫ মিনিটের মধ্যে কোড পাঠাবেন।' };
  }
  if (!to) return { ok:true, noMail:true, msg:'এই অ্যাকাউন্টে কোনো ইমেইল দেওয়া নেই। অ্যাডমিনকে WhatsApp-এ জানাও, তিনি নতুন পাসওয়ার্ড দেবেন।' };
  if (isLocked('rg', RESET_MAIL_PER_DAY)) return { ok:false, err:'আজকের জন্য রিসেট ইমেইল পাঠানোর সীমা শেষ। অ্যাডমিনকে WhatsApp-এ জানাও।' };
  var code = ('00000' + (parseInt(rnd().slice(0, 8), 16) % 1000000)).slice(-6);
  a.o.rst = { h:sha(code + ':' + email), t:Date.now(), n:0 };
  putAcc(a.o, a.row, a.s);
  try {
    MailApp.sendEmail(to, 'ShikboLab পাসওয়ার্ড রিসেট কোড',
      'আসসালামু আলাইকুম ' + (a.o.name || '') + ',\n\nতোমার ShikboLab পাসওয়ার্ড রিসেট কোড: ' + code + '\n\nকোডটা ' + RESET_MIN + ' মিনিট চলবে। তুমি না চাইলে এই ইমেইল উপেক্ষা করো, কিছু বদলাবে না। কাউকে কোডটা দিও না।\n\n— ShikboLab');
    cachePut('rg', cacheGet('rg') + 1, 86400);
  } catch (e) {
    try { Logger.log('MAIL ERR ' + e); } catch (x) {}
    audit('reset_mail_fail', email, String(e).slice(0, 100));
    return { ok:false, err:'ইমেইল পাঠানো যায়নি। অ্যাডমিনকে জানাও।' };
  }
  audit('reset_req', email, '');
  return generic;
}
function rstDo(b) {
  var email = String(b.email || '').trim().toLowerCase();
  if (!okEmail(email) || !okHash(b.hash)) return { ok:false, err:'তথ্য ঠিক নেই' };
  var k = 'rd|' + email;
  if (isLocked(k, 6)) return { ok:false, err:'অনেকবার ভুল কোড দেওয়া হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করো।' };
  var a = getAcc(email), bad = { ok:false, err:'কোড ভুল বা মেয়াদ শেষ। আবার কোড চাও।' };
  if (!a || !a.o.rst) { addFail(k); return bad; }
  var r = a.o.rst;
  if (Date.now() - r.t > RESET_MIN * 60000 || r.n >= 5) { delete a.o.rst; putAcc(a.o, a.row, a.s); addFail(k); return bad; }
  if (!safeEq(sha(String(b.code || '').replace(/\D/g, '') + ':' + email), r.h)) {
    r.n++; putAcc(a.o, a.row, a.s); addFail(k); return bad;
  }
  pwSet(a.o, b.hash);
  delete a.o.rst; a.o.ses = [];
  putAcc(a.o, a.row, a.s);
  waDel(email);
  cacheDel(k); cacheDel('lf|' + email);
  audit('reset_done', email, '');
  return { ok:true };
}
/* ---------- অ্যাকাউন্ট খোলার যাচাই কোড (ইমেইল বা SMS) ---------- */
function vKey(id) { return 'vc|' + sha(id); }
function code6() { return ('00000' + (parseInt(rnd().slice(0, 8), 16) % 1000000)).slice(-6); }
function smsNum(id) { return '88' + String(id).slice(0, 11); }     /* 01XXXXXXXXX@phone.sl → 8801XXXXXXXXX */
function sendSms(id, text) {
  var u = prop('SMS_URL');
  if (!u || u.indexOf('{to}') < 0 || u.indexOf('{msg}') < 0) return false;
  try {
    var res = UrlFetchApp.fetch(u.split('{to}').join(encodeURIComponent(smsNum(id))).split('{msg}').join(encodeURIComponent(text)), { muteHttpExceptions:true, followRedirects:true });
    var c = res.getResponseCode(), body = String(res.getContentText() || ''), okT = prop('SMS_OK_TEXT');
    if (c < 200 || c >= 300 || (okT && body.indexOf(okT) < 0)) { audit('sms_fail', id, c + ' ' + body.slice(0, 80)); return false; }
    return true;
  } catch (e) { audit('sms_fail', id, String(e).slice(0, 100)); return false; }
}
function vcodeReq(b) {
  var id = String(b.email || '').trim().toLowerCase(), phone = isPhoneKey(id);
  if (!okEmail(id) || (phone && !/^01[3-9]\d{8}@phone\.sl$/.test(id))) return { ok:false, err:'সঠিক ইমেইল অথবা মোবাইল নম্বর লেখো' };
  if (!okDev(b.dev)) return { ok:false, err:'ডিভাইসের তথ্য পাওয়া যায়নি। পেজ রিলোড করে আবার চেষ্টা করো।' };
  if (getAcc(id)) return { ok:false, exists:true, err:(phone ? 'এই নম্বরে' : 'এই ইমেইলে') + ' অ্যাকাউন্ট আগেই আছে। লগইন করো।' };
  var k = 'vq|' + id, dk = 'vqd|' + b.dev.id;
  if (isLocked(k, 3) || isLocked(dk, 6)) return { ok:false, err:'অনেকবার কোড চাওয়া হয়েছে। ১ ঘণ্টা পরে আবার চেষ্টা করো।' };
  var wa = b.via === 'wa';
  if (wa && !phone) return { ok:false, err:'WhatsApp-এ কোড শুধু মোবাইল নম্বরের অ্যাকাউন্টের জন্য। ইমেইলে কোড নাও।' };
  if (wa && isLocked('wad', WA_PER_DAY)) return { ok:false, err:'আজ আর WhatsApp কোড দেওয়া যাচ্ছে না। কাল চেষ্টা করো।' };
  if (phone && !wa) {
    if (!prop('SMS_URL')) return { ok:false, nosms:true, err:'মোবাইলে কোড পাঠানো এখনো চালু হয়নি। আপাতত ইমেইল দিয়ে অ্যাকাউন্ট খোলো।' };
    if (isLocked('smsd', SMS_PER_DAY)) return { ok:false, err:'আজ আর SMS পাঠানো যাচ্ছে না। ইমেইল দিয়ে অ্যাকাউন্ট খোলো, বা কাল চেষ্টা করো।' };
  } else if (isLocked('vmd', VMAIL_PER_DAY)) return { ok:false, err:'আজ আর কোড-ইমেইল পাঠানো যাচ্ছে না। কাল আবার চেষ্টা করো।' };
  var code = code6();
  addFail(k, 3600); addFail(dk, 3600);
  var sent;
  if (wa) {
    /* অ্যাডমিন প্যানেলে কোড দেখায়; শিক্ষার্থী ওই নম্বরের WhatsApp থেকে মেসেজ দিলে অ্যাডমিন কোডটা পাঠান (নম্বরটা তারই কিনা এভাবে প্রমাণ হয়) */
    waAdd(id, code); cachePut('wad', cacheGet('wad') + 1, 86400); sent = true;
  } else if (phone) {
    sent = sendSms(id, 'ShikboLab code: ' + code + '. ' + VCODE_MIN + ' min. Kauke diben na.');
    if (sent) cachePut('smsd', cacheGet('smsd') + 1, 86400);
  } else {
    try {
      MailApp.sendEmail(id, 'ShikboLab অ্যাকাউন্ট খোলার কোড: ' + code,
        'আসসালামু আলাইকুম,\n\nShikboLab-এ অ্যাকাউন্ট খোলার যাচাই কোড: ' + code + '\n\nকোডটা ' + VCODE_MIN + ' মিনিট চলবে। তুমি অ্যাকাউন্ট খুলতে না চাইলে এই ইমেইল উপেক্ষা করো। কাউকে কোডটা দিও না।\n\n— ShikboLab');
      cachePut('vmd', cacheGet('vmd') + 1, 86400); sent = true;
    } catch (e) { audit('vmail_fail', id, String(e).slice(0, 100)); sent = false; }
  }
  if (!sent) return { ok:false, err:'কোড পাঠানো যায়নি। একটু পরে আবার চেষ্টা করো, না হলে অ্যাডমিনকে জানাও।' };
  try { CacheService.getScriptCache().put(vKey(id), JSON.stringify({ h:sha(code + ':' + id), n:0, t:Date.now() }), VCODE_MIN * 60); } catch (e) {}
  audit('vcode', id, wa ? 'wa' : phone ? 'sms' : 'mail');
  return { ok:true, via:wa ? 'wa' : phone ? 'sms' : 'mail', min:VCODE_MIN, wa:wa ? waNum() : undefined };
}
/* WhatsApp কোডের অপেক্ষমাণ তালিকা (শুধু অ্যাডমিন দেখেন; ১০ মিনিট পর নিজে মুছে যায়) */
function waNum() { var p = getCfg().pay || {}; return cleanNum(p.wa) || WA_DEFAULT; }
function waList() { var L = []; try { L = JSON.parse(CacheService.getScriptCache().get('waq') || '[]'); } catch (e) {} var now = Date.now(); return L.filter(function (x) { return now - x.t < (x.k === 'reset' ? RESET_MIN : VCODE_MIN) * 60000; }); }
function waAdd(id, code, kind) { var L = waList().filter(function (x) { return x.id !== id; }); L.unshift({ id:id, code:code, t:Date.now(), k:kind || 'new' }); try { CacheService.getScriptCache().put('waq', JSON.stringify(L.slice(0, 60)), RESET_MIN * 60); } catch (e) {} }
function waDel(id) { var L = waList().filter(function (x) { return x.id !== id; }); try { CacheService.getScriptCache().put('waq', JSON.stringify(L), RESET_MIN * 60); } catch (e) {} }
function vcodeOk(id, code) {             /* একটা কোডে সর্বোচ্চ ৫ বার ভুল; মিললে কোড মুছে যায় (দ্বিতীয়বার চলে না) */
  var c = CacheService.getScriptCache(), raw = null, v;
  try { raw = c.get(vKey(id)); } catch (e) {}
  if (!raw) return false;
  try { v = JSON.parse(raw); } catch (e) { return false; }
  var left = Math.floor((v.t + VCODE_MIN * 60000 - Date.now()) / 1000);
  if (left <= 0 || v.n >= 5) { try { c.remove(vKey(id)); } catch (e) {} return false; }
  if (!safeEq(sha(String(code || '').replace(/\D/g, '') + ':' + id), v.h)) {
    v.n++; try { c.put(vKey(id), JSON.stringify(v), Math.max(1, left)); } catch (e) {}
    return false;
  }
  try { c.remove(vKey(id)); } catch (e) {}
  waDel(id);
  return true;
}

/* ---------- Google দিয়ে লগইন / অ্যাকাউন্ট খোলা ---------- */
function gVerify(cred) {                 /* Google-এর ID token যাচাই: আমাদের Client ID, Google-এর দেওয়া, ইমেইল যাচাই করা, মেয়াদ আছে */
  var cid = prop('GOOGLE_CLIENT_ID');
  if (!cid) return { err:'Google লগইন এখনো চালু হয়নি।' };
  if (typeof cred !== 'string' || cred.length < 100 || cred.length > 4096 || !/^[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+$/.test(cred)) return { err:'Google লগইন ঠিকমতো হয়নি। আবার চেষ্টা করো।' };
  var p;
  try {
    var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(cred), { muteHttpExceptions:true });
    if (res.getResponseCode() !== 200) return { err:'Google লগইন যাচাই হয়নি। আবার চেষ্টা করো।' };
    p = JSON.parse(res.getContentText());
  } catch (e) { return { err:'Google-এর সাথে যোগাযোগ হয়নি। একটু পরে আবার চেষ্টা করো।' }; }
  if (!p || p.aud !== cid || (p.iss !== 'accounts.google.com' && p.iss !== 'https://accounts.google.com') ||
      String(p.email_verified) !== 'true' || !(+p.exp * 1000 > Date.now())) return { err:'Google লগইন যাচাই হয়নি। আবার চেষ্টা করো।' };
  var email = String(p.email || '').trim().toLowerCase();
  if (!okEmail(email) || isPhoneKey(email)) return { err:'Google অ্যাকাউন্টের ইমেইল পাওয়া যায়নি।' };
  return { email:email, name:String(p.name || '').slice(0, 60) };
}
function gsign(b) {
  if (isLocked('gs', 600)) return { ok:false, err:'এখন অনেক অনুরোধ আসছে। কিছুক্ষণ পরে আবার চেষ্টা করো।' };
  addFail('gs', 3600);
  if (!okDev(b.dev)) return { ok:false, err:'ডিভাইসের তথ্য পাওয়া যায়নি। পেজ রিলোড করে আবার চেষ্টা করো।' };
  var g = gVerify(b.cred);
  if (g.err) return { ok:false, err:g.err };
  var a = getAcc(g.email);
  if (a) {                               /* আগে থেকে অ্যাকাউন্ট আছে: Google ইমেইলটা যাচাই করেছে, তাই লগইন */
    var de = devEnter(a.o, b.dev, true);
    if (!de.ok) return devFail(de);
    var tok = newSes(a.o, b.dev.id);
    cacheDel('lf|' + g.email);
    putAcc(a.o, a.row, a.s);
    audit('gsign_login', g.email, '');
    return { ok:true, acc:view(a.o), prog:progAll(g.email), tok:tok };
  }
  if (!b.kind) return { ok:false, need:'signup', email:g.email, name:g.name };   /* নতুন: আগে ধরন/ক্লাস বাছবে */
  if (!String(b.name || '').trim()) b.name = g.name || g.email.split('@')[0];
  return signup(b, g.email);
}

function setCls(b) {                       // পুরোনো স্টুডেন্ট অ্যাকাউন্ট একবার নিজের ক্লাস ঠিক করে; পরে বদলায় শুধু অ্যাডমিন
  var r = auth({ email:b.email, tok:b.tok, hash:b.hash });
  if (r.err) return { ok:false, err:r.err, sesout:!!r.sesout };
  var o = r.a.o;
  if (o.kind !== 'student') return { ok:false, err:'শুধু স্টুডেন্ট অ্যাকাউন্টের জন্য' };
  if (o.bands && o.bands.length) return { ok:false, err:'তোমার ক্লাস আগেই ঠিক করা আছে। বদলাতে অ্যাডমিনের সাথে যোগাযোগ করো।' };
  var bs = cleanBands('student', b.bands);
  if (!bs) return { ok:false, err:'একটা ক্লাস বেছে নাও' };
  o.bands = bs;
  putAcc(o, r.a.row, r.a.s);
  audit('set_cls', o.email, bs[0]);
  return { ok:true, acc:view(o) };
}
function setRem(b) {                       // লগইন থাকা অবস্থায় রিসেটের ইমেইল যোগ/বদল
  var r = auth({ email:b.email, tok:b.tok, hash:b.hash });
  if (r.err) return { ok:false, err:r.err, sesout:!!r.sesout };
  if (r.a.o.kind === 'demo') return { ok:false, err:'ডেমো অ্যাকাউন্টে এটা বদলানো যায় না।' };
  var rem = String(b.rem || '').trim().toLowerCase();
  if (!okEmail(rem) || isPhoneKey(rem)) return { ok:false, err:'সঠিক ইমেইল লেখো' };
  r.a.o.rem = rem;
  putAcc(r.a.o, r.a.row, r.a.s);
  return { ok:true, acc:view(r.a.o) };
}


/* ================= ডেমো অ্যাকাউন্ট =================
   গ্রাহক, স্কুল বা কলেজকে দেখানোর জন্য একটা অ্যাকাউন্ট: সব ক্লাস, সব বিষয়, সব অ্যাডভান্সড ল্যাব খোলা,
   একসাথে DEMO_DEVICES (৯০) টা ডিভাইসে লগইন করা যায়। কেনা, রিসেট-ইমেইল বদল, পাসওয়ার্ড রিসেট বন্ধ।
   ব্যবহার: Apps Script-এ ফাংশন তালিকা থেকে createDemoAccount বেছে ▶ Run। Execution log-এ ইমেইল ও নতুন পাসওয়ার্ড দেখাবে।
   আবার Run করলে নতুন পাসওয়ার্ড হয় আর আগের সব ডেমো লগইন বন্ধ হয় (পাসওয়ার্ড ফাঁস হলে এটাই করবে)। */
function createDemoAccount() {
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', raw = rnd(), pw = 'Demo-';
  for (var i = 0; i < 10; i++) pw += chars.charAt(parseInt(raw.substr(i * 2, 2), 16) % chars.length);
  /* ব্রাউজার যেভাবে hash পাঠায় (SHA-256 of 'sl|' + পাসওয়ার্ড), ঠিক সেভাবেই */
  var h = hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'sl|' + pw, Utilities.Charset.UTF_8));
  var cur = getAcc(DEMO_EMAIL), now = Date.now();
  var o = cur ? cur.o : { email:DEMO_EMAIL, created:now, members:[], mv:0, pays:[], reqs:[] };
  o.name = 'ShikboLab ডেমো'; o.kind = 'demo'; o.school = ''; o.bands = BANDS.slice();
  o.trialEnd = 0; o.paidUntil = 0; o.compUntil = now + 3650 * DAY; o.suspended = false; o.verified = 'admin';
  o.devs = []; o.ses = [];
  pwSet(o, h);
  putAcc(o, cur ? cur.row : 0, cur ? cur.s : sh('acc'));
  audit('demo_set', DEMO_EMAIL, '');
  Logger.log('ডেমো অ্যাকাউন্ট তৈরি হয়েছে। ইমেইল: ' + DEMO_EMAIL + '   পাসওয়ার্ড: ' + pw);
  return { email:DEMO_EMAIL, password:pw };
}

/* ================= অ্যাকাউন্টের অনুরোধ (নিজে খুলতে না পারলে) =================
   শিক্ষার্থী নাম, মোবাইল, ইমেইল, ক্লাস দিয়ে অনুরোধ পাঠায় → Sheet-এর "অনুরোধ" ট্যাবে জমা হয় →
   অ্যাডমিন ফোন/WhatsApp করে যাচাই করেন, অ্যাডমিন প্যানেল থেকে পাসওয়ার্ড দিয়ে অ্যাকাউন্ট বানিয়ে দেন। */
var JR_SHEET = 'অনুরোধ';
var JR_PER_DAY = 300;
function jrSheet() {
  var s = sh(JR_SHEET);
  if (s.getLastRow() === 0) s.appendRow(['সময়', 'নাম', 'মোবাইল', 'ইমেইল', 'শ্রেণি', 'ধরন', 'প্রতিষ্ঠান', 'বার্তা', 'অবস্থা', 'আইডি']);
  return s;
}
function cellSafe(v, n) {             /* Sheet-এ ফর্মুলা ঢোকানো ঠেকাই (=, +, -, @ দিয়ে শুরু হলে আগে ' বসে) */
  v = String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, n || 100);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
function joinReq(b) {
  var name = String(b.name || '').trim(), phone = cleanNum(b.phone), em = String(b.email || '').trim().toLowerCase();
  var d = phone.replace(/\D/g, ''); if (/^8801/.test(d)) d = d.slice(2);
  if (name.length < 2) return { ok:false, err:'তোমার নাম লেখো' };
  if (!/^01[3-9]\d{8}$/.test(d)) return { ok:false, err:'সঠিক মোবাইল নম্বর লেখো (যেমন 01712345678)' };
  if (em && !okEmail(em)) return { ok:false, err:'ইমেইল ঠিক নেই (না থাকলে ফাঁকা রাখো)' };
  if (!okDev(b.dev)) return { ok:false, err:'পেজ রিলোড করে আবার চেষ্টা করো।' };
  var band = BANDS.indexOf(b.band) > -1 ? b.band : '';
  if (!band) return { ok:false, err:'তোমার ক্লাস বেছে নাও' };
  var kind = LIM[b.kind] && b.kind !== 'demo' && b.kind !== 'owner' ? b.kind : 'student';
  var k1 = 'jr|' + d, k2 = 'jrd|' + b.dev.id;
  if (isLocked(k1, 3) || isLocked(k2, 5)) return { ok:false, err:'তোমার অনুরোধ আগেই পৌঁছেছে। অ্যাডমিন শিগগির ফোন করবেন।' };
  if (isLocked('jrall', JR_PER_DAY)) return { ok:false, err:'আজ অনেক অনুরোধ এসেছে। কাল আবার চেষ্টা করো, বা WhatsApp-এ জানাও।' };
  addFail(k1, 86400); addFail(k2, 86400); cachePut('jrall', cacheGet('jrall') + 1, 86400);
  var id = 'j' + Date.now() + Math.floor(Math.random() * 1000);
  jrSheet().appendRow([new Date(), cellSafe(name, 60), "'" + d, cellSafe(em, 120), band, kind, cellSafe(b.school, 100), cellSafe(b.note, 300), 'নতুন', id]);
  audit('join_req', d, band);
  return { ok:true, msg:'অনুরোধ পৌঁছেছে ✅ অ্যাডমিন তোমার নম্বরে ফোন বা WhatsApp করে পাসওয়ার্ড দেবেন। সাধারণত কয়েক ঘণ্টার মধ্যে।' };
}
function joinReqList() {
  var s = jrSheet(), n = s.getLastRow(); if (n < 2) return [];
  var from = Math.max(2, n - 149), v = s.getRange(from, 1, n - from + 1, 10).getValues(), out = [];
  for (var i = v.length - 1; i >= 0; i--) {
    var r = v[i]; out.push({ row:from + i, t:(r[0] && r[0].getTime) ? r[0].getTime() : Number(r[0]) || 0, name:String(r[1]), phone:String(r[2]).replace(/^'/, ''), email:String(r[3]), band:String(r[4]), kind:String(r[5]), school:String(r[6]), note:String(r[7]), st:String(r[8]), id:String(r[9]) });
  }
  return out;
}
function joinReqSet(b) {
  var st = { done:'অ্যাকাউন্ট দেওয়া হয়েছে', called:'ফোন করা হয়েছে', no:'বাতিল' }[b.st];
  if (!st) return { ok:false, err:'অবস্থা ঠিক নেই' };
  var s = jrSheet(), n = s.getLastRow(), row = parseInt(b.row, 10);
  if (!(row >= 2 && row <= n) || String(s.getRange(row, 10).getValue()) !== String(b.id || '')) return { ok:false, err:'অনুরোধ পাওয়া যায়নি' };
  s.getRange(row, 9).setValue(st);
  audit('join_req_set', String(b.id), st);
  return { ok:true };
}

/* ================= মালিকের ফুল অ্যাকাউন্ট =================
   সব ক্লাস, সব বিষয়, সব অ্যাডভান্সড ল্যাব খোলা; একসাথে OWNER_DEVICES (১০০০) ডিভাইসে লগইন; মেয়াদ ১০ বছর।
   পাসওয়ার্ড কোডে বা GitHub-এ লেখা হয় না:
     ১. Project Settings → Script properties-এ বসাও: FULL_EMAIL = তোমার ইমেইল, FULL_PASSWORD = পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)
     ২. ফাংশন তালিকা থেকে createFullAccount বেছে ▶ Run
     ৩. কাজ শেষে FULL_PASSWORD নিজে থেকে মুছে যায়। পাসওয়ার্ড বদলাতে আবার ১–২ করো (আগের সব লগইন বন্ধ হবে)। */
function createFullAccount() {
  var em = prop('FULL_EMAIL').trim().toLowerCase(), pw = prop('FULL_PASSWORD');
  if (!okEmail(em)) throw new Error('Script properties-এ FULL_EMAIL ঠিকভাবে বসাও');
  if (pw.length < 8) throw new Error('Script properties-এ FULL_PASSWORD বসাও (কমপক্ষে ৮ অক্ষর)');
  var h = hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'sl|' + pw, Utilities.Charset.UTF_8));
  var cur = getAcc(em), now = Date.now();
  var o = cur ? cur.o : { email:em, name:'ShikboLab', created:now, members:[], mv:0, pays:[], reqs:[] };
  o.kind = 'owner'; o.bands = BANDS.slice(); o.trialEnd = 0; o.paidUntil = 0; o.compUntil = now + 3650 * DAY;
  o.suspended = false; o.verified = 'admin'; o.devs = []; o.ses = [];
  if (!o.name) o.name = 'ShikboLab';
  pwSet(o, h);
  putAcc(o, cur ? cur.row : 0, cur ? cur.s : sh('acc'));
  PropertiesService.getScriptProperties().deleteProperty('FULL_PASSWORD');
  audit('full_set', em, '');
  Logger.log('ফুল অ্যাকাউন্ট তৈরি হয়েছে: ' + em + ' (সব খোলা, ' + OWNER_DEVICES + 'টি ডিভাইস)। FULL_PASSWORD মুছে ফেলা হয়েছে।');
  return { email:em };
}

/* ================= পেইড অধ্যায়ের আসল লক =================
   পেইড অধ্যায়ের পেজ GitHub-এ এনক্রিপ্ট করা থাকে। যার প্ল্যানে অধ্যায়টা আছে শুধু তাকেই এখান থেকে খোলার চাবি দেওয়া হয়।
   দরকার: (১) Script properties-এ CONTENT_SECRET  (২) AccessConfig ফাইল (var ACCESS = {...}) — টুল বানিয়ে দেয়। */
var CK_PER_HOUR = 150;       /* একটা অ্যাকাউন্ট ঘণ্টায় সর্বোচ্চ কয়বার চাবি চাইতে পারবে */
function ckSecret() {
  var v = prop('CONTENT_SECRET');
  return v.length >= 32 ? v : '';
}
function ckKey(file) {   /* অধ্যায় ধরে আলাদা চাবি: HMAC-SHA256(secret, 'shikbolab-chapter|' + ফাইল) */
  var sig = Utilities.computeHmacSha256Signature('shikbolab-chapter|' + file, ckSecret());
  return Utilities.base64Encode(sig);
}
function ckBands(o) {
  var out = (o.bands || []).filter(function (x) { return BANDS.indexOf(x) > -1; });
  return out.length ? out : ['c910'];
}
function ckCheck(o, file, meta) {   /* ক্লায়েন্টের canOpen()-এর হুবহু নিয়ম */
  var now = Date.now();
  if (o.suspended) return { why:'susp', err:'তোমার অ্যাকাউন্ট সাময়িক বন্ধ আছে। অ্যাডমিনের সাথে যোগাযোগ করো।' };
  var paid = (o.paidUntil || 0) > now, comp = !paid && (o.compUntil || 0) > now, trial = !paid && !comp && (o.trialEnd || 0) > now;
  if (paid || comp) {
    if (!comp && ckBands(o).indexOf(meta.b) < 0) return { why:'band', err:'এই অধ্যায়টা তোমার প্ল্যানের ক্লাসে নেই। প্ল্যানে ক্লাসটা যোগ করো।' };
    if (!comp && o.kind === 'custom' && (o.subs || []).indexOf(meta.s) < 0) return { why:'subj', err:'এই বিষয়টা তোমার কাস্টম প্ল্যানে নেই। বিষয় যোগ করো।' };
    return null;
  }
  if (trial) {
    if ((ACCESS.trial || []).indexOf(file) > -1) return null;
    return { why:'trial', err:'এই অধ্যায়টা ফ্রি ট্রায়ালে খোলা নেই। সব অধ্যায়ের জন্য প্ল্যান নাও।' };
  }
  return { why:'expired', err:'তোমার ট্রায়াল বা প্ল্যানের মেয়াদ শেষ। প্ল্যান নিলে আবার খুলবে।' };
}
function ckGet(b) {
  if (typeof ACCESS === 'undefined' || !ACCESS || !ACCESS.ch) return { ok:false, why:'cfg', err:'সার্ভারে AccessConfig বসানো হয়নি।' };
  if (!ckSecret()) return { ok:false, why:'cfg', err:'সার্ভারে CONTENT_SECRET বসানো হয়নি।' };
  var file = String(b.file || '');
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(file) || !ACCESS.ch[file]) return { ok:false, why:'nofile', err:'অধ্যায়টা পাওয়া যায়নি।' };
  var meta = ACCESS.ch[file];
  if ((typeof b.as === 'string' && b.as) || (typeof b.k === 'string' && b.k)) {   // অ্যাডমিন (সেশন চাবি, বা ২-ধাপ বন্ধ থাকলে টোকেন)
    var deny = adminCheck(b, 'ck');
    if (deny) return { ok:false, why:'noacc', err:deny.err, admout:!!deny.admout };
    return { ok:true, key:ckKey(file) };
  }
  var r = auth({ email:b.email, hash:b.hash, tok:b.tok });
  if (r.err) return { ok:false, why:'noacc', err:r.err, sesout:!!r.sesout, locked:!!r.locked, badcred:!!r.badcred };
  var o = r.a.o, em = o.email, lk = 'ck|' + em;
  if (isLocked(lk, CK_PER_HOUR)) return { ok:false, why:'rate', err:'অনেকবার অধ্যায় খোলা হয়েছে। কিছুক্ষণ পরে চেষ্টা করো।' };
  var de = devEnter(o, b.dev, false);
  if (!de.ok) { var f = devFail(de); f.why = 'dev'; return f; }
  if (de.changed) putAcc(o, r.a.row, r.a.s);
  var deny2 = ckCheck(o, file, meta);
  if (deny2) return { ok:false, why:deny2.why, err:deny2.err };
  addFail(lk, 3600);
  return { ok:true, key:ckKey(file) };
}
