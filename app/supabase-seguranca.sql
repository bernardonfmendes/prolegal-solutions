-- Prolegal Solutions: reforço de segurança (14 dez 2026).
-- Correr em Supabase → SQL Editor → New query → Run. Pode correr-se mais do que uma vez.
-- Não muda nada do que a app faz hoje: só fecha portas que não deviam estar abertas.

-- 1) Funções com poderes especiais (security definer) procuram tabelas só no esquema public,
--    nunca em tabelas temporárias de quem as chama.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as assinatura
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prosecdef
  loop
    execute format('alter function %s set search_path = public, pg_temp', f.assinatura);
  end loop;
end $$;

-- 2) Cores só no formato #RRGGBB: uma "cor" com código lá dentro não chega ao ecrã.
--    (NOT VALID: não verifica as que já existem, mas trava todas as novas e as alteradas.)
alter table public.categorias drop constraint if exists categorias_cor_ck;
alter table public.categorias add constraint categorias_cor_ck check (cor ~ '^#[0-9a-fA-F]{6}$') not valid;

-- 3) Honorários nunca negativos.
alter table public.reunioes drop constraint if exists reunioes_honorarios_ck;
alter table public.reunioes add constraint reunioes_honorarios_ck check (honorarios >= 0) not valid;

-- 4) Funções novas no esquema public deixam de ficar abertas à internet por omissão.
--    Quem precisar de uma, dá-lhe acesso de propósito (grant execute ... to authenticated).
alter default privileges in schema public revoke execute on functions from public, anon;
