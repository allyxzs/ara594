import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { analisar, ancestrais, descendentes, type Arvore } from "./genealogia.ts";
import { arvoreDemo } from "./demo.ts";
import { PAGINA_HTML } from "./pagina.ts";

export const PORTA = 5940;

function json(res: ServerResponse, status: number, valor: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(valor));
}

async function lerCorpo(req: IncomingMessage): Promise<unknown> {
  const partes: Buffer[] = [];
  for await (const parte of req) partes.push(parte as Buffer);
  return JSON.parse(Buffer.concat(partes).toString("utf-8"));
}

export function criarServidor(): Server {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://127.0.0.1");
      if (req.method === "GET" && url.pathname === "/") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(PAGINA_HTML);
      } else if (req.method === "GET" && url.pathname === "/api/health") {
        json(res, 200, { ok: true, agente: "ara594", porta: PORTA });
      } else if (req.method === "GET" && url.pathname === "/api/demo") {
        const arvore = arvoreDemo();
        json(res, 200, { arvore, resumo: analisar(arvore) });
      } else if (req.method === "POST" && url.pathname === "/api/analisar") {
        const arvore = (await lerCorpo(req)) as Arvore;
        json(res, 200, analisar(arvore));
      } else if (req.method === "POST" && url.pathname === "/api/parentes") {
        const corpo = (await lerCorpo(req)) as { arvore?: Arvore; id: string };
        const arvore = corpo.arvore ?? arvoreDemo();
        json(res, 200, { id: corpo.id, ancestrais: ancestrais(arvore, corpo.id), descendentes: descendentes(arvore, corpo.id) });
      } else {
        json(res, 404, { erro: "rota não encontrada" });
      }
    } catch (e) {
      json(res, 400, { erro: e instanceof Error ? e.message : "erro inesperado" });
    }
  });
}

export function servir(): void {
  criarServidor().listen(PORTA, "127.0.0.1", () => {
    console.log(`ARA 594 em http://127.0.0.1:${PORTA} (só localhost; Ctrl+C para parar)`);
  });
}
