-- Solicitudes a la vista: cada evento muestra cuántas boletas, tipo y precio, sin nombre ni número.
-- Quien publica recibe un enlace privado para cambiarla o quitarla. No necesita cuenta.
-- registrar_interes se conserva: la usa la versión anterior del sitio mientras se publica esta.

alter table public.interesados
  add column publica boolean not null default false,
  add column huella text unique;

comment on column public.interesados.publica is 'true = aceptó mostrar la solicitud. Con false el sitio la esconde, sin borrarla';
comment on column public.interesados.huella is 'Huella del enlace privado. El enlace completo solo lo tiene la persona';

create table public.retiros (
  evento_id bigint not null references public.eventos (id) on delete cascade,
  modo public.modo_interes not null,
  motivo text not null check (motivo in ('logrado', 'desiste')),
  dia date not null,
  total integer not null default 0,
  primary key (evento_id, modo, motivo, dia)
);
comment on table public.retiros is 'Cuántas solicitudes se quitaron y por qué, sin saber de quién. logrado = ya la vendió o ya la consiguió';
alter table public.retiros enable row level security;
revoke all on public.retiros from anon, authenticated;

-- 1. Lo que ve todo el mundo. La hora va redondeada y el tipo se esconde si trae un teléfono o un enlace.
create function public.solicitudes(p_evento text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'modo', s.modo, 'cantidad', s.cantidad, 'precio', s.precio,
    'tipo', case when length(regexp_replace(s.tipo, '\D', '', 'g')) < 5 and s.tipo !~* '(@|://|www\.|\.com|\.co\M|wa\.me)' then s.tipo end,
    'desde', to_char(date_trunc('hour', s.acepto_en) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  ) order by s.acepto_en desc), '[]'::jsonb)
  from (
    select i.modo, i.cantidad, i.precio, i.tipo, i.acepto_en
    from public.interesados i
    join public.eventos e on e.id = i.evento_id
    where e.slug = p_evento and e.estado = 'publicado'
      and e.fecha >= (now() at time zone 'America/Bogota')::date
      and i.publica and i.precio is not null
    order by i.acepto_en desc
    limit 500
  ) s;
$$;

-- 2. Publicar. Devuelve estado (ok, evento o limite) y, si salió bien, la clave del enlace privado.
-- Repetir el mismo número en el mismo evento reemplaza la solicitud y su enlace.
create function public.publicar_solicitud(
  p_evento text, p_modo text, p_celular text, p_cantidad integer,
  p_tipo text, p_precio integer, p_acepta boolean, p_origen text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_estado text;
  v_clave text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if p_precio is null or p_precio < 1000 then
    raise exception 'falta el precio';
  end if;
  v_estado := public.registrar_interes(p_evento, p_modo, p_celular, p_cantidad, p_tipo, p_precio, p_acepta, p_origen);
  if v_estado <> 'ok' then
    return jsonb_build_object('estado', v_estado);
  end if;
  update public.interesados i
    set publica = true, huella = encode(sha256(convert_to(v_clave, 'UTF8')), 'hex')
    from public.eventos e
    where e.id = i.evento_id and e.slug = p_evento and i.modo = p_modo::public.modo_interes and i.celular = p_celular;
  return jsonb_build_object('estado', 'ok', 'clave', v_clave);
end;
$$;

-- 3. Lo que ve quien abre su enlace privado. El número va casi todo tapado.
create function public.mi_solicitud(p_clave text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'modo', i.modo, 'cantidad', i.cantidad, 'tipo', i.tipo, 'precio', i.precio,
    'celular', left(i.celular, 3) || ' *** ' || right(i.celular, 4),
    'evento', e.slug, 'nombre', e.nombre, 'flyer', e.flyer,
    'fecha', to_char(e.fecha, 'YYYY-MM-DD'), 'hora', to_char(e.hora, 'HH24:MI')
  )
  from public.interesados i
  join public.eventos e on e.id = i.evento_id
  where i.huella = encode(sha256(convert_to(p_clave, 'UTF8')), 'hex');
$$;

-- 4. Cambiar cantidad y precio. Devuelve el evento, o vacío si el enlace ya no existe.
create function public.cambiar_solicitud(p_clave text, p_cantidad integer, p_precio integer)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_evento text;
begin
  if p_precio is null or p_precio < 1000 then
    raise exception 'falta el precio';
  end if;
  update public.interesados i
    set cantidad = p_cantidad, precio = p_precio
    from public.eventos e
    where e.id = i.evento_id and i.huella = encode(sha256(convert_to(p_clave, 'UTF8')), 'hex')
    returning e.slug into v_evento;
  return v_evento;
end;
$$;

-- 5. Quitar: borra la fila completa, con el número. Solo queda la cuenta del motivo.
create function public.retirar_solicitud(p_clave text, p_motivo text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_id bigint;
  v_modo public.modo_interes;
begin
  delete from public.interesados
    where huella = encode(sha256(convert_to(p_clave, 'UTF8')), 'hex')
    returning evento_id, modo into v_id, v_modo;
  if v_id is null then
    return null;
  end if;
  insert into public.retiros as r (evento_id, modo, motivo, dia, total)
  values (v_id, v_modo, p_motivo, (now() at time zone 'America/Bogota')::date, 1)
  on conflict (evento_id, modo, motivo, dia) do update set total = r.total + 1;
  return (select slug from public.eventos where id = v_id);
end;
$$;

revoke execute on function
  public.solicitudes(text),
  public.publicar_solicitud(text, text, text, integer, text, integer, boolean, text),
  public.mi_solicitud(text),
  public.cambiar_solicitud(text, integer, integer),
  public.retirar_solicitud(text, text)
from public, authenticated;
grant execute on function
  public.solicitudes(text),
  public.publicar_solicitud(text, text, text, integer, text, integer, boolean, text),
  public.mi_solicitud(text),
  public.cambiar_solicitud(text, integer, integer),
  public.retirar_solicitud(text, text)
to anon;
