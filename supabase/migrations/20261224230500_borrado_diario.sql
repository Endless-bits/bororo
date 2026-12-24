-- Todos los días a las 3 a. m. de Cali (8 a. m. UTC) se borran las solicitudes vencidas.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('borrar-solicitudes-vencidas', '0 8 * * *', 'select public.borrar_vencidas()');
