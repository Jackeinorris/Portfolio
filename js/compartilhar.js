// O endereço do preview, parâmetros de campanha e âncoras ficam fora da mensagem.
(() => {
  const host = document.getElementById("compartilhar");
  const url = document.querySelector('link[rel="canonical"]')?.href;
  if (!host || !url) return;

  const postal = host.dataset.postal;
  const action = document.createElement("button");
  action.type = "button";
  action.dataset.share = "";

  if (postal) {
    const meta = (property) => document.querySelector(`meta[property="${property}"]`).content;
    const image = new URL(meta("og:image")).pathname;
    action.innerHTML = `
      <picture class="share-print">
        <source type="image/webp">
        <img loading="lazy" decoding="async" fetchpriority="low" width="1200" height="630" alt="">
      </picture>
      <span class="share-copy">
        <span class="share-title"></span>
        <span class="share-credit"></span>
        <span class="share-action"></span>
      </span>`;
    action.querySelector("source").srcset = image.replace(/\.jpg$/, ".webp");
    action.querySelector("img").src = image;
    const title = meta("og:title").split(" | ")[0];
    action.querySelector(".share-title").textContent = title.replace(" & ", "\n& ");
    action.querySelector(".share-credit").textContent = postal;
  } else {
    action.innerHTML = '<span class="share-action"></span>';
  }

  const verb = action.querySelector(".share-action");
  verb.innerHTML = `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
    <path/></svg><span></span>`;
  const icons = {
    copy: "m10 13 4-4m-6.5 1.5-2 2a4.25 4.25 0 1 0 6 6l2-2m3-3 2-2a4.25 4.25 0 1 0-6-6l-2 2",
    share: "M12 15V2.75M7.5 7.25 12 2.75l4.5 4.5M6.5 10H5a1.5 1.5 0 0 0-1.5 1.5v8A1.5 1.5 0 0 0 5 21h14a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 19 10h-1.5",
    copied: "M4 12.5 9.5 18 20 6",
  };
  const status = document.createElement("span");
  status.dataset.shareStatus = "";
  status.className = "share-sr";
  status.setAttribute("role", "status");
  const touch = matchMedia("(pointer: coarse)");
  let pending = false;
  let timer;

  function nativeShare() {
    if (!touch.matches || !navigator.share) return false;
    try {
      return !navigator.canShare || navigator.canShare({ url });
    } catch {
      return false;
    }
  }

  function update(copied = false) {
    const share = nativeShare();
    const text = copied ? "Link copiado" : share ? "Compartilhar" : "Copiar link";
    const subject = postal ? "projeto" : "ensaio";
    const label = share ? `Compartilhar ${subject}` : `Copiar link do ${subject}`;
    action.setAttribute("aria-label", copied ? text : label);
    action.classList.toggle("share-confirmed", copied);
    verb.querySelector("path").setAttribute("d", icons[copied ? "copied" : share ? "share" : "copy"]);
    verb.querySelector("span").textContent = text;
    status.textContent = copied ? text : "";
  }

  // Em HTTP na rede local, o navegador pode oferecer apenas a cópia por seleção.
  async function copyLink() {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return true;
    }
    const field = document.createElement("textarea");
    field.value = url;
    field.readOnly = true;
    field.className = "share-sr";
    document.body.append(field);
    try {
      field.focus({ preventScroll: true });
      field.select();
      field.setSelectionRange(0, url.length);
      return document.execCommand("copy");
    } finally {
      field.remove();
      action.focus({ preventScroll: true });
    }
  }

  function manualCopy(shareFailed) {
    const dialog = document.createElement("dialog");
    dialog.id = "share-manual";
    dialog.setAttribute("aria-labelledby", "share-heading");
    dialog.setAttribute("aria-describedby", "share-help");
    dialog.innerHTML = `
      <div>
        <h2 id="share-heading">Copiar link</h2>
        <form method="dialog"><button aria-label="Fechar">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"
            stroke="currentColor" stroke-width="1.6"><path d="m5 5 14 14M19 5 5 19"/></svg>
        </button></form>
      </div>
      <p id="share-help"></p>
      <input type="url" readonly autofocus aria-label="Link público" spellcheck="false">`;
    dialog.querySelector("p").textContent = shareFailed
      ? "Não foi possível abrir o menu de compartilhamento. Copie o endereço abaixo."
      : "A cópia automática falhou. Copie o endereço abaixo.";
    const field = dialog.querySelector("input");
    field.value = url;
    field.addEventListener("click", () => field.select());
    dialog.addEventListener("close", () => {
      dialog.remove();
      action.focus({ preventScroll: true });
    });
    dialog.addEventListener("click", event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
    document.body.append(dialog);
    dialog.showModal();
    field.select();
  }

  action.addEventListener("click", async () => {
    if (pending) return;
    pending = true;
    clearTimeout(timer);
    update();
    const share = nativeShare();
    try {
      if (share) {
        await navigator.share({ url });
      } else if (await copyLink()) {
        update(true);
        timer = setTimeout(update, 2400);
      } else {
        manualCopy(false);
      }
    } catch (error) {
      if (!share || error.name !== "AbortError") manualCopy(share);
    } finally {
      pending = false;
    }
  });
  touch.addEventListener("change", () => update());
  update();
  host.append(action, status);
  host.hidden = false;
})();
