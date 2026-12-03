-- Connected-mode foundation. Apply to a fresh Supabase project.
create extension if not exists pgcrypto;
create type public.app_role as enum ('customer','provider','admin');
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null check(length(display_name) between 2 and 60),
 birth_date date not null, role public.app_role not null default 'customer',
 status text not null default 'active' check(status in ('active','suspended')),
 created_at timestamptz not null default now()
);
create function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from profiles where id=auth.uid() and role='admin' and status='active');
$$;
create function public.active_user() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from profiles where id=auth.uid() and status='active');
$$;
create table public.providers (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references profiles(id),
 name text not null, verified boolean not null default false,
 stripe_account_id text unique, created_at timestamptz not null default now()
);
create table public.categories (id text primary key,name text not null unique);
create table public.venues (id uuid primary key default gen_random_uuid(),provider_id uuid not null references providers(id),name text not null,address text not null,district text not null,city text not null default 'Antwerp');
create table public.activities (
 id uuid primary key default gen_random_uuid(),provider_id uuid not null references providers(id),venue_id uuid not null references venues(id),
 category_id text not null references categories(id),slug text not null unique,title text not null,hobby text not null,
 description text not null,language text not null,minimum_age int not null check(minimum_age>=16),
 duration_minutes int not null check(duration_minutes>0),price_cents int not null check(price_cents>=0),currency text not null default 'eur' check(currency='eur'),
 bring text[] not null default '{}',included text[] not null default '{}',
 status text not null default 'review' check(status in ('review','published','hidden')),created_at timestamptz not null default now()
);
create table public.activity_sessions (id uuid primary key default gen_random_uuid(),activity_id uuid not null references activities(id),starts_at timestamptz not null,capacity int not null check(capacity>=0),unique(activity_id,starts_at));
create table public.bundle_products (id text primary key check(id in ('discovery','extended')),price_cents int not null check(price_cents>0),hobby_count int not null default 3 check(hobby_count=3),visits_per_hobby int not null check(visits_per_hobby in (1,2)));
insert into public.bundle_products values ('discovery',3999,3,1),('extended',7499,3,2);
create table public.bookings (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references profiles(id),kind text not null check(kind in ('single','discovery','extended')),
 status text not null default 'confirmed' check(status in ('confirmed','cancelled','completed')),
 total_cents int not null check(total_cents>=0),currency text not null default 'eur' check(currency='eur'),
 idempotency_key text not null,created_at timestamptz not null default now(),unique(user_id,idempotency_key)
);
create table public.booking_items (id uuid primary key default gen_random_uuid(),booking_id uuid not null references bookings(id),session_id uuid not null references activity_sessions(id),provider_id uuid not null references providers(id),price_cents int not null check(price_cents>=0),title_snapshot text not null,starts_at_snapshot timestamptz not null,unique(booking_id,session_id));
create table public.booking_bundles (id uuid primary key default gen_random_uuid(),booking_id uuid not null unique references bookings(id),product_id text not null references bundle_products(id));
create table public.bundle_items (bundle_id uuid not null references booking_bundles(id),booking_item_id uuid not null references booking_items(id),primary key(bundle_id,booking_item_id));
create table public.payments (id uuid primary key default gen_random_uuid(),booking_id uuid not null unique references bookings(id),stripe_intent_id text unique,amount_cents int not null check(amount_cents>=0),currency text not null default 'eur' check(currency='eur'),status text not null default 'pending' check(status in ('pending','paid','failed','refunded')),updated_at timestamptz not null default now());
create table public.payment_events (stripe_event_id text primary key,type text not null,payload jsonb not null,received_at timestamptz not null default now());
create table public.refunds (id uuid primary key default gen_random_uuid(),payment_id uuid not null references payments(id),stripe_refund_id text unique,amount_cents int not null check(amount_cents>0),status text not null check(status in ('pending','succeeded','failed')),created_at timestamptz not null default now());
create table public.favorites (user_id uuid not null references profiles(id),activity_id uuid not null references activities(id),primary key(user_id,activity_id));
create table public.crews (id uuid primary key default gen_random_uuid(),owner_id uuid not null references profiles(id),category_id text not null references categories(id),title text not null,description text not null,district text not null,meets_at timestamptz not null,capacity int not null check(capacity between 2 and 20),status text not null default 'active' check(status in ('active','hidden')),created_at timestamptz not null default now());
create table public.crew_members (crew_id uuid not null references crews(id),user_id uuid not null references profiles(id),joined_at timestamptz not null default now(),primary key(crew_id,user_id));
create table public.provider_subscriptions (id uuid primary key default gen_random_uuid(),provider_id uuid not null unique references providers(id),plan text not null default 'free' check(plan in ('free','introductory','standard')),price_cents int not null default 0 check(price_cents>=0),stripe_subscription_id text unique,status text not null default 'active');
create table public.reviews (id uuid primary key default gen_random_uuid(),booking_item_id uuid not null unique references booking_items(id),user_id uuid not null references profiles(id),rating int not null check(rating between 1 and 5),body text not null,created_at timestamptz not null default now());
create table public.reports (id uuid primary key default gen_random_uuid(),reporter_id uuid not null references profiles(id),crew_id uuid not null references crews(id),reason text not null check(length(reason)>=10),status text not null default 'open' check(status in ('open','resolved')),created_at timestamptz not null default now());
create table public.audit_log (id uuid primary key default gen_random_uuid(),actor_id uuid references profiles(id),action text not null,target text not null,result text not null,created_at timestamptz not null default now());
create index on providers(owner_id);create index on activities(provider_id);create index on activities(category_id,status);create index on activity_sessions(activity_id,starts_at);create index on bookings(user_id,created_at);create index on booking_items(session_id);create index on booking_items(provider_id);create index on crews(category_id,status,meets_at);create index on reports(status);create index on audit_log(created_at);

