(() => {
  const shelf = document.querySelector(".shelf");
  if (!shelf) return;

  // Sem suporte a dialog, o link continua levando diretamente ao XML.
  const rss = shelf.querySelector("[data-rss]");
  const dialog = shelf.querySelector("dialog");
  if (dialog?.showModal) {
    const address = dialog.querySelector("input");
    const message = dialog.querySelector('[role="status"]');
    rss.setAttribute("aria-haspopup", "dialog");
    rss.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      message.textContent = "";
      dialog.showModal();
    });
    address.addEventListener("click", () => address.select());
    dialog.querySelector("[data-copy]").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(address.value);
        message.textContent = "Endereço copiado.";
      } catch {
        address.focus();
        address.select();
        message.textContent = "Endereço selecionado. Use a opção Copiar do seu dispositivo.";
      }
    });
  }

  const archive = shelf.querySelector("#arquivo");
  if (!archive) return;
  const stage = archive.querySelector("#destaque");
  const search = archive.querySelector('input[type="search"]');
  const filter = archive.querySelector("[data-filter]");
  const reset = archive.querySelector("[data-reset]");
  const count = archive.querySelector(".feedback [role=status]");
  const notice = archive.querySelector("[data-selection]");
  const heading = archive.querySelector("#collection");
  const wide = matchMedia("(min-width: 64em)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const normalize = (text) => text.toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const rows = Array.from(archive.querySelectorAll("li[data-entry]"), (item) => ({
    item,
    button: item.querySelector(".preview"),
    inline: item.querySelector(".inline"),
    words: normalize(item.dataset.search),
  }));
  const [latest, first] = rows;
  let active = first;
  let expanded = null;

  function updateRow(row) {
    const { button, inline } = row;
    const desktop = wide.matches;
    const selected = row === (desktop ? active : expanded);
    inline.hidden = desktop || !selected;
    button.setAttribute("aria-controls", desktop ? stage.id : inline.id);
    button.removeAttribute(desktop ? "aria-expanded" : "aria-pressed");
    button.setAttribute(desktop ? "aria-pressed" : "aria-expanded", String(selected));
    button.querySelector("span").textContent = !selected ? "Prévia" : desktop ? "Em foco" : "Fechar";
    button.title = desktop ? "Mostrar em destaque" : selected ? "Fechar prévia" : "Ver pergunta";
    button.hidden = false;
  }

  function select(row) {
    if (active === row) return;
    const previous = active;
    active = row;
    stage.replaceChildren(row.item.querySelector("template").content.cloneNode(true));
    updateRow(previous);
    updateRow(row);
  }

  function preview(row) {
    if (wide.matches) {
      select(row);
      notice.textContent = "Em destaque. " + stage.querySelector("h3").textContent + ". " +
        stage.querySelector(".question").textContent;
      // Mesmo na primeira linha, mantenha a pergunta e o botão acionado à vista.
      const overflow = stage.querySelector(".read").getBoundingClientRect().bottom + 16 - innerHeight;
      const header = document.querySelector(".site-header").getBoundingClientRect();
      const room = row.button.getBoundingClientRect().top - Math.max(0, header.bottom) - 16;
      if (overflow > 0 && room > 0) {
        window.scrollBy({ top: Math.min(room, overflow), behavior: reduced.matches ? "instant" : "smooth" });
      }
      return;
    }
    // Compense o recolhimento de uma prévia anterior sem tirar a linha do dedo.
    const top = row.button.getBoundingClientRect().top;
    const previous = expanded;
    expanded = previous === row ? null : row;
    if (previous) updateRow(previous);
    if (expanded) updateRow(expanded);
    const delta = row.button.getBoundingClientRect().top - top;
    if (delta) window.scrollBy({ top: delta, behavior: "instant" });
    if (expanded) row.item.scrollIntoView({ block: "nearest", behavior: "instant" });
  }

  function applyFilters() {
    const terms = normalize(search.value).split(" ").filter(Boolean);
    const choice = filter.value;
    const filtering = !!(terms.length || choice);
    let matches = 0;
    let firstMatch;
    for (const row of rows) {
      const { time, stills, topic } = row.item.dataset;
      const include = choice === "breve" ? Number(time) <= 5 :
        choice === "ilustrado" ? Number(stills) > 0 : !choice || choice === topic;
      // A edição mais recente já está acima da lista, mas participa de toda busca.
      row.item.hidden = (!filtering && row === latest) || !include ||
        !terms.every((term) => row.words.includes(term));
      if (!row.item.hidden) {
        firstMatch ??= row;
        matches++;
      }
    }
    heading.textContent = filtering ? "Resultados" : "Anteriores";
    reset.hidden = !filtering;
    count.textContent = !filtering ? "" : !matches ? "Nenhum ensaio encontrado." :
      matches === 1 ? "1 ensaio" : matches + " ensaios";
    stage.classList.toggle("no-match", !matches);
    if (expanded?.item.hidden) {
      const previous = expanded;
      expanded = null;
      updateRow(previous);
    }
    if (wide.matches && firstMatch && (!filtering || active.item.hidden)) select(firstMatch);
  }

  for (const row of rows) {
    row.button.addEventListener("click", () => preview(row));
    updateRow(row);
  }
  archive.querySelector(".tools").hidden = false;
  search.addEventListener("input", applyFilters);
  filter.addEventListener("change", applyFilters);
  reset.addEventListener("click", () => {
    search.value = filter.value = "";
    applyFilters();
    search.focus({ preventScroll: true });
  });
  wide.addEventListener("change", () => {
    if (wide.matches) {
      select(expanded || rows.find((row) => !row.item.hidden) || first);
      expanded = null;
    }
    rows.forEach(updateRow);
  });
  matchMedia("(orientation: landscape)").addEventListener("change", () => {
    requestAnimationFrame(() => {
      if (!wide.matches && expanded) expanded.item.scrollIntoView({ block: "center", behavior: "instant" });
    });
  });
  new ResizeObserver(() => {
    stage.style.setProperty("--stage-height", stage.offsetHeight + "px");
  }).observe(stage);

  // Salve por slug, pois um novo texto pode mudar as posições entre duas visitas.
  const saved = history.state?.essayIndex;
  if (saved) {
    search.value = saved.search;
    filter.value = saved.filter;
    applyFilters();
    const previous = rows.find((row) => !row.item.hidden && row.item.dataset.slug === saved.slug);
    if (previous && wide.matches) select(previous);
    if (previous && !wide.matches && saved.expanded) {
      expanded = previous;
      updateRow(previous);
    }
    document.fonts.ready.then(() => window.scrollTo({ top: saved.y, behavior: "instant" }));
  } else if (search.value || filter.value) {
    applyFilters();
  }
  shelf.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link || !link.closest(".latest, #arquivo") || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const essayIndex = {
      search: search.value, filter: filter.value, y: scrollY,
      slug: (wide.matches ? active : expanded)?.item.dataset.slug, expanded: !!expanded,
    };
    history.replaceState({ ...history.state, essayIndex }, "");
  });
})();
