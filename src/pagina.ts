// Página-objeto: folha de papel envelhecido com a árvore desenhada,
// galhos à tinta e molduras ovais sépia. Clicar num retrato abre a ficha
// da pessoa (registros, fontes e lacunas) ao lado, como anotação à margem.
import { analisar, indice } from "./genealogia.ts";
import { arvoreDemo } from "./demo.ts";
import { graficoSVG } from "./grafico.ts";

function esc(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function paginaHTML(): string {
  const arvore = arvoreDemo();
  const r = analisar(arvore);
  const mapa = indice(arvore);
  const fichas = arvore.pessoas.map((p) => {
    const lacunasPessoa = r.lacunas.filter((l) => l.pessoaId === p.id);
    return {
      id: p.id, nome: p.nome,
      anos: `${p.nascimento ?? "?"} – ${p.falecimento ?? "…"}`,
      local: p.localNascimento ?? "local desconhecido",
      pai: p.paiId ? mapa.get(p.paiId)?.nome : null,
      mae: p.maeId ? mapa.get(p.maeId)?.nome : null,
      fontes: (p.fontes ?? []).map((f) => `${f.tipo}: ${f.titulo}${f.ano ? ` (${f.ano})` : ""}`),
      lacunas: lacunasPessoa.map((l) => l.detalhe),
      notas: p.notas ?? "",
    };
  });
  const linha = r.linhaDoTempo.map((i) =>
    `<li><strong>${i.ano}</strong> <span class="tipo">${esc(i.tipo)}</span> ${esc(i.descricao)}</li>`).join("\n");
  const lacunasHtml = r.lacunas.slice(0, 10).map((l) =>
    `<li><button data-ficha="${esc(l.pessoaId)}">${esc(l.nome)}</button> — ${esc(l.detalhe)}</li>`).join("\n");
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 594 · Genealogia — árvore da família</title>
<style>
  body { margin:0; font-family: Georgia, "Times New Roman", serif; color:#4a3418;
    background: #cbb27f radial-gradient(ellipse at 50% 30%, #e2cb9c 0%, #cbb27f 70%, #b89a63 100%); }
  .folha { max-width: 1180px; margin: 26px auto; padding: 34px 40px 30px;
    background: radial-gradient(ellipse at 50% 35%, #f6e8c8 0%, #eed9ab 65%, #e0c48d 100%);
    border: 2px solid #8a6a3b; outline: 1px solid #8a6a3b; outline-offset: 6px;
    box-shadow: 0 18px 50px rgba(60,40,10,.45); }
  h1 { text-align:center; font-size: 34px; margin: 0 0 2px; letter-spacing:.5px; }
  .sub { text-align:center; font-style: italic; color:#7a5a2e; margin:0 0 6px; }
  .selo { text-align:center; font-size:13px; color:#9c4a2f; margin-bottom:14px; }
  .quadro { overflow-x:auto; text-align:center; }
  .quadro svg { max-width:100%; height:auto; }
  .quadro [data-pessoa] { cursor:pointer; }
  .quadro [data-pessoa]:hover ellipse { stroke:#9c4a2f; }
  .colunas { display:grid; grid-template-columns: 1fr 1fr; gap: 34px; margin-top: 10px; }
  @media (max-width: 820px) { .colunas { grid-template-columns: 1fr; } .folha{padding:22px 16px;} }
  h2 { font-size:20px; border-bottom:1px solid #8a6a3b; padding-bottom:4px; }
  ul { padding-left: 18px; line-height:1.55; }
  .tipo { font-style:italic; color:#9c4a2f; font-size:13px; }
  #ficha { background: rgba(255,250,232,.65); border:1px dashed #8a6a3b; padding:14px 18px; min-height:120px; }
  #ficha h3 { margin:0 0 4px; font-size:21px; }
  button { font:inherit; background:none; border:none; color:#9c4a2f; cursor:pointer; padding:0; text-decoration:underline dotted; }
  .rodape { text-align:center; font-style:italic; color:#7a5a2e; margin-top:22px; font-size:14px; }
  .numeros { text-align:center; font-size:15px; margin: 8px 0 2px; }
</style>
</head>
<body>
<main class="folha">
  <h1>ARA 594 · Genealogia</h1>
  <p class="sub">árvore genealógica, registros e história da família — desenhada à mão, guardada nesta máquina</p>
  <p class="selo">demonstração com família fictícia e retratos desenhados · selo “?” = ainda sem fonte citada</p>
  <p class="numeros">${esc(r.familia)} · ${r.totalPessoas} pessoas · ${r.totalGeracoes} gerações · ${r.fontes.total} fontes citadas (${String(r.fontes.coberturaPct).replace(".", ",")}% das pessoas) · ${r.lacunas.length} lacunas de pesquisa</p>
  <div class="quadro">${graficoSVG(arvore)}</div>
  <div class="colunas">
    <section>
      <h2>Ficha da pessoa</h2>
      <div id="ficha"><p><em>Clique num retrato da árvore (ou num nome da lista de lacunas) para abrir a ficha com registros, fontes e o que ainda falta pesquisar.</em></p></div>
      <h2>Lacunas de pesquisa</h2>
      <ul>${lacunasHtml}</ul>
    </section>
    <section>
      <h2>Linha do tempo da família</h2>
      <ul>${linha}</ul>
    </section>
  </div>
  <p class="rodape">Local e privado: servidor só em 127.0.0.1:5940, sem rede externa, sem telemetria. API: GET /api/health · GET /api/demo · POST /api/analisar</p>
</main>
<script>
const FICHAS = ${JSON.stringify(fichas)};
function abrirFicha(id) {
  const f = FICHAS.find((x) => x.id === id);
  if (!f) return;
  const fontes = f.fontes.length ? "<ul>" + f.fontes.map((s) => "<li>" + s + "</li>").join("") + "</ul>" : "<p><em>Nenhuma fonte citada ainda.</em></p>";
  const lacunas = f.lacunas.length ? "<p><strong>Falta pesquisar:</strong> " + f.lacunas.join("; ") + ".</p>" : "<p><strong>Ficha completa</strong> nos campos acompanhados.</p>";
  document.getElementById("ficha").innerHTML =
    "<h3>" + f.nome + "</h3><p>" + f.anos + " · " + f.local + "</p>" +
    "<p>Pai: " + (f.pai || "desconhecido") + " · Mãe: " + (f.mae || "desconhecida") + "</p>" +
    (f.notas ? "<p><em>" + f.notas + "</em></p>" : "") +
    "<p><strong>Registros e fontes:</strong></p>" + fontes + lacunas;
}
document.querySelectorAll("[data-pessoa]").forEach((el) =>
  el.addEventListener("click", () => abrirFicha(el.getAttribute("data-pessoa"))));
document.querySelectorAll("[data-ficha]").forEach((el) =>
  el.addEventListener("click", () => abrirFicha(el.getAttribute("data-ficha"))));
</script>
</body>
</html>
`;
}

export const PAGINA_HTML = paginaHTML();
