import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const rodar = (...args: string[]) => execFileSync(join(raiz, "bin", "ara594"), args, { cwd: raiz, encoding: "utf-8" });

test("CLI --version e demo", () => {
  assert.match(rodar("--version"), /ara594 1\.0\.0/);
  assert.match(rodar("demo"), /11 pessoas, 5 gerações/);
});

test("CLI analisar no exemplo JSON", () => {
  const resumo = JSON.parse(rodar("analisar", "exemplo/familia.json")) as { totalPessoas: number };
  assert.equal(resumo.totalPessoas, 11);
});

test("CLI ancestrais, comum, lacunas e linha-do-tempo", () => {
  assert.match(rodar("ancestrais", "alice"), /Beatriz Almeida/);
  assert.match(rodar("comum", "beatriz", "helena"), /Ancestral comum/);
  assert.match(rodar("lacunas"), /Lacunas de pesquisa \(14\)/);
  assert.match(rodar("linha-do-tempo"), /1898 \[nascimento\]/);
});

test("CLI grafico emite SVG", () => {
  assert.match(rodar("grafico"), /^<svg /);
});
