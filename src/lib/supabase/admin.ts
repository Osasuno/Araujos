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
      "NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY sao obrigatorias.",
    );
  }

  return createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const BUCKET_ARTES = "artes";

/** URL temporaria para exibir arte do bucket privado. */
export async function urlAssinadaArte(path: string, segundos = 3600) {
  const { data } = await criarSupabaseAdmin()
    .storage.from(BUCKET_ARTES)
    .createSignedUrl(path, segundos);

  return data?.signedUrl ?? null;
}
