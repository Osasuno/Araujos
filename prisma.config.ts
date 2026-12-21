import { existsSync } from "node:fs";
import { defineConfig, env } from "prisma/config";

// O CLI do Prisma 7 nao carrega .env sozinho. Node 24 ja tem loadEnvFile nativo,
// entao nao precisamos de dotenv.
for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) {
    process.loadEnvFile(file);
    break;
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "npx tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations usam a porta 5432 (session mode). O pooler em modo transaction
    // (6543) nao suporta advisory lock nem DDL, e o migrate falha.
    url: env("DIRECT_URL"),
  },
});
