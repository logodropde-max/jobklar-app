-- Grundlage der Datenbank. Supabase-Projekt in Region EU (z. B. Frankfurt) anlegen.
-- Ausführen: Supabase Dashboard → SQL Editor → Inhalt einfügen → Run
-- oder: supabase db push

-- ---------- Profile ----------
create table if not exists public.profile (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  erstellt timestamptz not null default now()
);

create or replace function public.neues_profil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profile (id, email) values (new.id, new.email) on conflict do nothing;
  return new;
end $$;

drop trigger if exists bei_neuem_nutzer on auth.users;
create trigger bei_neuem_nutzer after insert on auth.users
  for each row execute function public.neues_profil();

-- ---------- Dokumente (Lebensläufe und Anschreiben) ----------
create table if not exists public.dokumente (
  id uuid primary key default gen_random_uuid(),
  nutzer_id uuid not null references auth.users(id) on delete cascade,
  art text not null check (art in ('lebenslauf', 'anschreiben', 'projekt')),
  titel text not null default 'Meine Bewerbung',
  inhalt jsonb not null,
  erstellt timestamptz not null default now(),
  aktualisiert timestamptz not null default now()
);
create index if not exists dokumente_nutzer on public.dokumente (nutzer_id, aktualisiert desc);

-- ---------- Abos (Lemon Squeezy) ----------
create table if not exists public.abos (
  id uuid primary key default gen_random_uuid(),
  nutzer_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('monatlich', 'drei_monate')),
  status text not null check (status in ('aktiv', 'gekuendigt', 'abgelaufen', 'zahlung_offen')),
  ls_subscription_id text unique,
  ls_order_id text unique,
  ls_customer_id text,
  zugang_bis timestamptz,
  verlaengert_am timestamptz,
  erinnerung_gesendet_fuer timestamptz,
  rechnungs_url text,
  kunden_portal_url text,
  erstellt timestamptz not null default now(),
  aktualisiert timestamptz not null default now()
);
create index if not exists abos_nutzer on public.abos (nutzer_id);

-- Rechnungen (für die Übersicht im Konto)
create table if not exists public.rechnungen (
  id uuid primary key default gen_random_uuid(),
  nutzer_id uuid not null references auth.users(id) on delete cascade,
  ls_id text unique,
  beschreibung text not null,
  betrag_cent integer not null,
  waehrung text not null default 'EUR',
  url text,
  datum timestamptz not null default now()
);

-- Verarbeitete Webhooks (doppelte Zustellung abfangen)
create table if not exists public.webhook_ereignisse (
  id text primary key,
  quelle text not null,
  erhalten timestamptz not null default now()
);

-- ---------- KI-Nutzung (Kostenschutz) ----------
-- schluessel = Nutzer-ID oder gehashte IP (anonym)
create table if not exists public.ki_nutzung (
  schluessel text not null,
  tag date not null default (now() at time zone 'Europe/Berlin')::date,
  anzahl integer not null default 0,
  eingabe_tokens bigint not null default 0,
  ausgabe_tokens bigint not null default 0,
  primary key (schluessel, tag)
);

create or replace function public.ki_zaehlen(p_schluessel text, p_limit integer)
returns integer language plpgsql security definer set search_path = public as $$
declare neu integer;
begin
  insert into public.ki_nutzung (schluessel, anzahl) values (p_schluessel, 1)
  on conflict (schluessel, tag) do update set anzahl = ki_nutzung.anzahl + 1
  returning anzahl into neu;
  if neu > p_limit then
    update public.ki_nutzung set anzahl = anzahl - 1
      where schluessel = p_schluessel and tag = (now() at time zone 'Europe/Berlin')::date;
    return -1;
  end if;
  return neu;
end $$;

-- ---------- Uploads (alte Lebensläufe, Fotos für den Lebenslauf) ----------
create table if not exists public.uploads (
  id uuid primary key default gen_random_uuid(),
  nutzer_id uuid references auth.users(id) on delete cascade, -- null = ohne Login
  pfad text not null, -- Pfad im Bucket "uploads"
  erstellt timestamptz not null default now()
);

