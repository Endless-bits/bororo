-- "Me interesa": al tocar el precio de una solicitud, la otra persona deja su WhatsApp.
-- El equipo le escribe a cada una y solo comparte los números si las dos aceptan.

-- Identifica la solicitud en el sitio sin revelar el número de fila ni a la persona.
alter table public.interesados add column publico uuid not null default gen_random_uuid() unique;
comment on column public.interesados.publico is 'Identificador que ve el sitio. No dice nada de la persona';

create table public.intereses (
  id bigint generated always as identity primary key,
  solicitud_id bigint not null references public.interesados (id) on delete cascade,
  celular text not null check (celular ~ '^3[0-9]{9}$'),
  precio integer not null,
  acepto_en timestamptz not null default now(),
  unique (solicitud_id, celular)
);
comment on table public.intereses is 'Quién tocó "Me interesa" en cada solicitud. Se borra junto con la solicitud, a más tardar 6 meses después del evento';
comment on column public.intereses.precio is 'Precio por boleta que tenía la solicitud en ese momento';
alter table public.intereses enable row level security;
revoke all on public.intereses from anon, authenticated;

-- La clave con la que el servidor del sitio puede recibir el número de quien publicó, para el correo
-- al equipo. Aquí solo va su huella; la clave vive en la variable CLAVE_AVISOS.
create table public.claves (nombre text primary key, huella text not null);
alter table public.claves enable row level security;
revoke all on public.claves from anon, authenticated;

create or replace function public.solicitudes(p_evento text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.publico, 'modo', s.modo, 'cantidad', s.cantidad, 'precio', s.precio,
    'tipo', case when length(regexp_replace(s.tipo, '\D', '', 'g')) < 5 and s.tipo !~* '(@|://|www\.|\.com|\.co\M|wa\.me)' then s.tipo end,
    'desde', to_char(date_trunc('hour', s.acepto_en) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  ) order by s.acepto_en desc), '[]'::jsonb)
  from (
    select i.publico, i.modo, i.cantidad, i.precio, i.tipo, i.acepto_en
    from public.interesados i
    join public.eventos e on e.id = i.evento_id
    where e.slug = p_evento and e.estado = 'publicado'
      and e.fecha >= (now() at time zone 'America/Bogota')::date
      and i.publica and i.precio is not null
    order by i.acepto_en desc
    limit 500
  ) s;
$$;

-- Devuelve estado (ok, fuera o limite). Con ok, "nueva" dice si hay que avisar al equipo y "aviso" trae
-- los datos del correo; el número de quien publicó solo va si la clave del servidor es correcta.
create function public.me_interesa(
  p_solicitud uuid, p_celular text, p_acepta boolean, p_origen text, p_clave text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_total integer;
  v_s public.interesados;
  v_e public.eventos;
  v_nueva boolean;
begin
  if p_acepta is not true then
    raise exception 'falta el consentimiento';
  end if;

  insert into public.envios as x (origen, hora, total)
  values (left(p_origen, 64), date_trunc('hour', now()), 1)
  on conflict (origen, hora) do update set total = x.total + 1
  returning total into v_total;
  if v_total > 60 then
    return jsonb_build_object('estado', 'limite');
  end if;

  select * into v_s from public.interesados where publico = p_solicitud and publica and precio is not null for share;
  select * into v_e from public.eventos
    where id = v_s.evento_id and estado = 'publicado' and fecha >= (now() at time zone 'America/Bogota')::date;
  if v_s.id is null or v_e.id is null then
    return jsonb_build_object('estado', 'fuera');
  end if;

  -- Repetir el envío no avisa otra vez, salvo que la solicitud haya cambiado de precio o se haya publicado de nuevo.
  insert into public.intereses as x (solicitud_id, celular, precio) values (v_s.id, p_celular, v_s.precio)
  on conflict (solicitud_id, celular) do update set precio = excluded.precio, acepto_en = now()
    where x.precio <> excluded.precio or x.acepto_en < v_s.acepto_en;
  v_nueva := found;

  return jsonb_build_object('estado', 'ok', 'nueva', v_nueva, 'aviso', jsonb_build_object(
    'solicitud', v_s.id, 'modo', v_s.modo, 'cantidad', v_s.cantidad, 'tipo', v_s.tipo, 'precio', v_s.precio,
    'evento', v_e.slug, 'nombre', v_e.nombre,
    'fecha', to_char(v_e.fecha, 'YYYY-MM-DD'), 'hora', to_char(v_e.hora, 'HH24:MI'),
    'publico', case when exists (
      select 1 from public.claves c where c.nombre = 'avisos' and c.huella = encode(sha256(convert_to(p_clave, 'UTF8')), 'hex')
    ) then v_s.celular end
  ));
end;
$$;

revoke execute on function public.me_interesa(uuid, text, boolean, text, text) from public, authenticated;
grant execute on function public.me_interesa(uuid, text, boolean, text, text) to anon;
