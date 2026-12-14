-- Worker zamanlayıcısı: her 5 dakikada /api/worker çağrılır (pg_cron + pg_net).
-- ÖNCE aşağıdaki iki değeri kendi değerlerinizle değiştirin, sonra SQL Editor'de çalıştırın.
--   <APP_URL>        → https://alanadiniz.com  (sonunda / olmadan)
--   <WORKER_SECRET>  → .env'deki WORKER_SECRET

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('yakinda-worker') where exists (select 1 from cron.job where jobname = 'yakinda-worker');

select cron.schedule(
  'yakinda-worker',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := '<APP_URL>/api/worker',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-worker-secret', '<WORKER_SECRET>'),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  );
  $$
);
