// ARA 594 — Genealogia: árvore genealógica, registros e história da família.
import { readFileSync } from "node:fs";
import { analisar, ancestralComum, ancestrais, descendentes, lacunas, linhaDoTempo, type Arvore } from "./genealogia.ts";
import { arvoreDemo, rodarDemo } from "./demo.ts";
import { graficoSVG } from "./grafico.ts";
import { servir } from "./servidor.ts";

export const VERSAO = "1.0.0";

const USO = `ARA 594 — Genealogia (local e privado)
Uso:
  ara594 demo                                   demonstração determinística offline (família fictícia)
  ara594 analisar arquivo.json                  resume uma árvore JSON (exemplo/familia.json)
  ara594 ancestrais <id> [arquivo.json]         ancestrais e descendentes de uma pessoa
  ara594 comum <idA> <idB> [arquivo.json]       ancestral comum mais próximo
  ara594 lacunas [arquivo.json]                 fila de pesquisa (sem fonte/datas/pais)
  ara594 linha-do-tempo [arquivo.json]          eventos da família em ordem
  ara594 grafico                                árvore SVG no stdout
  ara594 serve                                  interface web em http://127.0.0.1:5940
  ara594 --version | --help
Sem arquivo, usa a família fictícia da demonstração.
`;

function lerArvore(caminho: string | undefined): Arvore {
  if (!caminho) return arvoreDemo();
  return JSON.parse(readFileSync(caminho, "utf-8")) as Arvore;
}

export function executar(args: string[]): void {
  const [comando, ...resto] = args;
  switch (comando) {
    case undefined:
    case "--help":
    case "-h":
    case "help":
      process.stdout.write(USO);
      break;
    case "--version":
    case "version":
      console.log("ara594", VERSAO);
      break;
    case "demo":
      process.stdout.write(rodarDemo());
      break;
    case "grafico":
      process.stdout.write(graficoSVG());
      break;
    case "analisar": {
      if (!resto[0]) throw new Error("uso: ara594 analisar arquivo.json");
      console.log(JSON.stringify(analisar(lerArvore(resto[0])), null, 2));
      break;
    }
    case "ancestrais": {
      if (!resto[0]) throw new Error("uso: ara594 ancestrais <id> [arquivo.json]");
      const arvore = lerArvore(resto[1]);
      console.log(JSON.stringify({ id: resto[0], ancestrais: ancestrais(arvore, resto[0]), descendentes: descendentes(arvore, resto[0]) }, null, 2));
      break;
    }
    case "comum": {
      if (!resto[0] || !resto[1]) throw new Error("uso: ara594 comum <idA> <idB> [arquivo.json]");
      const arvore = lerArvore(resto[2]);
      const comum = ancestralComum(arvore, resto[0], resto[1]);
      console.log(comum ? `Ancestral comum mais próximo: ${comum.nome} (${comum.id}), a ${comum.distanciaA} geração(ões) de ${resto[0]} e ${comum.distanciaB} de ${resto[1]}.` : "Nenhum ancestral comum conhecido na árvore.");
      break;
    }
    case "lacunas": {
      const lista = lacunas(lerArvore(resto[0]));
      console.log(`Lacunas de pesquisa (${lista.length}):`);
      for (const l of lista) console.log(`  - ${l.nome} [${l.tipo}]: ${l.detalhe}`);
      break;
    }
    case "linha-do-tempo": {
      for (const item of linhaDoTempo(lerArvore(resto[0]))) console.log(`${item.ano} [${item.tipo}] ${item.descricao}`);
      break;
    }
    case "serve":
      servir();
      break;
    default:
      process.stdout.write(USO);
      process.exitCode = 2;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    executar(process.argv.slice(2));
  } catch (e) {
    console.error("erro:", e instanceof Error ? e.message : e);
    process.exit(1);
  }
}
