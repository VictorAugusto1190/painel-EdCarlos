create table if not exists public.lista_do_lider (
  data date primary key,
  lider text not null,
  assinatura text not null,
  conformes jsonb not null,
  nao_conformes jsonb not null,
  observacoes text not null default ''
);
