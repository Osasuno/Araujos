import { createClient } from "@supabase/supabase-js";

/**
 * Client com a secret key. NUNCA importar em Client Component: a chave ignora
 * RLS. Uso exclusivo em Server Actions, para upload e leitura do bucket privado.
 */
export function criarSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secret) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY são obrigatorias.",
    );
  }

  return createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const BUCKET_ARTES = "artes";

/** URL temporaria para exibir uma arte do bucket privado. */
export async function urlAssinadaArte(path: string, segundos = 3600) {
  const { data } = await criarSupabaseAdmin()
    .storage.from(BUCKET_ARTES)
    .createSignedUrl(path, segundos);

  return data?.signedUrl ?? null;
}

/**
 * Assina varios caminhos de uma vez e devolve um mapa caminho -> url.
 *
 * O kanban mostra a arte de cada card; assinar uma por uma seria uma chamada
 * de rede por card. `createSignedUrls` resolve tudo num request.
 */
export async function urlsAssinadasArtes(
  paths: string[],
  segundos = 3600,
): Promise<Map<string, string>> {
  const mapa = new Map<string, string>();
  const unicos = [...new Set(paths.filter(Boolean))];
  if (unicos.length === 0) return mapa;

  const { data, error } = await criarSupabaseAdmin()
    .storage.from(BUCKET_ARTES)
    .createSignedUrls(unicos, segundos);

  // Falha ao assinar nao pode derrubar a pagina: o card so fica sem miniatura.
  if (error || !data) return mapa;

  for (const item of data) {
    if (item.path && item.signedUrl) mapa.set(item.path, item.signedUrl);
  }
  return mapa;
}

/** Extensoes que o navegador consegue exibir direto. */
const EXIBIVEIS = new Set(["png", "jpg", "jpeg", "webp", "gif", "svg"]);

export function arteEhVisualizavel(arquivoNome: string): boolean {
  const ext = arquivoNome.split(".").pop()?.toLowerCase() ?? "";
  return EXIBIVEIS.has(ext);
}

export function extensaoArte(arquivoNome: string): string {
  return (arquivoNome.split(".").pop() ?? "arquivo").toUpperCase();
}
