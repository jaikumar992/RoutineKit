import { Session } from "@shopify/shopify-api";

/**
 * Lightweight in-memory SessionStorage fallback used ONLY when DATABASE_URL
 * is not configured yet (Demo Data Mode). Once DATABASE_URL is set to a
 * PostgreSQL / Neon URL, app/shopify.server.js automatically uses PrismaSessionStorage.
 */
export class MemorySessionStorage {
  constructor() {
    if (!globalThis.__routineKitSessions) {
      globalThis.__routineKitSessions = new Map();
    }
    this.sessions = globalThis.__routineKitSessions;
  }

  async storeSession(session) {
    this.sessions.set(session.id, session.toObject());
    return true;
  }

  async loadSession(id) {
    const raw = this.sessions.get(id);
    if (!raw) return undefined;
    return new Session(raw);
  }

  async deleteSession(id) {
    this.sessions.delete(id);
    return true;
  }

  async deleteSessions(ids) {
    for (const id of ids) {
      this.sessions.delete(id);
    }
    return true;
  }

  async findSessionsByShop(shop) {
    const results = [];
    for (const raw of this.sessions.values()) {
      if (raw.shop === shop) {
        results.push(new Session(raw));
      }
    }
    return results;
  }
}
