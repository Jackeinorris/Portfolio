// Um único ponto de criação para os vídeos da home e dos projetos.
(() => {
  function frameFor({ youtube, vimeo }, title, home = false) {
    const frame = document.createElement("iframe");
    frame.title = title;
    frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture" + (home ? "; web-share" : "");
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    if (home) frame.loading = "lazy";
    frame.src = youtube
      ? `https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1&rel=0`
      : `https://player.vimeo.com/video/${vimeo}?autoplay=1&title=0&byline=0&portrait=0&dnt=1`;
    return frame;
  }

  // O botão interno é a única parada de teclado. A capa também aceita clique.
  for (const media of document.querySelectorAll(".work-lazy[data-youtube], .work-lazy[data-vimeo]")) {
    media.addEventListener("click", () => {
      const frame = frameFor(media.dataset, "Vídeo: " + media.dataset.title, true);
      const row = media.closest(".archive .work");
      row?.classList.add("work--playing");
      media.replaceChildren(frame);
      media.classList.remove("work-lazy");
      frame.focus({ preventScroll: !!row });
      if (row) {
        // Espere a linha assumir o tamanho do vídeo antes de ajustar a rolagem.
        requestAnimationFrame(() => frame.scrollIntoView({ block: "nearest", behavior: "instant" }));
      }
    }, { once: true });
  }

  // Reutilize o endereço público do link. Na home o gatilho aponta para os
  // créditos do trailer e o endereço do Vimeo fica dentro do diálogo.
  function sourceFor(link) {
    const url = new URL(link.href);
    if (url.origin === "https://vimeo.com" && /^\/\d+$/.test(url.pathname)) {
      return { vimeo: url.pathname.slice(1) };
    }
    const youtube = url.searchParams.get("v");
    if (url.origin === "https://www.youtube.com" && url.pathname === "/watch" && youtube && /^[\w-]+$/.test(youtube)) {
      return { youtube };
    }
  }

  for (const player of document.querySelectorAll("dialog [data-player]")) {
    const dialog = player.closest("dialog");
    if (!dialog.showModal) continue;
    const external = dialog.querySelector("[data-external]");
    if (!external) continue;
    const heading = dialog.querySelector("#now");
    const label = external.querySelector("span");
    let opener;

    for (const link of document.querySelectorAll("a[data-video]")) {
      if (link.dataset.video !== dialog.id) continue;
      const home = link.origin === location.origin;
      const source = sourceFor(home ? external : link);
      if (!source) continue;
      link.setAttribute("aria-haspopup", "dialog");
      link.addEventListener("click", event => {
        if (event.defaultPrevented || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
        event.preventDefault();
        opener = link;
        const title = link.dataset.film || dialog.getAttribute("aria-label");
        if (heading) heading.textContent = title;
        if (!home) external.href = link.href;
        if (label) label.textContent = source.youtube ? "Abrir no YouTube" : "Abrir no Vimeo";
        dialog.dispatchEvent(new Event("videoopen"));
        dialog.showModal();
        player.replaceChildren(frameFor(source, title, home));
      });
    }

    // O trailer da home já usa um formulário nativo com method="dialog".
    dialog.querySelector("[data-close]")?.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
    dialog.addEventListener("close", () => {
      if (dialog.open) return;
      player.replaceChildren();
      opener?.focus({ preventScroll: true });
    });
    window.addEventListener("pagehide", () => {
      if (dialog.open) {
        player.replaceChildren();
        dialog.close();
      }
    });
  }
})();
