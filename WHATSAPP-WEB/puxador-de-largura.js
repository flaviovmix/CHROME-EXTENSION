// O puxador: uma faixa fina na borda direita do painel das pessoas.
// Arrastar muda a largura; dois cliques voltam à largura do WhatsApp.
// A largura fica guardada no navegador e volta quando a página recarrega.

const ID_DO_PUXADOR = "wa-puxador-largura";
const CLASSE_LARGURA_ESCOLHIDA = "wa-largura-escolhida";
const VARIAVEL_DA_LARGURA = "--wa-largura-do-painel";
const CHAVE_DA_LARGURA_SALVA = "wa-extensao-largura-do-painel";
const LARGURA_MINIMA = 260;
const ESPACO_MINIMO_PRA_CONVERSA = 320;
const PASSO_DO_TECLADO = 20;

function lerLarguraSalva() {
  try {
    const largura = Number(localStorage.getItem(CHAVE_DA_LARGURA_SALVA));
    return Number.isFinite(largura) && largura >= LARGURA_MINIMA ? largura : null;
  } catch (erro) {
    return null;
  }
}

function salvarLargura(largura) {
  try {
    if (largura === null) localStorage.removeItem(CHAVE_DA_LARGURA_SALVA);
    else localStorage.setItem(CHAVE_DA_LARGURA_SALVA, String(Math.round(largura)));
  } catch (erro) {
    // sem acesso ao armazenamento: a largura vale só até recarregar a página
  }
}

function aplicarLargura(largura) {
  const raiz = document.documentElement;
  raiz.classList.toggle(CLASSE_LARGURA_ESCOLHIDA, largura !== null);
  if (largura === null) raiz.style.removeProperty(VARIAVEL_DA_LARGURA);
  else raiz.style.setProperty(VARIAVEL_DA_LARGURA, Math.round(largura) + "px");
}

function limitarLargura(largura, painel) {
  const inicioDoPainel = painel.getBoundingClientRect().left;
  const larguraMaxima = window.innerWidth - inicioDoPainel - ESPACO_MINIMO_PRA_CONVERSA;
  return Math.max(LARGURA_MINIMA, Math.min(largura, larguraMaxima));
}

function garantirPuxador() {
  let puxador = document.getElementById(ID_DO_PUXADOR);
  if (puxador) return puxador;

  puxador = document.createElement("div");
  puxador.id = ID_DO_PUXADOR;
  puxador.tabIndex = 0;
  puxador.setAttribute("role", "separator");
  puxador.setAttribute("aria-orientation", "vertical");
  puxador.setAttribute("aria-label", "Largura do painel");
  puxador.title = "Arraste pra mudar a largura. Dois cliques voltam ao normal.";
  puxador.addEventListener("pointerdown", comecarArrasto);
  puxador.addEventListener("dblclick", voltarALarguraDoWhatsApp);
  puxador.addEventListener("keydown", mudarLarguraPeloTeclado);
  document.body.appendChild(puxador);
  return puxador;
}

// Põe o puxador em cima da borda direita do painel, ou some com ele
// quando o painel está escondido ou não foi achado.
function posicionarPuxador() {
  const puxador = garantirPuxador();
  const painel = painelAtual();
  if (!painel || painelEstaEscondido() || painelEstaAnimando()) {
    puxador.hidden = true;
    return;
  }
  const caixa = painel.getBoundingClientRect();
  puxador.hidden = false;
  puxador.style.top = caixa.top + "px";
  puxador.style.height = caixa.height + "px";
  puxador.style.left = caixa.right - puxador.offsetWidth / 2 + "px";
}

function comecarArrasto(evento) {
  const painel = painelAtual();
  if (!painel || evento.button !== 0) return;
  evento.preventDefault();

  const puxador = evento.currentTarget;
  puxador.setPointerCapture(evento.pointerId);
  pedirProcuraDeSobras();
  document.documentElement.classList.add("wa-arrastando-painel");

  function acompanharMouse(movimento) {
    const inicioDoPainel = painel.getBoundingClientRect().left;
    mudarLargura(painel, movimento.clientX - inicioDoPainel);
  }

  function terminarArrasto() {
    puxador.removeEventListener("pointermove", acompanharMouse);
    puxador.removeEventListener("pointerup", terminarArrasto);
    puxador.removeEventListener("pointercancel", terminarArrasto);
    document.documentElement.classList.remove("wa-arrastando-painel");
    salvarLargura(painel.getBoundingClientRect().width);
  }

  puxador.addEventListener("pointermove", acompanharMouse);
  puxador.addEventListener("pointerup", terminarArrasto);
  puxador.addEventListener("pointercancel", terminarArrasto);
}

function mudarLarguraPeloTeclado(evento) {
  const painel = painelAtual();
  const passos = { ArrowLeft: -PASSO_DO_TECLADO, ArrowRight: PASSO_DO_TECLADO };
  if (!painel || !(evento.key in passos)) return;
  evento.preventDefault();
  mudarLargura(painel, painel.getBoundingClientRect().width + passos[evento.key]);
  salvarLargura(painel.getBoundingClientRect().width);
}

function mudarLargura(painel, larguraPedida) {
  aplicarLargura(limitarLargura(larguraPedida, painel));
  ajustarVizinhosDoPainel();
  posicionarPuxador();
}

function voltarALarguraDoWhatsApp() {
  salvarLargura(null);
  aplicarLargura(null);
  desfazerAjustesDosVizinhos();
  guardarBordaNaturalDoPainel();
  posicionarPuxador();
}
