// Sem suporte a dialog, os links continuam apontando para o filme e o trailer.
const screenDialog = document.getElementById("screen");
if (screenDialog?.showModal) {
  const player = screenDialog.querySelector(".projection");
  const external = screenDialog.querySelector(".external");
  for (const link of document.querySelectorAll("[data-stream]")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      screenDialog.querySelector("#now").textContent = link.dataset.film;
      external.href = link.href;
      external.querySelector("span").textContent = link.hostname === "vimeo.com" ? "Abrir no Vimeo" : "Abrir no YouTube";
      const frame = document.createElement("iframe");
      frame.title = link.dataset.film;
      frame.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.src = link.dataset.stream;
      player.replaceChildren(frame);
      screenDialog.showModal();
    });
  }
  screenDialog.querySelector("button").addEventListener("click", () => screenDialog.close());
  screenDialog.addEventListener("click", (event) => {
    if (event.target === screenDialog) screenDialog.close();
  });
  screenDialog.addEventListener("close", () => player.replaceChildren());
}

// As legendas estáticas dão lugar às instruções quando há controles.
for (const caption of document.querySelectorAll("figcaption[data-hint]")) {
  caption.textContent = caption.dataset.hint;
}

// Comparação de abertura, independente da galeria de dez cenas.
const split = document.querySelector(".split");
if (split) {
  const range = split.querySelector("input");
  function updateSplit() {
    const before = range.valueAsNumber;
    const percent = Math.round(before);
    split.style.setProperty("--split", before + "%");
    range.setAttribute("aria-valuetext", percent + "% antes, " + (100 - percent) + "% depois");
    split.querySelector(".left-caption").hidden = before < 25;
    split.querySelector(".right-caption").hidden = before > 75;
    split.querySelector(".blade").hidden = before === 0 || before === 100;
  }
  range.addEventListener("input", updateSplit);
  updateSplit();
  split.querySelector(".comparison").hidden = false;
}

const viewer = document.querySelector(".monitors");
const notes = document.querySelectorAll("[data-note]");
function selectNote(current) {
  for (const button of notes) {
    const selected = button === current;
    button.setAttribute("aria-expanded", String(selected));
    button.setAttribute("aria-disabled", String(selected));
    for (const id of button.getAttribute("aria-controls").split(" ")) {
      document.getElementById(id).hidden = !selected;
    }
  }
}

for (const button of notes) {
  button.disabled = false;
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-expanded") === "true") return;
    selectNote(button);
    // Em telas baixas, mantenha o botão em foco ao trazer o quadro de volta.
    const top = viewer.getBoundingClientRect().top;
    const bottom = button.getBoundingClientRect().bottom;
    if (top < 0 || bottom > innerHeight) {
      const margin = parseFloat(getComputedStyle(viewer).scrollMarginTop);
      window.scrollBy({ top: Math.max(top - margin, bottom + margin - innerHeight) });
    }
  });
}
selectNote(notes[0]);

// Cada instância da sala tem seu próprio ponto de retorno.
for (const room of document.querySelectorAll(".set")) {
  const caption = room.closest("figure").querySelector("figcaption");
  const initial = caption.textContent;
  const reset = room.querySelector(".reset");
  const markers = room.querySelector(".spots");
  let selected;
  markers.hidden = false;
  for (const button of markers.querySelectorAll("[data-spot]")) {
    button.addEventListener("click", () => {
      selected = button;
      room.dataset.detail = button.dataset.spot;
      markers.hidden = true;
      reset.hidden = false;
      reset.focus({ preventScroll: true });
      caption.textContent = button.dataset.caption;
    });
  }
  reset.addEventListener("click", () => {
    delete room.dataset.detail;
    markers.hidden = false;
    reset.hidden = true;
    caption.textContent = initial;
    selected.focus({ preventScroll: true });
  });
}
