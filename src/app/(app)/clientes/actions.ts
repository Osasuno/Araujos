"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type EstadoForm = { erro?: string; ok?: string };

const CANAIS = [
  "INSTAGRAM",
  "WHATSAPP",
  "LOJA_VIRTUAL",
  "MARKETPLACE",
  "ATACADO",
  "PRESENCIAL",
  "INDICACAO",
] as const;

const EsquemaCliente = z.object({
  nome: z.string().trim().min(2, "Informe o nome."),
  tipo: z.enum(["PF", "PJ"]),
  documento: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v === "" || v.length === 11 || v.length === 14, {
      message: "CPF deve ter 11 digitos e CNPJ 14.",
    }),
  telefone: z.string().trim().max(20).optional(),
  email: z.union([z.email("Email invalido."), z.literal("")]),
  canalOrigem: z.enum(CANAIS),
  cidade: z.string().trim().max(80).optional(),
  uf: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => v === "" || v.length === 2, { message: "UF tem 2 letras." }),
  observacoes: z.string().trim().max(500).optional(),
});

export async function criarCliente(
  _anterior: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  await exigirPapel("DONO", "MARKETING");

  const analise = EsquemaCliente.safeParse(Object.fromEntries(formData));
  if (!analise.success) {
    return { erro: analise.error.issues[0]?.message ?? "Dados invalidos." };
  }

  const d = analise.data;

  // documento vazio vira null: o unique do banco rejeitaria varios ""
  const documento = d.documento === "" ? null : d.documento;

  if (documento) {
    const jaExiste = await prisma.cliente.findUnique({ where: { documento } });
    if (jaExiste) {
      return { erro: `Ja existe cliente com esse documento: ${jaExiste.nome}.` };
    }
  }

  await prisma.cliente.create({
    data: {
      nome: d.nome,
      tipo: d.tipo,
      documento,
      telefone: d.telefone || null,
      email: d.email || null,
      canalOrigem: d.canalOrigem,
      cidade: d.cidade || null,
      uf: d.uf || null,
      observacoes: d.observacoes || null,
    },
  });

  revalidatePath("/clientes");
  return { ok: `Cliente ${d.nome} cadastrado.` };
}
