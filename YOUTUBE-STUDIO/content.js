(function () {
  "use strict";

  const BTN_ID = "yt-chat-toggle-btn";
  // Linha de origem: "Espectadores esperando" e "Marcações Gostei".
  const TARGET = "#viewers-row";

  let pipWindow = null; // janela flutuante (Document Picture-in-Picture)
  let syncTimer = null;
  let focusActive = false; // fallback: modo foco dentro da aba

  /* ---------- leitura dos valores ao vivo ---------- */
  function readStats() {
    const row = document.querySelector(TARGET);
    if (!row) return null;
    return Array.from(row.querySelectorAll(".metadata-item"))
      .filter(function (it) {
        return !it.hasAttribute("hidden");
      })
      .map(function (it) {
        const label = it.querySelector(".label");
        const value = it.querySelector(".value");
        return {
          label: label ? label.textContent.trim() : "",
          value: value ? value.textContent.trim() : "–",
        };
      });
  }

  /* ---------- janelinha flutuante (Document Picture-in-Picture) ---------- */
  function renderInto(doc, container, items) {
    container.textContent = "";
    (items || []).forEach(function (it) {
      const stat = doc.createElement("div");
      stat.className = "stat";
      const label = doc.createElement("div");
      label.className = "label";
      label.textContent = it.label;
      const num = doc.createElement("div");
      num.className = "num";
      num.textContent = it.value;
      stat.appendChild(label);
      stat.appendChild(num);
      container.appendChild(stat);
    });
  }

  async function openMonitor() {
    if (!window.documentPictureInPicture) throw new Error("Document PiP indisponível");
    pipWindow = await window.documentPictureInPicture.requestWindow({ width: 320, height: 130 });

    const style = pipWindow.document.createElement("style");
    style.textContent =
      "body{margin:0;height:100vh;background:#0f0f0f;color:#f1f1f1;" +
      "font-family:system-ui,-apple-system,sans-serif}" +
      "#monitor{display:flex;gap:24px;align-items:center;justify-content:center;" +
      "width:100%;height:100%}" +
      ".stat{text-align:center}" +
      ".stat .label{font-size:12px;opacity:.7;white-space:nowrap}" +
      ".stat .num{font-size:38px;font-weight:700;line-height:1.15}";
    pipWindow.document.head.appendChild(style);

    const wrap = pipWindow.document.createElement("div");
    wrap.id = "monitor";
    pipWindow.document.body.appendChild(wrap);

    function sync() {
      renderInto(pipWindow.document, wrap, readStats());
    }
    sync();
    syncTimer = setInterval(sync, 1000);

    // Quando o usuário fecha a janelinha, limpa tudo.
    pipWindow.addEventListener("pagehide", closeMonitor);
    updateLabel();
  }

  function closeMonitor() {
    if (syncTimer) {
      clearInterval(syncTimer);
      syncTimer = null;
    }
    if (pipWindow) {
      try {
        pipWindow.close();
      } catch (e) {}
      pipWindow = null;
    }
    updateLabel();
  }

  /* ---------- fallback: modo foco dentro da aba ---------- */
  function findTarget() {
    const all = document.querySelectorAll(TARGET);
    for (const el of all) {
      if (el.getClientRects().length) return el;
    }
    return all[0] || null;
  }

  function hideEl(el) {
    el.dataset.ytFocusHidden = "1";
    el.style.setProperty("display", "none", "important");
  }

  function isolate() {
    const target = findTarget();
    if (!target) return;
    target.dataset.ytFocusTarget = "1";
    let el = target;
    while (el && el.parentElement && el !== document.body) {
      const parent = el.parentElement;
      Array.from(parent.children).forEach(function (sib) {
        if (sib !== el && sib.id !== BTN_ID) hideEl(sib);
      });
      el = parent;
      if (el !== document.body) el.dataset.ytFocusKeep = "1";
    }
  }

  function resetFocus() {
    document.querySelectorAll('[data-yt-focus-hidden="1"]').forEach(function (el) {
      el.style.removeProperty("display");
      delete el.dataset.ytFocusHidden;
    });
    document.querySelectorAll('[data-yt-focus-target="1"]').forEach(function (el) {
      delete el.dataset.ytFocusTarget;
    });
    document.querySelectorAll('[data-yt-focus-keep="1"]').forEach(function (el) {
      delete el.dataset.ytFocusKeep;
    });
  }

  function applyFocus() {
    document.documentElement.classList.toggle("yt-focus", focusActive);
    if (focusActive) isolate();
    else resetFocus();
  }

  /* ---------- botão ---------- */
  function updateLabel() {
    const btn = document.getElementById(BTN_ID);
    if (!btn) return;
    btn.textContent = pipWindow
      ? "Fechar monitor"
      : focusActive
      ? "Mostrar tudo"
      : "Abrir monitor";
  }

  async function onClick() {
    if (pipWindow) {
      closeMonitor();
      return;
    }
    if (focusActive) {
      focusActive = false;
      applyFocus();
      updateLabel();
      return;
    }
    try {
      await openMonitor(); // tenta a janelinha flutuante
    } catch (e) {
      // não rolou: cai no modo foco dentro da aba
      focusActive = true;
      applyFocus();
      updateLabel();
    }
  }

  function ensureButton() {
    let btn = document.getElementById(BTN_ID);
    if (!btn) {
      btn = document.createElement("button");
      btn.id = BTN_ID;
      btn.type = "button";
      btn.addEventListener("click", onClick);
      document.body.appendChild(btn);
    }
    updateLabel();
  }

  ensureButton();

  // O Studio é uma SPA e re-renderiza; recria o botão e, se estiver no modo
  // foco, re-esconde o que tiver sido recriado.
  let raf = false;
  new MutationObserver(function () {
    if (raf) return;
    raf = true;
    requestAnimationFrame(function () {
      raf = false;
      ensureButton();
      if (focusActive) isolate();
    });
  }).observe(document.body, { childList: true, subtree: true });
})();
