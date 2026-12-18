// A lista de episódios mantém os títulos e links mesmo sem os controles.
(() => {
  const episodes = [...document.querySelectorAll("#cartazes a")];
  const album = document.querySelector(".album");
  const posters = [...album.querySelectorAll(".fan button")];
  const label = album.querySelector(".film-label");
  const link = label.querySelector("a");
  const viewer = document.getElementById("viewer");
  const enlarge = document.querySelector(".enlarge");
  const print = viewer.querySelector(".large-print");
  const canEnlarge = typeof viewer.showModal === "function";
  const count = episodes.length;
  let selected = posters.findIndex(button => button.dataset.slot === "0");
  let showing = 0;

  function wrap(index) {
    return (index + count) % count;
  }

  // O gesto horizontal troca o cartaz. A rolagem e o zoom continuam nativos.
  function onSwipe(element, change) {
    let start;
    element.addEventListener("touchstart", event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    element.addEventListener("touchcancel", () => { start = null; });
    element.addEventListener("touchend", event => {
      if (!start) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      const dy = end.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) < 32 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      if (event.cancelable) event.preventDefault();
      change(dx > 0 ? -1 : 1);
    }, { passive: false });
  }

  function bindControls(group, surface, change) {
    for (const button of group.querySelectorAll("[data-shift]")) {
      button.hidden = false;
      button.addEventListener("click", () => change(Number(button.dataset.shift)));
    }
    group.addEventListener("keydown", event => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      change(event.key === "ArrowLeft" ? -1 : 1);
      if (posters.includes(event.target)) posters[selected].focus({ preventScroll: true });
    });
    onSwipe(surface, change);
  }

  function showPrint(index) {
    showing = wrap(index);
    const source = episodes[showing];
    const title = source.querySelector("strong").textContent;
    const picture = source.querySelector("picture").cloneNode(true);
    const image = picture.querySelector("img");
    image.loading = "eager";
    image.alt = showing === 0
      ? "Cartaz com a frase “Eu gosto de aprender e gosto de ensinar.”"
      : "Cartaz de " + title;
    print.replaceChildren(picture);
    viewer.querySelector("form span").textContent = (showing + 1) + " de " + count + " · " + title;
    viewer.querySelector("a").href = source.href;
    if (!viewer.open) viewer.showModal();
  }

  if (canEnlarge) {
    enlarge.hidden = false;
    enlarge.addEventListener("click", () => showPrint(0));
    bindControls(viewer, print, delta => showPrint(showing + delta));
    viewer.addEventListener("click", event => {
      if (event.target !== viewer) return;
      const { left, right, top, bottom } = viewer.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
        viewer.close();
      }
    });
  }

  function selectPoster(index) {
    selected = wrap(index);
    const middle = Math.floor(count / 2);
    posters.forEach((button, i) => {
      // O cartaz escolhido ocupa a posição zero, entre os dois pares laterais.
      button.dataset.slot = wrap(i - selected + middle) - middle;
      button.setAttribute("aria-pressed", String(selected === i));
      if (selected === i && canEnlarge) button.setAttribute("aria-haspopup", "dialog");
      else button.removeAttribute("aria-haspopup");
    });
    const episode = episodes[selected];
    label.querySelector("small").textContent = "Episódio " + (selected + 1) + " de " + count;
    link.querySelector("span").textContent = episode.querySelector("strong").textContent;
    link.href = episode.href;
    link.setAttribute("aria-label", episode.getAttribute("aria-label"));
  }

  posters.forEach((button, index) => {
    button.disabled = false;
    button.addEventListener("click", () => {
      if (index !== selected) selectPoster(index);
      else if (canEnlarge) showPrint(index);
      else link.click();
    });
  });
  bindControls(album, album.querySelector(".fan"), delta => selectPoster(selected + delta));
  selectPoster(selected);
})();

// A planta é ilustrativa. As três etapas podem ser lidas sem reproduzir o percurso.
(() => {
  const stage = document.querySelector(".walk");
  const plan = stage.querySelector(".plan");
  const phases = [...stage.querySelectorAll(".phase button")];
  const play = stage.querySelector(".play");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const durations = [1550, 2750, 1400];
  let timer;
  let deadline;
  let remaining = 0;
  let paused = [];

  function display(index) {
    stage.dataset.step = index;
    phases.forEach((button, i) => {
      button.setAttribute("aria-expanded", String(i === index));
      document.getElementById(button.getAttribute("aria-controls")).hidden = i !== index;
    });
  }

  function reveal() {
    const margin = parseFloat(getComputedStyle(stage).scrollMarginTop);
    if (stage.getBoundingClientRect().top + 16 < margin) {
      stage.scrollIntoView({ behavior: reduced.matches ? "instant" : "smooth", block: "start" });
    }
  }

  function setLabel(text) {
    play.querySelector("span").textContent = text;
    play.querySelector("path").setAttribute("d", text === "Pausar"
      ? "M3 2H6V13H3ZM9 2H12V13H9Z" : "M3 1L14 7.5 3 14Z");
  }

  function stop() {
    clearTimeout(timer);
    timer = null;
    remaining = 0;
    paused.forEach(animation => animation.cancel());
    paused = [];
    setLabel("Ver percurso");
  }

  function pause() {
    clearTimeout(timer);
    timer = null;
    remaining = Math.max(1, deadline - performance.now());
    paused = plan.getAnimations?.({ subtree: true }) ?? [];
    paused.forEach(animation => animation.pause());
    setLabel("Continuar");
  }

  function run(index, duration = durations[index]) {
    display(index);
    deadline = performance.now() + duration;
    timer = setTimeout(() => {
      if (index + 1 < phases.length) run(index + 1);
      else stop();
    }, duration);
  }

  phases.forEach((button, index) => {
    button.disabled = false;
    button.addEventListener("click", () => {
      stop();
      display(index);
      reveal();
    });
  });

  play.addEventListener("click", () => {
    if (timer) return pause();
    reveal();
    setLabel("Pausar");
    if (remaining) {
      paused.forEach(animation => animation.play());
      paused = [];
      run(Number(stage.dataset.step), remaining);
      remaining = 0;
    } else {
      run(0);
    }
  });

  function motion() {
    stop();
    play.hidden = reduced.matches;
  }

  display(0);
  motion();
  reduced.addEventListener("change", motion);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && timer) pause();
  });
})();
