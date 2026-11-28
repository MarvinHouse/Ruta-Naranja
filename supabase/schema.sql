-- Ruta Naranja: esquema de la base de datos en Supabase (Postgres).
-- YA ESTÁ APLICADO en el proyecto de producción. Este archivo sirve como
-- referencia y para crear el proyecto desde cero en otra cuenta de Supabase
-- (SQL Editor -> pegar -> Run).

-- Puntos del mapa: zonas seguras de la comunidad ('safe') y reportes de peligro ('report').
create table if not exists places (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('safe','report')),
  lat double precision not null,
  lng double precision not null,
  name text check (char_length(name) <= 80),
  category text,
  hours text check (char_length(hours) <= 80),
  offers text[] default '{}',
  danger text,
  when_text text,
  description text check (char_length(description) <= 500),
  votes int not null default 0,      -- validaciones: "Fui y es segura" / "Yo también lo vi"
  flags int not null default 0,      -- marcas de falso: "Es falsa" / "No es cierto"
  verified boolean not null default false, -- solo el equipo lo cambia desde el panel
  created_at timestamptz not null default now()
);

-- Seguridad por fila (RLS): la clave pública solo puede leer e insertar.
alter table places enable row level security;
grant select, insert on public.places to anon, authenticated;

create policy "leer" on places for select using (true);

-- Nadie puede crear un punto ya verificado ni con votos inflados.
create policy "crear" on places for insert
  with check (verified = false and votes = 0 and flags = 0);

-- Votar y marcar como falso sin poder editar nada más del registro.
create or replace function vote(place_id uuid) returns void
language sql security definer set search_path = public as $$
  update places set votes = votes + 1 where id = place_id;
$$;

create or replace function flag(place_id uuid) returns void
language sql security definer set search_path = public as $$
  update places set flags = flags + 1 where id = place_id;
$$;

grant execute on function vote(uuid) to anon, authenticated;
grant execute on function flag(uuid) to anon, authenticated;

-- Actualizaciones en vivo para todas las usuarias.
alter publication supabase_realtime add table places;

-- Solicitudes de verificación de negocios (revisión manual del equipo).
-- PRIVADA: la app puede insertar, pero nadie puede leerla con la clave pública.
-- El equipo las revisa en Table Editor y, si aprueba, pone places.verified = true.
create table if not exists verification_requests (
  id uuid primary key default gen_random_uuid(),
  place_id uuid references places(id) on delete cascade,
  owner_name text not null check (char_length(owner_name) between 2 and 80),
  phone text not null check (char_length(phone) between 7 and 20),
  address text not null check (char_length(address) between 5 and 200),
  link text check (char_length(link) <= 300),
  accepted_code boolean not null,
  clerk_user_id text,
  email text,
  status text not null default 'pendiente' check (status in ('pendiente','aprobada','rechazada')),
  created_at timestamptz not null default now()
);
alter table verification_requests enable row level security;
grant insert on public.verification_requests to anon, authenticated;
create policy "solicitar" on verification_requests for insert
  with check (accepted_code = true and status = 'pendiente');
