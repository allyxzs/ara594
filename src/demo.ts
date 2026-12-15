// Demonstração determinística offline: família fictícia Almeida Prado,
// com lacunas de propósito para mostrar a fila de pesquisa.
import { analisar, type Arvore } from "./genealogia.ts";

export function arvoreDemo(): Arvore {
  return {
    familia: "Família Almeida Prado (fictícia)",
    referenciaAno: 2026,
    pessoas: [
      { id: "joao", nome: "João Almeida", nascimento: "1898", falecimento: "1971", localNascimento: "Vila Esperança", conjuges: ["maria"],
        fontes: [{ tipo: "registro paroquial", titulo: "Livro de batismos nº 4", ano: 1898, referencia: "fl. 112" }],
        notas: "Ferreiro; chegou à vila ainda criança (relato da família)." },
      { id: "maria", nome: "Maria Prado Almeida", nascimento: "1902", falecimento: "1988", localNascimento: "Vila Esperança", conjuges: ["joao"],
        fontes: [{ tipo: "certidão", titulo: "Certidão de nascimento", ano: 1902 }, { tipo: "foto", titulo: "Retrato de casamento, sépia", ano: 1921 }] },
      { id: "antonio", nome: "Antônio Almeida", nascimento: "1924", falecimento: "2001", localNascimento: "Vila Esperança", paiId: "joao", maeId: "maria", conjuges: ["clara"],
        fontes: [{ tipo: "certidão", titulo: "Certidão de nascimento", ano: 1924 }] },
      { id: "rosa", nome: "Rosa Almeida Santos", nascimento: "1927", localNascimento: "Vila Esperança", paiId: "joao", maeId: "maria",
        fontes: [{ tipo: "relato oral", titulo: "Entrevista gravada com a família", ano: 2019 }] },
      { id: "clara", nome: "Clara Nunes Almeida", nascimento: "1929", falecimento: "2015", conjuges: ["antonio"], fontes: [] },
      { id: "pedro", nome: "Pedro Almeida", nascimento: "1952", localNascimento: "Cidade Alta", paiId: "antonio", maeId: "clara", conjuges: ["lucia"],
        fontes: [{ tipo: "certidão", titulo: "Certidão de nascimento", ano: 1952 }] },
      { id: "helena", nome: "Helena Almeida Rocha", nascimento: "1955", localNascimento: "Cidade Alta", paiId: "antonio", maeId: "clara",
        fontes: [{ tipo: "certidão", titulo: "Certidão de nascimento", ano: 1955 }] },
      { id: "lucia", nome: "Lúcia Ferreira Almeida", nascimento: "1954", conjuges: ["pedro"], fontes: [] },
      { id: "beatriz", nome: "Beatriz Almeida", nascimento: "1980", localNascimento: "Cidade Alta", paiId: "pedro", maeId: "lucia",
        fontes: [{ tipo: "certidão", titulo: "Certidão de nascimento", ano: 1980 }] },
      { id: "tomas", nome: "Tomás Almeida", nascimento: "1984", localNascimento: "Cidade Alta", paiId: "pedro", maeId: "lucia", fontes: [] },
      { id: "alice", nome: "Alice Almeida", nascimento: "2012", localNascimento: "Cidade Alta", maeId: "beatriz",
        fontes: [{ tipo: "certidão", titulo: "Certidão de nascimento", ano: 2012 }] },
    ],
    eventos: [
      { data: "1921", tipo: "casamento", pessoaId: "joao", descricao: "João Almeida e Maria Prado se casam em Vila Esperança" },
      { data: "1950", tipo: "mudança", pessoaId: "antonio", descricao: "Antônio e Clara se mudam para Cidade Alta" },
      { data: "1979", tipo: "casamento", pessoaId: "pedro", descricao: "Pedro Almeida e Lúcia Ferreira se casam" },
    ],
  };
}

export function rodarDemo(): string {
  const arvore = arvoreDemo();
  const r = analisar(arvore);
  const linhas: string[] = [];
  linhas.push("ARA 594 · Genealogia — demonstração (família fictícia, offline)");
  linhas.push(`${r.familia}: ${r.totalPessoas} pessoas, ${r.totalGeracoes} gerações, nascimentos de ${r.periodo?.primeiroNascimento} a ${r.periodo?.ultimoNascimento}.`);
  linhas.push("");
  r.porGeracao.forEach((grupo, g) => {
    linhas.push(`Geração ${g + 1}: ${grupo.map((p) => `${p.nome} (${p.nascimento ?? "?"}–${p.falecimento ?? ""})`).join(" · ")}`);
  });
  linhas.push("");
  if (r.longevidade) linhas.push(`Longevidade (datas completas): média de ${String(r.longevidade.mediaAnos).replace(".", ",")} anos; maior: ${r.longevidade.maior.nome}, ${r.longevidade.maior.idade} anos.`);
  linhas.push(`Fontes: ${r.fontes.total} registros citados; ${r.fontes.pessoasComFonte}/${r.totalPessoas} pessoas com fonte (${String(r.fontes.coberturaPct).replace(".", ",")}%).`);
  linhas.push("");
  linhas.push(`Lacunas de pesquisa (${r.lacunas.length}):`);
  for (const l of r.lacunas.slice(0, 8)) linhas.push(`  - ${l.nome}: ${l.detalhe}`);
  if (r.lacunas.length > 8) linhas.push(`  … e mais ${r.lacunas.length - 8} (veja a análise completa).`);
  linhas.push("");
  linhas.push("Linha do tempo (trecho):");
  for (const item of r.linhaDoTempo.slice(0, 6)) linhas.push(`  ${item.ano} — ${item.descricao}`);
  linhas.push("");
  linhas.push("Tudo local e privado: nada sai desta máquina. Pessoas fictícias.");
  return linhas.join("\n") + "\n";
}
