-- SOLO para la base de prueba (bororo-dev). Nunca en la base del sitio principal.
-- Personas INVENTADAS que buscan y venden en los eventos de ejemplo. Va después de ejemplo.sql.
-- Los números empiezan por 399, que no corresponde a ningún operador: no son de nadie.
-- Se puede repetir para volver a empezar: borra todas las solicitudes y las crea de nuevo.
do $$ begin
  if exists (select 1 from public.eventos where not es_ejemplo) then
    raise exception 'Esta base tiene eventos reales: no es la de prueba';
  end if;
end $$;

truncate public.interesados, public.intereses, public.envios, public.clics;
update public.eventos set agotado = (slug = 'blanco');

insert into public.interesados (evento_id, modo, celular, cantidad, tipo, precio, publica, acepto_en)
select e.id, v.modo::public.modo_interes,
  '399' || lpad((row_number() over (order by e.id, v.modo, i))::text, 7, '0'),
  (array[2, 1, 1, 4, 2, 3, 1])[i % 7 + 1],
  (array['General', null, 'VIP', 'Palco', 'General', null])[i % 6 + 1],
  -- Quien vende pide cerca del precio del evento o más; quien busca ofrece un poco menos.
  (round(coalesce(e.precio, 80000) * (case v.modo when 'tengo' then 0.9 + (i * 7 % 23) * 0.09 else 0.6 + (i * 5 % 17) * 0.07 end) / 5000) * 5000)::integer,
  true, now() - (i * 37 % 60) * interval '1 hour'
from (values
  ('salsa', 'busco', 34), ('salsa', 'tengo', 12),
  ('super', 'busco', 128), ('super', 'tengo', 41),
  ('techno', 'busco', 57), ('techno', 'tengo', 9),
  ('tributo', 'tengo', 6),
  ('remate', 'busco', 45),
  ('blanco', 'busco', 83), ('blanco', 'tengo', 22),
  ('sinflyer', 'busco', 5), ('sinflyer', 'tengo', 1)
) as v(slug, modo, total)
join public.eventos e on e.slug = v.slug
cross join lateral generate_series(0, v.total - 1) as i;
