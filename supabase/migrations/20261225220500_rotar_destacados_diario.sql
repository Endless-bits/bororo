-- Todos los días a las 12:05 a. m. de Cali (5:05 a. m. UTC).
select cron.schedule('rotar-destacados', '5 5 * * *', 'select public.rotar_destacados()');
