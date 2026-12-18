(() => {
  // Os relatos permanecem visíveis em sequência sem JavaScript.
  const chooser = document.querySelector(".choices");
  if (chooser) {
    const buttons = [...chooser.querySelectorAll("[data-topic]")];
    const panels = document.querySelectorAll("[data-panel]");
    const section = chooser.closest("#processo");
    function select(button, reveal = false) {
      section.dataset.active = button.dataset.topic;
      for (const option of buttons) option.setAttribute("aria-pressed", String(option === button));
      for (const panel of panels) panel.hidden = panel.dataset.panel !== button.dataset.topic;
      if (reveal) {
        const first = section.querySelector("[data-panel]:not([hidden]) p");
        const margin = parseFloat(getComputedStyle(section).scrollMarginTop);
        // Deixe os controles parados se o visitante já consegue ler o relato.
        const top = section.getBoundingClientRect().top;
        if (first.getBoundingClientRect().bottom > innerHeight && top > margin + 1) {
          // Ao descer, a segunda linha do menu móvel se recolhe.
          const menu = document.querySelector(".nav-retractable");
          const row = menu ? parseFloat(getComputedStyle(menu).getPropertyValue("--nav-row")) || 0 : 0;
          window.scrollBy({ top: top - margin + row });
        }
      }
    }
    for (const button of buttons) {
      button.addEventListener("click", () => select(button, true));
      button.addEventListener("keydown", event => {
        if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        const offset = event.key === "ArrowRight" ? 1 : -1;
        const next = buttons[(buttons.indexOf(button) + offset + buttons.length) % buttons.length];
        next.focus({ preventScroll: true });
        select(next, true);
      });
    }
    select(buttons[0]);
    chooser.hidden = false;
  }

  const watch = document.querySelector("[data-watch]");
  const dialog = document.querySelector("#screen");
  if (!dialog?.showModal) return;
  for (const modal of document.querySelectorAll("main dialog")) {
    modal.querySelector("[data-close]").addEventListener("click", () => modal.close());
    modal.addEventListener("click", event => {
      if (event.target !== modal) return;
      const rect = modal.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) modal.close();
    });
  }

  const viewer = document.querySelector("#ampliar");
  if (viewer) {
    const area = viewer.querySelector(".enlargement");
    const heading = viewer.querySelector("#foto-titulo");
    let trigger;
    for (const button of document.querySelectorAll("[data-photo]")) {
      button.disabled = false;
      button.setAttribute("aria-label", "Ampliar foto. " + button.dataset.caption);
      button.setAttribute("aria-haspopup", "dialog");
      button.addEventListener("click", () => {
        trigger = button;
        const image = button.querySelector("img");
        const full = new Image();
        full.alt = image.alt;
        full.src = image.currentSrc || image.src;
        heading.textContent = button.dataset.caption;
        area.replaceChildren(full);
        viewer.showModal();
      });
    }
    viewer.addEventListener("close", () => {
      area.replaceChildren();
      trigger?.focus({ preventScroll: true });
    });
  }

  // O link do trailer funciona mesmo sem o player incorporado.
  const projection = dialog.querySelector(".projection");
  watch.setAttribute("aria-haspopup", "dialog");
  watch.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const frame = document.createElement("iframe");
    frame.title = dialog.getAttribute("aria-label");
    frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = "https://player.vimeo.com/video" + watch.pathname + "?autoplay=1&dnt=1&title=0&byline=0&portrait=0";
    projection.replaceChildren(frame);
    dialog.showModal();
  });
  dialog.addEventListener("close", () => {
    projection.replaceChildren();
    watch.focus({ preventScroll: true });
  });
})();
