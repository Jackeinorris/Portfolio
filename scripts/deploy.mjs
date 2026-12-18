// Publica o site só a partir de um estado que já está no GitHub.
//
//   npm run deploy               confere o git, gera o site, roda os testes e publica
//   npm run deploy -- --check    faz todas as verificações, sem publicar
//
// O pacote, o Worker e a configuração saem do mesmo commit aprovado. Em outubro
// de 2026 uma pasta desatualizada desfez quatro commits do mapa na produção.
import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runWrangler, saveManifest, withSitePackage } from "./package-site.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const REMOTE = "origin";
export const BRANCH = "master";
const MAX_LISTED = 15;

function git(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

function firstLine(error) {
  return String(error.stderr || error.message).trim().split("\n")[0];
}

function listed(lines) {
  const shown = lines.slice(0, MAX_LISTED).map((line) => `      ${line}`);
  if (lines.length > MAX_LISTED) shown.push(`      … e mais ${lines.length - MAX_LISTED}`);
  return shown.join("\n");
}

const lines = (text) => text.split(/\r?\n/).filter(Boolean);

// Arquivos cujo conteúdo difere do último commit (modificados, apagados, adicionados) e arquivos novos
// não ignorados. Compara conteúdo com `git diff`, e não com `git status`: no Windows (core.autocrlf=true)
// o checkout grava CRLF e o build regrava em LF; o conteúdo é o mesmo, mas o tamanho muda, e o
// `git status` passa a acusar "modificado" sem olhar o conteúdo.
export function pendingChanges(cwd) {
  const tracked = lines(git(cwd, ["diff", "--name-status", "--no-renames", "HEAD"]))
    .map((line) => line.replace("\t", " "));
  const untracked = lines(git(cwd, ["ls-files", "--others", "--exclude-standard"]))
    .map((file) => `?? ${file}`);
  return [...tracked, ...untracked];
}

// Lista o que impede o deploy; vazia = a pasta é exatamente o remote/branch.
export function checkRepo(cwd, { remote = REMOTE, branch = BRANCH, expectedCommit } = {}) {
  const problems = [];
  let current;
  try {
    current = git(cwd, ["rev-parse", "--abbrev-ref", "HEAD"]).trim();
  } catch {
    return ["Esta pasta não é um repositório git."];
  }
  if (current !== branch) {
    problems.push(`Você está em "${current}", e o deploy só sai do "${branch}". Rode: git switch ${branch}`);
  }

  try {
    git(cwd, ["fetch", "--quiet", remote, `+refs/heads/${branch}:refs/remotes/${remote}/${branch}`]);
  } catch (error) {
    problems.push(`Não consegui consultar o ${remote} (${firstLine(error)}). Sem isso não dá para saber se a pasta está em dia com o GitHub.`);
    return problems;
  }

  if (git(cwd, ["rev-parse", "--abbrev-ref", "HEAD"]).trim() !== current) {
    problems.push("A branch mudou durante a consulta ao GitHub.");
  }
  const head = git(cwd, ["rev-parse", "HEAD"]).trim();
  if (expectedCommit && head !== expectedCommit) {
    problems.push("O commit mudou durante a verificação. Reinicie o processo para testar a nova versão.");
  }
  const changes = pendingChanges(cwd);
  if (changes.length) {
    problems.push(`Há mudanças que não estão em commit:\n${listed(changes)}\n    Faça commit (ou desfaça) e rode de novo.`);
  }
  const [ahead, behind] = git(cwd, ["rev-list", "--left-right", "--count", `${head}...refs/remotes/${remote}/${branch}`])
    .trim().split(/\s+/).map(Number);
  if (behind) {
    problems.push(`A pasta está ${behind} commit(s) atrás do ${remote}/${branch}. Publicar agora desfaria no ar o que já está lá. Rode: git pull --rebase`);
  }
  if (ahead) {
    problems.push(`Há ${ahead} commit(s) que ainda não estão no ${remote}. Envie antes, senão um deploy feito de outro lugar os desfaz. Rode: git push`);
  }
  return problems;
}

function fail(messages) {
  console.error(`\n✖ Deploy cancelado; nada foi publicado.\n${messages.map((m) => `  - ${m}`).join("\n")}`);
  process.exit(1);
}

function step(label, command, args, options = {}) {
  console.log(`\n▸ ${label}`);
  return spawnSync(command, args, { cwd: ROOT, stdio: "inherit", ...options }).status === 0;
}

function main() {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== "--check")) fail(["Use npm run deploy ou npm run deploy -- --check."]);
  const checkOnly = args.includes("--check");
  const commit = git(ROOT, ["rev-parse", "HEAD"]).trim();
  const short = commit.slice(0, 7);

  console.log(`▸ Conferindo a pasta contra o ${REMOTE}/${BRANCH}`);
  const problems = checkRepo(ROOT, { expectedCommit: commit });
  if (problems.length) fail(problems);

  if (!step("Gerando o site", process.execPath, [path.join("scripts", "build-site.mjs")])) fail(["O build falhou."]);
  const changed = pendingChanges(ROOT);
  if (changed.length) {
    fail([`O build mudou arquivos que não estão em commit:\n${listed(changed)}\n    Faça commit, git push e rode de novo.`]);
  }

  // shell: o npm é um .cmd no Windows e não roda sem shell.
  if (!step("Rodando os testes", "npm test", [], { shell: true })) fail(["Os testes falharam."]);

  try {
    console.log(`\n▸ Montando e validando o pacote do commit ${short}`);
    withSitePackage(ROOT, commit, pkg => {
      saveManifest(pkg);
      console.log(`\n▸ Conferindo novamente o commit e o ${REMOTE}/${BRANCH}`);
      const final = checkRepo(ROOT, { expectedCommit: commit });
      if (final.length) throw new Error(final.join("\n"));
      if (checkOnly) {
        console.log(`\n✔ Tudo em ordem para publicar o commit ${short} (--check: nada foi publicado).`);
        return;
      }
      console.log(`\n▸ Publicando o commit ${short}`);
      runWrangler(pkg.dir, ["deploy"]);
      console.log(`\n✔ Publicado o commit ${short}, o mesmo do ${REMOTE}/${BRANCH}.`);
    });
  } catch (error) {
    console.error("\n✖ Falha na verificação ou publicação:", error.message);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
