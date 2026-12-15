import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { criarServidor } from "../src/servidor.ts";
import { arvoreDemo } from "../src/demo.ts";

let servidor: Server;
let base = "";

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address() as { port: number };
  base = `http://127.0.0.1:${endereco.port}`;
});
after(() => servidor.close());

test("GET /api/health", async () => {
  const r = await fetch(`${base}/api/health`);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true, agente: "ara594", porta: 5940 });
});

test("GET /api/demo traz árvore e resumo", async () => {
  const corpo = await (await fetch(`${base}/api/demo`)).json() as { resumo: { totalPessoas: number; totalGeracoes: number } };
  assert.equal(corpo.resumo.totalPessoas, 11);
  assert.equal(corpo.resumo.totalGeracoes, 5);
});

test("POST /api/analisar com a árvore da demo", async () => {
  const r = await fetch(`${base}/api/analisar`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(arvoreDemo()) });
  assert.equal(r.status, 200);
  const corpo = await r.json() as { lacunas: unknown[] };
  assert.equal(corpo.lacunas.length, 14);
});

test("POST /api/parentes", async () => {
  const r = await fetch(`${base}/api/parentes`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: "alice" }) });
  const corpo = await r.json() as { ancestrais: unknown[]; descendentes: unknown[] };
  assert.equal(corpo.ancestrais.length, 7);
  assert.equal(corpo.descendentes.length, 0);
});

test("POST inválido vira 400 e rota desconhecida 404", async () => {
  const r = await fetch(`${base}/api/analisar`, { method: "POST", body: JSON.stringify({ pessoas: [] }) });
  assert.equal(r.status, 400);
  assert.equal((await fetch(`${base}/nada`)).status, 404);
});

test("página é a folha de papel envelhecido com retratos ovais", async () => {
  const html = await (await fetch(`${base}/`)).text();
  assert.match(html, /ARA 594 · Genealogia/);
  assert.match(html, /papel|folha/);
  assert.match(html, /data-pessoa="alice"/);
  assert.match(html, /Lacunas de pesquisa/);
  assert.doesNotMatch(html, /https?:\/\/cdn|googleapis/);
});
