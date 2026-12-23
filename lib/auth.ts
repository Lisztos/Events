import { createHash, timingSafeEqual } from "node:crypto";

export type AuthResult = "ok" | "unauthorized" | "unconfigured";

/** Constant-time check of "Authorization: Bearer <ADMIN_TOKEN>". */
export function checkBearer(header: string | null): AuthResult {
  const token = process.env.ADMIN_TOKEN;
  if (!token) return "unconfigured";
  const m = /^Bearer\s+(.+)$/i.exec(header ?? "");
  if (!m) return "unauthorized";
  // Hash both sides so the comparison runs on equal-length buffers.
  const a = createHash("sha256").update(m[1].trim()).digest();
  const b = createHash("sha256").update(token).digest();
  return timingSafeEqual(a, b) ? "ok" : "unauthorized";
}
