import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// /offline, /sw.js e o manifest precisam responder sem sessao: o service
// worker os busca na instalacao, e um redirect para /login envenenaria o cache.
const ROTAS_PUBLICAS = [
  "/login",
  "/auth",
  "/offline",
  "/sw.js",
  "/manifest.webmanifest",
  // health check precisa responder sem sessao para o Render conseguir sondar
  "/api/health",
];

/**
 * Renova o token do Supabase a cada request e barra acesso anonimo.
 * Toda Server Action tambem revalida a sessao por conta propria: o proxy
 * e a primeira barreira, nao a unica.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  // getUser valida o token no servidor do Supabase. getSession apenas le o
  // cookie e pode ser forjado, por isso nao serve para autorizar.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const ehPublica = ROTAS_PUBLICAS.some((r) => pathname.startsWith(r));

  if (!user && !ehPublica) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("proximo", pathname);
    return NextResponse.redirect(url);
  }

  if (user && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.searchParams.delete("proximo");
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    // tudo, menos estaticos, imagens e os arquivos do PWA
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
