// O salto para #works ainda deixa 5rem da abertura atrás do menu fixo.
const logo = document.querySelector(".logo");
const hero = document.querySelector(".hero");

if (hero && logo && "IntersectionObserver" in window) {
  const threshold = 0.2;
  const observer = new IntersectionObserver(
    ([entry]) => {
      logo.classList.toggle("visible", entry.intersectionRatio < threshold);
    },
    { threshold }
  );
  observer.observe(hero);
}

// Uma demonstração por passagem. O link para o mapa continua ativo durante o giro.
const plate = document.querySelector(".museum-art");
if (plate && "IntersectionObserver" in window) {
  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  // Na volta pelo link Portfólio, deixe a árvore completa até a próxima passagem.
  const returning = location.hash === "#museu" && document.referrer.startsWith(location.origin + "/mapa/");
  if (returning) {
    document.getElementById("museu").scrollIntoView({ behavior: "instant" });
  }
  let played = returning;
  let pending;
  const spin = () => {
    played = true;
    plate.classList.add("is-spinning");
  };
  const stop = () => {
    cancelAnimationFrame(pending);
    plate.classList.remove("is-spinning");
  };
  const observer = new IntersectionObserver((entries) => {
    const entry = entries[entries.length - 1];
    if (!entry.isIntersecting) {
      stop();
      played = false;
    } else if (entry.intersectionRatio < 0.6) {
      cancelAnimationFrame(pending);
    } else if (!played && motion.matches && !document.hidden) {
      // Deixe a primeira pintura terminar antes de iniciar o relógio do giro.
      pending = requestAnimationFrame(() => {
        pending = requestAnimationFrame(spin);
      });
    }
  }, { threshold: [0, 0.6] });

  plate.addEventListener("animationend", (event) => {
    if (event.animationName === "turn-disc") stop();
  });
  const watch = () => {
    if (document.hidden || !motion.matches) {
      observer.disconnect();
      stop();
    } else {
      observer.observe(plate);
    }
  };
  // Espera as duas faces do SVG, inclusive ao abrir a página direto em #museu.
  window.addEventListener("load", watch, { once: true });
  document.addEventListener("visibilitychange", watch);
  motion.addEventListener?.("change", watch);
}

// Lazy-load video players: show thumbnail first, replace with iframe on click
function loadVideo(el) {
  const vimeoId = el.dataset.vimeo;
  const youtubeId = el.dataset.youtube;
  if (!vimeoId && !youtubeId) return;
  const iframe = document.createElement("iframe");
  iframe.src = youtubeId
    ? `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`
    : `https://player.vimeo.com/video/${vimeoId}?autoplay=1&title=0&byline=0&portrait=0&dnt=1`;
  iframe.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture; web-share";
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  iframe.title = `Vídeo: ${el.dataset.title || el.querySelector("img")?.alt || "player de vídeo"}`;
  iframe.loading = "lazy";
  iframe.frameBorder = "0";
  const archiveWork = el.closest(".archive .work");
  archiveWork?.classList.add("work--playing");
  el.replaceChildren(iframe);
  el.classList.remove("work-lazy");
  // Depois de abrir o vídeo, ofereça o link direto se a plataforma bloquear a incorporação.
  const externalLink = el.closest(".project-opening")?.querySelector("[data-play-video]");
  if (externalLink) {
    externalLink.textContent = youtubeId ? "Abrir no YouTube ↗" : "Abrir no Vimeo ↗";
  }
  // Aguarde a linha assumir o tamanho do vídeo antes de ajustar a rolagem.
  if (archiveWork) {
    iframe.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      iframe.scrollIntoView({ block: "nearest", behavior: "instant" });
    });
  } else if (!el.closest("dialog")) {
    // No trailer, mantenha o foco inicial no botão Fechar do diálogo.
    iframe.focus({ preventScroll: Boolean(externalLink) });
  }
}

// O gatilho semântico/de teclado é o <button class="play-btn"> interno (dispara
// este listener por bubbling); o clique no contêiner é conveniência de mouse.
// Não adicionar tabindex/role aqui — criaria parada de tab duplicada. (A10)
document.querySelectorAll(".work-lazy").forEach((el) => {
  el.addEventListener("click", () => loadVideo(el));
});

// Sem suporte a dialog, o link continua levando à seção do trailer.
const trailerLink = document.querySelector("[data-trailer]");
const trailerDialog = document.querySelector(".trailer-dialog");
if (trailerLink && trailerDialog?.showModal) {
  const player = trailerDialog.querySelector(".trailer-player");
  trailerLink.setAttribute("aria-haspopup", "dialog");
  trailerLink.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    trailerDialog.showModal();
    loadVideo(player);
  });
  trailerDialog.addEventListener("click", (event) => {
    if (event.target === trailerDialog) trailerDialog.close();
  });
  trailerDialog.addEventListener("close", () => player.replaceChildren());
}

const copyEmail = document.querySelector("[data-copy-email]");
if (copyEmail && navigator.clipboard?.writeText) {
  const email = document.querySelector(".contact-email").textContent.trim();
  const status = document.querySelector(".copy-status");
  copyEmail.hidden = false;
  copyEmail.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(email);
      status.textContent = "E-mail copiado.";
    } catch {
      status.textContent = "Selecione o endereço acima para copiá-lo.";
    }
  });
}

