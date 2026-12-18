import BotaoDeCopia from "@/components/pedido/botao-de-copia";
import { QrDoPixSvg } from "@/components/pedido/qr-do-pix";
import { podeAvisarPagamento, resumoDaComposicao, type FichaDoPedido } from "@/lib/dominio/pedido";
import type { QrDoPix } from "@/lib/pix/qr";
import { chaveDoServico, dataDaEditora, preencher, reais, type Locale } from "@/lib/i18n";

/**
 * A composição congelada e o bloco Pix (REQ-17, EXPERIENCE §`pedido-new`).
 *
 * Tudo o que aqui aparece vem da ficha que a base devolveu: o valor do Pix é o
 * `valor_total_centavos` gravado, e o código é o `pix_codigo` escrito uma única
 * vez na criação (decisão 1). Nada é recalculado a partir do ecrã, e nenhum
 * número depende do que foi simulado.
 *
 * A ficha é a mesma em `/entrar` (abaixo do pedido criado) e em `/pedido/{id}`;
 * o que muda é o que vem por cima, e é o chamador que o decide.
 */
type Textos = Record<string, string>;

/** As linhas do que se comprou, sem affordance de edição. */
export function ComposicaoCongelada({
  ficha,
  locale,
  textos,
}: {
  ficha: FichaDoPedido;
  locale: Locale;
  textos: Textos;
}) {
  const t = (chave: string) => textos[chave] ?? chave;
  const quantidade = ficha.itens.length;
  const resumo = resumoDaComposicao(ficha);

  const linhaDoQueEntra =
    resumo === "livro"
      ? t("pedido.ficha.uma_linha")
      : resumo === "servicos" || resumo === "vazio"
        ? t("pedido.ficha.uma_linha.sem_livro")
        : `${t("pedido.ficha.uma_linha")} + ${preencher(t("pedido.ficha.uma_linha.servicos"), { n: quantidade })}`;

  return (
    <div className="m-ficha" data-ficha>
      <div className="m-ficha__linha">
        <span className="m-label">{t("pedido.ficha.criacao")}</span>
        <span className="m-ficha__valor">
          {ficha.inclui_criacao
            ? ficha.valor_base_centavos !== null
              ? reais(ficha.valor_base_centavos)
              : t("pedido.ficha.criacao")
            : t("pedido.ficha.sem_criacao")}
        </span>
      </div>
      <p className="m-field__hint">
        {ficha.inclui_criacao ? t("pedido.ficha.criacao.nota") : t("pedido.ficha.sem_criacao.nota")}
      </p>

      {quantidade > 0 ? (
        <>
          <div className="m-ficha__linha mt-3">
            <span className="m-label">{t("pedido.ficha.servicos")}</span>
            <span className="m-ficha__valor">
              {preencher(t("pedido.ficha.uma_linha.servicos"), { n: quantidade })}
            </span>
          </div>
          <ul className="flex flex-col">
            {ficha.itens.map((item) => (
              <li key={item.servico_id} className="m-ficha__linha">
                <span>{chaveDoServico(locale, item.nome_chave)}</span>
                <span className="m-ficha__valor">{reais(item.valor_centavos)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <div className="m-ficha__linha m-ficha__total mt-3 border-t border-ink pt-3">
        <span className="m-label">{t("pedido.ficha.total")}</span>
        <span className="m-ficha__valor" data-total-gravado>
          {reais(ficha.valor_total_centavos)}
        </span>
      </div>

      <p className="m-field__hint" data-resumo={resumo}>
        {linhaDoQueEntra}
      </p>
    </div>
  );
}

/**
 * O Pix do pedido. Só existe enquanto o pedido **aguarda** pagamento
 * (`pendente`): depois do aviso é a equipe que confere, e um pedido cancelado
 * ou pago não tem o que pagar. Mostrar um código a quem já pagou seria pedir
 * dinheiro duas vezes.
 *
 * Os três caminhos do DESIGN (§`pix`) ficam lado a lado, sem margem para
 * duvidar de que são o mesmo pagamento (E01-REQ-59): o **QR** desenhado do
 * `pix_codigo` gravado (E01-REQ-59/60), a **chave** em `mono-display`
 * (E01-REQ-61) e o **copia e cola** em mono pequeno, num bloco com
 * deslocamento próprio — a string tem mais de 100 caracteres e não pode
 * empurrar a coluna. Cada um tem o seu botão e o seu aviso de 2,8 s, porque
 * cada um copia uma coisa diferente.
 *
 * Quando o código não está gravado, as páginas refazem a montagem na leitura;
 * só chega aqui a nota quando nem assim há código — e, nesse caso, é a chave
 * Pix que serve para pagar.
 */
export function BlocoPix({
  ficha,
  textos,
  chavePix,
  favorecido,
  banco,
  qr,
}: {
  ficha: FichaDoPedido;
  textos: Textos;
  /** A chave Pix gravada em `app.configuracao`, já lida no servidor. */
  chavePix: string | null;
  favorecido: string | null;
  /** O banco que recebe, para o rodapé (DESIGN §`pix`: favorecido e banco). */
  banco?: string | null;
  /** O QR do BR Code gravado, em dados — ou `null` quando não há código. */
  qr?: QrDoPix | null;
}) {
  const t = (chave: string) => textos[chave] ?? chave;
  if (!podeAvisarPagamento(ficha)) return null;

  const idDoCodigo = `pix-${ficha.id}`;
  const idDaChave = `chave-pix-${ficha.id}`;

  const numeroFormatado =
    ficha.numero != null ? preencher(t("pedido.ficha.numero"), { numero: ficha.numero }) : "";
  const nomeDoQr = preencher(t("pedido.pix.qr.rotulo"), { numero: numeroFormatado }).replace(
    /\s+\./g,
    ".",
  );
  // A legenda diz o que o QR faz; quando o desenho falhou, fica só o alerta.
  const legendaDoQr = qr ? t("pedido.pix.escaneie") : t("pedido.pix.qr.indisponivel");
  const rodape = [
    favorecido ? `${t("pedido.pix.favorecido")}: ${favorecido}` : null,
    banco ? `${t("pedido.pix.banco")}: ${banco}` : null,
  ].filter((linha): linha is string => linha !== null);

  return (
    <section className="m-pix" aria-labelledby={`${idDoCodigo}-titulo`} data-pix>
      <header className="m-pix__cabecalho">
        <p className="m-label" id={`${idDoCodigo}-titulo`}>
          {t("pedido.pix.titulo")}
        </p>
        <p className="m-label">{t("pedido.pix.valor")}</p>
        <p className="m-pix__valor" data-pix-valor>
          {reais(ficha.valor_total_centavos)}
        </p>
        <p className="m-field__hint">{t("pedido.pix.gravado")}</p>
      </header>

      <div className="m-pix__vias">
        {qr ? (
          <figure className="m-pix__qr" data-pix-qr>
            <QrDoPixSvg qr={qr} nome={nomeDoQr} descritoPor={`${idDoCodigo}-qr-legenda`} />
            <figcaption className="m-pix__legenda" id={`${idDoCodigo}-qr-legenda`}>
              {legendaDoQr}
            </figcaption>
          </figure>
        ) : (
          <p className="m-alert" data-pix-qr-ausente>
            {legendaDoQr}
          </p>
        )}

        <div className="m-pix__copias">
          {chavePix ? (
            <div className="m-copy" data-alvo="chave">
              <div className="m-copy__alvo">
                <p className="m-label">{t("pedido.pix.chave")}</p>
                <p className="m-pix__chave" id={idDaChave} data-pix-chave lang="pt-BR">
                  {chavePix}
                </p>
              </div>
              <BotaoDeCopia
                alvoId={idDaChave}
                rotulo={t("pedido.pix.copiar.chave")}
                ariaLabel={t("pedido.pix.a11y.copiar.chave")}
                rotuloCopiado={t("pedido.pix.copiado.chave")}
                rotuloFalhou={t("pedido.pix.copiar.falhou")}
                texto={chavePix}
              />
            </div>
          ) : (
            // A configuração do Pix não chegou à base (a semente não correu):
            // dizer isso é melhor do que um bloco a que falta a chave.
            <p className="m-alert" data-pix-ausente>
              {t("pedido.pix.sem_chave")}
            </p>
          )}

          {ficha.pix_codigo ? (
            <div className="m-copy" data-alvo="codigo">
              <div className="m-copy__alvo">
                <p className="m-label">{t("pedido.pix.copia")}</p>
                <pre className="m-pix__codigo" id={idDoCodigo} data-pix-codigo tabIndex={-1}>
                  {ficha.pix_codigo}
                </pre>
              </div>
              <BotaoDeCopia
                alvoId={idDoCodigo}
                rotulo={t("pedido.pix.copiar.codigo")}
                ariaLabel={t("pedido.pix.a11y.copiar.codigo")}
                rotuloCopiado={t("pedido.pix.copiado.codigo")}
                rotuloFalhou={t("pedido.pix.copiar.falhou")}
                texto={ficha.pix_codigo}
              />
            </div>
          ) : (
            // Se a montagem do BR Code falhou na criação (decisão 1), as
            // páginas refazem-na na leitura; a nota que resta aqui é para
            // quando nem assim há código — a chave Pix acima ainda serve.
            <p className="m-field__hint" data-pix-sem-codigo>
              {t("pedido.pix.nota")}
            </p>
          )}
        </div>
      </div>

      {rodape.length > 0 ? (
        <footer className="m-pix__rodape" data-pix-rodape>
          {rodape.map((linha) => (
            <span key={linha}>{linha}</span>
          ))}
        </footer>
      ) : null}

      {/* R3 (code review 2026-12-18): a linha «gravado em …» — total e data —
          foi apagada pela 1.5 e o `data-gravado-em` passou a apontar para a
          legenda do QR. O contrato (e o E2E que o provava) dizia que o total
          aparece no bloco Pix; esta linha é esse lugar. */}
      <p className="m-composicao" data-gravado-em>
        {preencher(t("pedido.ficha.gravado_em"), {
          total: reais(ficha.valor_total_centavos),
          data: dataDaEditora(ficha.criado_em),
        })}
      </p>
    </section>
  );
}
