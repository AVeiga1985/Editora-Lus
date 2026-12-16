-- E01-REQ-60 / DESIGN §`pix`: expõe `pix_banco` na porta `public.configuracao_pix()`
-- para o rodapé «favorecido · banco» do bloco Pix, sem editar migração já aplicada.
create or replace function public.configuracao_pix()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('pix_chave', c.pix_chave, 'pix_nome', c.pix_nome, 'pix_banco', c.pix_banco)
    from app.configuracao c
   where c.id;
$$;

revoke all on function public.configuracao_pix() from public, anon, authenticated;
grant execute on function public.configuracao_pix() to service_role;
