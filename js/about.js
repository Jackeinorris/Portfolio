// Cada técnica mantém a posição do seu divisor enquanto o visitante explora as outras.
function enableComparison(panel) {
  const image = panel.querySelector(".profile-image");
  const slider = image.querySelector('input[type="range"]');
  const { left, right } = image.dataset;

  function update() {
    const value = slider.valueAsNumber;
    const percent = Math.round(value);
    image.style.setProperty("--split", value + "%");
    slider.setAttribute("aria-valuetext", `${left} ${percent}%, ${right} ${100 - percent}%`);
  }

  slider.addEventListener("input", update);
  update();
  slider.hidden = false;
  image.querySelector(".profile-grip").hidden = false;
  panel.querySelector("figcaption").hidden = false;
}

function enableWorkshop(section) {
  const selector = section.querySelector(".profile-selector");
  const buttons = [...selector.querySelectorAll("[data-topic]")];
  const panels = section.querySelectorAll("[data-panel]");

  function show(button, userAction = true) {
    const active = document.getElementById(button.getAttribute("aria-controls"));
    for (const item of buttons) item.setAttribute("aria-pressed", String(item === button));
    for (const panel of panels) {
      panel.hidden = panel !== active;
      panel.classList.toggle("reveal", userAction && panel === active);
    }

    // Ao chegar pelo retrato, às vezes só o seletor está visível abaixo da dobra.
    if (!userAction) return;
    const bounds = active.querySelector(".profile-image").getBoundingClientRect();
    if (bounds.top + bounds.height / 2 > window.innerHeight) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      section.scrollIntoView({ block: "start", behavior: reduce ? "instant" : "smooth" });
    }
  }

  const count = buttons.length;
  buttons.forEach((button, index) => {
    button.addEventListener("click", () => show(button));
    button.addEventListener("keydown", event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      let next;
      switch (event.key) {
        case "ArrowLeft": next = (index + count - 1) % count; break;
        case "ArrowRight": next = (index + 1) % count; break;
        case "Home": next = 0; break;
        case "End": next = count - 1; break;
        default: return;
      }
      event.preventDefault();
      buttons[next].focus();
      show(buttons[next]);
    });
  });

  // Sem script, os três estudos permanecem visíveis, com os controles ocultos.
  panels.forEach(enableComparison);
  show(buttons[0], false);
  selector.removeAttribute("inert");
  section.classList.add("enhanced");
}

enableWorkshop(document.querySelector(".profile-bench"));
