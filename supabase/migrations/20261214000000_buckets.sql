-- Buckets privados do Storage (AD-8, AD-9, INV-16).
-- `entregas` guarda blueprint e livro publicados pelo admin;
-- `comprovantes` existe para quando o cliente puder anexar o comprovativo de
-- pagamento (decisão adiada; hoje o aviso é um clique). Idempotente.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('entregas', 'entregas', false, 52428800, array[
    'application/pdf',
    'application/epub+zip',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]),
  ('comprovantes', 'comprovantes', false, 10485760, array[
    'image/jpeg',
    'image/png',
    'application/pdf'
  ])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Access policy: o vizinho de public/ API. Aqui o bucket é privado e a RLS de
-- storage.objects não dá acesso a anon nem a authenticated: a leitura passa
-- sempre pelo servidor (URL assinada, AD-10, que usa a service role).
-- Todas as escritas são migrações ou a service role; não se define policy
-- permissiva nenhuma, porque a ausência de policy é a recusa.
