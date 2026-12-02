(function () {
  "use strict";

  const BTN_ID = "wa-toggle-list-btn";
  const HIDDEN_CLASS = "wa-list-hidden";
  // ícone de painel/sidebar (lucide "panel-left")
  const ICON =
    '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="3" y="3" width="18" height="18" rx="2"></rect>' +
    '<path d="M9 3v18"></path></svg>';
  let hidden = false;

  function paint(btn) {
    btn.classList.toggle("wa-active", hidden);
    btn.title = hidden ? "Mostrar lista" : "Ocultar lista";
    btn.setAttribute("aria-label", btn.title);
  }

  function ensureButton() {
    let btn = document.getElementById(BTN_ID);
    if (!btn) {
      btn = document.createElement("button");
      btn.id = BTN_ID;
      btn.type = "button";
      btn.innerHTML = ICON;
      btn.addEventListener("click", function () {
        hidden = !hidden;
        document.documentElement.classList.toggle(HIDDEN_CLASS, hidden);
        paint(btn);
      });
      document.body.appendChild(btn);
    }
    paint(btn);
  }

  ensureButton();

  // O WhatsApp re-renderiza muito; se o botão sumir, recria.
  // O esconder/mostrar é só uma classe no <html> (CSS), então sobrevive sozinho.
  new MutationObserver(ensureButton).observe(document.body, { childList: true });
})();
