// ARA 594 — Genealogia: núcleo local de árvore genealógica, registros e
// história da família. Só biblioteca padrão, zero dependências, sem rede.
// Todos os dados de demonstração são fictícios; retratos são desenhos.

export interface Fonte {
  tipo: string; // ex.: "certidão", "registro paroquial", "foto", "relato oral"
  titulo: string;
  ano?: number;
  referencia?: string;
}

export interface Pessoa {
  id: string;
  nome: string;
  nascimento?: string; // "AAAA" ou "AAAA-MM-DD"
  falecimento?: string;
  localNascimento?: string;
  paiId?: string;
  maeId?: string;
  conjuges?: string[]; // ids
  fontes?: Fonte[];
  notas?: string;
}

export interface Evento {
  data: string; // "AAAA" ou "AAAA-MM-DD"
  tipo: string; // ex.: "casamento", "mudança", "profissão"
  pessoaId?: string;
  descricao: string;
}

export interface Arvore {
  familia?: string;
  referenciaAno?: number; // ano de referência fixo p/ lacunas (determinístico)
  pessoas: Pessoa[];
  eventos?: Evento[];
}

export interface Lacuna {
  pessoaId: string;
  nome: string;
  tipo: string;
  detalhe: string;
}

export function anoDe(data: string | undefined): number | null {
  if (!data) return null;
  const m = /^(\d{4})/.exec(data.trim());
  return m ? Number(m[1]) : null;
}

export function indice(arvore: Arvore): Map<string, Pessoa> {
  const mapa = new Map<string, Pessoa>();
  for (const p of arvore.pessoas) mapa.set(p.id, p);
  return mapa;
}

export function filhosDe(arvore: Arvore, id: string): Pessoa[] {
  return arvore.pessoas
    .filter((p) => p.paiId === id || p.maeId === id)
    .sort((a, b) => (anoDe(a.nascimento) ?? 9999) - (anoDe(b.nascimento) ?? 9999) || a.nome.localeCompare(b.nome));
}

/** Erros estruturais que impedem a análise (duplicados, referências, ciclos). */
export function validar(arvore: Arvore): string[] {
  const erros: string[] = [];
  if (!arvore || !Array.isArray(arvore.pessoas) || arvore.pessoas.length === 0) {
    return ["árvore sem pessoas: informe ao menos uma pessoa"];
  }
  const ids = new Set<string>();
  for (const p of arvore.pessoas) {
    if (!p.id || !p.nome) erros.push(`pessoa sem id/nome: ${JSON.stringify(p)}`);
    if (ids.has(p.id)) erros.push(`id duplicado: ${p.id}`);
    ids.add(p.id);
  }
  for (const p of arvore.pessoas) {
    for (const [campo, ref] of [["paiId", p.paiId], ["maeId", p.maeId]] as const) {
      if (ref !== undefined && !ids.has(ref)) erros.push(`${p.id}: ${campo} desconhecido (${ref})`);
      if (ref === p.id) erros.push(`${p.id}: pessoa é o próprio ${campo === "paiId" ? "pai" : "mãe"}`);
    }
    for (const c of p.conjuges ?? []) {
      if (!ids.has(c)) erros.push(`${p.id}: cônjuge desconhecido (${c})`);
      if (c === p.id) erros.push(`${p.id}: cônjuge é a própria pessoa`);
    }
    const nasc = anoDe(p.nascimento);
    const fal = anoDe(p.falecimento);
    if (p.nascimento && nasc === null) erros.push(`${p.id}: nascimento inválido (${p.nascimento})`);
    if (p.falecimento && fal === null) erros.push(`${p.id}: falecimento inválido (${p.falecimento})`);
    if (nasc !== null && fal !== null && fal < nasc) erros.push(`${p.id}: falecimento (${fal}) antes do nascimento (${nasc})`);
  }
  for (const e of arvore.eventos ?? []) {
    if (anoDe(e.data) === null) erros.push(`evento sem ano válido: ${e.descricao}`);
    if (e.pessoaId && !ids.has(e.pessoaId)) erros.push(`evento de pessoa desconhecida: ${e.pessoaId}`);
  }
  // Ciclo de ancestralidade: ninguém pode ser ancestral de si mesmo.
  const mapa = indice(arvore);
  for (const p of arvore.pessoas) {
    const vistos = new Set<string>();
    const pilha = [p.paiId, p.maeId].filter((x): x is string => Boolean(x));
    while (pilha.length) {
      const atual = pilha.pop() as string;
      if (atual === p.id) { erros.push(`ciclo de ancestralidade envolvendo ${p.id}`); break; }
      if (vistos.has(atual)) continue;
      vistos.add(atual);
      const q = mapa.get(atual);
      if (q?.paiId) pilha.push(q.paiId);
      if (q?.maeId) pilha.push(q.maeId);
    }
  }
  return erros;
}

