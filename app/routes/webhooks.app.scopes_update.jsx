import { authenticate, sessionStorage } from "../shopify.server";
import db from "../db.server";
import { hasDatabaseConfigured } from "../lib/db-service.server";

export const action = async ({ request }) => {
  const { payload, session, topic, shop } = await authenticate.webhook(request);

  console.log(`Received ${topic} webhook for ${shop}`);
  const current = payload.current;

  if (session) {
    if (hasDatabaseConfigured()) {
      await db.session.update({
        where: {
          id: session.id,
        },
        data: {
          scope: current.toString(),
        },
      });
    } else {
      session.scope = current.toString();
      await sessionStorage.storeSession(session);
    }
  }

  return new Response();
};
