// Amostra de leitura no navegador. O roteiro de teste existe apenas nesta página.
const demo = document.querySelector(".prompter-demo");
const reader = demo.querySelector("#demo-reader");
const script = demo.querySelector("#demo-script");
const example = script.textContent;
const play = demo.querySelector("#demo-play");
const speed = demo.querySelector("#demo-speed");
const mirror = demo.querySelector("#demo-mirror");
const edit = demo.querySelector("#demo-edit");
const editor = demo.querySelector("#demo-editor");
const text = demo.querySelector("#demo-text");
const apply = demo.querySelector("#demo-apply");

let frame = 0;
let previousTime = 0;
let offset = 0;
let end = 0;
let lineHeight = 0;

function position() {
  script.style.transform = "translateY(" + (-offset - lineHeight / 2) + "px)";
}

function updatePlay() {
  const label = frame ? "Pausar" : !offset ? "Iniciar" : offset >= end ? "Repetir" : "Retomar";
  play.querySelector("span").textContent = label;
  play.classList.toggle("playing", Boolean(frame));
}

function measure() {
  if (reader.hidden) return;
  const fraction = end ? offset / end : 0;
  lineHeight = parseFloat(getComputedStyle(script).lineHeight);
  // A primeira e a última linha passam pelo mesmo ponto de leitura.
  end = Math.max(lineHeight, script.offsetHeight - lineHeight);
  offset = fraction * end;
  position();
}

function pause() {
  cancelAnimationFrame(frame);
  frame = 0;
  updatePlay();
}

function reset() {
  offset = 0;
  pause();
  position();
}

function tick(time) {
  const elapsed = Math.max(0, Math.min(80, time - previousTime));
  previousTime = time;
  offset = Math.min(end, offset + elapsed * speed.valueAsNumber * lineHeight / 2200);
  position();
  if (offset >= end) pause();
  else frame = requestAnimationFrame(tick);
}

play.addEventListener("click", () => {
  if (frame) return pause();
  if (offset >= end) reset();
  previousTime = performance.now();
  frame = requestAnimationFrame(tick);
  updatePlay();
});
demo.querySelector("#demo-reset").addEventListener("click", reset);

function showSpeed() {
  const value = speed.valueAsNumber.toLocaleString("pt-BR");
  demo.querySelector("output").value = value + "×";
  speed.setAttribute("aria-valuetext", value + (speed.valueAsNumber === 1 ? " vez" : " vezes"));
}
speed.addEventListener("input", showSpeed);
mirror.addEventListener("click", () => {
  const active = demo.querySelector(".demo-screen").classList.toggle("mirrored");
  mirror.setAttribute("aria-pressed", String(active));
});

function validateText() {
  apply.disabled = !text.value.trim();
}

function fillEditor(value) {
  text.value = value;
  validateText();
  text.focus();
  text.setSelectionRange(0, 0);
  text.scrollTop = 0;
}

edit.addEventListener("click", () => {
  pause();
  reader.hidden = edit.hidden = true;
  editor.hidden = false;
  fillEditor(script.textContent);
});

function closeEditor() {
  editor.hidden = true;
  reader.hidden = edit.hidden = false;
  measure();
  edit.focus({ preventScroll: true });
}

text.addEventListener("input", validateText);
editor.addEventListener("keydown", event => {
  if (event.key === "Escape") closeEditor();
});
demo.querySelector("#demo-cancel").addEventListener("click", closeEditor);
demo.querySelector("#demo-example").addEventListener("click", () => fillEditor(example));
apply.addEventListener("click", () => {
  script.textContent = text.value.trim();
  closeEditor();
  reset();
  play.focus({ preventScroll: true });
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) pause();
}).observe(demo);
new ResizeObserver(measure).observe(script);
edit.hidden = demo.querySelector(".demo-controls").hidden = false;
showSpeed();
measure();
