// A conversa tem que acompanhar a largura nova do painel. Se ela não andar
// junto e deixar vão (ou ficar por baixo do painel), é obrigada a ocupar o
// resto, seja o pai uma linha (flex) ou uma grade. O que fica parado na borda
// antiga (a linha e a coluna gêmea) mora em sobras-da-borda-antiga.js.

const ATRIBUTO_DA_CONVERSA = "data-wa-conversa";
const SOBRAS_DA_BORDA_ANTIGA = "[data-wa-puxador-do-whatsapp], [data-wa-gemeo-do-painel]";
const FOLGA_ENTRE_PAINEL_E_CONVERSA = 4;
const DISTANCIA_MINIMA_DO_COMECO_DO_PAINEL = 50;

let gradeAjustada = null;

function ajustarVizinhosDoPainel() {
  const painel = painelAtual();
  const temLarguraEscolhida = document.documentElement.classList.contains(CLASSE_LARGURA_ESCOLHIDA);
  if (!painel || !temLarguraEscolhida || painelEstaEscondido()) return;
  marcarSobrasDaBordaAntiga(painel);
  fazerAConversaOcuparOResto(painel);
}

function fazerAConversaOcuparOResto(painel) {
  const conversa = acharConversaAoLado(painel);
  const pai = painel.parentElement;
  if (!conversa || conversaJaOcupaOResto(conversa, painel, pai)) return;

  if (getComputedStyle(pai).display.includes("grid")) soltarAColunaDoPainelNaGrade(pai, painel, conversa);
  else conversa.setAttribute(ATRIBUTO_DA_CONVERSA, "");
}

// Ocupa o resto quando encosta no painel pela esquerda e no fim do pai pela direita
function conversaJaOcupaOResto(conversa, painel, pai) {
  const caixa = conversa.getBoundingClientRect();
  const vaoAEsquerda = caixa.left - painel.getBoundingClientRect().right;
  const vaoADireita = pai.getBoundingClientRect().right - caixa.right;
  return Math.abs(vaoAEsquerda) <= FOLGA_ENTRE_PAINEL_E_CONVERSA
    && Math.abs(vaoADireita) <= FOLGA_ENTRE_PAINEL_E_CONVERSA;
}

// O primeiro vizinho depois do painel que ocupa espaço, começa à direita do
// começo do painel (a coluna gêmea começa junto com ele) e não é sobra da borda antiga
function acharConversaAoLado(painel) {
  const inicioDoPainel = painel.getBoundingClientRect().left;
  let vizinho = painel.nextElementSibling;
  while (vizinho && !podeSerAConversa(vizinho, inicioDoPainel)) {
    vizinho = vizinho.nextElementSibling;
  }
  return vizinho;
}

function podeSerAConversa(elemento, inicioDoPainel) {
  const caixa = elemento.getBoundingClientRect();
  const ficaADireitaDoComeco = caixa.left > inicioDoPainel + DISTANCIA_MINIMA_DO_COMECO_DO_PAINEL;
  return caixa.width > 0 && ficaADireitaDoComeco && !elemento.matches(SOBRAS_DA_BORDA_ANTIGA);
}

// Na grade, a coluna do painel tem largura própria e o painel encolhe dentro
// dela. Troco a coluna dele por "auto" (segue o painel) e as seguintes pelo
// resto. A conversa fica presa na coluna dela: sem isso, com o painel
// escondido ela escorregaria pra coluna vazia do painel.
function soltarAColunaDoPainelNaGrade(pai, painel, conversa) {
  const estilo = getComputedStyle(pai);
  const larguras = estilo.gridTemplateColumns.split(" ").map(parseFloat);
  const espacoEntreColunas = parseFloat(estilo.columnGap) || 0;
  const colunaDoPainel = acharColunaQueComecaEm(pai, larguras, espacoEntreColunas, painel.getBoundingClientRect().left);
  if (colunaDoPainel < 0 || colunaDoPainel === larguras.length - 1) return;

  gradeAjustada = {
    pai: pai,
    colunasOriginais: pai.style.getPropertyValue("grid-template-columns"),
    conversa: conversa,
    colunaOriginalDaConversa: conversa.style.getPropertyValue("grid-column-start"),
  };
  pai.style.setProperty("grid-template-columns", montarColunasComPainelLivre(larguras, colunaDoPainel), "important");
  conversa.style.setProperty("grid-column-start", String(colunaDoPainel + 2), "important");
}

function montarColunasComPainelLivre(larguras, colunaDoPainel) {
  return larguras.map(function (largura, indice) {
    if (indice < colunaDoPainel) return largura + "px";
    if (indice === colunaDoPainel) return "auto";
    return "minmax(0, 1fr)";
  }).join(" ");
}

function acharColunaQueComecaEm(pai, larguras, espacoEntreColunas, inicioProcurado) {
  const estilo = getComputedStyle(pai);
  let inicio = pai.getBoundingClientRect().left
    + (parseFloat(estilo.borderLeftWidth) || 0)
    + (parseFloat(estilo.paddingLeft) || 0);
  for (let indice = 0; indice < larguras.length; indice++) {
    if (Math.abs(inicio - inicioProcurado) <= 2) return indice;
    inicio += larguras[indice] + espacoEntreColunas;
  }
  return -1;
}

// Dois cliques no puxador: tudo volta a ser como o WhatsApp desenhou.
function desfazerAjustesDosVizinhos() {
  if (gradeAjustada && gradeAjustada.pai.isConnected) {
    const { pai, colunasOriginais, conversa, colunaOriginalDaConversa } = gradeAjustada;
    devolverEstilo(pai, "grid-template-columns", colunasOriginais);
    devolverEstilo(conversa, "grid-column-start", colunaOriginalDaConversa);
  }
  gradeAjustada = null;
}

function devolverEstilo(elemento, propriedade, valorOriginal) {
  if (valorOriginal) elemento.style.setProperty(propriedade, valorOriginal);
  else elemento.style.removeProperty(propriedade);
}
