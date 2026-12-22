// Os links e a indicação da seção já estão no HTML. O filete acompanha mouse e teclado.
(() => {
  const header = document.querySelector(".site-header");
  const wide = header.querySelector(".nav-wide");
  const track = wide.querySelector(".nav-track");
  const links = wide.querySelectorAll(".nav-links a");
  const hero = document.querySelector(".home .hero");
  const contact = document.querySelector(".home #contact");
  let hoveredLink = null;

  function syncTrack() {
    if (!wide.offsetWidth) {
      hoveredLink = null;
      return;
    }
    // A rolagem atualiza a seção ativa sem tirar o filete debaixo do mouse.
    const link = hoveredLink || wide.querySelector(".nav-links a:focus-visible") ||
      wide.querySelector(".nav-links a[aria-current]");
    track.style.width = (link?.offsetWidth ?? 0) + "px";
    if (link) track.style.transform = "translateX(" + link.offsetLeft + "px)";
  }

  function clearHover(event) {
    if (event.pointerType !== "mouse" || hoveredLink !== event.currentTarget) return;
    hoveredLink = null;
    syncTrack();
  }

  for (const link of links) {
    link.addEventListener("pointerenter", event => {
      if (event.pointerType !== "mouse") return;
      hoveredLink = link;
      syncTrack();
    });
    link.addEventListener("pointerleave", clearHover);
    link.addEventListener("pointercancel", clearHover);
    link.addEventListener("focus", syncTrack);
    link.addEventListener("blur", () => requestAnimationFrame(syncTrack));
  }

  const secondary = header.querySelector(".nav-compact .nav-links");
  const portrait = window.matchMedia("(orientation: portrait)");
  let retractable = false;
  let folded = false;
  let pivot = 0;

  function fold(value, y) {
    folded = value;
    pivot = y;
    header.classList.toggle("nav-folded", value);
  }

  // A correção de posição após redimensionar o texto não é um gesto de rolagem.
  header.addEventListener("readingposition", () => { pivot = scrollY; });

  function onScroll() {
    // Ignore o rebote nas extremidades e pequenos desvios durante o gesto.
    const bottom = document.documentElement.scrollHeight - innerHeight;
    const y = Math.max(0, Math.min(scrollY, bottom));
    if (folded) {
      pivot = Math.max(pivot, y);
      if (y <= 52 || pivot - y >= 20) fold(false, y);
    } else {
      pivot = Math.min(pivot, y);
      if (y >= header.offsetHeight && y - pivot >= 32 && !secondary.matches(":focus-within")) {
        fold(true, y);
      }
    }
  }

  // A segunda linha permanece na ordem de leitura e volta ao receber foco.
  secondary.addEventListener("focusin", () => {
    if (folded) fold(false, scrollY);
  });

  function measure() {
    const height = header.offsetHeight;
    const compact = !wide.offsetWidth;
    // Com texto ampliado ou links em mais linhas, deixe a barra rolar com a página.
    const canFold = compact && portrait.matches && height <= 104 && height <= innerHeight / 4;
    if (canFold !== retractable) {
      retractable = canFold;
      header.classList.toggle("nav-retractable", canFold);
      if (canFold) window.addEventListener("scroll", onScroll, { passive: true });
      else window.removeEventListener("scroll", onScroll);
      fold(canFold && scrollY >= height && !secondary.matches(":focus-within"), scrollY);
    }
    if (canFold) header.style.setProperty("--nav-row", secondary.offsetHeight + "px");
    header.classList.toggle("nav-static", !canFold && (compact || height > 96));
    const pinned = getComputedStyle(header).position === "sticky";
    // Reserve a altura aberta também nos saltos para cima.
    document.documentElement.style.setProperty("--nav-offset", (pinned ? height : 0) + "px");
    const compactHeight = canFold ? height - secondary.offsetHeight : height;
    document.documentElement.style.setProperty("--contact-offset", (pinned ? compactHeight : 0) + "px");
    syncTrack();
  }

  measure();
  if (window.ResizeObserver) new ResizeObserver(measure).observe(header);
  window.addEventListener("resize", measure);
  document.fonts.ready.then(() => {
    measure();
    requestAnimationFrame(() => header.classList.add("nav-ready"));
  });

  // Na home, os dois links locais acompanham a seção em leitura.
  if (hero && contact && window.IntersectionObserver) {
    function markSection() {
      const nearContact = contact.getBoundingClientRect().top < innerHeight * .85;
      const inProjects = hero.getBoundingClientRect().bottom <= header.offsetHeight + 16;
      const hash = nearContact ? "#contact" : inProjects ? "#works" : "";
      for (const link of header.querySelectorAll('a[href="#works"], a[href="#contact"]')) {
        if (link.hash === hash) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
      syncTrack();
    }
    const observer = new IntersectionObserver(markSection, { threshold: [0, .1, .2, .5, 1] });
    observer.observe(hero);
    observer.observe(contact);
    window.addEventListener("hashchange", markSection);
    markSection();
  }
})();
