"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirPapel } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paraNumero } from "@/lib/dominio";
import { BUCKET_ARTES, criarSupabaseAdmin } from "@/lib/supabase/admin";

/**
 * Criacao rapida de cliente e arte sem sair do formulario de pedido.
 *
 * Existe porque registrar uma encomenda de cliente novo com arte nova exigia
 * passar por tres telas antes (Clientes, Artes, Pedidos) enquanto o cliente
 * espera resposta no WhatsApp.
 *
 * Diferente das acoes das telas proprias, estas DEVOLVEM o registro criado,
 * para o formulario inserir na lista e ja selecionar, sem recarregar a pagina
 * e perder os itens que estavam sendo montados.
 *
 * Assinatura simples (so FormData, sem estado anterior) porque nao sao usadas
 * com useActionState: formulario dentro de formulario nao existe em HTML, entao
 * quem chama monta o FormData e dispara a acao direto.
 */

export type ClienteCriado = {
  erro?: string;
  cliente?: { id: string; nome: string };
};

const EsquemaClienteRapido = z.object({
  nome: z.string().trim().min(2, "Informe o nome do cliente."),
  telefone: z.string().trim().max(20).optional(),
  canalOrigem: z.enum([
    "INSTAGRAM",
    "WHATSAPP",
    "LOJA_VIRTUAL",
    "MARKETPLACE",
    "ATACADO",
    "PRESENCIAL",
    "INDICACAO",
  ]),
});

export async function criarClienteRapido(
  formData: FormData,
): Promise<ClienteCriado> {
  await exigirPapel("DONO", "MARKETING");

  const analise = EsquemaClienteRapido.safeParse(Object.fromEntries(formData));
  if (!analise.success) {
    return { erro: analise.error.issues[0]?.message ?? "Dados inválidos." };
  }
  const d = analise.data;

  const cliente = await prisma.cliente.create({
    data: {
      nome: d.nome,
      telefone: d.telefone || null,
      canalOrigem: d.canalOrigem,
    },
    select: { id: true, nome: true },
  });

  revalidatePath("/clientes");
  return { cliente };
}

export type ArteCriada = {
  erro?: string;
  arte?: {
    id: string;
    nome: string;
    status: string;
    tecnicas: ("DTF" | "SUBLIMACAO")[];
    larguraCm: number;
    alturaCm: number;
  };
};

const TAMANHO_MAX = 50 * 1024 * 1024;
const TIPOS_ACEITOS = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "application/pdf",
  "application/postscript",
];

const EsquemaArteRapida = z.object({
  nome: z.string().trim().min(2, "Dê um nome para a arte."),
  larguraCm: z.coerce.number().positive("Informe a largura."),
  alturaCm: z.coerce.number().positive("Informe a altura."),
  dtf: z.coerce.boolean().optional(),
  sublimacao: z.coerce.boolean().optional(),
});

export async function criarArteRapida(
  formData: FormData,
): Promise<ArteCriada> {
  const usuario = await exigirPapel("DONO", "MARKETING", "ESTAMPADOR");

  const arquivo = formData.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size === 0) {
    return { erro: "Selecione o arquivo da arte." };
  }
  if (arquivo.size > TAMANHO_MAX) return { erro: "Arquivo acima de 50 MB." };
  if (!TIPOS_ACEITOS.includes(arquivo.type)) {
    return {
      erro: `Formato não aceito (${arquivo.type || "desconhecido"}). Use PNG, JPG, WEBP, SVG, PDF ou EPS.`,
    };
  }

  const analise = EsquemaArteRapida.safeParse(Object.fromEntries(formData));
  if (!analise.success) {
    return { erro: analise.error.issues[0]?.message ?? "Dados inválidos." };
  }
  const d = analise.data;

  const tecnicas = [
    ...(d.dtf ? (["DTF"] as const) : []),
    ...(d.sublimacao ? (["SUBLIMACAO"] as const) : []),
  ];
  if (tecnicas.length === 0) {
    return { erro: "Marque ao menos uma técnica compatível." };
  }

  // Nome do arquivo vem do cliente: usar o nome da arte evita caminho
  // malicioso e resolve o caso do arquivo salvo como " .jpg".
  const parte = arquivo.name.split(".").pop();
  const extensao = parte && parte.length <= 5 ? `.${parte.toLowerCase()}` : "";
  const caminho = `${new Date().getFullYear()}/${crypto.randomUUID()}${extensao}`;

  const { error: erroUpload } = await criarSupabaseAdmin()
    .storage.from(BUCKET_ARTES)
    .upload(caminho, arquivo, { contentType: arquivo.type, upsert: false });

  if (erroUpload) return { erro: `Falha no upload: ${erroUpload.message}` };

  const arte = await prisma.arte.create({
    data: {
      nome: d.nome,
      arquivoPath: caminho,
      arquivoNome: arquivo.name.trim() || `${d.nome}${extensao}`,
      tecnicasCompativeis: tecnicas,
      larguraCm: d.larguraCm.toFixed(2),
      alturaCm: d.alturaCm.toFixed(2),
      criadoPorId: usuario.id,
    },
    select: {
      id: true,
      nome: true,
      status: true,
      tecnicasCompativeis: true,
      larguraCm: true,
      alturaCm: true,
    },
  });

  revalidatePath("/artes");

  return {
    arte: {
      id: arte.id,
      nome: arte.nome,
      status: arte.status,
      tecnicas: arte.tecnicasCompativeis,
      larguraCm: paraNumero(arte.larguraCm),
      alturaCm: paraNumero(arte.alturaCm),
    },
  };
}
