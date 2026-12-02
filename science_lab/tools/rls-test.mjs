// ShikboLab: Supabase SQL কিটের নিরাপত্তা টেস্ট (PGlite = ব্রাউজার/Node এ চলা আসল PostgreSQL)
// চালানো:  npm i @electric-sql/pglite   (যেকোনো ফোল্ডারে)
//          PGLITE=<সেই ফোল্ডার>/node_modules/@electric-sql/pglite/dist/index.js node tools/rls-test.mjs
// Supabase এর auth.uid()/auth.jwt() আর anon/authenticated রোল এখানে নকল (stub) করে বানানো হয়েছে।
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const mod = process.env.PGLITE ? pathToFileURL(process.env.PGLITE).href : '@electric-sql/pglite';
const { PGlite } = await import(mod);
const db = new PGlite();

// ---------- Supabase এর মতো পরিবেশ ----------
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
  create function auth.jwt() returns jsonb language sql stable as
    $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on all functions in schema auth to anon, authenticated;
  -- Supabase নতুন টেবিলে anon/authenticated কে ডিফল্টে সব দেয়; 02_security.sql সেটা কেড়ে নেয় কিনা টেস্ট হবে
  -- Supabase Storage এর ন্যূনতম নকল (storage.buckets/objects + foldername())
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id), name text, owner uuid default auth.uid());
  create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  alter table storage.objects enable row level security;
  grant usage on schema storage to anon, authenticated;
  grant select, insert, update, delete on storage.objects to anon, authenticated;
  grant select on storage.buckets to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`);
// gen_random_uuid() PG13+ এ built-in; PGlite এ pgcrypto নেই, তাই সেই লাইন বাদ
// RLS_SKIP=05_integrity.sql দিলে সেই ফাইল বাদ দিয়ে চালায় (টেস্টগুলো সত্যিই ধরছে কিনা দেখতে)
const skip = (process.env.RLS_SKIP || '').split(',').filter(Boolean);
for (const f of ['01_schema.sql', '02_security.sql', '03_functions.sql', '04_hardening.sql', '05_integrity.sql'].filter(f => !skip.includes(f))) {
  const sql = fs.readFileSync(path.join(here, '..', 'backend', f), 'utf8').replace(/create extension if not exists pgcrypto;/i, '');
  try { await db.exec(sql); } catch (e) { console.error('❌ ' + f + ': ' + e.message + (e.where ? ' @ ' + e.where : '')); process.exit(2); }
}

// ---------- টেস্ট ডেটা ----------
const U = { stu: '00000000-0000-0000-0000-000000000001', stu2: '00000000-0000-0000-0000-000000000002',
  stu12: '00000000-0000-0000-0000-000000000003', teach: '00000000-0000-0000-0000-000000000004',
  admin: '00000000-0000-0000-0000-000000000005', sup: '00000000-0000-0000-0000-000000000006' };
for (const [k, id] of Object.entries(U))
  await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, k + '@t.test', { full_name: k }]);
await db.exec(`
  update profiles set class_grade = 9  where id = '${U.stu}';
  update profiles set class_grade = 9  where id = '${U.stu2}';
  update profiles set class_grade = 12 where id = '${U.stu12}';
  update profiles set role = 'teacher' where id = '${U.teach}';
  update profiles set role = 'admin' where id = '${U.admin}';
  update profiles set role = 'super_admin' where id = '${U.sup}';
  insert into teacher_classes values ('${U.teach}', 9, 10);
  insert into plans (key, name, price_month, active) values ('student', 'Student', 99, true), ('old', 'Old', 50, false);
