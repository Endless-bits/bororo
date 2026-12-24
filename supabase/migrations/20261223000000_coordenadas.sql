-- Mapa en la página del evento: cada lugar guarda su punto y la vitrina lo entrega.
-- Sin coordenadas el sitio funciona igual: muestra solo el enlace "Ver en el mapa".

alter table public.lugares
  add column latitud double precision check (latitud between -90 and 90),
  add column longitud double precision check (longitud between -180 and 180),
  add constraint lugares_punto_completo check ((latitud is null) = (longitud is null));

comment on column public.lugares.latitud is 'Primer número al copiar el punto en Google Maps: 3.42991. Vacío = sin mapa';
comment on column public.lugares.longitud is 'Segundo número, en Cali siempre negativo: -76.54112. Vacío = sin mapa';

-- Igual a la anterior, más latitud y longitud. "or replace" conserva los permisos.
create or replace function public.vitrina(p_ciudad text default 'cali')
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'slug', e.slug, 'nombre', e.nombre,
    'fecha', to_char(e.fecha, 'YYYY-MM-DD'), 'hora', to_char(e.hora, 'HH24:MI'),
    'lugar', l.nombre, 'direccion', l.direccion, 'latitud', l.latitud, 'longitud', l.longitud, 'precio', e.precio,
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