-- Customer identity and role creation are trusted trigger operations. Never accept role from metadata.
create function public.create_customer_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into profiles(id,display_name,birth_date,role)
 values(new.id,left(coalesce(nullif(new.raw_user_meta_data->>'display_name',''),'Curious explorer'),60),(new.raw_user_meta_data->>'birth_date')::date,'customer');
 if (select birth_date from profiles where id=new.id)>current_date-interval '16 years' then raise exception 'Minimum age is 16';end if;
 return new;
end;$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function create_customer_profile();

-- RLS is enabled even on tables with no browser-facing policies. Those are server-only by default.
do $$declare t text;begin
 foreach t in array array['profiles','providers','categories','venues','activities','activity_sessions','bundle_products','bookings','booking_items','booking_bundles','bundle_items','payments','payment_events','refunds','favorites','crews','crew_members','provider_subscriptions','reviews','reports','audit_log'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('create policy admin_read on public.%I for select using (public.is_admin())',t);
 end loop;
end;$$;
create policy own_profile on profiles for select using(id=auth.uid());
create policy own_profile_name on profiles for update using(id=auth.uid() and active_user()) with check(id=auth.uid());
revoke update on profiles from authenticated;grant update(display_name) on profiles to authenticated;
create policy public_categories on categories for select using(true);
create policy public_products on bundle_products for select using(true);
create policy visible_provider on providers for select using(verified or owner_id=auth.uid());
create policy visible_venues on venues for select using(exists(select 1 from providers p where p.id=provider_id and (p.verified or p.owner_id=auth.uid())));
create policy visible_activities on activities for select using(status='published' or exists(select 1 from providers p where p.id=provider_id and p.owner_id=auth.uid()));
create policy own_activities_update on activities for update using(active_user() and exists(select 1 from providers p where p.id=provider_id and p.owner_id=auth.uid())) with check(exists(select 1 from providers p where p.id=provider_id and p.owner_id=auth.uid()));
revoke update on activities from authenticated;grant update(title,description,price_cents,bring,included) on activities to authenticated;
create policy visible_sessions on activity_sessions for select using(exists(select 1 from activities a where a.id=activity_id));
create policy own_bookings on bookings for select using(user_id=auth.uid());
create policy own_booking_items on booking_items for select using(exists(select 1 from bookings b where b.id=booking_id and b.user_id=auth.uid()) or exists(select 1 from providers p where p.id=provider_id and p.owner_id=auth.uid()));
create policy own_bundles on booking_bundles for select using(exists(select 1 from bookings b where b.id=booking_id and b.user_id=auth.uid()));
create policy own_bundle_items on bundle_items for select using(exists(select 1 from booking_bundles b where b.id=bundle_id));
create policy own_payments on payments for select using(exists(select 1 from bookings b where b.id=booking_id and b.user_id=auth.uid()));
create policy own_refunds on refunds for select using(exists(select 1 from payments p where p.id=payment_id));
create policy own_favorites on favorites for all using(user_id=auth.uid() and active_user()) with check(user_id=auth.uid() and active_user());
create policy public_crews on crews for select using(status='active');
create policy own_membership on crew_members for select using(user_id=auth.uid());
create policy own_subscription on provider_subscriptions for select using(exists(select 1 from providers p where p.id=provider_id and p.owner_id=auth.uid()));
create policy public_reviews on reviews for select using(true);
create policy completed_review on reviews for insert with check(user_id=auth.uid() and active_user() and exists(select 1 from booking_items i join bookings b on b.id=i.booking_id where i.id=booking_item_id and b.user_id=auth.uid() and b.status='completed'));
create policy own_reports on reports for select using(reporter_id=auth.uid());
create policy submit_report on reports for insert with check(reporter_id=auth.uid() and active_user());

-- Server-only atomic booking RPC. Service role must pass a user validated by Supabase Auth.
create function public.confirm_demo_booking(p_user uuid,p_kind text,p_sessions uuid[],p_key text) returns uuid
language plpgsql security definer set search_path=public as $$
declare existing uuid;bid uuid:=gen_random_uuid();uid uuid;u profiles;rec record;cnt int;total int:=0;hobbies int;visits int;idx int:=0;item_id uuid;bundle_id uuid;
begin
 select * into u from profiles where id=p_user and status='active';if not found then raise exception 'Active customer required';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text||p_key,0));
 select id into existing from bookings where user_id=p_user and idempotency_key=p_key;if found then return existing;end if;
 cnt:=cardinality(p_sessions);if cnt is null or cnt<1 or cnt>12 then raise exception 'Invalid selection';end if;
 if (select count(distinct x) from unnest(p_sessions) x)<>cnt then raise exception 'Duplicate session';end if;
 -- Stable lock order prevents deadlocks and serializes competition for the final place.
 perform id from activity_sessions where id=any(p_sessions) order by id for update;
 if (select count(*) from activity_sessions where id=any(p_sessions))<>cnt then raise exception 'Missing session';end if;
 for rec in select s.*,a.title,a.hobby,a.minimum_age,a.price_cents,a.provider_id,a.status from activity_sessions s join activities a on a.id=s.activity_id where s.id=any(p_sessions) order by s.id loop
  if rec.status<>'published' or rec.starts_at<=now() then raise exception 'Unavailable session';end if;
  if extract(year from age(current_date,u.birth_date))<rec.minimum_age then raise exception 'Age restriction';end if;
  if (select count(*) from booking_items i join bookings b on b.id=i.booking_id where i.session_id=rec.id and b.status<>'cancelled')>=rec.capacity then raise exception 'Session full';end if;
  total:=total+rec.price_cents;
 end loop;
 if p_kind in ('discovery','extended') then
  select price_cents,visits_per_hobby into total,visits from bundle_products where id=p_kind;
  select count(distinct a.hobby) into hobbies from activity_sessions s join activities a on a.id=s.activity_id where s.id=any(p_sessions);
  if hobbies<>3 or cnt<>3*visits or exists(select a.hobby from activity_sessions s join activities a on a.id=s.activity_id where s.id=any(p_sessions) group by a.hobby having count(*)<>visits) then raise exception 'Three different hobbies required';end if;
 elsif p_kind<>'single' then raise exception 'Unknown product';end if;
 insert into bookings(id,user_id,kind,total_cents,idempotency_key) values(bid,p_user,p_kind,total,p_key);
 if p_kind<>'single' then insert into booking_bundles(booking_id,product_id) values(bid,p_kind) returning id into bundle_id;end if;
 for rec in select s.id,s.starts_at,a.title,a.provider_id,a.price_cents from activity_sessions s join activities a on a.id=s.activity_id where s.id=any(p_sessions) order by s.id loop
  item_id:=gen_random_uuid();insert into booking_items(id,booking_id,session_id,provider_id,price_cents,title_snapshot,starts_at_snapshot) values(item_id,bid,rec.id,rec.provider_id,case when p_kind='single' then rec.price_cents else total/cnt+case when idx<total%cnt then 1 else 0 end end,rec.title,rec.starts_at);
  if bundle_id is not null then insert into bundle_items values(bundle_id,item_id);end if;idx:=idx+1;
 end loop;
 return bid;
