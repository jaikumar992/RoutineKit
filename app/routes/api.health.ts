import prisma from "../db.server";

export async function loader() {
  const envStatus = {
    DATABASE_URL: Boolean(process.env.DATABASE_URL),
    DATABASE_URL_UNPOOLED: Boolean(process.env.DATABASE_URL_UNPOOLED),
    SHOPIFY_API_KEY: Boolean(process.env.SHOPIFY_API_KEY),
    SHOPIFY_API_SECRET: Boolean(process.env.SHOPIFY_API_SECRET),
    SHOPIFY_APP_URL: Boolean(process.env.SHOPIFY_APP_URL),
    SCOPES: Boolean(process.env.SCOPES),
    NODE_ENV: process.env.NODE_ENV || "unknown",
    VERCEL: Boolean(process.env.VERCEL),
  };

  let dbConnected = false;
  let dbError: string | null = null;
  try {
    await prisma.$queryRawUnsafe("SELECT 1");
    dbConnected = true;
  } catch (err) {
    dbError = err instanceof Error ? err.name + ": " + err.message.slice(0, 180) : "Unknown DB error";
  }

  return Response.json(
    {
      ok: dbConnected,
      dbConnected,
      dbError,
      env: envStatus,
      timestamp: new Date().toISOString(),
    },
    { status: dbConnected ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
