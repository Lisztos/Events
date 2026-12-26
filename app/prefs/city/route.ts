import { DEFAULT_CITY_COOKIE, DEFAULT_CITY_MAX_AGE, safeBack } from "@/lib/prefs.ts";
import { getCity } from "@/lib/queries.ts";

export const dynamic = "force-dynamic";

// POST city=<slug> saves the default city in a cookie; an empty city clears it.
// Redirects back to the page the form was on.
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const slug = String(form?.get("city") ?? "").trim().toLowerCase();
  const back = safeBack(form?.get("back")) ?? (slug ? `/${slug}` : "/?choose");

  const headers = new Headers({ Location: back });
  const secure = new URL(req.url).protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  const attrs = `Path=/; SameSite=Lax; HttpOnly${secure ? "; Secure" : ""}`;
  if (!slug) {
    headers.append("Set-Cookie", `${DEFAULT_CITY_COOKIE}=; Max-Age=0; ${attrs}`);
  } else {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !(await getCity(slug))) {
      return Response.json({ error: "unknown city" }, { status: 400 });
    }
    headers.append("Set-Cookie", `${DEFAULT_CITY_COOKIE}=${slug}; Max-Age=${DEFAULT_CITY_MAX_AGE}; ${attrs}`);
  }
  return new Response(null, { status: 303, headers });
}