end;$$;
revoke all on function public.confirm_demo_booking(uuid,text,uuid[],text) from public,anon,authenticated;
grant execute on function public.confirm_demo_booking(uuid,text,uuid[],text) to service_role;

create function public.join_crew(p_crew uuid) returns void language plpgsql security definer set search_path=public as $$
declare u profiles;c crews;
begin
 select * into u from profiles where id=auth.uid() and status='active';
 if not found or extract(year from age(current_date,u.birth_date))<18 then raise exception 'Crews require an adult active account';end if;
 select * into c from crews where id=p_crew and status='active' for update;
 if not found or c.meets_at<=now() then raise exception 'Crew unavailable';end if;
 if exists(select 1 from crew_members where crew_id=p_crew and user_id=u.id) then return;end if;
 if (select count(*) from crew_members where crew_id=p_crew)>=c.capacity then raise exception 'Crew full';end if;
 insert into crew_members values(p_crew,u.id,now());
end;$$;
revoke all on function public.join_crew(uuid) from public,anon;
grant execute on function public.join_crew(uuid) to authenticated;

-- Stripe event application is monotonic, idempotent and transactional. Raw signature is verified in server code first.
create function public.apply_stripe_event(p_id text,p_type text,p_intent text,p_booking uuid,p_payload jsonb) returns boolean language plpgsql security definer set search_path=public as $$
declare inserted int;payment payments;amount int;currency text;
begin
 insert into payment_events values(p_id,p_type,p_payload,now()) on conflict do nothing;get diagnostics inserted=row_count;if inserted=0 then return false;end if;
 select * into payment from payments where booking_id=p_booking for update;
 amount:=(p_payload#>>'{data,object,amount}')::int;currency:=p_payload#>>'{data,object,currency}';
 if not found or payment.stripe_intent_id<>p_intent or amount is distinct from payment.amount_cents or currency is distinct from payment.currency then raise exception 'Payment identity or amount mismatch';end if;
 if p_type='payment_intent.succeeded' then update payments set status='paid',updated_at=now() where booking_id=p_booking and stripe_intent_id=p_intent and status in ('pending','failed');
 elsif p_type='payment_intent.payment_failed' then update payments set status='failed',updated_at=now() where booking_id=p_booking and stripe_intent_id=p_intent and status='pending';
 elsif p_type='charge.refunded' then update payments set status='refunded',updated_at=now() where booking_id=p_booking and stripe_intent_id=p_intent and status='paid';end if;
 return true;
end;$$;
revoke all on function public.apply_stripe_event(text,text,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.apply_stripe_event(text,text,text,uuid,jsonb) to service_role;

grant usage on schema public to anon,authenticated,service_role;
grant select on all tables in schema public to anon,authenticated;
grant all on all tables in schema public to service_role;
grant insert,delete on favorites to authenticated;
grant insert on reviews,reports to authenticated;

create function public.leave_crew(p_crew uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 if not active_user() then raise exception 'Active account required';end if;
 delete from crew_members where crew_id=p_crew and user_id=auth.uid();
end;$$;
revoke all on function public.leave_crew(uuid) from public,anon;
grant execute on function public.leave_crew(uuid) to authenticated;

create function public.create_crew(p_title text,p_category text,p_district text,p_description text,p_date timestamptz,p_capacity int) returns uuid language plpgsql security definer set search_path=public as $$
declare u profiles;cid uuid;
begin
 select * into u from profiles where id=auth.uid() and status='active';
 if not found or extract(year from age(current_date,u.birth_date))<18 then raise exception 'Crews require an adult active account';end if;
 if length(p_title) not between 4 and 60 or length(p_description) not between 20 and 600 or p_date<=now() or p_capacity not between 2 and 20 then raise exception 'Invalid crew details';end if;
 insert into crews(owner_id,category_id,title,description,district,meets_at,capacity) values(u.id,p_category,p_title,p_description,p_district,p_date,p_capacity) returning id into cid;
 insert into crew_members values(cid,u.id,now());return cid;
end;$$;
revoke all on function public.create_crew(text,text,text,text,timestamptz,int) from public,anon;
grant execute on function public.create_crew(text,text,text,text,timestamptz,int) to authenticated;

create function public.cancel_demo_booking(p_user uuid,p_booking uuid) returns void language plpgsql security definer set search_path=public as $$
declare b bookings;
begin
 select * into b from bookings where id=p_booking and user_id=p_user for update;
 if not found then raise exception 'Booking not found';end if;
 if b.status='cancelled' then return;end if;
 if b.status<>'confirmed' or exists(select 1 from booking_items where booking_id=b.id and starts_at_snapshot<now()+interval '24 hours') then raise exception 'Cancellation deadline has passed';end if;
 perform s.id from activity_sessions s join booking_items i on i.session_id=s.id where i.booking_id=b.id order by s.id for update of s;
 update bookings set status='cancelled' where id=b.id;
end;$$;
revoke all on function public.cancel_demo_booking(uuid,uuid) from public,anon,authenticated;
grant execute on function public.cancel_demo_booking(uuid,uuid) to service_role;
