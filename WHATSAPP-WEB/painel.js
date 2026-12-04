// O painel das pessoas: a coluna entre a barra de ícones e a conversa.
// É achado pela POSIÇÃO na tela, não pelas classes do WhatsApp, que mudam
// sem aviso. Quem é achado ganha o atributo data-wa-painel, e é só nele que
// o CSS mexe (esconder e largura). A barra de ícones nunca é tocada.

const ATRIBUTO_DO_PAINEL = "data-wa-painel";
const CLASSE_PAINEL_ESCONDIDO = "wa-list-hidden";
const ELEMENTOS_DA_EXTENSAO = "#wa-toggle-list-btn, #wa-puxador-largura";
const LARGURA_MAXIMA_DA_BARRA_DE_ICONES = 150;
const DISTANCIA_DA_BARRA_PRA_SONDAR = 40;

let painelMarcado = null;

function painelEstaEscondido() {
  return document.documentElement.classList.contains(CLASSE_PAINEL_ESCONDIDO);
}

function definirPainelEscondido(estaEscondido) {
  document.documentElement.classList.toggle(CLASSE_PAINEL_ESCONDIDO, estaEscondido);
}

function painelAtual() {
  return painelMarcado && painelMarcado.isConnected ? painelMarcado : null;
}

// Chamado de tempos em tempos: o WhatsApp troca a coluna quando se passa
// de Conversas pra Status, Canais etc., e a nova precisa ganhar a marca.
function atualizarPainel() {
  const estaEscondidoEMarcado = painelEstaEscondido() && painelAtual();
  if (estaEscondidoEMarcado) return;

  const medidas = medirBarraDeIcones();
  if (medidas === null) return;

  const painel = acharPainel(medidas);
  if (painel && painel !== painelMarcado) marcarPainel(painel);
}

function marcarPainel(painel) {
  if (painelMarcado) painelMarcado.removeAttribute(ATRIBUTO_DO_PAINEL);
  painel.setAttribute(ATRIBUTO_DO_PAINEL, "");
  painelMarcado = painel;
}

// Sobe a partir de um ponto da barra até o maior elemento ainda estreito:
// esse é a barra de ícones inteira, e a borda direita dele é onde o painel
// começa. O primeiro elemento largo acima dela é o WhatsApp inteiro, e a
// borda direita dele é onde a conversa termina.
function medirBarraDeIcones() {
  let elemento = elementoDoWhatsAppNoPonto(20, window.innerHeight / 2);
  let barra = null;
  while (elemento && elemento.getBoundingClientRect().width <= LARGURA_MAXIMA_DA_BARRA_DE_ICONES) {
    barra = elemento;
    elemento = elemento.parentElement;
  }
  if (!barra || !elemento) return null;
  return {
    bordaDaBarra: barra.getBoundingClientRect().right,
    bordaDireitaDoWhatsApp: elemento.getBoundingClientRect().right,
  };
}

function acharBordaDaBarraDeIcones() {
  const medidas = medirBarraDeIcones();
  return medidas ? medidas.bordaDaBarra : null;
}

function acharPainel(medidas) {
  const xLogoDepoisDaBarra = medidas.bordaDaBarra + DISTANCIA_DA_BARRA_PRA_SONDAR;
  let elemento = elementoDoWhatsAppNoPonto(xLogoDepoisDaBarra, window.innerHeight / 2);
  while (elemento && elemento.parentElement) {
    if (ehAColunaDoPainel(elemento, medidas)) return elemento;
    elemento = elemento.parentElement;
  }
  return null;
}

// A coluna do painel começa colada na barra, ocupa quase a altura toda e é
// o último elemento antes de um pai que vai até a borda direita do
// WhatsApp, ou seja, um pai que também abraça a conversa.
function ehAColunaDoPainel(elemento, medidas) {
  const caixa = elemento.getBoundingClientRect();
  const caixaDoPai = elemento.parentElement.getBoundingClientRect();
  const comecaNaBarra = Math.abs(caixa.left - medidas.bordaDaBarra) <= 2;
  const ocupaAAltura = caixa.height >= window.innerHeight * 0.8;
  const terminaAntesDaConversa = caixa.right < medidas.bordaDireitaDoWhatsApp - 100;
  const paiAbracaAConversa = caixaDoPai.right >= medidas.bordaDireitaDoWhatsApp - 2;
  return comecaNaBarra && ocupaAAltura && terminaAntesDaConversa && paiAbracaAConversa;
}

function elementoDoWhatsAppNoPonto(x, y) {
  const elementos = document.elementsFromPoint(x, y);
  return elementos.find(function (elemento) {
    return !elemento.closest(ELEMENTOS_DA_EXTENSAO);
  }) || null;
}
