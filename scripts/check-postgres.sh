#!/usr/bin/env bash
set -euo pipefail
work="$(mktemp -d "/tmp/hobly-postgres.XXXXXX")"
port="$((56000 + RANDOM % 4000))"
cleanup() { pg_ctl -D "$work/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$work"; }
trap cleanup EXIT
mkdir "$work/socket"
initdb -D "$work/db" -A trust --no-locale >/dev/null
pg_ctl -D "$work/db" -l "$work/server.log" -o "-p $port -k $work/socket" start >/dev/null
psql -h "$work/socket" -p "$port" -d postgres -v ON_ERROR_STOP=1 <<'SQL'
create schema auth;
create table auth.users(id uuid primary key,raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid; $$;
create role anon;
create role authenticated;
create role service_role bypassrls;
SQL
psql -h "$work/socket" -p "$port" -d postgres -v ON_ERROR_STOP=1 -f supabase/migrations/202612030001_hobly.sql -f tests/postgres.sql
