-- Marca de boletas agotadas: se cambia en la tabla eventos, sin tocar el código.

alter table public.eventos add column agotado boolean not null default false;

comment on column public.eventos.agotado is 'true = el sitio muestra "Agotado". El enlace a la boletería y "Busco / Tengo boleta" siguen visibles';

-- Igual a la anterior, más agotado. "or replace" conserva los permisos.
create or replace function public.vitrina(p_ciudad text default 'cali')
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'slug', e.slug, 'nombre', e.nombre,
    'fecha', to_char(e.fecha, 'YYYY-MM-DD'), 'hora', to_char(e.hora, 'HH24:MI'),
    'lugar', l.nombre, 'direccion', l.direccion, 'latitud', l.latitud, 'longitud', l.longitud, 'precio', e.precio, 'agotado', e.agotado,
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