// As imagens continuam disponíveis em pares se os controles não carregarem.
const gradeViewer = document.querySelector(".grade-viewer");
if (gradeViewer) {
  const scenes = gradeViewer.querySelector(".grade-scenes");
  const buttons = [...scenes.querySelectorAll("button")];
  const pairs = buttons.map(button => document.getElementById(button.getAttribute("aria-controls")));
  const tools = gradeViewer.querySelector(".grade-tools");
  const status = tools.querySelector("[role=status]");
  const expand = tools.querySelector(".grade-expand");
  const dialog = document.querySelector(".grade-dialog");
  const slider = document.createElement("input");
  const divider = document.createElement("span");
  const note = gradeViewer.querySelector(".grade-note");
  slider.type = "range";
  slider.value = "50";
  divider.className = "grade-divider";
  divider.setAttribute("aria-hidden", "true");
  note.id = "grade-help";
  note.textContent = "Arraste a linha ou use as setas. Selecione Antes ou Depois para ver o quadro inteiro.";
  slider.setAttribute("aria-describedby", note.id);

  function updateGradeSplit() {
    const before = slider.valueAsNumber;
    slider.parentElement.style.setProperty("--split", before + "%");
    slider.setAttribute("aria-valuetext", before + "% antes, " + (100 - before) + "% depois");
    beforeButton.setAttribute("aria-pressed", String(before === 100));
    afterButton.setAttribute("aria-pressed", String(before === 0));
    divider.hidden = before === 0 || before === 100;
  }

  slider.addEventListener("input", updateGradeSplit);
  function gradeButton(label, value) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "grade-choice";
    button.textContent = label;
    button.addEventListener("click", () => {
      slider.value = slider.valueAsNumber === value ? 50 : value;
      updateGradeSplit();
    });
    return button;
  }
  const beforeButton = gradeButton("Antes", 100);
  const afterButton = gradeButton("Depois", 0);

  function showGradePair(current) {
    pairs.forEach((pair, index) => {
      pair.hidden = index !== current;
      buttons[index].setAttribute("aria-pressed", String(index === current));
    });
    const selected = pairs[current];
    status.textContent = "Cena " + (current + 1) + " de " + pairs.length;
    selected.querySelector(".grade-images").append(slider, divider, beforeButton, afterButton);
    slider.setAttribute("aria-label", "Comparar a cor de " + buttons[current].getAttribute("aria-label"));
    updateGradeSplit();
  }

  buttons.forEach((button, index) => {
    button.addEventListener("click", () => showGradePair(index));
  });
  tools.hidden = false;
  scenes.hidden = false;
  showGradePair(Math.max(0, pairs.findIndex(pair => "#" + pair.id === location.hash)));

  // O mesmo comparador mantém a cena e a posição da linha ao ampliar.
  if (dialog?.showModal) {
    expand.hidden = false;
    expand.addEventListener("click", () => {
      if (dialog.open) {
        dialog.close();
        return;
      }
      dialog.append(gradeViewer);
      expand.textContent = "Fechar";
      expand.removeAttribute("aria-haspopup");
      dialog.showModal();
    });
    dialog.addEventListener("close", () => {
      dialog.before(gradeViewer);
      expand.textContent = "Ampliar";
      expand.setAttribute("aria-haspopup", "dialog");
      expand.focus({ preventScroll: true });
    });
  }
}

// Manual poster navigation; swipe remains available without JavaScript controls.
const posterStrip = document.querySelector(".poster-strip");
if (posterStrip) {
  const slides = posterStrip.querySelectorAll("li");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const controls = document.createElement("div");
  controls.className = "poster-controls";
  const previous = document.createElement("button");
  const next = document.createElement("button");
  const status = document.createElement("span");
  previous.type = next.type = "button";
  previous.textContent = "← Anterior";
  next.textContent = "Próximo →";
  previous.setAttribute("aria-label", "Cartaz anterior");
  next.setAttribute("aria-label", "Próximo cartaz");
  previous.setAttribute("aria-controls", posterStrip.id);
  next.setAttribute("aria-controls", posterStrip.id);
  status.setAttribute("role", "status");
  status.setAttribute("aria-atomic", "true");
  controls.append(previous, status, next);
  if (slides.length > 1) posterStrip.after(controls);

  const currentIndex = () => Math.round(posterStrip.scrollLeft / (posterStrip.clientWidth || 1));
  const updateStatus = () => {
    const text = `Cartaz ${currentIndex() + 1} de ${slides.length}`;
    if (status.textContent !== text) status.textContent = text;
  };
  const move = (direction) => {
    const index = (currentIndex() + direction + slides.length) % slides.length;
    posterStrip.scrollTo({
      left: index * posterStrip.clientWidth,
      behavior: reduceMotion.matches ? "instant" : "smooth",
    });
  };
  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  posterStrip.addEventListener("scroll", updateStatus, { passive: true });
  window.addEventListener("resize", updateStatus);
  updateStatus();
}

// O filme e o trailer podem estar na mesma página. Cada link controla seu próprio vídeo.
document.querySelectorAll("[data-play-video]").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const player = document.getElementById(link.dataset.playVideo);
    if (!player?.classList.contains("work-lazy")) return;
    event.preventDefault();
    loadVideo(player);
    player.scrollIntoView({ block: "nearest" });
  });
});
