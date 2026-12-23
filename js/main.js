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

// O range nativo muda no primeiro toque, antes de distinguir arraste e rolagem.
// Nos dois comparadores, espere o gesto antes de pintar a nova posição.
function bindComparisonRange(range, render) {
  let touch;
  range.addEventListener("pointerdown", event => {
    if (event.pointerType === "touch" && event.isPrimary) {
      touch = { id: event.pointerId, value: range.value, x: event.clientX, y: event.clientY };
    }
  });
  range.addEventListener("pointermove", event => {
    if (touch?.id !== event.pointerId || touch.dragging) return;
    const dx = Math.abs(event.clientX - touch.x);
    touch.dragging = dx > 4 && dx > Math.abs(event.clientY - touch.y);
  });
  function finish(event) {
    if (touch?.id !== event.pointerId) return;
    if (event.type === "pointercancel") range.value = touch.value;
    touch = null;
    render();
  }
  range.addEventListener("pointercancel", finish);
  range.addEventListener("pointerup", finish);
  range.addEventListener("input", () => {
    if (!touch || touch.dragging) render();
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
  slider.step = "any";
  slider.value = "50";
  divider.className = "grade-divider";
  divider.setAttribute("aria-hidden", "true");
  note.id = "grade-help";
  note.textContent = "Arraste a linha ou use as setas. Selecione Antes ou Depois para ver o quadro inteiro.";
  slider.setAttribute("aria-describedby", note.id);

  function updateGradeSplit() {
    const before = slider.valueAsNumber;
    const percent = Math.round(before);
    slider.parentElement.style.setProperty("--split", before + "%");
    slider.setAttribute("aria-valuetext", percent + "% antes, " + (100 - percent) + "% depois");
    beforeButton.setAttribute("aria-pressed", String(before === 100));
    afterButton.setAttribute("aria-pressed", String(before === 0));
    divider.hidden = before === 0 || before === 100;
  }

  bindComparisonRange(slider, updateGradeSplit);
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

  function frameGallery() {
    gradeViewer.scrollIntoView({ block: "start", behavior: "instant" });
  }

  // Ao girar, reenquadre só a comparação em uso, sem tirar o leitor de outra seção.
  const landscape = window.matchMedia("(orientation: landscape)");
  landscape.addEventListener?.("change", () => {
    // A barra retrátil e a ancoragem do navegador ainda se ajustam neste quadro.
    requestAnimationFrame(() => {
      if (dialog?.open || !gradeViewer.matches(":target, :focus-within")) return;
      const { top, bottom } = slider.getBoundingClientRect();
      if (top < innerHeight && bottom > 0) frameGallery();
    });
  });

  // O mesmo comparador mantém a cena e a posição da linha ao ampliar.
  if (dialog?.showModal) {
    const slot = document.createElement("div");
    expand.hidden = false;
    expand.addEventListener("click", () => {
      if (dialog.open) {
        dialog.close();
        return;
      }
      // Preserve o espaço da galeria para o navegador não ancorar a rolagem na seção seguinte.
      slot.style.height = gradeViewer.getBoundingClientRect().height + "px";
      slot.style.marginTop = getComputedStyle(gradeViewer).marginTop;
      gradeViewer.replaceWith(slot);
      dialog.append(gradeViewer);
      expand.textContent = "Fechar";
      expand.removeAttribute("aria-haspopup");
      dialog.showModal();
    });
    dialog.addEventListener("close", () => {
      slot.replaceWith(gradeViewer);
      expand.textContent = "Ampliar";
      expand.setAttribute("aria-haspopup", "dialog");
      expand.focus({ preventScroll: true });
      // Uma rotação com o diálogo aberto pode deixar o ponto de retorno fora da tela.
      const { top, bottom } = expand.getBoundingClientRect();
      if (top < 0 || bottom > innerHeight) frameGallery();
    });
  }
}
