import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/**
 * Client do Supabase para Server Components e Server Actions.
 * Em Server Components o cookieStore e somente leitura, por isso o setAll
 * engole o erro: a renovacao do token acontece no proxy.ts.
 */
export async function criarSupabaseServer() {
  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // chamado de um Server Component: ignorar
        }
      },
    },
  });
}