`);

// ---------- সাহায্যকারী ----------
let pass = 0, fail = 0;
async function as(who, aal, sql, params = []) {
  const role = who ? 'authenticated' : 'anon';
  const claims = who ? JSON.stringify({ sub: U[who], role, aal }) : JSON.stringify({ role: 'anon' });
  await db.exec('begin');
  try {
    await db.query(`select set_config('request.jwt.claims', $1, true)`, [claims]);
    await db.exec(`set local role ${role}`);
    const r = await db.query(sql, params);
    await db.exec('commit');
    return { ok: true, rows: r.rows };
  } catch (e) { await db.exec('rollback'); return { ok: false, err: String(e.message) }; }
}
function check(name, cond, info) {
  if (cond) { pass++; console.log('  ✅ ' + name); } else { fail++; console.log('  ❌ ' + name + '  →  ' + JSON.stringify(info)); }
}
const denied = r => !r.ok;
const n = r => (r.ok ? r.rows.length : -1);

console.log('\n১. প্রমাণীকরণ ও প্রোফাইল');
let r = await as('stu', 'aal1', `update profiles set role = 'super_admin' where id = '${U.stu}'`);
check('শিক্ষার্থী নিজের role বদলাতে পারে না', denied(r), r);
r = await as('stu', 'aal1', `update profiles set suspended = false where id = '${U.stu}'`);
check('শিক্ষার্থী suspended বদলাতে পারে না', denied(r), r);
r = await as('stu', 'aal1', `update profiles set full_name = 'নতুন নাম' where id = '${U.stu}' returning id`);
check('শিক্ষার্থী নিজের নাম বদলাতে পারে', n(r) === 1, r);
r = await as('stu', 'aal1', `update profiles set full_name = 'hack' where id = '${U.stu2}' returning id`);
check('শিক্ষার্থী অন্যের নাম বদলাতে পারে না', n(r) === 0, r);
r = await as('stu', 'aal1', `select id from profiles`);
check('শিক্ষার্থী শুধু নিজের প্রোফাইল দেখে', n(r) === 1 && r.rows[0].id === U.stu, r);
r = await as(null, null, `select id from profiles`);
check('লগইন ছাড়া (anon) প্রোফাইল পড়া যায় না', denied(r), r);

console.log('\n২. স্টাফ: MFA (aal2) ছাড়া কোনো অধিকার নেই');
r = await as('sup', 'aal1', `select id from profiles`);
check('সুপার অ্যাডমিন aal1: শুধু নিজেকে দেখে', n(r) === 1, r);
r = await as('sup', 'aal2', `select id from profiles`);
check('সুপার অ্যাডমিন aal2: সবাইকে দেখে', n(r) === 6, r);
r = await as('admin', 'aal1', `select id from profiles`);
check('অ্যাডমিন aal1: শুধু নিজেকে দেখে', n(r) === 1, r);
r = await as('admin', 'aal2', `select id from profiles`);
check('অ্যাডমিন aal2 (students.view): সবাইকে দেখে', n(r) === 6, r);
r = await as('teach', 'aal2', `select id from profiles order by id`);
check('শিক্ষক aal2: শুধু ৯–১০ শ্রেণির ২ জন + নিজে', n(r) === 3 && !r.rows.some(x => x.id === U.stu12), r);
r = await as('teach', 'aal1', `select id from profiles`);
check('শিক্ষক aal1: শিক্ষার্থী দেখে না', n(r) === 1, r);

console.log('\n৩. পেমেন্ট');
r = await as('stu', 'aal1', `insert into payments (owner, plan_key, period, amount, method) values ('${U.stu}', 'student', 'month', 0, 'bkash')`);
check('শিক্ষার্থী নিজে payments এ সারি বসাতে পারে না', denied(r), r);
r = await as('stu', 'aal1', `insert into payment_requests (owner, plan_key, period, amount, method, txn_ref, status) values ('${U.stu}', 'student', 'month', 99, 'bkash', 'TRX0001', 'approved')`);
check('শিক্ষার্থী নিজের অনুরোধ approved বানাতে পারে না', denied(r), r);
r = await as('stu', 'aal1', `insert into payment_requests (owner, plan_key, period, amount, method, txn_ref) values ('${U.stu2}', 'student', 'month', 99, 'bkash', 'TRX0002')`);
check('অন্যের নামে অনুরোধ দেওয়া যায় না', denied(r), r);
r = await as('stu', 'aal1', `insert into payment_requests (owner, plan_key, period, amount, method, txn_ref) values ('${U.stu}', 'student', 'month', 99, 'bkash', 'TRX0003') returning id`);
check('নিজের pending অনুরোধ দেওয়া যায়', n(r) === 1, r);
const reqId = r.ok ? r.rows[0].id : null;
r = await as('stu', 'aal1', `insert into payment_requests (owner, plan_key, period, amount, method, txn_ref) values ('${U.stu}', 'student', 'month', 99, 'bkash', 'trx0003')`);
check('একই TrxID দ্বিতীয়বার দেওয়া যায় না', denied(r), r);
await as('stu', 'aal1', `insert into payment_requests (owner, plan_key, period, amount, method, txn_ref) values ('${U.stu}', 'student', 'month', 99, 'bkash', 'TRX0004')`);
await as('stu', 'aal1', `insert into payment_requests (owner, plan_key, period, amount, method, txn_ref) values ('${U.stu}', 'student', 'month', 99, 'bkash', 'TRX0005')`);
r = await as('stu', 'aal1', `insert into payment_requests (owner, plan_key, period, amount, method, txn_ref) values ('${U.stu}', 'student', 'month', 99, 'bkash', 'TRX0006')`);
check('রেট-লিমিট: ৩টার বেশি pending অনুরোধ আটকায়', denied(r) && /অপেক্ষা/.test(r.err), r);
r = await as('stu2', 'aal1', `select id from payment_requests`);
check('অন্য শিক্ষার্থী আমার অনুরোধ দেখে না', n(r) === 0, r);
r = await as('stu', 'aal1', `select admin_confirm_payment('${reqId}')`);
check('শিক্ষার্থী পেমেন্ট নিশ্চিত করতে পারে না', denied(r), r);
r = await as('admin', 'aal2', `select admin_confirm_payment('${reqId}')`);
check('payments.manage ছাড়া অ্যাডমিন নিশ্চিত করতে পারে না', denied(r), r);
r = await as('sup', 'aal1', `select admin_confirm_payment('${reqId}')`);
check('সুপার অ্যাডমিন MFA ছাড়া নিশ্চিত করতে পারে না', denied(r), r);
r = await as('sup', 'aal2', `select admin_confirm_payment('${reqId}')`);
check('সুপার অ্যাডমিন MFA সহ নিশ্চিত করতে পারে', r.ok, r);
r = await as('sup', 'aal2', `select admin_confirm_payment('${reqId}')`);
check('একই অনুরোধ দুবার নিশ্চিত হয় না', denied(r), r);
r = await as('stu', 'aal1', `select paid_until from subscriptions`);
check('নিশ্চিত হলে মেয়াদ বাড়ে, শিক্ষার্থী নিজেরটা দেখে', n(r) === 1 && r.rows[0].paid_until, r);
r = await as('stu', 'aal1', `update subscriptions set paid_until = now() + interval '10 years'`);
check('শিক্ষার্থী নিজের মেয়াদ বাড়াতে পারে না', denied(r), r);

console.log('\n৪. রোল ও সাসপেন্ড');
r = await as('admin', 'aal2', `select admin_set_role('${U.stu}', 'admin')`);
check('অ্যাডমিন রোল দিতে পারে না', denied(r), r);
r = await as('sup', 'aal1', `select admin_set_role('${U.stu}', 'teacher')`);
check('সুপার অ্যাডমিন MFA ছাড়া রোল দিতে পারে না', denied(r), r);
r = await as('sup', 'aal2', `select admin_set_role('${U.sup}', 'student')`);
check('নিজের রোল নিজে বদলানো যায় না', denied(r), r);
r = await as('stu', 'aal1', `select admin_set_suspended('${U.stu2}', true)`);
check('শিক্ষার্থী অন্যকে সাসপেন্ড করতে পারে না', denied(r), r);
r = await as('admin', 'aal2', `select admin_set_suspended('${U.sup}', true)`);
check('অ্যাডমিন সুপার অ্যাডমিনকে সাসপেন্ড করতে পারে না', denied(r), r);
r = await as(null, null, `select admin_set_suspended('${U.stu}', true)`);
check('anon অ্যাডমিন ফাংশন চালাতে পারে না', denied(r), r);

console.log('\n৫. পাবলিক ডেটা, ইভেন্ট, অডিট');
r = await as(null, null, `select key from plans`);
check('anon শুধু চালু প্ল্যান দেখে', n(r) === 1 && r.rows[0].key === 'student', r);
r = await as(null, null, `insert into plans (key, name) values ('free', 'Free')`);
check('anon প্ল্যান বানাতে পারে না', denied(r), r);
r = await as('admin', 'aal2', `update plans set price_month = 0 returning key`);
check('plans.manage ছাড়া অ্যাডমিন দাম বদলাতে পারে না', n(r) === 0 || denied(r), r);
r = await as(null, null, `insert into events (user_id, kind) values ('${U.stu}', 'page_view')`);
check('anon অন্যের নামে ইভেন্ট দিতে পারে না', denied(r), r);
r = await as(null, null, `insert into events (kind, target) values ('page_view', 'index')`);
check('anon নামহীন ইভেন্ট দিতে পারে', r.ok, r);
r = await as(null, null, `insert into events (kind) values ('drop_table')`);
check('অজানা ইভেন্ট kind আটকায়', denied(r), r);
r = await as('stu', 'aal1', `select id from events`);
check('শিক্ষার্থী ইভেন্ট পড়তে পারে না', n(r) === 0 || denied(r), r);
r = await as('sup', 'aal2', `select action, entity from audit_log where entity = 'payments'`);
check('পেমেন্ট নিশ্চিতকরণ অডিট লগে আছে', n(r) >= 1, r);
r = await as('stu', 'aal1', `select id from audit_log`);
check('শিক্ষার্থী অডিট লগ দেখে না', n(r) === 0 || denied(r), r);
r = await db.query(`delete from audit_log`).then(() => ({ ok: true }), e => ({ ok: false, err: e.message }));
check('অডিট লগ মালিকও মুছতে পারে না', denied(r), r);
r = await db.query(`update audit_log set action = 'x'`).then(() => ({ ok: true }), e => ({ ok: false, err: e.message }));
check('অডিট লগ বদলানো যায় না', denied(r), r);

console.log('\n৬. SQL injection');
const evil = `x'); drop table profiles; --`;
r = await as('stu', 'aal1', `update profiles set full_name = $1 where id = '${U.stu}' returning full_name`, [evil]);
check('নামে SQL লেখা থাকলে শুধু লেখা হিসেবে জমা হয়', n(r) === 1 && r.rows[0].full_name === evil, r);
r = await as('sup', 'aal2', `select admin_refund_payment((select id from payments limit 1), $1, false)`, [evil]);
check('রিফান্ডের কারণে SQL লেখা চলে না', r.ok, r);
r = await db.query(`select count(*)::int c from profiles`);
check('profiles টেবিল অক্ষত', r.rows[0].c === 6, r.rows);
r = await as('stu', 'aal1', `select admin_refund_payment((select id from payments limit 1), 'x', true)`);
check('শিক্ষার্থী রিফান্ড করতে পারে না', denied(r), r);

