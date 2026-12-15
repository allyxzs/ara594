import { test } from "node:test";
import assert from "node:assert/strict";
import { rodarDemo } from "../src/demo.ts";
import { graficoSVG } from "../src/grafico.ts";

test("demo determinística e com números conferidos", () => {
  const a = rodarDemo();
  assert.equal(a, rodarDemo());
  assert.match(a, /11 pessoas, 5 gerações/);
  assert.match(a, /72,7%/);
  assert.match(a, /Lacunas de pesquisa \(14\)/);
  assert.match(a, /fictícia/);
});

test("grafico SVG determinístico com molduras ovais e selo de lacuna", () => {
  const svg = graficoSVG();
  assert.equal(svg, graficoSVG());
  assert.match(svg, /^<svg /);
  assert.match(svg, /<ellipse/);
  assert.match(svg, /João Almeida/);
  assert.match(svg, /Alice Almeida/);
  assert.match(svg, /retratos fictícios desenhados/);
  assert.equal((svg.match(/data-pessoa=/g) ?? []).length, 11);
});
