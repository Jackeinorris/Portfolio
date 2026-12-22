(() => {
  const contact = document.getElementById("contact");
  if (!contact) return;

  // O texto e as ações ficam disponíveis enquanto o navegador carrega a montagem.
  const montage = contact.querySelector(".montage");
  if (montage) {
    montage.dataset.loading = "";
    Promise.allSettled([...montage.querySelectorAll("img")].map(async image => {
      if (!image.complete) await new Promise(resolve => {
        image.addEventListener("load", resolve, { once: true });
        image.addEventListener("error", resolve, { once: true });
      });
      if (image.naturalWidth) await image.decode();
    })).then(() => delete montage.dataset.loading);
  }

  const button = contact.querySelector("[data-copy-email]");
  const label = button.querySelector("span");
  const address = contact.querySelector(".contact-email");
  const status = contact.querySelector(".contact-status");
  let timer;
  let busy = false;
  button.hidden = false;

  function reset() {
    clearTimeout(timer);
    button.classList.remove("copied");
    label.textContent = "Copiar e-mail";
    status.textContent = "";
  }

  button.addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    reset();
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      button.classList.add("copied");
      label.textContent = "Copiado";
      status.textContent = "E-mail copiado.";
      timer = setTimeout(reset, 2400);
    } catch {
      // Sem permissão ou em HTTP na rede local, ofereça a seleção manual.
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "Selecione o endereço e use a opção de copiar do navegador.";
      timer = setTimeout(reset, 12000);
    } finally {
      busy = false;
    }
  });
})();
