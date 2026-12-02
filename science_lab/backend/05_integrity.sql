-- =====================================================================
-- ShikboLab: ডেটা-সততা ও স্টোরেজ নিরাপত্তা (২০২৬-১২ নিরাপত্তা অডিট)
-- আগে 01 → 02 → 03 → 04 রান করো, তারপর এটা।
-- ঠিক করা সমস্যা (tools/rls-test.mjs এ প্রতিটার টেস্ট আছে):
--   ১. পেমেন্ট অনুরোধে গ্রাহক নিজে amount (যেমন ৳১) আর created_at (পুরোনো তারিখ) বসাতে পারত।
--      পুরোনো তারিখ দিলে ঘণ্টায় ৫টার রেট-লিমিট এড়ানো যেত; amount ভুল থাকলে অ্যাডমিন ভুল টাকা নিশ্চিত করত।
--   ২. বন্ধ (inactive) প্ল্যানের জন্যও অনুরোধ দেওয়া যেত।
--   ৩. অগ্রগতিতে updated_at আর pct (score এর সাথে না মিলিয়ে) নিজে বসানো যেত; সাসপেন্ড হওয়া ইউজারও লিখতে পারত।
--   ৪. log_denied()/require_perm() যেকোনো লগইন ইউজার সরাসরি ডেকে Postgres log ভরিয়ে ফেলতে পারত।
--   ৫. ফাইল আপলোডের (স্টোরেজ) কোনো নীতি ছিল না। এখন private bucket + মালিক-ভিত্তিক policy।
-- =====================================================================

-- ---------- ১ ও ২. পেমেন্ট অনুরোধ: দাম ও সময় সার্ভার ঠিক করে ----------
create or replace function public.preq_normalize() returns trigger
language plpgsql security definer set search_path = public as $$
declare p plans;
begin
  select * into p from plans where key = new.plan_key and active;
  if not found then raise exception 'এই প্ল্যান এখন নেওয়া যায় না'; end if;
  if new.status is distinct from 'pending' or new.reviewed_by is not null or new.reviewed_at is not null then
    raise exception 'নতুন অনুরোধ শুধু pending হতে পারে';
  end if;
  -- ক্লায়েন্টের পাঠানো মান উপেক্ষা: দাম প্ল্যান টেবিল থেকে, সময় সার্ভারের ঘড়ি থেকে
  new.amount      := case new.period when 'week' then p.price_week else p.price_month end;
  new.created_at  := now();
  new.txn_ref     := upper(btrim(new.txn_ref));
  if new.txn_ref !~ '^[A-Z0-9]{6,30}$' then raise exception 'TrxID ঠিক নেই'; end if;
  return new;
end $$;
drop trigger if exists aa_preq_normalize on payment_requests;
-- নাম 'aa_' দিয়ে শুরু, যাতে রেট-লিমিট ট্রিগারের (rl_preq) আগে চলে
create trigger aa_preq_normalize before insert on payment_requests
  for each row execute function preq_normalize();

-- ---------- ৩. অগ্রগতি: সময় ও শতাংশ সার্ভার হিসাব করে ----------
create or replace function public.progress_normalize() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from profiles where id = new.user_id and suspended) then
    raise exception 'অ্যাকাউন্ট বন্ধ';
  end if;
  if new.score > new.total then raise exception 'score > total'; end if;
  new.pct := round(new.score * 100.0 / new.total);
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists aa_progress_normalize on progress;
create trigger aa_progress_normalize before insert or update on progress
  for each row execute function progress_normalize();

-- ---------- ৪. অভ্যন্তরীণ সাহায্যকারী ফাংশন ইউজার সরাসরি ডাকতে পারবে না ----------
-- (security definer ফাংশনের ভেতর থেকে মালিকের অধিকারে চলে, তাই admin_* ফাংশন আগের মতোই কাজ করে)
revoke all on function log_denied(text), require_perm(text,text), preq_normalize(), progress_normalize()
  from public, anon, authenticated;

-- ---------- ৫. স্টোরেজ: private bucket + মালিক-ভিত্তিক নীতি ----------
-- Supabase এ storage স্কিমা থাকে। না থাকলে (লোকাল টেস্ট ছাড়া) এই অংশ চুপচাপ বাদ যায়।
-- নিয়ম: bucket পাবলিক নয়; ফাইলের পথ অবশ্যই "<নিজের user id>/<ফাইল>"; শুধু png/jpeg/webp, সর্বোচ্চ ২ MB।
-- ফাইল দেখাতে public URL নয়, createSignedUrl (অল্প সময়ের লিংক) ব্যবহার করবে।
do $storage$
begin
  if to_regclass('storage.objects') is null then
    raise notice 'storage স্কিমা নেই, স্টোরেজ নীতি বাদ';
    return;
  end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('user-uploads', 'user-uploads', false, 2097152, array['image/png','image/jpeg','image/webp'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
                                 allowed_mime_types = excluded.allowed_mime_types;

  execute $p$drop policy if exists uu_read on storage.objects$p$;
  execute $p$drop policy if exists uu_insert on storage.objects$p$;
  execute $p$drop policy if exists uu_update on storage.objects$p$;
  execute $p$drop policy if exists uu_delete on storage.objects$p$;
  -- নিজের ফোল্ডার পড়া যায়; students.manage থাকা স্টাফ (MFA সহ) সব পড়তে পারে
  execute $p$create policy uu_read on storage.objects for select to authenticated
    using (bucket_id = 'user-uploads' and ((storage.foldername(name))[1] = auth.uid()::text or public.has_perm('students.manage')))$p$;
  -- শুধু নিজের ফোল্ডারে, শুধু ছবি-এক্সটেনশন, আর বন্ধ অ্যাকাউন্ট নয়
  execute $p$create policy uu_insert on storage.objects for insert to authenticated
    with check (bucket_id = 'user-uploads' and (storage.foldername(name))[1] = auth.uid()::text
                and lower(name) ~ '\.(png|jpe?g|webp)$'
                and exists (select 1 from public.profiles where id = auth.uid() and not suspended))$p$;
  execute $p$create policy uu_update on storage.objects for update to authenticated
    using (bucket_id = 'user-uploads' and (storage.foldername(name))[1] = auth.uid()::text)
    with check (bucket_id = 'user-uploads' and (storage.foldername(name))[1] = auth.uid()::text
                and lower(name) ~ '\.(png|jpe?g|webp)$')$p$;
  execute $p$create policy uu_delete on storage.objects for delete to authenticated
    using (bucket_id = 'user-uploads' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
end
$storage$;
