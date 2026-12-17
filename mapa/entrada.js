// Independente do módulo do mapa. Uma falha no download precisa deixar uma saída.
(() => {
  const start = document.getElementById("map-start");
  if (!start) return;
  const retry = start.querySelector("button");
  retry.addEventListener("click", () => location.reload());

  function notice(message) {
    start.querySelector("[role=status]").textContent = message;
    retry.hidden = false;
  }

  const slow = setTimeout(() => notice("O mapa está demorando para abrir."), 8000);
  // DOMContentLoaded aguarda os módulos, mas a montagem do React pode vir depois.
  document.addEventListener("DOMContentLoaded", () => {
    clearTimeout(slow);
    if (start.isConnected && !start.hasAttribute("data-mounting")) {
      notice("Não foi possível abrir o mapa.");
    }
  }, { once: true });
})();
