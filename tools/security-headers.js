#!/usr/bin/env node
/* ShikboLab: সব HTML পেজে Content-Security-Policy ও Referrer-Policy <meta> বসায়।
   GitHub Pages এ HTTP header বসানো যায় না, তাই <meta http-equiv> ব্যবহার করা হয়।

   ⚠️ কোনো পেজের <script> ... </script> (inline) বদলালে এই স্ক্রিপ্ট আবার চালাতে হবে,
      না হলে ব্রাউজার সেই স্ক্রিপ্ট চালাবে না (hash মিলবে না)।

   চালানো:   node tools/security-headers.js          (সব পেজ আপডেট)
   যাচাই:    node tools/security-headers.js --check  (কিছু না বদলিয়ে শুধু দেখে, ভুল থাকলে exit 1)
*/
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const CHECK = process.argv.includes('--check');

// যেসব বাইরের সার্ভার সাইট আসলেই ব্যবহার করে, শুধু সেগুলো।
// Supabase: wildcard (*.supabase.co) নয়। js/backend-config.js এ যে প্রজেক্ট বসানো আছে শুধু সেটা।
// wildcard থাকলে XSS হলে আক্রমণকারী নিজের Supabase প্রজেক্টে ডেটা পাঠাতে পারত।
function supabaseOrigin() {
  try {
    const m = /url\s*:\s*['"](https:\/\/[a-z0-9-]+\.supabase\.co)\/?['"]/.exec(fs.readFileSync(path.join(ROOT, 'js', 'backend-config.js'), 'utf8'));
    return m ? [m[1]] : [];
  } catch (e) { return []; }
}
const CONNECT = [
  "'self'",
  'https://script.google.com',             // ক্লাউড API (Apps Script)
  'https://script.googleusercontent.com',  // Apps Script এর redirect
  ...supabaseOrigin()                      // Supabase (কনফিগ করা থাকলে তবেই)
];

// Google দিয়ে লগইন (Google Identity Services) শুধু অ্যাকাউন্ট পেজে লাগে, তাই শুধু সেখানেই Google-এর ঠিকানা খোলা
const GSI = 'https://accounts.google.com/gsi/';
function policy(hashes, gsi) {
  const g = gsi ? ' ' + GSI : '';
  return [
    "default-src 'self'",
    // 'unsafe-inline' নেই: শুধু এই পেজের নির্দিষ্ট inline স্ক্রিপ্ট (hash) ও নিজের js/ ফাইল চলবে।
    "script-src 'self' " + hashes.map(h => "'sha256-" + h + "'").join(' ') + (gsi ? ' ' + GSI + 'client' : ''),
    "script-src-attr 'none'",
    // inline style অনেক জায়গায় আছে; style দিয়ে কোড চালানো যায় না, তাই এটা রাখা হয়েছে।
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com" + g,
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    "media-src 'self' data: blob: https:",
    'connect-src ' + CONNECT.join(' ') + g,
    'frame-src https://www.youtube-nocookie.com' + g,
    "worker-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    'upgrade-insecure-requests'
  ].join('; ');
}

function pages() {
  const out = [];
  for (const dir of ['', 'chapters', 'deploy', 'advanced']) {
    const abs = path.join(ROOT, dir);
    if (!fs.existsSync(abs)) continue;
    for (const f of fs.readdirSync(abs)) if (f.endsWith('.html')) out.push(path.join(abs, f));
  }
  return out;
}

const INLINE = /<script(?![^>]*\bsrc\s*=)([^>]*)>([\s\S]*?)<\/script>/gi;
const CSP_META = /[ \t]*<meta\s+http-equiv=["']Content-Security-Policy["'][^>]*>\r?\n?/gi;
const REF_META = /[ \t]*<meta\s+name=["']referrer["'][^>]*>\r?\n?/gi;

let changed = 0, bad = 0;
for (const file of pages()) {
  const src = fs.readFileSync(file, 'utf8');
  const hashes = [];
  let m;
  INLINE.lastIndex = 0;
  while ((m = INLINE.exec(src))) {
    if (/type\s*=\s*["'](?!text\/javascript|module)/i.test(m[1])) continue; // JSON ইত্যাদি
    if (!m[2].trim()) continue;
    // HTML parser CRLF কে LF বানায়, ব্রাউজার সেই লেখার hash নেয়
    hashes.push(crypto.createHash('sha256').update(m[2].replace(/\r\n?/g, '\n'), 'utf8').digest('base64'));
  }
  const tags = '<meta http-equiv="Content-Security-Policy" content="' + policy([...new Set(hashes)], path.basename(file) === 'account.html' && path.dirname(file) === ROOT) + '">\n'
             + '<meta name="referrer" content="strict-origin-when-cross-origin">\n';
  let body = src.replace(CSP_META, '').replace(REF_META, '');
  // charset এর ঠিক পরে বসাই, যাতে অন্য সব রিসোর্সের আগে নীতি কার্যকর হয়
  const at = body.search(/<meta\s+charset[^>]*>\r?\n?/i);
  if (at < 0) { console.error('charset meta নেই, বাদ: ' + path.relative(ROOT, file)); bad++; continue; }
  const end = at + body.slice(at).match(/<meta\s+charset[^>]*>\r?\n?/i)[0].length;
  body = body.slice(0, end) + tags + body.slice(end);
  if (body !== src) {
    changed++;
    if (CHECK) { console.error('পুরোনো/নেই: ' + path.relative(ROOT, file)); bad++; }
    else fs.writeFileSync(file, body, 'utf8');
  }
}
console.log((CHECK ? 'যাচাই' : 'আপডেট') + ': ' + pages().length + ' পেজ, বদল ' + changed + (bad ? ', সমস্যা ' + bad : ''));
process.exit(bad ? 1 : 0);
