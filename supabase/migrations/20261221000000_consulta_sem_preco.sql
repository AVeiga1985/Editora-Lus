-- Code review da story 1.3 — decisão R14 (2026-12-18).
--
-- A intenção congelada do E01-REQ-38 diz que a consulta «nasce sem
-- `total_centavos`, sem `pix_codigo` e sem `pix_chave_i18n`». A fundação tinha
-- criado as três colunas em `app.consultas`, e a S3 só as deixava nulas: a
-- frase da intenção ficava por cumprir, e a base oferecia um lugar para um
-- preço que a consulta não tem — um orçamento é «a combinar», não um valor.
--
-- A escolha foi apagar as colunas, não emendar a frase: a espinha (AD-22) fixa
-- que a consulta não tem total nem Pix, e nenhum ecrã, RPC, vista ou teste as
-- lê. A vista `public.consultas` já não as expunha, por isso não muda.
--
-- Reversível numa linha: `alter table app.consultas add column …`.

alter table app.consultas drop column if exists total_centavos;
alter table app.consultas drop column if exists pix_codigo;
alter table app.consultas drop column if exists pix_chave_i18n;

comment on table app.consultas is
  'Consultas de orçamento (AD-22): sem preço, total ou Pix — valor e prazo são «a combinar» (E01-REQ-38).';
