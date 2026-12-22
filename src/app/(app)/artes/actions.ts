"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BUCKET_ARTES, criarSupabaseAdmin } from "@/lib/supabase/admin";

export type EstadoArte = { erro?: string; ok?: string };

const TAMANHO_MAX = 50 * 1024 * 1024;
const TIPOS_ACEITOS = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "application/pdf",
  "application/postscript",
];

const EsquemaArte = z.object({
  nome: z.string().trim().min(2, "De um nome para a arte."),
  clienteId: z.string().trim(),
  larguraCm: z.coerce.number().positive("Largura deve ser maior que zero."),
  alturaCm: z.coerce.number().positive("Altura deve ser maior que zero."),
  dtf: z.coerce.boolean().optional(),
  sublimacao: z.coerce.boolean().optional(),
  observacoes: z.string().trim().max(500).optional(),
});

function extensao(nome: string): string {
  const parte = nome.split(".").pop();
  return parte && parte.length <= 5 ? `.${parte.toLowerCase()}` : "";
}

export async function enviarArte(
  _anterior: EstadoArte,
  formData: FormData,
): Promise<EstadoArte> {
  const usuario = await exigirPapel("DONO", "MARKETING", "ESTAMPADOR");

  const arquivo = formData.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size === 0) {
    return { erro: "Selecione o arquivo da arte." };
  }
  if (arquivo.size > TAMANHO_MAX) {
    return { erro: "Arquivo acima de 50 MB." };
  }
  if (!TIPOS_ACEITOS.includes(arquivo.type)) {
    return { erro: `Formato não aceito (${arquivo.type || "desconhecido"}). Use PNG, JPG, WEBP, SVG, PDF ou EPS.` };
  }

  const analise = EsquemaArte.safeParse(Object.fromEntries(formData));
  if (!analise.success) {
    return { erro: analise.error.issues[0]?.message ?? "Dados invalidos." };
  }
  const d = analise.data;

  const tecnicas = [
    ...(d.dtf ? (["DTF"] as const) : []),
    ...(d.sublimacao ? (["SUBLIMACAO"] as const) : []),
  ];
  if (tecnicas.length === 0) {
    return { erro: "Marque ao menos uma técnica compatível." };
  }

  // Nome aleatorio evita colisao e nome de arquivo malicioso do cliente.
  const caminho = `${new Date().getFullYear()}/${crypto.randomUUID()}${extensao(arquivo.name)}`;

  const { error: erroUpload } = await criarSupabaseAdmin()
    .storage.from(BUCKET_ARTES)
    .upload(caminho, arquivo, {
      contentType: arquivo.type,
      upsert: false,
    });

  if (erroUpload) {
    return { erro: `Falha no upload: ${erroUpload.message}` };
  }

  await prisma.arte.create({
    data: {
      nome: d.nome,
      clienteId: d.clienteId || null,
      arquivoPath: caminho,
      arquivoNome: arquivo.name,
      tecnicasCompativeis: tecnicas,
      larguraCm: d.larguraCm.toFixed(2),
      alturaCm: d.alturaCm.toFixed(2),
      observacoes: d.observacoes || null,
      criadoPorId: usuario.id,
    },
  });

  revalidatePath("/artes");
  return { ok: `Arte "${d.nome}" enviada.` };
}

const EsquemaStatus = z.object({
  id: z.uuid(),
  status: z.enum([
    "RASCUNHO",
    "ENVIADA_CLIENTE",
    "APROVADA",
    "REPROVADA",
    "ARQUIVADA",
  ]),
});

export async function mudarStatusArte(formData: FormData) {
  await exigirPapel("DONO", "MARKETING", "ESTAMPADOR");
  const { id, status } = EsquemaStatus.parse(Object.fromEntries(formData));

  await prisma.arte.update({ where: { id }, data: { status } });
  revalidatePath("/artes");
}
