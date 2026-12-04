// Liga as peças: o botão que esconde e mostra o painel das pessoas,
// a largura guardada e o puxador. O achar do painel mora em painel.js
// e o arrastar em puxador-de-largura.js.
(function () {
  "use strict";

  const BTN_ID = "wa-toggle-list-btn";
  const INTERVALO_DE_CONFERENCIA_MS = 700;
  const SVG_NS = "http://www.w3.org/2000/svg";

  // ícone de painel/sidebar (lucide "panel-left"), montado peça por peça
  function criarIcone() {
    const svg = criarPecaDoIcone("svg", {
      viewBox: "0 0 24 24", width: "22", height: "22", fill: "none",
      stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round",
      "stroke-linejoin": "round", "aria-hidden": "true",
    });
    svg.appendChild(criarPecaDoIcone("rect", { x: "3", y: "3", width: "18", height: "18", rx: "2" }));
    svg.appendChild(criarPecaDoIcone("path", { d: "M9 3v18" }));
    return svg;
  }

  function criarPecaDoIcone(nome, atributos) {
    const peca = document.createElementNS(SVG_NS, nome);
    Object.entries(atributos).forEach(function ([chave, valor]) {
      peca.setAttribute(chave, valor);
    });
    return peca;
  }

  function paint(btn) {
    const estaEscondido = painelEstaFechadoOuFechando();
    btn.classList.toggle("wa-active", estaEscondido);
    btn.title = estaEscondido ? "Mostrar lista" : "Ocultar lista";
    btn.setAttribute("aria-label", btn.title);
  }

  function ensureButton() {
    let btn = document.getElementById(BTN_ID);
    if (!btn) {
      btn = document.createElement("button");
      btn.id = BTN_ID;
      btn.type = "button";
      btn.appendChild(criarIcone());
      btn.addEventListener("click", function () {
        mostrarOuEsconderPainel(!painelEstaFechadoOuFechando());
      });
      document.body.appendChild(btn);
    }
    paint(btn);
  }

  function mostrarOuEsconderPainel(estaEscondido) {
    atualizarPainel();
    if (estaEscondido) esconderPainelComAnimacao();
    else mostrarPainelComAnimacao();
    ensureButton();
    posicionarPuxador();
  }

  // Com o painel escondido, clicar num ícone da barra (Conversas, Status...)
  // traz o painel de volta: quem clicou quer ver o que o ícone abre.
  function mostrarPainelAoClicarNaBarra(evento) {
    if (!painelEstaFechadoOuFechando() || evento.target.closest("#" + BTN_ID)) return;
    const bordaDaBarra = acharBordaDaBarraDeIcones();
    if (bordaDaBarra !== null && evento.clientX <= bordaDaBarra) {
      mostrarOuEsconderPainel(false);
    }
  }

  function conferirPainelEPuxador() {
    if (painelEstaAnimando()) return;
    atualizarPainel();
    aplicarLarguraSalvaNoPrimeiroPainel();
    ajustarVizinhosDoPainel();
    posicionarPuxador();
  }

  // A largura guardada só entra depois que o painel aparece, pra dar tempo
  // de medir onde ele termina na largura do próprio WhatsApp.
  let jaAplicouALarguraSalva = false;
  function aplicarLarguraSalvaNoPrimeiroPainel() {
    if (jaAplicouALarguraSalva || !painelAtual()) return;
    guardarBordaNaturalDoPainel();
    aplicarLargura(lerLarguraSalva());
    jaAplicouALarguraSalva = true;
  }

  function conferirDepoisDeMudarAJanela() {
    guardarBordaNaturalDoPainel();
    conferirPainelEPuxador();
  }

  ensureButton();
  conferirPainelEPuxador();

  // O WhatsApp re-renderiza muito; se o botão sumir, recria.
  // O esconder é só uma classe no <html> (CSS), então sobrevive sozinho.
  new MutationObserver(ensureButton).observe(document.body, { childList: true });
  setInterval(conferirPainelEPuxador, INTERVALO_DE_CONFERENCIA_MS);
  window.addEventListener("resize", conferirDepoisDeMudarAJanela);
  document.addEventListener("click", mostrarPainelAoClicarNaBarra, true);
})();
