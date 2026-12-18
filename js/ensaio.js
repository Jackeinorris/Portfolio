// A leitura e os links para as imagens também funcionam sem JavaScript.
(() => {
  const reader = document.querySelector(".reading");
  const article = reader.querySelector("article");
  const controls = reader.querySelector(".font-controls");
  const tools = controls.parentElement;
  const header = document.querySelector(".site-header");
  const wide = header.querySelector(".nav-wide");
  const primary = header.querySelector(".nav-primary");
  const secondary = header.querySelector(".nav-compact .nav-links");
  const contact = primary.lastElementChild;
  const item = document.createElement("li");
  const text = document.getElementById("texto");
  const status = document.createElement("span");
  status.className = "sr";
  status.setAttribute("role", "status");
  tools.append(status);
  const sizes = [0.93, 1, 1.1, 1.22, 1.36];
  let size = 1;
  try {
    const saved = sessionStorage.getItem("leitura-tamanho");
    if (saved !== null && sizes[Number(saved)]) size = Number(saved);
  } catch { /* A preferência fica só nesta página se o armazenamento estiver bloqueado. */ }

  function applySize() {
    reader.style.setProperty("--factor", sizes[size]);
    status.textContent = "Tamanho do texto em " + Math.round(sizes[size] * 100) + "%";
    for (const button of controls.querySelectorAll("button")) {
      button.disabled = !sizes[size + Number(button.dataset.font)];
    }
  }

  // Um único par de botões. Se a navegação deixa de ser fixa (paisagem
  // ou zoom alto), a própria faixa de leitura acompanha a rolagem.
  function placeControls() {
    const pinned = getComputedStyle(header).position === "sticky";
    const slot = pinned ? (wide.offsetWidth ? wide : primary) : tools;
    if (controls.parentElement !== slot) {
      const focused = document.activeElement;
      if (slot === primary) {
        item.append(contact);
        secondary.append(item);
      } else if (item.isConnected) {
        primary.append(contact);
        item.remove();
      }
      slot.append(controls);
      if (focused === contact || controls.contains(focused)) focused.focus({ preventScroll: true });
    }
    reader.style.setProperty("--tools-offset", (pinned ? 0 : tools.offsetHeight) + "px");
  }

  // Marque a palavra no centro da coluna antes da quebra de linhas mudar.
  // Sobre uma imagem ou em uma lacuna, acompanhe a posição dentro do bloco.
  let marker;
  function readingAnchor() {
    const y = innerHeight / 2;
    const bounds = text.getBoundingClientRect();
    if (bounds.top > y || bounds.bottom < y) return null;
    if (marker && Math.abs(marker.scroll - scrollY) < 2) return marker.shift;
    const block = [...text.children].find(el => el.getBoundingClientRect().bottom >= y);
    if (!block) return null;
    const before = block.getBoundingClientRect();
    const x = before.left + before.width / 2;
    const caret = document.caretPositionFromPoint?.(x, y);
    const range = caret ? document.createRange() : document.caretRangeFromPoint?.(x, y);
    if (caret) range.setStart(caret.offsetNode, caret.offset);
    const node = range?.startContainer;
    if (node?.nodeType === Node.TEXT_NODE && node.textContent.trim() && text.contains(node)) {
      let i = Math.min(range.startOffset, node.length - 1);
      while (i && /\s/.test(node.data[i])) i--;
      while (i && /[\p{L}\p{N}]/u.test(node.data[i - 1])) i--;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const center = () => {
        const box = range.getBoundingClientRect();
        return box.top + box.height / 2;
      };
      const initial = center();
      if (Math.abs(initial - y) < 60) return () => center() - initial;
    }
    const fraction = (y - before.top) / Math.max(1, before.height);
    return () => {
      const after = block.getBoundingClientRect();
      return after.top + fraction * after.height - y;
    };
  }

  applySize();
  controls.hidden = false;
  placeControls();
  const placement = new ResizeObserver(placeControls);
  for (const el of [header, wide, tools]) placement.observe(el);
  new MutationObserver(placeControls).observe(header, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", placeControls);
  controls.addEventListener("click", (event) => {
    const button = event.target.closest("[data-font]");
    if (!button || button.disabled) return;
    const shift = readingAnchor();
    size += Number(button.dataset.font);
    applySize();
    if (shift) {
      window.scrollBy({ top: shift(), behavior: "instant" });
      marker = { shift, scroll: scrollY };
      header.dispatchEvent(new Event("readingposition"));
    }
    try { sessionStorage.setItem("leitura-tamanho", String(size)); } catch { /* opcional */ }
  });

  const track = reader.querySelector(".progress");
  const signature = document.getElementById("fim");
  function progress() {
    const start = text.getBoundingClientRect().top;
    const end = signature.getBoundingClientRect().top;
    const fraction = (innerHeight * 0.7 - start) / Math.max(1, end - start);
    track.style.setProperty("--progress", Math.min(1, Math.max(0, fraction)));
  }
  window.addEventListener("scroll", progress, { passive: true });
  window.addEventListener("resize", progress);
  new ResizeObserver(progress).observe(article);
  progress();

  const dialog = document.getElementById("ampliar");
  if (!dialog?.showModal) return;
  const viewport = dialog.querySelector(".viewport");
  const canvas = dialog.querySelector(".canvas");
  const prev = dialog.querySelector("[data-prev]");
  const next = dialog.querySelector("[data-next]");
  const plus = dialog.querySelector("[data-plus]");
  const minus = dialog.querySelector("[data-minus]");
  const reset = dialog.querySelector("[data-reset]");
  const note = dialog.querySelector("#nota");
  const figures = [...article.querySelectorAll(".ensaio-figure [data-zoom]")];
  const levels = [1, 1.5, 2, 3, 4, 6];
  let origin, current, ratio, naturalWidth, drag;
  let scale = 0;

  function layout() {
    if (!dialog.open || !ratio) return;
    const w = viewport.clientWidth;
    const h = viewport.clientHeight;
    const width = Math.min(w, h * ratio, naturalWidth) * levels[scale];
    canvas.style.width = width + "px";
    canvas.style.height = width / ratio + "px";
    viewport.classList.toggle("large", scale !== 0);
    plus.disabled = scale === levels.length - 1;
    minus.disabled = reset.disabled = scale === 0;
    viewport.scrollLeft = (viewport.scrollWidth - w) / 2;
    viewport.scrollTop = (viewport.scrollHeight - h) / 2;
  }

  function adjust(n) {
    scale = Math.min(levels.length - 1, Math.max(0, n));
    layout();
  }

  function display(link) {
    current = figures.indexOf(link);
    const cover = current < 0;
    const picture = link.querySelector(".whole picture").cloneNode(true);
    const image = picture.querySelector("img");
    const crop = Number(link.dataset.crop);
    image.loading = "eager";
    canvas.classList.toggle("sheet", !!crop);
    canvas.style.setProperty("--crop", link.style.getPropertyValue("--crop"));
    canvas.replaceChildren(picture);
    const measure = () => {
      naturalWidth = crop || Number(image.getAttribute("width")) || image.naturalWidth;
      ratio = naturalWidth / (Number(image.getAttribute("height")) || image.naturalHeight);
      adjust(0);
    };
    if (image.complete || (image.hasAttribute("width") && image.hasAttribute("height"))) measure();
    else image.addEventListener("load", measure, { once: true });

    dialog.querySelector("#nome-ampliacao").textContent = cover
      ? (crop ? "Cartaz" : "Capa")
      : "Figura " + (current + 1) + " de " + figures.length;
    const caption = link.closest("figure").querySelector("figcaption");
    if (caption) note.replaceChildren(...caption.cloneNode(true).childNodes);
    else note.textContent = image.alt;
    note.scrollTop = 0;
    dialog.querySelector(".stepper").hidden = cover || figures.length < 2;
    prev.disabled = current <= 0;
    next.disabled = current >= figures.length - 1;
    if (!dialog.open) dialog.showModal();
    layout();
  }

  article.addEventListener("click", (event) => {
    const link = event.target.closest("[data-zoom]");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    origin = link;
    display(link);
  });
  function turn(delta) {
    if (current >= 0 && figures[current + delta]) display(figures[current + delta]);
  }
  prev.onclick = () => turn(-1);
  next.onclick = () => turn(1);
  plus.onclick = () => adjust(scale + 1);
  minus.onclick = () => adjust(scale - 1);
  reset.onclick = () => adjust(0);
  dialog.querySelector("[data-close]").onclick = () => dialog.close();
  dialog.addEventListener("close", () => {
    canvas.replaceChildren();
    drag = null;
    origin?.focus({ preventScroll: true });
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "+" || event.key === "=") adjust(scale + 1);
    else if (event.key === "-") adjust(scale - 1);
    else if (event.key === "0") adjust(0);
    else if (event.key === "ArrowLeft" && !scale) turn(-1);
    else if (event.key === "ArrowRight" && !scale) turn(1);
    else return;
    event.preventDefault();
  });
  new ResizeObserver(layout).observe(viewport);

  // O toque usa a rolagem nativa da imagem ampliada. O mouse pode arrastá-la.
  viewport.addEventListener("pointerdown", (event) => {
    drag = null;
    if (event.button !== 0 || event.pointerType !== "mouse") return;
    drag = { x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
    viewport.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  viewport.addEventListener("pointermove", (event) => {
    if (!drag || !event.buttons || event.pointerType !== "mouse") return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    viewport.scrollLeft = drag.left - dx;
    viewport.scrollTop = drag.top - dy;
  });
  viewport.addEventListener("pointercancel", () => { drag = null; });
  viewport.addEventListener("click", () => {
    if (!drag?.moved) adjust(scale === 0 ? 2 : 0);
    drag = null;
  });
})();
