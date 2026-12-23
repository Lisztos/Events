import { checkBearer } from "@/lib/auth.ts";
import { ingest } from "@/lib/ingest.ts";

export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(req: Request) {
  const auth = checkBearer(req.headers.get("authorization"));
  if (auth === "unconfigured") return Response.json({ error: "ADMIN_TOKEN is not configured" }, { status: 503 });
  if (auth !== "ok") return Response.json({ error: "unauthorized" }, { status: 401 });

  const text = await req.text();
  if (text.length > MAX_BYTES) return Response.json({ error: "body too large" }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch (err) {
    return Response.json(
      { ok: false, errors: [{ where: "body", message: `invalid JSON: ${(err as Error).message}` }] },
      { status: 400 },
    );
  }

  const result = await ingest(body);
  return Response.json(result, { status: result.ok ? 200 : 422 });
}
