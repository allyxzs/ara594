// Gráfico SVG determinístico: a árvore desenhada em papel envelhecido,
// galhos à tinta e molduras ovais sépia com retratos fictícios desenhados
// (silhuetas, sem fotos reais). Gerado pelo próprio código.
import { anoDe, geracoes, indice, type Arvore, type Pessoa } from "./genealogia.ts";
import { arvoreDemo } from "./demo.ts";

function esc(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Ordem de desenho: DFS a partir das raízes, filhos por ano de nascimento. */
function ordemDesenho(arvore: Arvore): Map<string, number> {
  const mapa = indice(arvore);
  const ordem = new Map<string, number>();
  let contador = 0;
  const visitar = (p: Pessoa) => {
    if (ordem.has(p.id)) return;
    ordem.set(p.id, contador++);
    const filhos = arvore.pessoas
      .filter((f) => f.paiId === p.id || f.maeId === p.id)
      .sort((a, b) => (anoDe(a.nascimento) ?? 9999) - (anoDe(b.nascimento) ?? 9999) || a.nome.localeCompare(b.nome));
    for (const f of filhos) visitar(f);
    for (const c of p.conjuges ?? []) { const conjuge = mapa.get(c); if (conjuge) visitar(conjuge); }
  };
  const raizes = arvore.pessoas
    .filter((p) => !p.paiId && !p.maeId)
    .sort((a, b) => (anoDe(a.nascimento) ?? 9999) - (anoDe(b.nascimento) ?? 9999) || a.nome.localeCompare(b.nome));
  for (const r of raizes) visitar(r);
  for (const p of arvore.pessoas) visitar(p);
  return ordem;
}

export function graficoSVG(arvore: Arvore = arvoreDemo()): string {
  const gens = geracoes(arvore);
  const ordem = ordemDesenho(arvore);
  const totalGeracoes = Math.max(...gens.values()) + 1;
  const porGeracao = Array.from({ length: totalGeracoes }, (_, g) =>
    arvore.pessoas.filter((p) => gens.get(p.id) === g)
      .sort((a, b) => (ordem.get(a.id) ?? 0) - (ordem.get(b.id) ?? 0)));
  const maxPorGeracao = Math.max(...porGeracao.map((g) => g.length));
  const largura = Math.max(760, maxPorGeracao * 190 + 80);
  const altura = 150 + totalGeracoes * 190;
  const pos = new Map<string, { x: number; y: number }>();
  porGeracao.forEach((grupo, g) => {
    grupo.forEach((p, i) => {
      const x = grupo.length === 1 ? largura / 2 : 110 + (i * (largura - 220)) / (grupo.length - 1);
      pos.set(p.id, { x: Math.round(x), y: 150 + g * 190 });
    });
  });
  const partes: string[] = [];
  partes.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}" role="img" aria-label="Árvore genealógica desenhada">`);
  partes.push(`<defs><radialGradient id="papel" cx="50%" cy="38%" r="85%"><stop offset="0%" stop-color="#f3e5c3"/><stop offset="70%" stop-color="#e8d3a5"/><stop offset="100%" stop-color="#d9bd85"/></radialGradient></defs>`);
  partes.push(`<rect width="${largura}" height="${altura}" fill="url(#papel)"/>`);
  partes.push(`<rect x="14" y="14" width="${largura - 28}" height="${altura - 28}" fill="none" stroke="#8a6a3b" stroke-width="2"/>`);
  partes.push(`<rect x="22" y="22" width="${largura - 44}" height="${altura - 44}" fill="none" stroke="#8a6a3b" stroke-width="0.8"/>`);
  partes.push(`<text x="${largura / 2}" y="58" text-anchor="middle" font-family="Georgia, serif" font-size="27" fill="#4a3418">${esc(arvore.familia ?? "Árvore genealógica")}</text>`);
  partes.push(`<text x="${largura / 2}" y="82" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="14" fill="#7a5a2e">retratos fictícios desenhados · ARA 594 Genealogia</text>`);
  // Galhos: curvas dos pais para cada filho + laço entre cônjuges.
  for (const p of arvore.pessoas) {
    const filho = pos.get(p.id) as { x: number; y: number };
    for (const ref of [p.paiId, p.maeId]) {
      if (!ref || !pos.has(ref)) continue;
      const pai = pos.get(ref) as { x: number; y: number };
      const meioY = Math.round((pai.y + filho.y) / 2);
      partes.push(`<path d="M ${pai.x} ${pai.y + 52} C ${pai.x} ${meioY}, ${filho.x} ${meioY}, ${filho.x} ${filho.y - 56}" fill="none" stroke="#6b4a26" stroke-width="2.4" stroke-linecap="round"/>`);
      partes.push(`<path d="M ${pai.x} ${pai.y + 52} C ${pai.x + 14} ${meioY - 18}, ${filho.x - 10} ${meioY + 16}, ${filho.x} ${filho.y - 56}" fill="none" stroke="#8a6a3b" stroke-width="1" opacity="0.55"/>`);
    }
  }
  const casaisVistos = new Set<string>();
  for (const p of arvore.pessoas) {
    for (const c of p.conjuges ?? []) {
      const chave = [p.id, c].sort().join("|");
      if (casaisVistos.has(chave) || !pos.has(c)) continue;
      casaisVistos.add(chave);
      const a = pos.get(p.id) as { x: number; y: number };
      const b = pos.get(c) as { x: number; y: number };
      if (a.y === b.y) partes.push(`<path d="M ${a.x + 40} ${a.y} Q ${Math.round((a.x + b.x) / 2)} ${a.y - 26} ${b.x - 40} ${b.y}" fill="none" stroke="#9c4a2f" stroke-width="1.8" stroke-dasharray="1 5" stroke-linecap="round"/>`);
    }
  }
  // Molduras ovais sépia com silhueta desenhada (varia por geração/ordem).
  for (const p of arvore.pessoas) {
    const { x, y } = pos.get(p.id) as { x: number; y: number };
    const g = gens.get(p.id) ?? 0;
    const tons = ["#c9a86a", "#b98d52", "#a87c44", "#96703c", "#846233"];
    const tom = tons[g % tons.length];
    const semFonte = (p.fontes ?? []).length === 0;
    partes.push(`<g data-pessoa="${esc(p.id)}">`);
    partes.push(`<ellipse cx="${x}" cy="${y}" rx="42" ry="54" fill="#f7ecd2" stroke="${tom}" stroke-width="4"/>`);
    partes.push(`<ellipse cx="${x}" cy="${y}" rx="35" ry="47" fill="#e6cf9f" stroke="#8a6a3b" stroke-width="1"/>`);
    partes.push(`<clipPath id="oval-${esc(p.id)}"><ellipse cx="${x}" cy="${y}" rx="34" ry="46"/></clipPath>`);
    partes.push(`<g clip-path="url(#oval-${esc(p.id)})"><rect x="${x - 34}" y="${y - 46}" width="68" height="92" fill="#dcc08d"/><circle cx="${x}" cy="${y - 12}" r="15" fill="#7a5a34"/><path d="M ${x - 24} ${y + 46} Q ${x} ${y + 8} ${x + 24} ${y + 46} Z" fill="#5d4225"/><path d="M ${x - 15} ${y - 22} Q ${x} ${y - 34} ${x + 15} ${y - 22} L ${x + 13} ${y - 12} Q ${x} ${y - 20} ${x - 13} ${y - 12} Z" fill="#4a3418"/></g>`);
    if (semFonte) partes.push(`<circle cx="${x + 36}" cy="${y - 44}" r="10" fill="#9c4a2f"/><text x="${x + 36}" y="${y - 40}" text-anchor="middle" font-family="Georgia, serif" font-size="13" fill="#f7ecd2">?</text>`);
    const anos = `${anoDe(p.nascimento) ?? "?"}–${anoDe(p.falecimento) ?? ""}`;
    partes.push(`<rect x="${x - 88}" y="${y + 58}" width="176" height="42" fill="#f0dfb6" opacity="0.92"/>`);
    partes.push(`<text x="${x}" y="${y + 74}" text-anchor="middle" font-family="Georgia, serif" font-size="14.5" fill="#4a3418">${esc(p.nome)}</text>`);
    partes.push(`<text x="${x}" y="${y + 92}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="12.5" fill="#7a5a2e">${anos}</text>`);
    partes.push(`</g>`);
  }
  partes.push(`<text x="${largura / 2}" y="${altura - 34}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="13" fill="#7a5a2e">selo “?” = pessoa ainda sem fonte citada · gerado localmente pelo ARA 594</text>`);
  partes.push(`</svg>`);
  return partes.join("\n") + "\n";
}
