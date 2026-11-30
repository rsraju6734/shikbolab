-- =====================================================================
-- ShikboLab: অতিরিক্ত নিরাপত্তা (MFA বাধ্যতামূলক, রেট-লিমিট, অডিট)
-- আগে 01 → 02 → 03 রান করো, তারপর এটা।
-- =====================================================================

-- ---------- ১. স্টাফের জন্য MFA বাধ্যতামূলক (সার্ভারে যাচাই) ----------
-- Supabase Auth এ MFA (TOTP) দিয়ে লগইন করলে JWT এ aal = 'aal2' থাকে।
-- শুধু পাসওয়ার্ডে লগইন করা স্টাফ (aal1) কোনো স্টাফ-পারমিশন পাবে না: default deny।
create or replace function public.mfa_ok() returns boolean
language sql stable set search_path = public as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
$$;

create or replace function public.has_perm(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select case when pr.role = 'super_admin' then true
                else exists (select 1 from role_permissions rp where rp.role = pr.role and rp.perm = p) end
    from profiles pr where pr.id = auth.uid() and not pr.suspended
  ), false) and mfa_ok()
$$;

create or replace function public.teacher_sees(student uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select mfa_ok() and exists (
    select 1 from teacher_classes tc join profiles s on s.id = student
    where tc.teacher = auth.uid() and s.class_grade between tc.grade_from and tc.grade_to
      and exists (select 1 from profiles t where t.id = auth.uid() and t.role = 'teacher' and not t.suspended))
$$;

-- admin_set_role নিজে current_role_name() দেখে, তাই সেখানেও MFA লাগবে
create or replace function public.admin_set_role(target uuid, new_role app_role) returns void
language plpgsql security definer set search_path = public as $$
begin
  if current_role_name() is distinct from 'super_admin' or not mfa_ok() then
    perform log_denied('admin_set_role'); raise exception 'অনুমতি নেই';
  end if;
  if target = auth.uid() then raise exception 'নিজের রোল নিজে বদলানো যায় না'; end if;
  update profiles set role = new_role where id = target;
end $$;

-- ---------- ২. অনুমতি-ব্যর্থতার লগ ----------
-- admin_* ফাংশনে অনুমতি না থাকলে WARNING লেখা হয়। exception এ transaction rollback হয় বলে
-- audit_log টেবিলে সারি টেকে না, কিন্তু WARNING সাথে সাথে Postgres log এ যায়
-- (Supabase → Logs → Postgres এ "permission_denied" খুঁজলে দেখা যাবে)।
create or replace function public.log_denied(what text) returns void
language plpgsql security definer set search_path = public as $$
begin
  raise warning 'permission_denied action=% user=% role=%', what, auth.uid(), current_role_name();
end $$;

create or replace function public.require_perm(p text, what text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not has_perm(p) then perform log_denied(what); raise exception 'অনুমতি নেই'; end if;
end $$;

create or replace function public.admin_confirm_payment(req uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r payment_requests; p plans; d int;
begin
  perform require_perm('payments.manage', 'admin_confirm_payment');
  select * into r from payment_requests where id = req for update;
  if not found or r.status <> 'pending' then raise exception 'অনুরোধ পাওয়া যায়নি বা আগেই নিষ্পত্তি হয়েছে'; end if;
  select * into p from plans where key = r.plan_key;
  d := case r.period when 'week' then p.days_week else p.days_month end;
  update payment_requests set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now() where id = req;
  insert into payments (owner, request_id, plan_key, period, amount, method, txn_ref, provider, verified_by_provider, confirmed_by)
  values (r.owner, r.id, r.plan_key, r.period, r.amount, r.method, r.txn_ref, 'manual', false, auth.uid());
  update subscriptions set plan_key = r.plan_key,
         paid_until = greatest(coalesce(paid_until, now()), now()) + make_interval(days => d)
   where owner = r.owner;
end $$;

create or replace function public.admin_reject_payment(req uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_perm('payments.manage', 'admin_reject_payment');
  update payment_requests set status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now()
   where id = req and status = 'pending';
  if not found then raise exception 'অনুরোধ পাওয়া যায়নি বা আগেই নিষ্পত্তি হয়েছে'; end if;
end $$;

create or replace function public.admin_refund_payment(pid uuid, why text, cancel_validity boolean)
returns void language plpgsql security definer set search_path = public as $$
declare r payments;
begin
  perform require_perm('payments.manage', 'admin_refund_payment');
  select * into r from payments where id = pid for update;
  if not found or r.status <> 'confirmed' then raise exception 'পেমেন্ট পাওয়া যায়নি বা আগেই রিফান্ড হয়েছে'; end if;
  update payments set status = 'refunded', refunded_at = now(), refund_reason = left(coalesce(why,''), 120) where id = pid;
  if cancel_validity then update subscriptions set paid_until = least(coalesce(paid_until, now()), now()) where owner = r.owner; end if;
end $$;

create or replace function public.admin_set_suspended(target uuid, flag boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_perm('students.manage', 'admin_set_suspended');
  if exists (select 1 from profiles where id = target and role = 'super_admin') and not exists (select 1 from profiles where id = auth.uid() and role = 'super_admin')
    then raise exception 'সুপার অ্যাডমিনকে বন্ধ করা যায় না'; end if;
  update profiles set suspended = flag where id = target;
end $$;

-- ---------- ৩. রেট-লিমিট (ডাটাবেস স্তরে, প্রতি ইউজার) ----------
-- ⚠️ IP-ভিত্তিক রেট-লিমিট SQL এ সম্ভব নয়; লগইনের জন্য Supabase Auth এর নিজস্ব রেট-লিমিট চালু থাকে।
create or replace function public.rl_payment_requests() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from payment_requests where owner = new.owner and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'অনেকবার চেষ্টা হয়েছে, এক ঘণ্টা পরে আবার চেষ্টা করো';
  end if;
  if (select count(*) from payment_requests where owner = new.owner and status = 'pending') >= 3 then
    raise exception 'আগের অনুরোধগুলো যাচাই হওয়া পর্যন্ত অপেক্ষা করো';
  end if;
  return new;
end $$;
drop trigger if exists rl_preq on payment_requests;
create trigger rl_preq before insert on payment_requests for each row execute function rl_payment_requests();

-- লগইন করা ইউজার প্রতি মিনিটে সর্বোচ্চ ৬০টা ইভেন্ট; anon ইভেন্টের দৈনিক মোট সীমা ৫০,০০০
create or replace function public.rl_events() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is not null then
    if (select count(*) from events where user_id = new.user_id and at > now() - interval '1 minute') >= 60 then
      raise exception 'rate limit';
    end if;
  elsif (select count(*) from events where user_id is null and at > now() - interval '1 day') >= 50000 then
    raise exception 'rate limit';
  end if;
  new.at := now();   -- ক্লায়েন্ট সময় বসাতে পারবে না
  return new;
end $$;
drop trigger if exists rl_ev on events;
create trigger rl_ev before insert on events for each row execute function rl_events();
create index if not exists events_user_at_idx on events (user_id, at);
create index if not exists preq_owner_created_idx on payment_requests (owner, created_at);

-- ---------- ৪. আরও অডিট ----------
create trigger audit_role_perms after insert or update or delete on role_permissions for each row execute function log_audit();
create trigger audit_teacher_cls after insert or update or delete on teacher_classes for each row execute function log_audit();

create or replace function public.audit_immutable() returns trigger
language plpgsql set search_path = public as $$
begin raise exception 'audit_log বদলানো বা মোছা যায় না'; end $$;

-- ---------- ৫. ফাংশন চালানোর অধিকার শক্ত করা ----------
revoke all on function mfa_ok(), log_denied(text), require_perm(text,text) from public, anon;
grant execute on function mfa_ok() to anon, authenticated;   -- has_perm() এর ভেতরে লাগে
revoke all on function log_audit(), handle_new_user(), audit_immutable(), rl_payment_requests(), rl_events() from public, anon, authenticated;
revoke all on function admin_confirm_payment(uuid), admin_reject_payment(uuid), admin_refund_payment(uuid,text,boolean), admin_set_suspended(uuid,boolean), admin_set_role(uuid,app_role) from public, anon;
grant execute on function admin_confirm_payment(uuid), admin_reject_payment(uuid), admin_refund_payment(uuid,text,boolean), admin_set_suspended(uuid,boolean), admin_set_role(uuid,app_role) to authenticated;

-- ভবিষ্যতে নতুন টেবিল/ফাংশন বানালে স্বয়ংক্রিয়ভাবে anon/authenticated কিছু পাবে না (default deny)
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
