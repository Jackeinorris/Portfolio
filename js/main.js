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