/** Avisos cronológicos (não impedem a análise, mas merecem conferência). */
export function avisos(arvore: Arvore): string[] {
  const mapa = indice(arvore);
  const lista: string[] = [];
  for (const p of arvore.pessoas) {
    const nasc = anoDe(p.nascimento);
    if (nasc === null) continue;
    for (const [rotulo, ref] of [["pai", p.paiId], ["mãe", p.maeId]] as const) {
      const genitor = ref ? mapa.get(ref) : undefined;
      const anoGenitor = anoDe(genitor?.nascimento);
      if (genitor && anoGenitor !== null) {
        const idade = nasc - anoGenitor;
        if (idade < 14 || idade > 80) lista.push(`${p.nome}: ${rotulo} ${genitor.nome} teria ${idade} anos no nascimento — conferir datas`);
      }
      const falGenitor = anoDe(genitor?.falecimento);
      if (genitor && falGenitor !== null && falGenitor < nasc - 1) {
        lista.push(`${p.nome}: nasceu em ${nasc}, depois do falecimento de ${rotulo} ${genitor.nome} (${falGenitor}) — conferir`);
      }
    }
    const fal = anoDe(p.falecimento);
    if (fal !== null && fal - nasc > 122) lista.push(`${p.nome}: longevidade de ${fal - nasc} anos — conferir datas`);
  }
  return lista.sort();
}

/** Geração de cada pessoa: 0 = ancestrais mais antigos conhecidos. */
export function geracoes(arvore: Arvore): Map<string, number> {
  const mapa = indice(arvore);
  const memo = new Map<string, number>();
  const calcular = (id: string, trilha: Set<string>): number => {
    const pronto = memo.get(id);
    if (pronto !== undefined) return pronto;
    if (trilha.has(id)) throw new Error(`ciclo de ancestralidade envolvendo ${id}`);
    trilha.add(id);
    const p = mapa.get(id) as Pessoa;
    const pais = [p.paiId, p.maeId].filter((x): x is string => Boolean(x && mapa.has(x)));
    const g = pais.length === 0 ? 0 : 1 + Math.max(...pais.map((ref) => calcular(ref, trilha)));
    trilha.delete(id);
    memo.set(id, g);
    return g;
  };
  for (const p of arvore.pessoas) calcular(p.id, new Set());
  // Alinha cônjuges na mesma geração (quem entrou na família por casamento
  // fica ao lado do parceiro, não na geração dos ancestrais mais antigos).
  for (let passagem = 0; passagem <= arvore.pessoas.length; passagem++) {
    let mudou = false;
    for (const p of arvore.pessoas) {
      const pais = [p.paiId, p.maeId].filter((x): x is string => Boolean(x && mapa.has(x)));
      const base = pais.length === 0 ? 0 : 1 + Math.max(...pais.map((ref) => memo.get(ref) ?? 0));
      const conjuges = (p.conjuges ?? []).filter((c) => mapa.has(c)).map((c) => memo.get(c) ?? 0);
      const alvo = Math.max(base, ...conjuges, 0);
      if (alvo > (memo.get(p.id) ?? 0)) { memo.set(p.id, alvo); mudou = true; }
    }
    if (!mudou) break;
  }
  return memo;
}