console.log('\n৭. ডেটা-সততা (05_integrity.sql)');
await db.exec(`update plans set price_week = 35 where key = 'student'`);
r = await as('stu2', 'aal1', `insert into payment_requests (owner, plan_key, period, amount, method, txn_ref) values ('${U.stu2}', 'student', 'month', 1, 'bkash', 'CHEAP0001') returning amount`);
check('গ্রাহক ৳১ লিখলেও সার্ভার প্ল্যানের আসল দাম (৳৯৯) বসায়', n(r) === 1 && Number(r.rows[0].amount) === 99, r);
r = await as('stu2', 'aal1', `insert into payment_requests (owner, plan_key, period, amount, method, txn_ref, created_at) values ('${U.stu2}', 'student', 'week', 0, 'nagad', 'OLDDATE01', now() - interval '2 days') returning created_at > now() - interval '1 minute' as fresh, amount`);
check('পুরোনো created_at বসিয়ে রেট-লিমিট এড়ানো যায় না (সময় সার্ভার বসায়)', n(r) === 1 && r.rows[0].fresh === true && Number(r.rows[0].amount) === 35, r);
r = await as('stu2', 'aal1', `insert into payment_requests (owner, plan_key, period, amount, method, txn_ref) values ('${U.stu2}', 'old', 'month', 50, 'bkash', 'OLDPLAN01')`);
check('বন্ধ প্ল্যানের জন্য অনুরোধ দেওয়া যায় না', denied(r), r);
r = await as('stu12', 'aal1', `insert into payment_requests (owner, plan_key, period, amount, method, txn_ref) values ('${U.stu12}', 'student', 'month', 99, 'bkash', '<img src=x>')`);
check('TrxID এ HTML/চিহ্ন আটকায়', denied(r), r);
r = await as('stu', 'aal1', `insert into progress (user_id, slot, chapter_file, score, total, pct, updated_at) values ('${U.stu}', 'owner', 'phy-1', 1, 10, 100, '2000-01-01') returning pct, updated_at > now() - interval '1 minute' as fresh`);
check('অগ্রগতিতে pct ও সময় সার্ভার হিসাব করে (১/১০ = ১০%)', n(r) === 1 && r.rows[0].pct === 10 && r.rows[0].fresh === true, r);
r = await as('stu', 'aal1', `insert into progress (user_id, slot, chapter_file, score, total, pct) values ('${U.stu}', 'owner', 'phy-2', 50, 10, 100)`);
check('score > total আটকায়', denied(r), r);
r = await as('stu', 'aal1', `insert into progress (user_id, slot, chapter_file, score, total, pct) values ('${U.stu2}', 'owner', 'phy-1', 1, 1, 100)`);
check('অন্যের অগ্রগতি লেখা যায় না (IDOR)', denied(r), r);
r = await as('stu', 'aal1', `select log_denied('spam')`);
check('ইউজার সরাসরি log_denied() ডাকতে পারে না', denied(r), r);
r = await as('sup', 'aal2', `select require_perm('payments.manage', 'x')`);
check('require_perm() সরাসরি ডাকা যায় না (সুপার অ্যাডমিনও না)', denied(r), r);
await as('sup', 'aal2', `select admin_set_suspended('${U.stu12}', true)`);
r = await as('stu12', 'aal1', `insert into progress (user_id, slot, chapter_file, score, total, pct) values ('${U.stu12}', 'owner', 'phy-1', 1, 1, 100)`);
check('সাসপেন্ড হওয়া ইউজার অগ্রগতি লিখতে পারে না', denied(r), r);
r = await as('sup', 'aal2', `select actor, actor_role, at from audit_log where entity = 'profiles' and detail->>'suspended' = 'true'`);
check('সাসপেন্ড অডিট লগে actor ID, রোল ও সময়সহ আছে', n(r) >= 1 && r.rows[0].actor === U.sup && r.rows[0].actor_role === 'super_admin' && !!r.rows[0].at, r);

