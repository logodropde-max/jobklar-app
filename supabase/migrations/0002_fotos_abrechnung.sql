-- Ergänzungen für Bewerbungsfotos: Abrechnungsart, Zielanzahl und schnellere Abfragen.
alter table public.foto_auftraege
  add column if not exists bezahlt_mit text check (bezahlt_mit in ('probe', 'abo', 'guthaben')),
  add column if not exists ziel_anzahl integer not null default 8;

create index if not exists foto_auftraege_nutzer on public.foto_auftraege (nutzer_id, erstellt desc);
create index if not exists foto_auftraege_anon on public.foto_auftraege (anon_schluessel);
create index if not exists foto_selfies_erstellt on public.foto_selfies (erstellt);
create index if not exists foto_ergebnisse_nutzer on public.foto_ergebnisse (nutzer_id, erstellt desc);
create index if not exists uploads_erstellt on public.uploads (erstellt) where nutzer_id is null;
create index if not exists abos_verlaengerung on public.abos (verlaengert_am) where status = 'aktiv';