function parentesPorDistancia(arvore: Arvore, id: string, direcao: "ancestrais" | "descendentes"): { id: string; nome: string; distancia: number }[] {
  const mapa = indice(arvore);
  if (!mapa.has(id)) throw new Error(`pessoa desconhecida: ${id}`);
  const distancias = new Map<string, number>();
  let fronteira = [id];
  let distancia = 0;
  while (fronteira.length) {
    distancia += 1;
    const proxima: string[] = [];
    for (const atual of fronteira) {
      const vizinhos = direcao === "ancestrais"
        ? [mapa.get(atual)?.paiId, mapa.get(atual)?.maeId].filter((x): x is string => Boolean(x))
        : filhosDe(arvore, atual).map((f) => f.id);
      for (const v of vizinhos) {
        if (!distancias.has(v) && v !== id) { distancias.set(v, distancia); proxima.push(v); }
      }
    }
    fronteira = proxima;
  }
  return [...distancias.entries()]
    .map(([pid, d]) => ({ id: pid, nome: (mapa.get(pid) as Pessoa).nome, distancia: d }))
    .sort((a, b) => a.distancia - b.distancia || a.nome.localeCompare(b.nome));
}

export const ancestrais = (arvore: Arvore, id: string) => parentesPorDistancia(arvore, id, "ancestrais");
export const descendentes = (arvore: Arvore, id: string) => parentesPorDistancia(arvore, id, "descendentes");

/** Ancestral comum mais próximo de duas pessoas (inclui a própria pessoa). */
export function ancestralComum(arvore: Arvore, a: string, b: string): { id: string; nome: string; distanciaA: number; distanciaB: number } | null {
  const mapa = indice(arvore);
  const comSelf = (id: string) => new Map([[id, 0], ...ancestrais(arvore, id).map((x) => [x.id, x.distancia] as const)]);
  const da = comSelf(a);
  const db = comSelf(b);
  let melhor: { id: string; nome: string; distanciaA: number; distanciaB: number } | null = null;
  for (const [id, distanciaA] of da) {
    const distanciaB = db.get(id);
    if (distanciaB === undefined) continue;
    if (!melhor || distanciaA + distanciaB < melhor.distanciaA + melhor.distanciaB) {
      melhor = { id, nome: (mapa.get(id) as Pessoa).nome, distanciaA, distanciaB };
    }
  }
  return melhor;
}

/** Lacunas de pesquisa: o que falta documentar de cada pessoa. */
export function lacunas(arvore: Arvore): Lacuna[] {
  const referencia = arvore.referenciaAno ?? 2026;
  const gens = geracoes(arvore);
  const lista: Lacuna[] = [];
  const pessoas = [...arvore.pessoas].sort((a, b) => (gens.get(a.id) ?? 0) - (gens.get(b.id) ?? 0) || a.nome.localeCompare(b.nome));
  for (const p of pessoas) {
    const nasc = anoDe(p.nascimento);
    if (!p.fontes || p.fontes.length === 0) lista.push({ pessoaId: p.id, nome: p.nome, tipo: "sem-fonte", detalhe: "nenhum registro/fonte citado" });
    if (nasc === null) lista.push({ pessoaId: p.id, nome: p.nome, tipo: "sem-nascimento", detalhe: "ano de nascimento desconhecido" });
    if (!p.localNascimento) lista.push({ pessoaId: p.id, nome: p.nome, tipo: "sem-local", detalhe: "local de nascimento desconhecido" });
    if (!p.paiId) lista.push({ pessoaId: p.id, nome: p.nome, tipo: "pai-desconhecido", detalhe: "pai não identificado na árvore" });
    if (!p.maeId) lista.push({ pessoaId: p.id, nome: p.nome, tipo: "mae-desconhecida", detalhe: "mãe não identificada na árvore" });
    if (nasc !== null && !p.falecimento && referencia - nasc > 105) {
      lista.push({ pessoaId: p.id, nome: p.nome, tipo: "sem-falecimento", detalhe: `nasceu em ${nasc} e não há registro de falecimento (referência ${referencia})` });
    }
  }
  return lista;
}

export interface ItemLinha { ano: number; data: string; tipo: string; pessoa: string; descricao: string }