-- ---------- Bewerbungsfotos ----------
create table if not exists public.foto_auftraege (
  id uuid primary key default gen_random_uuid(),
  nutzer_id uuid references auth.users(id) on delete cascade,
  anon_schluessel text, -- für das kostenlose Probebild ohne Konto
  art text not null check (art in ('probe', 'set')),
  stil text not null,
  kleidung text not null,
  hintergrund text not null,
  status text not null default 'wartet' check (status in ('wartet', 'laeuft', 'fertig', 'fehler')),
  anbieter text not null,
  anbieter_job_ids jsonb not null default '[]',
  einwilligung_zeit timestamptz not null, -- ausdrückliche Einwilligung (Art. 9 / Art. 6 DSGVO)
  versuche integer not null default 0,
  kosten_cent integer not null default 0,
  fehler text,
  erstellt timestamptz not null default now(),
  fertig timestamptz
);

create table if not exists public.foto_selfies (
  id uuid primary key default gen_random_uuid(),
  auftrag_id uuid not null references public.foto_auftraege(id) on delete cascade,
  pfad text not null, -- Bucket "selfies"
  ok boolean not null,
  grund text,
  erstellt timestamptz not null default now()
);

create table if not exists public.foto_ergebnisse (
  id uuid primary key default gen_random_uuid(),
  auftrag_id uuid not null references public.foto_auftraege(id) on delete cascade,
  nutzer_id uuid references auth.users(id) on delete cascade,
  pfad_hoch text not null, -- Bucket "fotos", Hochformat 3:4
  pfad_quadrat text not null,
  aehnlichkeit real,
  wasserzeichen boolean not null default false,
  erstellt timestamptz not null default now()
);

-- Zusätzlich gekaufte Fotosets
create table if not exists public.foto_guthaben (
  nutzer_id uuid primary key references auth.users(id) on delete cascade,
  zusatz_sets integer not null default 0
);

-- ---------- Zeilen-Sicherheit ----------
alter table public.profile enable row level security;
alter table public.dokumente enable row level security;
alter table public.abos enable row level security;
alter table public.rechnungen enable row level security;
alter table public.webhook_ereignisse enable row level security;
alter table public.ki_nutzung enable row level security;
alter table public.uploads enable row level security;
alter table public.foto_auftraege enable row level security;
alter table public.foto_selfies enable row level security;
alter table public.foto_ergebnisse enable row level security;
alter table public.foto_guthaben enable row level security;

create policy "eigenes profil" on public.profile for select using (auth.uid() = id);
create policy "eigene dokumente" on public.dokumente for all using (auth.uid() = nutzer_id) with check (auth.uid() = nutzer_id);
create policy "eigene abos lesen" on public.abos for select using (auth.uid() = nutzer_id);
create policy "eigene rechnungen lesen" on public.rechnungen for select using (auth.uid() = nutzer_id);
create policy "eigene uploads lesen" on public.uploads for select using (auth.uid() = nutzer_id);
create policy "eigene fotoauftraege lesen" on public.foto_auftraege for select using (auth.uid() = nutzer_id);
create policy "eigene fotos lesen" on public.foto_ergebnisse for select using (auth.uid() = nutzer_id);
create policy "eigene fotos loeschen" on public.foto_ergebnisse for delete using (auth.uid() = nutzer_id);
create policy "eigenes guthaben lesen" on public.foto_guthaben for select using (auth.uid() = nutzer_id);
-- ki_nutzung, webhook_ereignisse, foto_selfies: nur über den Dienst-Zugang (Server).

-- ---------- Dateispeicher (privat) ----------
insert into storage.buckets (id, name, public) values
  ('uploads', 'uploads', false),
  ('selfies', 'selfies', false),
  ('fotos', 'fotos', false)
on conflict (id) do nothing;
-- Zugriff auf Dateien läuft ausschließlich über den Server mit signierten, kurzlebigen URLs.
