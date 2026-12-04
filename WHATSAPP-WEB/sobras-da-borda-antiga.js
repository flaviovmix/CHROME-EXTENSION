// Quando o painel muda de largura, duas coisas do WhatsApp podem ficar
// paradas onde a borda dele ficava antes:
// 1. a linha: o puxador do próprio WhatsApp, fino e alto;
// 2. o gêmeo: outra coluna no mesmo lugar do painel. O WhatsApp empilha a
//    lista de conversas e a coluna dos painéis (Status, Canais...); só a da
//    frente é o painel marcado, e a de trás continua larga, com a borda à vista.
// A procura sabe o lugar exato da borda antiga e desce a página inteira,
// entrando só no que é alto. A linha é escondida e o gêmeo
// ganha a mesma largura do painel (o CSS cuida disso pelos atributos).

const ATRIBUTO_PUXADOR_DO_WHATSAPP = "data-wa-puxador-do-whatsapp";
const ATRIBUTO_GEMEO_DO_PAINEL = "data-wa-gemeo-do-painel";
const LARGURA_MAXIMA_DA_LINHA = 24;
const FOLGA_EM_VOLTA_DA_BORDA_ANTIGA = 12;
const FRACAO_DA_ALTURA_DA_TELA = 0.5;
const DISTANCIA_MINIMA_DA_BORDA_ANTIGA = 8;
const LIMITE_DE_ELEMENTOS_VISITADOS = 4000;
const INTERVALO_ENTRE_PROCURAS_MS = 1500;

let bordaNaturalDoPainel = null;
let precisaProcurarSobras = true;
let painelDaUltimaProcura = null;
let horaDaUltimaProcura = 0;

// A borda natural é onde o painel termina na largura do próprio WhatsApp.
// Pra medir, a largura escolhida sai por um instante (nada chega a ser desenhado).
// Só é chamada em momentos raros: primeiro painel achado, janela redimensionada
// e volta à largura normal. Medir a toda hora mexeria na rolagem da conversa.
function guardarBordaNaturalDoPainel() {
  const painel = painelAtual();
  if (!painel || painelEstaEscondido() || painelEstaAnimando()) return;
  const raiz = document.documentElement;
  const tinhaLarguraEscolhida = raiz.classList.contains(CLASSE_LARGURA_ESCOLHIDA);
  raiz.classList.remove(CLASSE_LARGURA_ESCOLHIDA);
  bordaNaturalDoPainel = painel.getBoundingClientRect().right;
  raiz.classList.toggle(CLASSE_LARGURA_ESCOLHIDA, tinhaLarguraEscolhida);
  precisaProcurarSobras = true;
}

function pedirProcuraDeSobras() {
  precisaProcurarSobras = true;
}

function marcarSobrasDaBordaAntiga(painel) {
  if (!estaNaHoraDeProcurarSobras(painel)) return;
  const caixaDoPainel = painel.getBoundingClientRect();
  const distanciaDaBordaAntiga = Math.abs(caixaDoPainel.right - bordaNaturalDoPainel);
  if (distanciaDaBordaAntiga <= DISTANCIA_MINIMA_DA_BORDA_ANTIGA) return;

  const busca = {
    painel: painel,
    bordaAntiga: bordaNaturalDoPainel,
    inicioDoPainel: caixaDoPainel.left,
    alturaMinima: window.innerHeight * FRACAO_DA_ALTURA_DA_TELA,
    visitasRestantes: LIMITE_DE_ELEMENTOS_VISITADOS,
  };
  procurarSobras(document.body, busca);
  precisaProcurarSobras = false;
  painelDaUltimaProcura = painel;
  horaDaUltimaProcura = Date.now();
}

function estaNaHoraDeProcurarSobras(painel) {
  if (bordaNaturalDoPainel === null) return false;
  const painelMudou = painel !== painelDaUltimaProcura;
  const passouOIntervalo = Date.now() - horaDaUltimaProcura >= INTERVALO_ENTRE_PROCURAS_MS;
  return precisaProcurarSobras || painelMudou || passouOIntervalo;
}

function procurarSobras(elemento, busca) {
  for (const filho of elemento.children) {
    if (busca.visitasRestantes-- <= 0) return;
    if (filho === busca.painel || filho.matches(ELEMENTOS_DA_EXTENSAO)) continue;

    const caixa = filho.getBoundingClientRect();
    const atributoDaSobra = classificarSobra(filho, caixa, busca);
    if (atributoDaSobra) filho.setAttribute(atributoDaSobra, "");
    else if (valeDescer(filho, caixa, busca)) procurarSobras(filho, busca);
  }
}

function classificarSobra(elemento, caixa, busca) {
  if (caixa.height < busca.alturaMinima) return null;
  if (ehLinhaNaBordaAntiga(elemento, caixa, busca)) return ATRIBUTO_PUXADOR_DO_WHATSAPP;
  if (ehGemeoDoPainel(caixa, busca)) return ATRIBUTO_GEMEO_DO_PAINEL;
  return null;
}

function ehLinhaNaBordaAntiga(elemento, caixa, busca) {
  const ehFina = caixa.width <= LARGURA_MAXIMA_DA_LINHA;
  const naoGuardaNadaLargo = elemento.scrollWidth <= LARGURA_MAXIMA_DA_LINHA;
  return ehFina && naoGuardaNadaLargo && passaPelaBordaAntiga(caixa, busca);
}

// Começa onde o painel começa e termina onde o painel terminava
function ehGemeoDoPainel(caixa, busca) {
  const comecaComOPainel = Math.abs(caixa.left - busca.inicioDoPainel) <= 2;
  const terminaNaBordaAntiga = Math.abs(caixa.right - busca.bordaAntiga) <= 2;
  return comecaComOPainel && terminaNaBordaAntiga;
}

function passaPelaBordaAntiga(caixa, busca) {
  return caixa.left <= busca.bordaAntiga + FOLGA_EM_VOLTA_DA_BORDA_ANTIGA
    && caixa.right >= busca.bordaAntiga - FOLGA_EM_VOLTA_DA_BORDA_ANTIGA;
}

// Desce em tudo que é alto, mesmo longe da borda antiga: a linha pode estar
// presa lá por posição e morar dentro da conversa, que já andou pro lado.
// Caixa sem tamanho também entra: o WhatsApp usa caixas vazias que só
// seguram filhos posicionados. O que é baixo (cada mensagem, cada linha da
// lista) fica de fora, e é isso que deixa a procura leve.
function valeDescer(elemento, caixa, busca) {
  if (elemento.childElementCount === 0) return false;
  const ehCaixaSemTamanho = caixa.width === 0 || caixa.height === 0;
  if (ehCaixaSemTamanho) return getComputedStyle(elemento).display !== "none";
  return caixa.height >= busca.alturaMinima;
}
