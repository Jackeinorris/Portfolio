const email = "joaodias@jvdias.com";
const scenes = {
  "projects/maquina-de-guerra.html": "maquina-de-guerra-confete-depois",
  "projects/versao-brasileira.html": "versao-documentario-thumb",
  "projects/aprendi-vivendo.html": "aprendi-vivendo-ep3",
  "projects/vr-zen-garden.html": "zen-thumb",
  "projects/coelho-vermelho.html": "coelho-vermelho",
  "projects/ana-maria-braga.html": "frutap-luz",
  "projects/ana-maria-friboi.html": "friboi-equipe",
  "projects/breach-the-abyss.html": "breach-montreal",
};

function icon(shape, name = "") {
  return `<svg${name ? ` class="contact-${name}"` : ""} width="21" height="21" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>`;
}

const envelope = icon('<rect x="2" y="4.5" width="20" height="15" rx="2"/><path d="m3 6 9 7 9-7"/>');
const copy = icon('<rect x="8" y="8" width="12.5" height="13.5" rx="1.5"/><path d="M5 16H3.5A1 1 0 0 1 2.5 15V4A1.5 1.5 0 0 1 4 2.5h10a1 1 0 0 1 1 1V5"/>', "copy");
const tick = icon('<path d="m4.5 12 5 5L20 6.5"/>', "tick");
const pin = icon('<path d="M20 10c0 5.3-8 12-8 12S4 15.3 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.75"/>');
const arrow = icon('<path d="M5.5 18.5 18.5 5.5m-12 0h12v12"/>');
const place = `<span class="contact-place">${pin}São Paulo, SP</span>`;
const network = `<a class="contact-network" target="_blank" rel="noopener noreferrer" href="https://www.linkedin.com/in/JvDiasM">LinkedIn${arrow}</a>`;

function contactArt(file, picture) {
  if (file === "index.html") {
    return `<div class="montage" aria-hidden="true">
        ${picture("coelho-rosto")}
        ${picture(scenes["projects/maquina-de-guerra.html"])}
        ${picture("friboi-claquete")}
      </div>`;
  }
  const scene = scenes[file];
  return scene ? `<div class="contact-still" data-scene="${scene}" aria-hidden="true">${picture(scene)}</div>` : "";
}

export function renderContact(file, picture) {
  const art = contactArt(file, picture);
  return `    <section id="contact"${art ? "" : ' class="contact-plain"'} tabindex="-1" aria-labelledby="contact-title">${art ? "\n      " + art : ""}
      <div class="contact-content">
        <div>
          <h2 id="contact-title">Contato</h2>
          <p class="contact-email" dir="ltr">${email.replace("@", "<wbr><span>@</span>")}</p>
        </div>
        <div>
          <div class="contact-actions">
            <a href="mailto:${email}">${envelope}<span>Escrever e-mail</span></a>
            <button type="button" data-copy-email hidden>${copy}${tick}<span>Copiar e-mail</span></button>
          </div>
          <p class="contact-status" role="status" aria-atomic="true"></p>
          <div class="contact-details">${place}${network}</div>
        </div>
      </div>
    </section>`;
}