console.log('\n৮. স্টোরেজ (private bucket)');
r = await db.query(`select public, file_size_limit from storage.buckets where id = 'user-uploads'`);
check('user-uploads bucket পাবলিক নয়, ২ MB সীমা', r.rows.length === 1 && r.rows[0].public === false && Number(r.rows[0].file_size_limit) === 2097152, r.rows);
r = await as('stu', 'aal1', `insert into storage.objects (bucket_id, name) values ('user-uploads', '${U.stu}/logo.png') returning id`);
check('নিজের ফোল্ডারে ছবি আপলোড করা যায়', n(r) === 1, r);
r = await as('stu', 'aal1', `insert into storage.objects (bucket_id, name) values ('user-uploads', '${U.stu2}/logo.png')`);
check('অন্যের ফোল্ডারে আপলোড করা যায় না', denied(r), r);
r = await as('stu', 'aal1', `insert into storage.objects (bucket_id, name) values ('user-uploads', '${U.stu}/x.html')`);
check('ছবি ছাড়া অন্য এক্সটেনশন (.html) আটকায়', denied(r), r);
r = await as('stu2', 'aal1', `select id from storage.objects`);
check('অন্যের ফাইল পড়া যায় না', n(r) === 0, r);
r = await as('stu2', 'aal1', `delete from storage.objects returning id`);
check('অন্যের ফাইল মোছা যায় না', n(r) === 0, r);
r = await as(null, null, `select id from storage.objects`);
check('লগইন ছাড়া (anon) কোনো ফাইল দেখা যায় না', n(r) === 0 || denied(r), r);
r = await as('admin', 'aal2', `select id from storage.objects`);
check('students.manage সহ অ্যাডমিন (MFA) সব ফাইল দেখে', n(r) === 1, r);

console.log('\n৯. RLS সব টেবিলে চালু');
r = await db.query(`select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`);
check('public স্কিমার প্রতিটা টেবিলে RLS চালু', r.rows.length === 0, r.rows);

console.log(`\nফলাফল: ${pass} পাস, ${fail} ফেল`);
process.exit(fail ? 1 : 0);
