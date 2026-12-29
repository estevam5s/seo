-- SEO Analyzer. O servidor entra com o papel seo_app, que só alcança as tabelas sa_*.
-- Pode rodar de novo sem perder dados.
begin;
do $$ begin if not exists (select 1 from pg_roles where rolname='seo_app') then create role seo_app nologin noinherit; end if; end $$;
grant seo_app to authenticator;
grant usage on schema public to seo_app;

create table if not exists sa_usuarios(
  id uuid primary key default gen_random_uuid(), nome text not null check (char_length(nome) between 2 and 80), email text not null unique, senha text not null,
  papel text not null default 'cliente' check (papel in ('cliente','admin')), empresa text,  ativo boolean not null default true,
  totp text, totp_em timestamptz, totp_passo bigint, aceite_em timestamptz, aceite_versao text, criado_em timestamptz not null default now(), visto_em timestamptz);
create table if not exists sa_sessoes(hash text primary key, usuario_id uuid not null references sa_usuarios on delete cascade, pendente boolean not null default false, aparelho text, ip text, criado_em timestamptz not null default now(), expira_em timestamptz not null);
create table if not exists sa_convites(hash text primary key, email text not null, nome text not null, papel text not null default 'cliente' check (papel in ('cliente','admin')), empresa text, criado_por uuid references sa_usuarios on delete set null, criado_em timestamptz not null default now(), expira_em timestamptz not null, usado_em timestamptz);
create table if not exists sa_limites(chave text primary key, conta int not null, ate timestamptz not null);
create table if not exists sa_pedidos(id uuid primary key default gen_random_uuid(), protocolo text not null unique, usuario_id uuid references sa_usuarios on delete set null, assunto text not null, nome text not null, email text not null, mensagem text not null check (char_length(mensagem) between 1 and 4000),
  situacao text not null default 'novo' check (situacao in ('novo','em_analise','aguardando','concluido')), aceite_versao text, criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now());
create table if not exists sa_respostas(id bigint generated always as identity primary key, pedido_id uuid not null references sa_pedidos on delete cascade, autor_id uuid references sa_usuarios on delete set null, equipe boolean not null default false, interna boolean not null default false, texto text not null check (char_length(texto) between 1 and 4000), criado_em timestamptz not null default now());
create table if not exists sa_projetos(id uuid primary key default gen_random_uuid(), usuario_id uuid not null references sa_usuarios on delete cascade, host text not null, url text not null, nome text not null, frequencia text not null default 'manual' check (frequencia in ('manual','semanal','mensal')), limite int not null default 30 check (limite between 1 and 80), meta smallint not null default 90 check (meta between 1 and 100), proxima_em timestamptz, criado_em timestamptz not null default now(), unique(usuario_id,host));
create table if not exists sa_analises(id uuid primary key default gen_random_uuid(), usuario_id uuid not null references sa_usuarios on delete cascade, projeto_id uuid not null references sa_projetos on delete cascade, url text not null, limite int not null, prof smallint not null default 4, automatica boolean not null default false,
  estado text not null default 'andando' check (estado in ('andando','pronta','falhou','cancelada')), etapa text not null default 'Na fila', pct smallint not null default 0, feitas int not null default 0, nota smallint, notas jsonb, resumo jsonb, erro text, parecer jsonb, paginas int not null default 0, segundos int, publica text unique, criado_em timestamptz not null default now(), fim_em timestamptz);
