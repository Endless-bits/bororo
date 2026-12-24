-- Eventos INVENTADOS del prototipo, marcados como ejemplo.
-- Se ocultan solos al publicar de verdad. Para borrarlos: delete from public.eventos where es_ejemplo;
-- Coordenadas de los lugares según OpenStreetMap. Necesita todas las migraciones.
insert into public.lugares (nombre, latitud, longitud, ciudad_id)
select v.nombre, v.latitud, v.longitud, (select id from public.ciudades where slug = 'cali')
from (values
  ('Teatro al Aire Libre Los Cristales', 3.44476, -76.54652),
  ('Arena Cañaveralejo', 3.41061, -76.54834),
  ('Estadio Pascual Guerrero', 3.42991, -76.54112),
  ('Teatro Municipal', 3.44918, -76.53582),
  ('Centro de Eventos Valle del Pacífico', 3.52838, -76.49758),
  ('Teatro Jorge Isaacs', 3.45319, -76.53219)
) as v(nombre, latitud, longitud);

insert into public.eventos
  (slug, nombre, estado, fecha, hora, ciudad_id, lugar_id, precio, categorias, artistas, descripcion, flyer, boleteria, destacado, rueda, es_ejemplo)
select v.slug, v.nombre, 'publicado', v.fecha::date, v.hora::time, (select id from public.ciudades where slug = 'cali'),
  (select id from public.lugares where nombre = v.lugar), v.precio, v.categorias, v.artistas, v.descripcion, v.flyer,
  'https://example.com/boleteria', v.destacado, v.rueda, true
from (values
  ('previa', 'Previa de Feria', '2026-12-19', '20:00', 'Teatro al Aire Libre Los Cristales', 40000, array['Conciertos','Fiestas'], array['Los del Bulevar','DJ Guadual'], 'El calentamiento antes de la Feria, al aire libre y con la ciudad de fondo.', '/flyers/previa.jpg', null::int, null::int),
  ('salsa', 'Noche de salsa: orquestas en vivo', '2026-12-25', '20:00', 'Arena Cañaveralejo', 95000, array['Salsa','Conciertos','Feria oficial'], array['Orquesta La Quinta','Los del Bulevar','Son de la Sexta'], 'Tres orquestas, una pista grande y salsa de principio a fin. Ven con zapatos de bailar.', '/flyers/salsa.jpg', 2, 3),
  ('super', 'Superconcierto de la Feria', '2026-12-26', '18:00', 'Estadio Pascual Guerrero', 180000, array['Conciertos','Feria oficial'], array['Orquesta La Quinta','Son de la Sexta','DJ Guadual'], 'La noche grande de la Feria: varias tarimas, artistas invitados y el estadio lleno.', '/flyers/super.jpg', 1, 1),
  ('techno', 'Techno bajo las estrellas', '2026-12-27', '22:00', null, 70000, array['Electrónica','Fiestas'], array['Marea Fría','Nube Roja (live)'], 'Techno al aire libre hasta que amanezca. El lugar se anuncia unos días antes.', '/flyers/techno.jpg', 4, 2),
  ('tributo', 'Tributo a la salsa clásica', '2026-12-28', '19:30', 'Teatro Municipal', 60000, array['Salsa','Conciertos','Feria oficial'], array['Son de la Sexta','Cuarteto de cuerdas invitado'], 'Los clásicos de siempre con piano, cuerdas y metales, para oír sentado o de pie.', '/flyers/tributo.jpg', null, 5),
  ('remate', 'Remate de Feria', '2026-12-30', '16:00', null, null, array['Fiestas','Feria oficial'], array['DJ Guadual','Artistas por confirmar'], 'La última de la Feria, de tarde a noche. Pronto confirmamos lugar y boletería.', '/flyers/remate.jpg', null, 6),
  ('blanco', 'Fiesta de blanco, fin de año', '2026-12-31', '21:00', 'Centro de Eventos Valle del Pacífico', 250000, array['Fiestas'], array['Orquesta La Quinta','Marea Fría'], 'Recibe el año de blanco, con orquesta, DJ y brindis a la medianoche.', '/flyers/blanco.jpg', 3, 4),
  ('sinflyer', 'Evento sin flyer', '2027-01-08', '21:00', null, 45000, array['Fiestas'], array['Artistas por confirmar'], 'Así se ve un evento cuando el organizador todavía no publica su flyer.', null, null, null),
  ('enero', 'Concierto de enero', '2027-01-16', '20:00', 'Teatro Jorge Isaacs', 120000, array['Conciertos'], array['Nube Roja','Invitados por confirmar'], 'El primer concierto grande del año, en el centro de Cali.', '/flyers/enero.jpg', null, 7)
) as v(slug, nombre, fecha, hora, lugar, precio, categorias, artistas, descripcion, flyer, destacado, rueda);
