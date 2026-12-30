import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;

const prisma =
  globalForPrisma.prismaGlobal ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

// Reuse client across hot reloads in dev and warm serverless invocations on Vercel
globalForPrisma.prismaGlobal = prisma;

export default prisma;
