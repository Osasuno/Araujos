import { cache } from "react";
import { redirect } from "next/navigation";
import type { Papel } from "@/generated/prisma/enums";
import { prisma } from "./prisma";
import { criarSupabaseServer } from "./supabase/server";

export type UsuarioSessao = {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
};

/**
 * Usuario logado, resolvido do token do Supabase para a linha em `usuario`.
 * `cache` dedupe as chamadas dentro do mesmo request.
 *
 * O cadastro em `usuario` e a fonte de verdade do papel: ter conta no
 * Supabase Auth nao basta, o email precisa estar cadastrado e ativo.
 */
export const usuarioAtual = cache(async (): Promise<UsuarioSessao | null> => {
  const supabase = await criarSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) return null;

  const usuario = await prisma.usuario.findUnique({
    where: { email: user.email },
    select: { id: true, nome: true, email: true, papel: true, ativo: true },
  });

  if (!usuario || !usuario.ativo) return null;

  // vincula o uid do Supabase na primeira entrada
  if (user.id) {
    await prisma.usuario
      .updateMany({
        where: { id: usuario.id, authId: null },
        data: { authId: user.id },
      })
      .catch(() => undefined);
  }

  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    papel: usuario.papel,
  };
});

/** Usar no topo de toda page e Server Action. */
export async function exigirLogin(): Promise<UsuarioSessao> {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");
  return usuario;
}

/** Restringe a acao a papeis especificos. */
export async function exigirPapel(
  ...papeis: Papel[]
): Promise<UsuarioSessao> {
  const usuario = await exigirLogin();
  if (!papeis.includes(usuario.papel)) {
    throw new Error(
      `Acao restrita a ${papeis.join(", ")}. Seu papel: ${usuario.papel}.`,
    );
  }
  return usuario;
}
