-- Datos para el correo al equipo cuando alguien cambia o quita su solicitud: lo mismo que ve
-- quien abre el enlace privado, pero con el número completo. Solo la llama el servidor del sitio
-- y exige la clave del enlace: sin ella no entrega nada.
create function public.aviso_solicitud(p_clave text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select public.mi_solicitud(p_clave) || jsonb_build_object('celular', i.celular)
  from public.interesados i
  where i.huella = encode(sha256(convert_to(p_clave, 'UTF8')), 'hex');
$$;

revoke execute on function public.aviso_solicitud(text) from public, authenticated;
grant execute on function public.aviso_solicitud(text) to anon;

-- Cambiar también el tipo de boleta. La versión sin tipo se conserva: la usa el sitio anterior mientras se publica este.
create function public.cambiar_solicitud(p_clave text, p_cantidad integer, p_precio integer, p_tipo text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_evento text := public.cambiar_solicitud(p_clave, p_cantidad, p_precio);
begin
  update public.interesados set tipo = nullif(trim(p_tipo), '')
    where huella = encode(sha256(convert_to(p_clave, 'UTF8')), 'hex');
  return v_evento;
end;
$$;

revoke execute on function public.cambiar_solicitud(text, integer, integer, text) from public, authenticated;
grant execute on function public.cambiar_solicitud(text, integer, integer, text) to anon;

-- Quitar una solicitud ya no la borra: queda inactiva, con su número, hasta 6 meses después del evento.
-- Su enlace privado deja de servir. Si la persona publica de nuevo en el mismo evento, se reactiva.
alter table public.interesados
  add column retirada_en timestamptz,
  add column motivo text check (motivo in ('logrado', 'desiste'));
comment on column public.interesados.retirada_en is 'Cuándo la quitó la persona. Vacío = activa';
comment on column public.interesados.motivo is 'logrado = ya la vendió o ya la consiguió; desiste = ya no quiere';

create or replace function public.retirar_solicitud(p_clave text, p_motivo text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_id bigint;
  v_modo public.modo_interes;
begin
  update public.interesados
    set publica = false, huella = null, retirada_en = now(), motivo = p_motivo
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

create or replace function public.publicar_solicitud(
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
    set publica = true, retirada_en = null, motivo = null, huella = encode(sha256(convert_to(v_clave, 'UTF8')), 'hex')
    from public.eventos e
    where e.id = i.evento_id and e.slug = p_evento and i.modo = p_modo::public.modo_interes and i.celular = p_celular;
  return jsonb_build_object('estado', 'ok', 'clave', v_clave);
end;
$$;

-- Los contadores del evento ya no suman las retiradas.
create or replace function public.vitrina(p_ciudad text default 'cali')
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'slug', e.slug, 'nombre', e.nombre,
    'fecha', to_char(e.fecha, 'YYYY-MM-DD'), 'hora', to_char(e.hora, 'HH24:MI'),
    'lugar', l.nombre, 'direccion', l.direccion, 'latitud', l.latitud, 'longitud', l.longitud, 'precio', e.precio, 'agotado', e.agotado,
    'categorias', to_jsonb(e.categorias), 'artistas', to_jsonb(e.artistas), 'descripcion', e.descripcion,
    'flyer', e.flyer, 'boleteria', e.boleteria, 'destacado', e.destacado, 'rueda', e.rueda,
    'es_ejemplo', e.es_ejemplo,
    'buscan', (select count(*) from public.interesados i where i.evento_id = e.id and i.modo = 'busco' and i.retirada_en is null),
    'venden', (select count(*) from public.interesados i where i.evento_id = e.id and i.modo = 'tengo' and i.retirada_en is null)
  ) order by e.fecha, e.hora, e.id), '[]'::jsonb)
  from public.eventos e
  join public.ciudades c on c.id = e.ciudad_id and c.slug = p_ciudad and c.activa
  left join public.lugares l on l.id = e.lugar_id
  where e.estado = 'publicado';
$$;

-- Lo que promete el aviso de datos: nada queda más de 6 meses después del evento.
create function public.borrar_vencidas()
returns integer language sql security definer set search_path = '' as $$
  with b as (
    delete from public.interesados i using public.eventos e
    where e.id = i.evento_id and e.fecha < ((now() at time zone 'America/Bogota')::date - interval '6 months')
    returning 1
  ) select count(*)::integer from b;
$$;
revoke execute on function public.borrar_vencidas() from public, anon, authenticated;
