(() => {
  "use strict";

  const steps = document.querySelector(".steps");
  const buttons = [...steps.querySelectorAll("[data-stage]")];
  const entries = document.querySelectorAll("[data-entry]");
  const opener = document.querySelector("[data-gallery]");

  // Sem JavaScript, as três etapas continuam disponíveis em sequência.
  function selectStage(index) {
    buttons.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === index));
      entries[i].hidden = i !== index;
    });
  }

  const directions = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
  buttons.forEach((button, index) => {
    button.addEventListener("click", () => selectStage(index));
    button.addEventListener("keydown", event => {
      const delta = directions[event.key];
      if (!delta || event.altKey || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      const next = (index + delta + buttons.length) % buttons.length;
      selectStage(next);
      buttons[next].focus();
    });
  });
  selectStage(0);
  steps.hidden = false;
  steps.removeAttribute("inert");

  const gallery = document.getElementById("galeria");
  if (!gallery.showModal) return;
  opener.setAttribute("aria-haspopup", "dialog");
  gallery.querySelector("[data-close]").addEventListener("click", () => gallery.close());
  gallery.addEventListener("click", event => {
    if (event.target !== gallery) return;
    const rect = gallery.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) gallery.close();
  });
  gallery.addEventListener("close", () => opener.focus({ preventScroll: true }));
  window.addEventListener("pagehide", () => {
    if (gallery.open) gallery.close();
  });

  const photos = [...gallery.querySelectorAll("[data-photo]")];
  const counter = gallery.querySelector("output");
  let selected = 0;
  function showPhoto(index) {
    selected = (index + photos.length) % photos.length;
    photos.forEach((photo, i) => { photo.hidden = i !== selected; });
    counter.textContent = (selected + 1) + " / " + photos.length;
  }

  opener.hidden = false;
  opener.addEventListener("click", () => {
    // A foto da etapa pode mudar ao girar a tela. Confira a composição ao abrir.
    const entry = document.querySelector("[data-entry]:not([hidden])");
    const useStrip = entry.dataset.strip !== undefined && !entry.querySelector(".frame").offsetWidth;
    showPhoto(Number(useStrip ? entry.dataset.strip : entry.dataset.start));
    gallery.showModal();
    // Prepare as demais fotos apenas quando a galeria for aberta.
    for (const image of gallery.querySelectorAll("img")) image.loading = "eager";
  });
  for (const button of gallery.querySelectorAll("[data-move]")) {
    button.addEventListener("click", () => showPhoto(selected + Number(button.dataset.move)));
  }
  gallery.addEventListener("keydown", event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === "ArrowRight") showPhoto(selected + 1);
    if (event.key === "ArrowLeft") showPhoto(selected - 1);
  });

  // Deslizar na foto muda o quadro. Deixe a pinça e a rolagem para o navegador.
  const strip = gallery.querySelector(".photographs");
  let finger;
  strip.addEventListener("touchstart", event => {
    finger = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  strip.addEventListener("touchcancel", () => { finger = null; });
  strip.addEventListener("touchend", event => {
    if (!finger) return;
    const dx = event.changedTouches[0].clientX - finger.clientX;
    const dy = event.changedTouches[0].clientY - finger.clientY;
    finger = null;
    if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.45)) showPhoto(selected + (dx < 0 ? 1 : -1));
  });
})();
