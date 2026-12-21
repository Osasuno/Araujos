import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL nao definida");
}

// Prisma 7 exige driver adapter: a URL nao vem mais do schema.
function criarClient() {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

// Em dev o hot reload recria o modulo a cada edicao. Sem o cache global
// cada reload abriria um pool novo ate estourar o limite de conexoes.
const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof criarClient>;
};

export const prisma = globalForPrisma.prisma ?? criarClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
