import { todayIn } from "@/lib/dates.ts";
import { parseFilter } from "@/lib/filters.ts";
import { getCity, splitWindow, upcomingConcerts } from "@/lib/queries.ts";

export const dynamic = "force-dynamic";

// GET /api/concerts?city=<slug>&f=<filter>. Without city, every city is included
// and each concert's "upcoming" is judged in its own city's time zone.
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const f = parseFilter(params.get("f"));
  const slug = params.get("city")?.toLowerCase() || null;
  const city = slug ? await getCity(slug) : null;
  if (slug && !city) return Response.json({ error: `no city "${slug}"` }, { status: 404 });

  const concerts = await upcomingConcerts({ city: city?.slug, f });
  const today = city ? todayIn(city.timezone) : null;
  const body = {
    city: city ? { slug: city.slug, name: city.name, region: city.region, timezone: city.timezone } : null,
    today,
    window_end: today ? splitWindow(concerts, today).edge : null,
    filter: f || null,
    count: concerts.length,
    concerts: concerts.map(({ updated_at, ...c }) => ({ ...c, time: c.time?.slice(0, 5) ?? null, updated_at })),
  };
  return Response.json(body, {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=300" },
  });
}
