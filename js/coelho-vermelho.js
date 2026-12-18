(() => {
  "use strict";

  const film = document.getElementById("filme");
  const watch = document.querySelector("[data-watch]");
  const player = film.querySelector(".screen");
  const clip = document.querySelector(".photogram video");

  // O link direto continua disponível se o navegador não suportar o diálogo.
  if (typeof film.showModal === "function") {
    watch.setAttribute("aria-haspopup", "dialog");
    watch.addEventListener("click", event => {
      if (event.altKey || event.metaKey || event.shiftKey || event.ctrlKey) return;
      event.preventDefault();
      clip.pause();
      const frame = document.createElement("iframe");
      frame.title = "Coelho Vermelho";
      frame.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.src = "https://player.vimeo.com/video/1182281611?autoplay=1&dnt=1&title=0&byline=0&portrait=0";
      player.replaceChildren(frame);
      film.showModal();
    });
    film.querySelector("[data-close]").addEventListener("click", () => film.close());
    film.addEventListener("click", event => {
      if (event.target !== film) return;
      const box = film.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) film.close();
    });
    film.addEventListener("close", () => {
      player.replaceChildren();
      watch.focus({ preventScroll: true });
    });
  }

  // O trecho de 92 quadros começa aos 97,08 segundos do curta.
  const fps = 25;
  const startTime = 97.08;
  const transport = document.querySelector(".transport");
  const play = transport.querySelector("[data-play]");
  const label = play.querySelector("span");
  const slider = transport.querySelector("input");
  const clock = transport.querySelector("output");
  const clipError = document.querySelector(".clip-error");
  const lastFrame = Number(slider.max);
  let tick = 0;
  let request = 0;
  let loading;

  function stamp(frame) {
    const seconds = Math.floor(startTime + frame / fps);
    const time = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
    clock.value = time;
    slider.setAttribute("aria-valuetext", time + ", quadro " + (frame + 1) + " de " + (lastFrame + 1));
    slider.style.setProperty("--played", (frame / lastFrame * 100) + "%");
  }

  function update() {
    const frame = Math.min(Math.round(clip.currentTime * fps), lastFrame);
    slider.value = frame;
    stamp(frame);
    if (!clip.paused) tick = requestAnimationFrame(update);
  }

  // Uma única leitura sob demanda permite buscar quadros mesmo sem HTTP Range.
  function loadClip() {
    if (loading) return loading;
    clipError.textContent = "";
    loading = fetch(clip.dataset.src).then(response => {
      if (!response.ok) throw new Error("Trecho indisponível");
      return response.blob();
    }).then(data => new Promise((resolve, reject) => {
      clip.onloadedmetadata = resolve;
      clip.onerror = reject;
      clip.muted = true;
      clip.src = URL.createObjectURL(data);
      clip.load();
    })).catch(error => {
      if (clip.src.startsWith("blob:")) URL.revokeObjectURL(clip.src);
      loading = null;
      clipError.textContent = "O trecho não abriu. Você pode assistir ao curta no Vimeo.";
      throw error;
    });
    return loading;
  }

  play.addEventListener("click", async () => {
    const action = ++request;
    if (!clip.paused) {
      clip.pause();
      return;
    }
    label.textContent = "Carregando";
    try {
      await loadClip();
      if (action !== request || film.open || document.hidden) return;
      if (clip.ended || clip.currentTime >= lastFrame / fps) clip.currentTime = 0;
      await clip.play();
    } catch (error) {
      if (error.name !== "AbortError") clipError.textContent = "O trecho não abriu. Você pode assistir ao curta no Vimeo.";
    } finally {
      if (clip.paused) label.textContent = "Ver movimento";
    }
  });
  slider.addEventListener("input", async () => {
    const action = ++request;
    cancelAnimationFrame(tick);
    clip.pause();
    const target = slider.valueAsNumber;
    stamp(target);
    try {
      await loadClip();
    } catch {
      return;
    }
    if (action === request) clip.currentTime = target / fps;
  });
  clip.addEventListener("loadeddata", () => clip.classList.add("loaded"));
  clip.addEventListener("playing", () => {
    label.textContent = "Pausar";
    play.classList.add("playing");
    cancelAnimationFrame(tick);
    update();
  });
  clip.addEventListener("pause", () => {
    cancelAnimationFrame(tick);
    label.textContent = clip.ended ? "Rever plano" : "Ver movimento";
    play.classList.remove("playing");
  });
  clip.addEventListener("ended", () => {
    label.textContent = "Rever plano";
    update();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clip.pause();
  });
  stamp(0);
  transport.hidden = false;

  const lines = document.querySelector("[data-lines]");
  const perspective = document.getElementById("perspectiva");
  const corridor = document.querySelector('[data-still="0"]');
  const photo = corridor.querySelector("img");
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");

  // Um único ciclo, quando a foto já carregou e a maior parte do plano está à vista.
  let observer;
  let inView = false;
  function stopWatching() {
    observer?.disconnect();
    observer = null;
    photo.removeEventListener("load", startPerspective);
    document.removeEventListener("visibilitychange", startPerspective);
  }
  function startPerspective() {
    if (!observer || !inView || !photo.naturalWidth || document.hidden || corridor.hidden) return;
    stopWatching();
    if (motion.matches) perspective.classList.add("compor");
  }
  if (window.IntersectionObserver && motion.matches) {
    const threshold = .65;
    observer = new IntersectionObserver(entries => {
      inView = entries[entries.length - 1].intersectionRatio >= threshold;
      startPerspective();
    }, { threshold });
    observer.observe(corridor);
    photo.addEventListener("load", startPerspective);
    document.addEventListener("visibilitychange", startPerspective);
  }

  lines.addEventListener("click", () => {
    stopWatching();
    const show = perspective.hasAttribute("hidden");
    perspective.classList.remove("compor");
    perspective.classList.toggle("desenhar", show && motion.matches);
    perspective.toggleAttribute("hidden", !show);
    lines.setAttribute("aria-expanded", String(show));
    lines.querySelector("span").textContent = show ? "Ocultar linhas" : "Ver linhas de fuga";
  });
  perspective.addEventListener("animationend", event => {
    if (event.animationName === "recompor") perspective.classList.remove("compor");
    if (event.animationName === "convergir") perspective.classList.remove("desenhar");
  });

  const shots = [...document.querySelectorAll("[data-shot]")];
  const stills = document.querySelectorAll("[data-still]");
  const notes = document.querySelectorAll("[data-notes]");
  function showShot(index) {
    if (index !== 0) {
      stopWatching();
      perspective.classList.remove("compor", "desenhar");
    }
    // Reservar o lugar do botão evita deslocar o plano nas telas estreitas.
    lines.style.visibility = index === 0 ? "visible" : "hidden";
    shots.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(index === i));
      stills[i].hidden = index !== i;
      notes[i].hidden = index !== i;
    });
  }
  const directions = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  shots.forEach((button, i) => {
    button.addEventListener("click", () => showShot(i));
    button.addEventListener("keydown", event => {
      const direction = directions[event.key];
      if (!direction) return;
      event.preventDefault();
      const next = (i + direction + shots.length) % shots.length;
      showShot(next);
      shots[next].focus({ preventScroll: true });
    });
  });

  // A imagem do corte fica no template até o clique em “Revelar o corte”.
  const reveal = document.querySelector("[data-reveal]");
  const reflected = document.getElementById("reflexo");
  const caption = document.querySelector(".mirror figcaption");
  const before = caption.lastElementChild.textContent;
  const warning = document.getElementById("warning");
  const message = warning.textContent;
  const mirrorError = document.querySelector(".mirror-error");

  function changeMirror(open) {
    reflected.hidden = !open;
    reveal.setAttribute("aria-expanded", String(open));
    reveal.querySelector("span").textContent = open ? "Voltar ao reflexo" : "Revelar o corte";
    warning.textContent = open ? "Compare a posição da pia e da divisória." : message;
    caption.firstElementChild.textContent = open ? "00:51" : "00:47";
    caption.lastElementChild.textContent = open ? "O rapaz recua. Outra pessoa ocupa o lugar do reflexo." : before;
    document.querySelector(".comparison > picture").setAttribute("aria-hidden", String(open));
  }
  reveal.addEventListener("click", async () => {
    if (!reflected.hidden) return changeMirror(false);
    if (reveal.getAttribute("aria-busy") === "true") return;
    mirrorError.textContent = "";
    reveal.setAttribute("aria-busy", "true");
    try {
      if (!reflected.firstElementChild) {
        reflected.append(document.getElementById("next-shot").content.cloneNode(true));
        await reflected.querySelector("img").decode();
      }
      changeMirror(true);
    } catch {
      reflected.replaceChildren();
      mirrorError.textContent = "O plano não carregou. Tente de novo.";
    } finally {
      reveal.removeAttribute("aria-busy");
    }
  });

  window.addEventListener("pagehide", event => {
    request++;
    clip.pause();
    if (!event.persisted && clip.src.startsWith("blob:")) URL.revokeObjectURL(clip.src);
    if (!reflected.hidden) changeMirror(false);
  });
})();
