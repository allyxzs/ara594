# ARA 594 · Genealogia

![Demonstração do ARA 594: a árvore cresce geração a geração](assets/demo.gif)

<img src="assets/logo.svg" alt="Logo do ARA 594 Genealogia" width="160">

> **Árvore genealógica, registros e história da família** — desenhada em
> papel envelhecido, com galhos à tinta e molduras ovais sépia, e guardada
> só nesta máquina. Família ARA 5xx (agentes de domínio).

O ARA 594 organiza a história da sua família sem mandar nada para a nuvem:
pessoas e relações (pais, filhos, cônjuges), gerações, ancestrais e
descendentes, registros e fontes citados por pessoa, a fila de lacunas de
pesquisa (quem está sem fonte, sem datas ou com pais desconhecidos) e a
linha do tempo dos eventos da família. Os retratos da interface são
**desenhos fictícios** — nenhuma foto real é usada ou necessária.

## O que ele faz

- **Árvore por gerações** — cada pessoa entra na sua geração; quem chegou
  por casamento fica alinhado ao lado do cônjuge, não perdido entre os
  ancestrais mais antigos.
- **Parentesco** — ancestrais e descendentes com a distância em gerações,
  e o ancestral comum mais próximo entre duas pessoas.
- **Registros e fontes** — certidões, registros paroquiais, fotos, relatos
  orais: cada pessoa carrega suas fontes, e o agente mede a cobertura
  (quantas pessoas já têm ao menos uma fonte citada).
- **Lacunas de pesquisa** — a lista do que falta buscar: sem fonte, sem ano
  de nascimento, sem local, pai/mãe desconhecidos, falecimento não
  registrado de quem nasceu há mais de 105 anos (ano de referência fixo no
  arquivo, para o resultado ser determinístico).
- **Linha do tempo** — nascimentos, falecimentos e eventos registrados
  (casamentos, mudanças, profissões…) em ordem cronológica.
- **Conferência** — ids duplicados, referências desconhecidas e ciclos de
  ancestralidade são erros; datas improváveis (genitor com 10 anos,
  longevidade acima de 122) viram avisos para conferir.
- **Estatísticas** — pessoas por geração, nascimentos por século,
  longevidade média e a maior longevidade com datas completas.
- **Gráfico SVG próprio** — a árvore desenhada pelo código do agente
  (papel envelhecido, galhos, molduras ovais sépia, selo “?” em quem ainda
  não tem fonte), determinístico byte a byte.

## Demonstração

Família fictícia Almeida Prado, offline e determinística — saída real de
`./bin/ara594 demo`:

```text
ARA 594 · Genealogia — demonstração (família fictícia, offline)
Família Almeida Prado (fictícia): 11 pessoas, 5 gerações, nascimentos de 1898 a 2012.

Geração 1: João Almeida (1898–1971) · Maria Prado Almeida (1902–1988)
Geração 2: Antônio Almeida (1924–2001) · Rosa Almeida Santos (1927–) · Clara Nunes Almeida (1929–2015)
Geração 3: Pedro Almeida (1952–) · Lúcia Ferreira Almeida (1954–) · Helena Almeida Rocha (1955–)
Geração 4: Beatriz Almeida (1980–) · Tomás Almeida (1984–)
Geração 5: Alice Almeida (2012–)

Longevidade (datas completas): média de 80,5 anos; maior: Maria Prado Almeida, 86 anos.
Fontes: 9 registros citados; 8/11 pessoas com fonte (72,7%).

Lacunas de pesquisa (14):
  - João Almeida: pai não identificado na árvore
  - João Almeida: mãe não identificada na árvore
  - Maria Prado Almeida: pai não identificado na árvore
  - Maria Prado Almeida: mãe não identificada na árvore
  - Clara Nunes Almeida: nenhum registro/fonte citado
  - Clara Nunes Almeida: local de nascimento desconhecido
  - Clara Nunes Almeida: pai não identificado na árvore
  - Clara Nunes Almeida: mãe não identificada na árvore
  … e mais 6 (veja a análise completa).

Linha do tempo (trecho):
  1898 — Nasce João Almeida em Vila Esperança
  1902 — Nasce Maria Prado Almeida em Vila Esperança
  1921 — João Almeida e Maria Prado se casam em Vila Esperança
  1924 — Nasce Antônio Almeida em Vila Esperança
  1927 — Nasce Rosa Almeida Santos em Vila Esperança
  1929 — Nasce Clara Nunes Almeida

Tudo local e privado: nada sai desta máquina. Pessoas fictícias.
```

