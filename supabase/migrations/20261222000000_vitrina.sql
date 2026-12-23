-- Vitrina de eventos: tablas cerradas y tres funciones públicas.
-- El sitio solo puede llamar las funciones: nunca lee los números de WhatsApp.

create table public.ciudades (
  id bigint generated always as identity primary key,
  nombre text not null,
  slug text not null unique,
  activa boolean not null default false
);

create table public.lugares (
  id bigint generated always as identity primary key,
  nombre text not null,
  direccion text,
  ciudad_id bigint not null references public.ciudades (id)
);
create index lugares_ciudad on public.lugares (ciudad_id);

create type public.estado_evento as enum ('borrador', 'publicado', 'cancelado');
create type public.modo_interes as enum ('busco', 'tengo');

create table public.eventos (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre text not null,
  estado public.estado_evento not null default 'borrador',
  fecha date not null,
  hora time not null,
  ciudad_id bigint not null references public.ciudades (id),
  lugar_id bigint references public.lugares (id),
  precio integer check (precio > 0),
  categorias text[] not null default '{}'
    check (categorias <@ array['Conciertos', 'Fiestas', 'Salsa', 'Electrónica', 'Feria oficial']),
  artistas text[] not null default '{}',
  descripcion text not null default '',
  flyer text,
  boleteria text check (boleteria ~ '^https?://'),
  destacado smallint,
  rueda smallint,
  es_ejemplo boolean not null default false,
  creado timestamptz not null default now()
);
create index eventos_fecha on public.eventos (fecha) where estado = 'publicado';
create index eventos_ciudad on public.eventos (ciudad_id);
create index eventos_lugar on public.eventos (lugar_id);

comment on column public.eventos.slug is 'Parte final de la dirección, sin tildes ni espacios: fiesta-de-blanco-31-dic';
comment on column public.eventos.lugar_id is 'Vacío = "Lugar por confirmar"';
comment on column public.eventos.precio is 'Precio más bajo en pesos, sin puntos. Vacío si no se conoce';
comment on column public.eventos.flyer is 'Nombre del archivo en el bucket "flyers", por ejemplo blanco.jpg. Vacío = tarjeta tipográfica';
comment on column public.eventos.destacado is 'Orden en Destacados: 1, 2, 3… Vacío si no va';
comment on column public.eventos.rueda is 'Orden en la rueda del inicio. Vacío = se completa sola';
comment on column public.eventos.es_ejemplo is 'Evento inventado: no aparece cuando el sitio se publica de verdad';

create table public.interesados (
  id bigint generated always as identity primary key,
  evento_id bigint not null references public.eventos (id) on delete cascade,
  modo public.modo_interes not null,
  celular text not null check (celular ~ '^3[0-9]{9}$'),
  cantidad smallint not null check (cantidad between 1 and 10),
  tipo text check (char_length(tipo) <= 40),
  precio integer check (precio > 0),
  acepto_en timestamptz not null default now(),
  creado timestamptz not null default now(),
  unique (evento_id, modo, celular)
);

create table public.clics (
  evento_id bigint not null references public.eventos (id) on delete cascade,
  accion text not null check (accion in ('boleteria', 'compartir')),
  dia date not null,
  total integer not null default 0,
  primary key (evento_id, accion, dia)
);

create table public.envios (
  origen text not null,
  hora timestamptz not null,
  total integer not null default 0,
  primary key (origen, hora)
);
comment on table public.envios is 'Freno contra abuso: envíos por hora y por origen (huella, no la IP)';

-- Cerrado para todos: sin políticas, nadie entra desde fuera.
alter table public.ciudades enable row level security;
alter table public.lugares enable row level security;
alter table public.eventos enable row level security;
alter table public.interesados enable row level security;
alter table public.clics enable row level security;
alter table public.envios enable row level security;
revoke all on public.ciudades, public.lugares, public.eventos, public.interesados, public.clics, public.envios from anon, authenticated;

