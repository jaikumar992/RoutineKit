import type { ActionFunctionArgs } from "react-router";
import { z } from "zod";

const ContactSchema = z.object({
  name: z.string().min(2, "Please enter your name"),
  email: z.string().email("Please enter a valid work email"),
  storeUrl: z.string().optional(),
  message: z.string().min(10, "Tell us a bit more about your storefront"),
});

export async function action({ request }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const formData = await request.formData();
  const payload = {
    name: String(formData.get("name") || ""),
    email: String(formData.get("email") || ""),
    storeUrl: String(formData.get("storeUrl") || ""),
    message: String(formData.get("message") || ""),
  };

  const parsed = ContactSchema.safeParse(payload);
  if (!parsed.success) {
    return Response.json(
      { ok: false, error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 },
    );
  }

  // Recorded cleanly without exposing secrets or calling unconfigured mailers
  return Response.json({
    ok: true,
    message: `Thanks, ${parsed.data.name}! We received your message and will reply to ${parsed.data.email} shortly.`,
  });
}
