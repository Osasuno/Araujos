"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { criarSupabaseServer } from "@/lib/supabase/server";

export type EstadoLogin = { erro?: string };

export async function entrar(
  _anterior: EstadoLogin,
  formData: FormData,
): Promise<EstadoLogin> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const senha = String(formData.get("senha") ?? "");
  const proximo = String(formData.get("proximo") ?? "/");

  if (!email || !senha) {
    return { erro: "Preencha email e senha." };
  }

  // Sem cadastro em `usuario` nao ha papel, logo nao ha acesso.
  const cadastrado = await prisma.usuario.findUnique({
    where: { email },
    select: { ativo: true },
  });

  if (!cadastrado?.ativo) {
    return { erro: "E-mail sem acesso liberado. Fale com um dos donos." };
  }

  const supabase = await criarSupabaseServer();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: senha,
  });

  if (error) {
    return { erro: "E-mail ou senha inválidos." };
  }

  // redirect lanca uma excecao de controle: precisa ficar fora do try/catch
  redirect(proximo.startsWith("/") ? proximo : "/");
}

export async function sair() {
  const supabase = await criarSupabaseServer();
  await supabase.auth.signOut();
  redirect("/login");
}
