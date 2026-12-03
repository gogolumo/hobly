-- Run against an already migrated disposable database. Rolls back all fixtures.
begin;
grant usage on schema auth to authenticated,anon;
grant execute on function auth.uid() to authenticated,anon;
insert into auth.users(id,raw_user_meta_data) values
 ('00000000-0000-0000-0000-000000000001','{"display_name":"Customer","birth_date":"2000-01-01"}'),
 ('00000000-0000-0000-0000-000000000002','{"display_name":"Other","birth_date":"2000-01-01"}'),
 ('00000000-0000-0000-0000-000000000003',jsonb_build_object('display_name','Young','birth_date',(current_date-interval '17 years')::date)),
 ('00000000-0000-0000-0000-000000000004','{"display_name":"Provider","birth_date":"1990-01-01","role":"admin"}');
do $$begin if (select role from profiles where id='00000000-0000-0000-0000-000000000004')<>'customer' then raise exception 'Role escalation';end if;end;$$;
update profiles set role='provider' where id='00000000-0000-0000-0000-000000000004';
insert into providers(id,owner_id,name,verified) values('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000004','Fixture provider',true);
insert into categories values('art','Art');
insert into venues(id,provider_id,name,address,district) values('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Fixture','Example','Zuid');
insert into activities(id,provider_id,venue_id,category_id,slug,title,hobby,description,language,minimum_age,duration_minutes,price_cents,status) values
 ('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','art','fixture','Fixture pottery','Pottery','Fixture only','English',16,90,1800,'published');
insert into activity_sessions(id,activity_id,starts_at,capacity) values('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001',now()+interval '7 days',1);
select confirm_demo_booking('00000000-0000-0000-0000-000000000001','single',array['40000000-0000-0000-0000-000000000001']::uuid[],'fixture-1');
select confirm_demo_booking('00000000-0000-0000-0000-000000000001','single',array['40000000-0000-0000-0000-000000000001']::uuid[],'fixture-1');
do $$begin if (select count(*) from bookings)<>1 then raise exception 'Idempotency failed';end if;
begin perform confirm_demo_booking('00000000-0000-0000-0000-000000000002','single',array['40000000-0000-0000-0000-000000000001']::uuid[],'fixture-2');raise exception 'Overbooking allowed';exception when others then if sqlerrm<>'Session full' then raise;end if;end;
end;$$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $$begin if (select count(*) from bookings)<>0 then raise exception 'Foreign booking visible';end if;if (select count(*) from profiles)<>1 then raise exception 'Foreign profile visible';end if;
begin update profiles set role='admin' where id=auth.uid();raise exception 'Role mutable';exception when insufficient_privilege then null;end;
end;$$;
reset role;
insert into crews(id,owner_id,category_id,title,description,district,meets_at,capacity) values('50000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','art','Fixture crew','A friendly fixture group','Zuid',now()+interval '7 days',2);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
do $$begin
begin perform join_crew('50000000-0000-0000-0000-000000000001');raise exception 'Underage join allowed';exception when others then if sqlerrm<>'Crews require an adult active account' then raise;end if;end;
end;$$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
select join_crew('50000000-0000-0000-0000-000000000001');
select leave_crew('50000000-0000-0000-0000-000000000001');
reset role;
select cancel_demo_booking('00000000-0000-0000-0000-000000000001',(select id from bookings limit 1));
select confirm_demo_booking('00000000-0000-0000-0000-000000000002','single',array['40000000-0000-0000-0000-000000000001']::uuid[],'fixture-2');
do $$begin if (select count(*) from bookings where status='confirmed')<>1 then raise exception 'Capacity restoration failed';end if;end;$$;
rollback;
select 'PostgreSQL booking, RLS, role and age assertions passed.' as result;