-- 1. Lo que muestra el sitio: eventos publicados y totales, sin datos personales.
create function public.vitrina(p_ciudad text default 'cali')
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'slug', e.slug, 'nombre', e.nombre,
    'fecha', to_char(e.fecha, 'YYYY-MM-DD'), 'hora', to_char(e.hora, 'HH24:MI'),
    'lugar', l.nombre, 'direccion', l.direccion, 'precio', e.precio,
    'categorias', to_jsonb(e.categorias), 'artistas', to_jsonb(e.artistas), 'descripcion', e.descripcion,
    'flyer', e.flyer, 'boleteria', e.boleteria, 'destacado', e.destacado, 'rueda', e.rueda,
    'es_ejemplo', e.es_ejemplo,
    'buscan', (select count(*) from public.interesados i where i.evento_id = e.id and i.modo = 'busco'),
    'venden', (select count(*) from public.interesados i where i.evento_id = e.id and i.modo = 'tengo')
  ) order by e.fecha, e.hora, e.id), '[]'::jsonb)
  from public.eventos e
  join public.ciudades c on c.id = e.ciudad_id and c.slug = p_ciudad and c.activa
  left join public.lugares l on l.id = e.lugar_id
  where e.estado = 'publicado';
$$;

-- 2. Guardar interés. Devuelve: ok, evento (no existe o ya pasó) o limite.
create function public.registrar_interes(
  p_evento text, p_modo text, p_celular text, p_cantidad integer,
  p_tipo text, p_precio integer, p_acepta boolean, p_origen text
) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_evento bigint;
  v_total integer;
begin
  if p_acepta is not true then
    raise exception 'falta el consentimiento';
  end if;

  select id into v_evento from public.eventos
  where slug = p_evento and estado = 'publicado'
    and fecha >= (now() at time zone 'America/Bogota')::date;
  if v_evento is null then
    return 'evento';
  end if;

  -- Tope amplio: en celular, muchas personas comparten la misma IP.
  insert into public.envios as x (origen, hora, total)
  values (left(p_origen, 64), date_trunc('hour', now()), 1)
  on conflict (origen, hora) do update set total = x.total + 1
  returning total into v_total;
  if v_total > 60 then
    return 'limite';
  end if;
  delete from public.envios where hora < now() - interval '1 day';

  insert into public.interesados (evento_id, modo, celular, cantidad, tipo, precio)
  values (v_evento, p_modo::public.modo_interes, p_celular, p_cantidad, nullif(trim(p_tipo), ''), p_precio)
  on conflict (evento_id, modo, celular) do update
    set cantidad = excluded.cantidad, tipo = excluded.tipo, precio = excluded.precio, acepto_en = now();
  return 'ok';
end;
$$;

-- 3. Contar un clic, sin saber de quién.
create function public.contar_clic(p_evento text, p_accion text)
returns void language sql security definer set search_path = '' as $$
  insert into public.clics as x (evento_id, accion, dia, total)
  select id, p_accion, (now() at time zone 'America/Bogota')::date, 1
  from public.eventos where slug = p_evento and estado = 'publicado'
  on conflict (evento_id, accion, dia) do update set total = x.total + 1;
$$;

revoke execute on function public.vitrina(text) from public;
revoke execute on function public.registrar_interes(text, text, text, integer, text, integer, boolean, text) from public;
revoke execute on function public.contar_clic(text, text) from public;
grant execute on function public.vitrina(text) to anon;
grant execute on function public.registrar_interes(text, text, text, integer, text, integer, boolean, text) to anon;
grant execute on function public.contar_clic(text, text) to anon;

-- Flyers: lectura pública por dirección directa; subir solo desde el panel.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('flyers', 'flyers', true, 5242880, array['image/jpeg', 'image/png']);

insert into public.ciudades (nombre, slug, activa)
values ('Cali', 'cali', true), ('Medellín', 'medellin', false), ('Bogotá', 'bogota', false);