## Interface

![Print da interface: folha de papel envelhecido com a árvore desenhada e molduras ovais sépia](assets/print.png)

A página é a própria folha da árvore: papel envelhecido com manchas e
moldura dupla, galhos desenhados à tinta ligando pais e filhos, laço
pontilhado entre cônjuges e um retrato fictício desenhado em moldura oval
sépia para cada pessoa. Clicar num retrato abre a **ficha da pessoa** ao
lado — datas, local, pais, registros/fontes e o que ainda falta pesquisar —
como uma anotação à margem. Abaixo ficam a lista de lacunas e a linha do
tempo da família.

![Gráfico SVG da árvore gerado pelo próprio código](assets/grafico.svg)

## Como rodar

Requer Node 22+ (TypeScript com *type stripping* nativo, zero dependências,
sem etapa de build).

```sh
./bin/ara594 demo                              # demonstração offline
./bin/ara594 analisar exemplo/familia.json     # resumo completo em JSON
./bin/ara594 ancestrais alice                  # ancestrais e descendentes
./bin/ara594 comum beatriz helena              # ancestral comum mais próximo
./bin/ara594 lacunas                           # fila de pesquisa
./bin/ara594 linha-do-tempo                    # eventos em ordem
./bin/ara594 grafico > arvore.svg              # árvore SVG no stdout
./bin/ara594 serve                             # http://127.0.0.1:5940
./bin/ara594 --version
```

Sem arquivo, os comandos usam a família fictícia da demonstração. Com
arquivo, leem a sua árvore JSON (veja `exemplo/familia.json`):

```json
{
  "familia": "Família Almeida Prado (fictícia)",
  "referenciaAno": 2026,
  "pessoas": [
    { "id": "joao", "nome": "João Almeida", "nascimento": "1898",
      "falecimento": "1971", "localNascimento": "Vila Esperança",
      "conjuges": ["maria"],
      "fontes": [{ "tipo": "registro paroquial",
                   "titulo": "Livro de batismos nº 4", "ano": 1898 }] }
  ],
  "eventos": [
    { "data": "1921", "tipo": "casamento", "pessoaId": "joao",
      "descricao": "João Almeida e Maria Prado se casam" }
  ]
}
```

Campos de pessoa: `id`, `nome`, `nascimento`/`falecimento` (`AAAA` ou
`AAAA-MM-DD`), `localNascimento`, `paiId`, `maeId`, `conjuges` (ids),
`fontes` (`tipo`, `titulo`, `ano`, `referencia`) e `notas`.

Com `make`: `make test`, `make demo`, `make grafico`, `make serve`,
`make assets` (regenera print/GIF/logo com PIL) e `make check` (testes +
diff do gráfico determinístico + demo + análise do exemplo).

## API local

Servidor só em `127.0.0.1:5940`:

| Rota | Descrição |
| --- | --- |
| `GET /` | a folha da árvore (HTML) |
| `GET /api/health` | `{"ok":true,"agente":"ara594","porta":5940}` |
| `GET /api/demo` | `{ arvore, resumo }` da família fictícia |
| `POST /api/analisar` | corpo = árvore JSON → resumo completo |
| `POST /api/parentes` | corpo = `{ id, arvore? }` → ancestrais e descendentes |

## Testes

```sh
node --test tests/*.test.ts   # ou: make test
```

25 testes cobrindo o núcleo (gerações com cônjuges alinhados, ancestrais,
descendentes, ancestral comum, lacunas, linha do tempo, validação, avisos
cronológicos, longevidade, fontes), demo e gráfico determinísticos, a API
(health/demo/POST/página) e a CLI de ponta a ponta. O CI (ubuntu-24.04)
roda testes, demo, diff do gráfico e os comandos no exemplo.

## Privacidade

Tudo roda na sua máquina: servidor apenas em `127.0.0.1`, sem rede externa,
sem CDN, sem telemetria e sem dependências. A história da sua família —
nomes, datas, registros — nunca sai do seu computador. Os dados de
demonstração são fictícios e os retratos são desenhos.

## Licença

MIT — Copyright (c) 2026 allyxzs. Veja [LICENSE](LICENSE).
