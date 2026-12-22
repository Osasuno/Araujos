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

const opcional = (max: number) => z.string().trim().max(max).optional();

const EsquemaBase = z.object({
  nome: z.string().trim().min(2, "Informe o nome."),
  tipo: z.enum(["PF", "PJ"]),
  documento: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v === "" || v.length === 11 || v.length === 14, {
      message: "CPF deve ter 11 digitos e CNPJ 14.",
    }),
  telefone: opcional(20),
  email: z.union([z.email("Email invalido."), z.literal("")]),
  canalOrigem: z.enum(CANAIS),
  cep: opcional(9),
  logradouro: opcional(160),
  numero: opcional(20),
  complemento: opcional(80),
  bairro: opcional(80),
  cidade: opcional(80),
  uf: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => v === "" || v.length === 2, { message: "UF tem 2 letras." }),
  observacoes: opcional(500),
});

function dadosDe(d: z.infer<typeof EsquemaBase>) {
  return {
    nome: d.nome,
    tipo: d.tipo,
    // documento vazio vira null: o unique do banco rejeitaria varios ""
    documento: d.documento === "" ? null : d.documento,
    telefone: d.telefone || null,
    email: d.email || null,
    canalOrigem: d.canalOrigem,
    cep: d.cep || null,
    logradouro: d.logradouro || null,
    numero: d.numero || null,
    complemento: d.complemento || null,
    bairro: d.bairro || null,
    cidade: d.cidade || null,
    uf: d.uf || null,
    observacoes: d.observacoes || null,
  };
}

export async function criarCliente(
  _anterior: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  await exigirPapel("DONO", "MARKETING");

  const analise = EsquemaBase.safeParse(Object.fromEntries(formData));
  if (!analise.success) {
    return { erro: analise.error.issues[0]?.message ?? "Dados invalidos." };
  }
  const dados = dadosDe(analise.data);

  if (dados.documento) {
    const jaExiste = await prisma.cliente.findUnique({
      where: { documento: dados.documento },
      select: { nome: true },
    });
    if (jaExiste) {
      return { erro: `Já existe cliente com esse documento: ${jaExiste.nome}.` };
    }
  }

  await prisma.cliente.create({ data: dados });

  revalidatePath("/clientes");
  return { ok: `Cliente ${dados.nome} cadastrado.` };
}

const EsquemaEditar = EsquemaBase.extend({ id: z.uuid() });

export async function editarCliente(
  _anterior: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  await exigirPapel("DONO", "MARKETING");

  const analise = EsquemaEditar.safeParse(Object.fromEntries(formData));
  if (!analise.success) {
    return { erro: analise.error.issues[0]?.message ?? "Dados invalidos." };
  }
  const { id } = analise.data;
  const dados = dadosDe(analise.data);

  if (dados.documento) {
    const colidindo = await prisma.cliente.findFirst({
      where: { documento: dados.documento, id: { not: id } },
      select: { nome: true },
    });
    if (colidindo) {
      return { erro: `Esse documento já pertence a ${colidindo.nome}.` };
    }
  }

  await prisma.cliente.update({ where: { id }, data: dados });

  revalidatePath("/clientes");
  revalidatePath(`/clientes/${id}`);
  revalidatePath("/pedidos/novo");
  return { ok: "Cliente atualizado." };
}

/**
 * Liga/desliga o cliente. Nao existe exclusao: Pedido referencia cliente com
 * onDelete Restrict, entao apagar quebraria o historico de vendas.
 */
export async function alternarAtivoCliente(formData: FormData) {
  await exigirPapel("DONO", "MARKETING");

  const id = z.uuid().parse(formData.get("id"));
  const atual = await prisma.cliente.findUniqueOrThrow({
    where: { id },
    select: { ativo: true },
  });

  await prisma.cliente.update({ where: { id }, data: { ativo: !atual.ativo } });
  revalidatePath("/clientes");
}