create table if not exists sa_paginas(id bigint generated always as identity primary key, analise_id uuid not null references sa_analises on delete cascade, ordem int not null, url text not null, status smallint not null, nota smallint not null, titulo text, dados jsonb not null, unique(analise_id,ordem));
create table if not exists sa_tarefas(id uuid primary key default gen_random_uuid(), usuario_id uuid not null references sa_usuarios on delete cascade, projeto_id uuid not null references sa_projetos on delete cascade, regra text not null, situacao text not null default 'aberta' check (situacao in ('aberta','fazendo','feita','ignorada')), paginas int not null default 0, exemplos jsonb not null default '[]', nota text, criado_em timestamptz not null default now(), feita_em timestamptz, visto_em timestamptz not null default now(), unique(projeto_id,regra));
create table if not exists sa_palavras(id uuid primary key default gen_random_uuid(), usuario_id uuid not null references sa_usuarios on delete cascade, projeto_id uuid not null references sa_projetos on delete cascade, termo text not null, url text, criado_em timestamptz not null default now(), unique(projeto_id,termo));
create table if not exists sa_avisos(id bigint generated always as identity primary key, usuario_id uuid not null references sa_usuarios on delete cascade, texto text not null, link text, lido boolean not null default false, criado_em timestamptz not null default now());
create table if not exists sa_artigos(id uuid primary key default gen_random_uuid(), slug text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'), titulo text not null, resumo text not null, tema text not null, texto text not null, publicado boolean not null default false, autor_id uuid references sa_usuarios on delete set null, criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now());
create table if not exists sa_registro(id bigint generated always as identity primary key, usuario_id uuid references sa_usuarios on delete set null, acao text not null, alvo text, criado_em timestamptz not null default now());
create table if not exists sa_bloqueios(host text primary key, motivo text, criado_em timestamptz not null default now());
create table if not exists sa_ajustes(chave text primary key, valor jsonb not null);
create table if not exists sa_verificacoes(dia date primary key, total int not null default 0);
insert into sa_ajustes(chave,valor) values('verificador','true'),('por_dia','20'),('max_paginas','60'),('ia','true') on conflict do nothing;

create index if not exists sa_i1 on sa_sessoes(usuario_id); create index if not exists sa_i2 on sa_analises(usuario_id,criado_em desc); create index if not exists sa_i3 on sa_analises(projeto_id,criado_em desc); create index if not exists sa_i4 on sa_paginas(analise_id,ordem);
create index if not exists sa_i5 on sa_tarefas(usuario_id,situacao); create index if not exists sa_i6 on sa_avisos(usuario_id,lido); create index if not exists sa_i7 on sa_respostas(pedido_id,id); create index if not exists sa_i8 on sa_pedidos(usuario_id); create index if not exists sa_i9 on sa_registro(id desc); create index if not exists sa_i10 on sa_analises(estado) where estado='andando';

create or replace function sa_limite(p_chave text, p_max int, p_seg int) returns boolean language plpgsql security invoker set search_path=public as $$
declare n int; begin
  delete from sa_limites where ate < now() - interval '1 day'; delete from sa_sessoes where expira_em < now();
  -- prazo prometido na política de privacidade
  delete from sa_pedidos where atualizado_em < now() - interval '2 years';
  insert into sa_limites as l(chave,conta,ate) values(p_chave,1,now()+make_interval(secs=>p_seg))
    on conflict(chave) do update set conta=case when l.ate<now() then 1 else l.conta+1 end, ate=case when l.ate<now() then excluded.ate else l.ate end returning conta into n;
  return n<=p_max; end $$;
create or replace function sa_sessao(p_hash text) returns json language plpgsql security invoker set search_path=public as $$
declare r json; u uuid; begin
  select s.usuario_id, json_build_object('id',c.id,'nome',c.nome,'email',c.email,'papel',c.papel,'empresa',c.empresa,'totp',c.totp_em is not null,'pendente',s.pendente,
    'avisos',(select count(*) from sa_avisos a where a.usuario_id=c.id and not a.lido)) into u,r
    from sa_sessoes s join sa_usuarios c on c.id=s.usuario_id where s.hash=p_hash and s.expira_em>now() and c.ativo;
  if u is not null then update sa_usuarios set visto_em=now() where id=u and (visto_em is null or visto_em<now()-interval '5 minutes'); end if;
  return r; end $$;
-- Cria a análise só se couber no dia e se não houver outra andando. Análise parada há dez minutos é dada como perdida.
create or replace function sa_inicia(p_eu uuid, p_projeto uuid, p_url text, p_limite int, p_prof int, p_auto boolean, p_dia int, p_vagas int) returns json language plpgsql security invoker set search_path=public as $$
declare i uuid; begin
  perform pg_advisory_xact_lock(hashtext('sa_inicia'));
  update sa_analises set estado='falhou', erro='A análise parou no meio. Tente de novo.', fim_em=now() where estado='andando' and criado_em < now()-interval '10 minutes';
  if exists(select 1 from sa_analises where usuario_id=p_eu and estado='andando') then return json_build_object('erro','Já há uma análise em andamento na sua conta. Espere ela terminar.'); end if;
  if (select count(*) from sa_analises where estado='andando') >= p_vagas then return json_build_object('erro','O sistema está ocupado com outras análises. Tente em um minuto.'); end if;
  if not p_auto and (select count(*) from sa_analises where usuario_id=p_eu and not automatica and criado_em >= date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo') >= p_dia then return json_build_object('erro','Você chegou ao limite de análises de hoje.'); end if;
  insert into sa_analises(usuario_id,projeto_id,url,limite,prof,automatica) values(p_eu,p_projeto,p_url,p_limite,p_prof,p_auto) returning id into i;
  -- guarda as quinze últimas de cada projeto; das antigas fica só a nota
  delete from sa_paginas where analise_id in (select id from sa_analises where projeto_id=p_projeto and estado='pronta' order by criado_em desc offset 15);
  return json_build_object('id',i); end $$;
create or replace function sa_conta_verificacao() returns void language sql security invoker set search_path=public as $$ insert into sa_verificacoes values((now() at time zone 'America/Sao_Paulo')::date,1) on conflict(dia) do update set total=sa_verificacoes.total+1 $$;
create or replace function sa_numeros() returns json language sql stable security invoker set search_path=public as $$
  select json_build_object('usuarios',(select count(*) from sa_usuarios where ativo),'projetos',(select count(*) from sa_projetos),'analises',(select count(*) from sa_analises where estado='pronta'),'falhas',(select count(*) from sa_analises where estado='falhou'),'andando',(select count(*) from sa_analises where estado='andando'),'paginas',(select coalesce(sum(paginas),0) from sa_analises),
    'media',(select round(avg(nota)) from sa_analises where estado='pronta'),'segundos',(select round(avg(segundos)) from sa_analises where estado='pronta'),'pedidos',(select count(*) from sa_pedidos where situacao in ('novo','em_analise')),'verificacoes',(select coalesce(sum(total),0) from sa_verificacoes),
    'bytes',(select coalesce(sum(pg_total_relation_size(quote_ident(tablename)::regclass)),0) from pg_tables where schemaname='public' and tablename like 'sa\_%'),
    'dias',(select coalesce(json_agg(json_build_object('d',d::date,'a',(select count(*) from sa_analises x where (x.criado_em at time zone 'America/Sao_Paulo')::date=d::date),'v',(select coalesce(sum(total),0) from sa_verificacoes v where v.dia=d::date)) order by d),'[]') from generate_series((now() at time zone 'America/Sao_Paulo')::date-89,(now() at time zone 'America/Sao_Paulo')::date,'1 day') d)) $$;
-- Aceita cada código do autenticador uma única vez.
create or replace function sa_passo(p_id uuid, p_passo bigint) returns boolean language sql security invoker set search_path=public as $$
  with m as (update sa_usuarios set totp_passo=p_passo where id=p_id and coalesce(totp_passo,0)<p_passo returning 1) select exists(select 1 from m) $$;
-- Um convite vale uma vez só, mesmo com dois cliques ao mesmo tempo.
create or replace function sa_usar_convite(p_hash text, p_senha text, p_versao text) returns uuid language plpgsql security invoker set search_path=public as $$
declare c sa_convites; u uuid; begin
  update sa_convites set usado_em=now() where hash=p_hash and usado_em is null and expira_em>now() returning * into c;
  if c.hash is null then return null; end if;
  insert into sa_usuarios(nome,email,senha,papel,empresa,aceite_em,aceite_versao) values(c.nome,c.email,p_senha,c.papel,c.empresa,now(),p_versao)
    on conflict(email) do update set senha=excluded.senha, ativo=true, aceite_em=now(), aceite_versao=excluded.aceite_versao, totp=null, totp_em=null returning id into u;
  delete from sa_sessoes where usuario_id=u; update sa_pedidos set usuario_id=u where usuario_id is null and email=c.email; return u; end $$;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname='public' and tablename like 'sa\_%' loop
    execute format('alter table public.%I enable row level security',t); execute format('revoke all on public.%I from anon, authenticated',t);
    execute format('grant select,insert,update,delete on public.%I to seo_app',t); execute format('drop policy if exists do_seo on public.%I',t);
    execute format('create policy do_seo on public.%I for all to seo_app using (true) with check (true)',t); end loop;
  for t in select sequencename from pg_sequences where schemaname='public' and sequencename like 'sa\_%' loop execute format('grant usage on sequence public.%I to seo_app',t); execute format('revoke all on sequence public.%I from anon, authenticated',t); end loop;
  for t in select oid::regprocedure::text from pg_proc where pronamespace='public'::regnamespace and proname like 'sa\_%' loop execute format('revoke all on function %s from public, anon, authenticated',t); execute format('grant execute on function %s to seo_app',t); end loop;
end $$;
commit;
notify pgrst, 'reload schema';
