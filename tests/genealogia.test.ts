import { test } from "node:test";
import assert from "node:assert/strict";
import { analisar, ancestralComum, ancestrais, anoDe, avisos, descendentes, geracoes, lacunas, linhaDoTempo, validar, type Arvore } from "../src/genealogia.ts";
import { arvoreDemo } from "../src/demo.ts";

test("anoDe extrai ano de AAAA e AAAA-MM-DD", () => {
  assert.equal(anoDe("1898"), 1898);
  assert.equal(anoDe("1902-03-04"), 1902);
  assert.equal(anoDe(undefined), null);
  assert.equal(anoDe("desconhecido"), null);
});

test("demo: 11 pessoas em 5 gerações, cônjuges alinhados", () => {
  const r = analisar(arvoreDemo());
  assert.equal(r.totalPessoas, 11);
  assert.equal(r.totalGeracoes, 5);
  assert.deepEqual(r.periodo, { primeiroNascimento: 1898, ultimoNascimento: 2012 });
  const gens = geracoes(arvoreDemo());
  assert.equal(gens.get("joao"), 0);
  assert.equal(gens.get("clara"), 1); // entrou por casamento, ao lado de Antônio
  assert.equal(gens.get("lucia"), 2);
  assert.equal(gens.get("alice"), 4);
});

test("fontes e cobertura da demo", () => {
  const r = analisar(arvoreDemo());
  assert.equal(r.fontes.total, 9);
  assert.equal(r.fontes.pessoasComFonte, 8);
  assert.equal(r.fontes.coberturaPct, 72.7);
});

test("longevidade média e maior da demo", () => {
  const r = analisar(arvoreDemo());
  assert.equal(r.longevidade?.mediaAnos, 80.5);
  assert.deepEqual(r.longevidade?.maior, { nome: "Maria Prado Almeida", idade: 86 });
});

test("ancestrais de Alice com distâncias", () => {
  const lista = ancestrais(arvoreDemo(), "alice");
  assert.equal(lista.length, 7);
  assert.deepEqual(lista[0], { id: "beatriz", nome: "Beatriz Almeida", distancia: 1 });
  assert.ok(lista.some((a) => a.id === "joao" && a.distancia === 4));
});

test("descendentes de João e Maria", () => {
  const lista = descendentes(arvoreDemo(), "joao");
  assert.ok(lista.some((d) => d.id === "alice" && d.distancia === 4));
  assert.ok(!lista.some((d) => d.id === "clara")); // cônjuge de filho não é descendente
});

test("ancestral comum mais próximo", () => {
  const comum = ancestralComum(arvoreDemo(), "beatriz", "helena");
  assert.ok(comum && ["antonio", "clara"].includes(comum.id));
  assert.equal(comum?.distanciaA, 2); // Beatriz → Pedro → Antônio/Clara
  assert.equal(comum?.distanciaB, 1); // Helena → Antônio/Clara
  assert.equal(ancestralComum(arvoreDemo(), "joao", "clara"), null);
});

test("lacunas: sem fonte, sem local e pais desconhecidos", () => {
  const lista = lacunas(arvoreDemo());
  assert.equal(lista.length, 14);
  assert.ok(lista.some((l) => l.pessoaId === "clara" && l.tipo === "sem-fonte"));
  assert.ok(lista.some((l) => l.pessoaId === "alice" && l.tipo === "pai-desconhecido"));
  assert.ok(!lista.some((l) => l.pessoaId === "joao" && l.tipo === "sem-fonte"));
});

test("lacuna sem falecimento usa ano de referência fixo", () => {
  const arvore: Arvore = { referenciaAno: 2026, pessoas: [{ id: "a", nome: "Antiga", nascimento: "1900", localNascimento: "X", fontes: [{ tipo: "foto", titulo: "t" }] }] };
  assert.ok(lacunas(arvore).some((l) => l.tipo === "sem-falecimento"));
});

test("linha do tempo ordenada com eventos registrados", () => {
  const linha = linhaDoTempo(arvoreDemo());
  assert.equal(linha[0].ano, 1898);
  assert.ok(linha.some((i) => i.tipo === "casamento" && i.ano === 1921));
  for (let i = 1; i < linha.length; i++) assert.ok(linha[i].ano >= linha[i - 1].ano);
});

test("validação: duplicado, referência desconhecida e ciclo", () => {
  assert.ok(validar({ pessoas: [{ id: "a", nome: "A" }, { id: "a", nome: "B" }] }).some((e) => e.includes("duplicado")));
  assert.ok(validar({ pessoas: [{ id: "a", nome: "A", paiId: "zzz" }] }).some((e) => e.includes("desconhecido")));
  const ciclo: Arvore = { pessoas: [{ id: "a", nome: "A", paiId: "b" }, { id: "b", nome: "B", paiId: "a" }] };
  assert.ok(validar(ciclo).some((e) => e.includes("ciclo")));
  assert.throws(() => analisar(ciclo), /ciclo/);
  assert.ok(validar({ pessoas: [] }).length > 0);
});

test("avisos cronológicos: genitor jovem demais", () => {
  const arvore: Arvore = { pessoas: [
    { id: "pai", nome: "Pai", nascimento: "2000" },
    { id: "filho", nome: "Filho", nascimento: "2010", paiId: "pai" },
  ] };
  assert.ok(avisos(arvore).some((a) => a.includes("10 anos")));
  assert.deepEqual(avisos(arvoreDemo()), []);
});

test("nascimentos por século", () => {
  const r = analisar(arvoreDemo());
  assert.equal(r.nascimentosPorSeculo["19"], 1);
  assert.equal(r.nascimentosPorSeculo["20"], 9);
  assert.equal(r.nascimentosPorSeculo["21"], 1);
});
