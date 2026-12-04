// O painel desliza ao esconder e ao mostrar: a largura vai da atual até zero
// (e de zero até a de antes). Quem anima é o CSS, pela transição; aqui só
// se marca o começo e o fim. A duração mora num lugar só e vai pro CSS.

const CLASSE_PAINEL_ANIMANDO = "wa-painel-animando";
const VARIAVEL_DA_LARGURA_ANIMADA = "--wa-largura-animada";
const VARIAVEL_DA_DURACAO = "--wa-duracao-da-animacao";
const DURACAO_DA_ANIMACAO_MS = 260;

let larguraAntesDeEsconder = null;
let fimDaAnimacaoEmEspera = null;
let estaDeslizandoPraFechar = false;

function painelEstaAnimando() {
  return document.documentElement.classList.contains(CLASSE_PAINEL_ANIMANDO);
}

// Vale desde o clique de esconder: durante o deslize o painel ainda aparece,
// mas quem clicar num ícone da barra já conta com ele fechado.
function painelEstaFechadoOuFechando() {
  return painelEstaEscondido() || estaDeslizandoPraFechar;
}

function esconderPainelComAnimacao() {
  const painel = painelAtual();
  if (!painel) {
    definirPainelEscondido(true);
    return;
  }
  larguraAntesDeEsconder = painel.getBoundingClientRect().width;
  estaDeslizandoPraFechar = true;
  animarLarguraDoPainel(painel, larguraAntesDeEsconder, 0, function () {
    estaDeslizandoPraFechar = false;
    definirPainelEscondido(true);
  });
}

function mostrarPainelComAnimacao() {
  estaDeslizandoPraFechar = false;
  definirPainelEscondido(false);
  const painel = painelAtual();
  const larguraFinal = lerLarguraSalva() || larguraAntesDeEsconder;
  if (!painel || !larguraFinal) return;
  animarLarguraDoPainel(painel, 0, larguraFinal, null);
}

function animarLarguraDoPainel(painel, larguraInicial, larguraFinal, aoTerminar) {
  const raiz = document.documentElement;
  clearTimeout(fimDaAnimacaoEmEspera);
  raiz.style.setProperty(VARIAVEL_DA_DURACAO, DURACAO_DA_ANIMACAO_MS + "ms");
  raiz.style.setProperty(VARIAVEL_DA_LARGURA_ANIMADA, larguraInicial + "px");
  raiz.classList.add(CLASSE_PAINEL_ANIMANDO);
  painel.getBoundingClientRect(); // o navegador desenha o começo antes de mudar o alvo
  raiz.style.setProperty(VARIAVEL_DA_LARGURA_ANIMADA, larguraFinal + "px");
  posicionarPuxador();

  fimDaAnimacaoEmEspera = setTimeout(function () {
    raiz.classList.remove(CLASSE_PAINEL_ANIMANDO);
    if (aoTerminar) aoTerminar();
    posicionarPuxador();
  }, DURACAO_DA_ANIMACAO_MS);
}