/** Linha do tempo: nascimentos, falecimentos e eventos registrados. */
export function linhaDoTempo(arvore: Arvore): ItemLinha[] {
  const mapa = indice(arvore);
  const itens: ItemLinha[] = [];
  for (const p of arvore.pessoas) {
    const nasc = anoDe(p.nascimento);
    if (nasc !== null) itens.push({ ano: nasc, data: p.nascimento as string, tipo: "nascimento", pessoa: p.nome, descricao: `Nasce ${p.nome}${p.localNascimento ? ` em ${p.localNascimento}` : ""}` });
    const fal = anoDe(p.falecimento);
    if (fal !== null) itens.push({ ano: fal, data: p.falecimento as string, tipo: "falecimento", pessoa: p.nome, descricao: `Falece ${p.nome}${nasc !== null ? `, aos ${fal - nasc} anos` : ""}` });
  }
  for (const e of arvore.eventos ?? []) {
    const ano = anoDe(e.data) as number;
    itens.push({ ano, data: e.data, tipo: e.tipo, pessoa: e.pessoaId ? (mapa.get(e.pessoaId)?.nome ?? e.pessoaId) : "", descricao: e.descricao });
  }
  const ordem: Record<string, number> = { nascimento: 0, casamento: 1, falecimento: 2 };
  return itens.sort((a, b) => a.ano - b.ano || (ordem[a.tipo] ?? 1) - (ordem[b.tipo] ?? 1) || a.descricao.localeCompare(b.descricao));
}

export function analisar(arvore: Arvore) {
  const erros = validar(arvore);
  if (erros.length) throw new Error(erros.join("; "));
  const gens = geracoes(arvore);
  const totalGeracoes = Math.max(...gens.values()) + 1;
  const porGeracao = Array.from({ length: totalGeracoes }, (_, g) =>
    arvore.pessoas.filter((p) => gens.get(p.id) === g)
      .sort((a, b) => (anoDe(a.nascimento) ?? 9999) - (anoDe(b.nascimento) ?? 9999) || a.nome.localeCompare(b.nome))
      .map((p) => ({ id: p.id, nome: p.nome, nascimento: p.nascimento ?? null, falecimento: p.falecimento ?? null, fontes: (p.fontes ?? []).length })));
  const idades = arvore.pessoas
    .map((p) => { const n = anoDe(p.nascimento); const f = anoDe(p.falecimento); return n !== null && f !== null ? { nome: p.nome, idade: f - n } : null; })
    .filter((x): x is { nome: string; idade: number } => x !== null && x.idade >= 0 && x.idade <= 122);
  const porSeculo: Record<string, number> = {};
  for (const p of arvore.pessoas) {
    const n = anoDe(p.nascimento);
    if (n !== null) { const s = String(Math.floor((n - 1) / 100) + 1); porSeculo[s] = (porSeculo[s] ?? 0) + 1; }
  }
  const comFonte = arvore.pessoas.filter((p) => (p.fontes ?? []).length > 0).length;
  const totalFontes = arvore.pessoas.reduce((soma, p) => soma + (p.fontes ?? []).length, 0);
  const nascimentos = arvore.pessoas.map((p) => anoDe(p.nascimento)).filter((x): x is number => x !== null);
  const listaLacunas = lacunas(arvore);
  const lacunasPorTipo: Record<string, number> = {};
  for (const l of listaLacunas) lacunasPorTipo[l.tipo] = (lacunasPorTipo[l.tipo] ?? 0) + 1;
  return {
    familia: arvore.familia ?? "Família sem nome",
    referenciaAno: arvore.referenciaAno ?? 2026,
    totalPessoas: arvore.pessoas.length,
    totalGeracoes,
    porGeracao,
    periodo: nascimentos.length ? { primeiroNascimento: Math.min(...nascimentos), ultimoNascimento: Math.max(...nascimentos) } : null,
    nascimentosPorSeculo: porSeculo,
    longevidade: idades.length ? {
      comDatasCompletas: idades.length,
      mediaAnos: Math.round((idades.reduce((s, x) => s + x.idade, 0) / idades.length) * 10) / 10,
      maior: idades.reduce((a, b) => (b.idade > a.idade ? b : a)),
    } : null,
    fontes: { total: totalFontes, pessoasComFonte: comFonte, coberturaPct: Math.round((comFonte / arvore.pessoas.length) * 1000) / 10 },
    lacunas: listaLacunas,
    lacunasPorTipo,
    linhaDoTempo: linhaDoTempo(arvore),
    avisos: avisos(arvore),
  };
}
