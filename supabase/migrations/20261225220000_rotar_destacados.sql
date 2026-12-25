-- Destacados al día: cuando un evento destacado pasa, sale de la lista. Si se repite otro día
-- (mismo nombre y lugar), la siguiente fecha publicada toma su puesto.
create or replace function public.rotar_destacados(p_hoy date default (now() at time zone 'America/Bogota')::date)
returns integer
language sql
volatile
security definer
set search_path to ''
as $$
  with vencidos as (
    select id, nombre, lugar_id, ciudad_id, destacado
    from public.eventos
    where destacado is not null and fecha < p_hoy
  ), siguientes as (
    select distinct on (v.nombre, v.lugar_id, v.ciudad_id) s.id, v.destacado
    from vencidos v
    join public.eventos s
      on s.nombre = v.nombre and s.ciudad_id = v.ciudad_id and s.lugar_id is not distinct from v.lugar_id
     and s.estado = 'publicado' and s.fecha >= p_hoy
    where not exists (
      select 1 from public.eventos y
      where y.nombre = v.nombre and y.ciudad_id = v.ciudad_id and y.lugar_id is not distinct from v.lugar_id
        and y.destacado is not null and y.fecha >= p_hoy
    )
    order by v.nombre, v.lugar_id, v.ciudad_id, s.fecha, s.hora, v.destacado
  ), cambios as (
    select id, null::smallint as destacado from vencidos
    union all
    select id, destacado from siguientes
  ), hechos as (
    update public.eventos e set destacado = c.destacado
    from cambios c where c.id = e.id
    returning 1
  )
  select count(*)::integer from hechos;
$$;
revoke execute on function public.rotar_destacados(date) from public, anon, authenticated;
