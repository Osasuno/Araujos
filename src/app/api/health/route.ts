import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Verifica se o servidor consegue falar com o banco.
 *
 * `connection()` vem antes do try/catch de proposito: sob Cache Components,
 * ler dado nao cacheado num GET aborta o prerender lancando excecao, e um
 * try/catch em volta engoliria esse aborto e sujaria o log do build.
 *
 * Nao expoe nada sensivel: so diz se a conexao responde.
 */
export async function GET() {
  await connection();

  const inicio = Date.now();

  try {
    await prisma.$queryRaw`select 1`;
    return Response.json(
      { ok: true, banco: "ok", latenciaMs: Date.now() - inicio },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { ok: false, banco: "inacessivel" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
