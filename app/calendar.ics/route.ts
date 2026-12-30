import { FILTERS, parseFilter } from "@/lib/filters.ts";
import { buildIcs } from "@/lib/ics.ts";
import { getCity, upcomingConcerts } from "@/lib/queries.ts";
import { SITE_NAME } from "@/lib/site.ts";

export const dynamic = "force-dynamic";

// GET /calendar.ics?city=<slug>&f=<filter>. Without city, every city is included.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const f = parseFilter(url.searchParams.get("f"));
  const slug = url.searchParams.get("city")?.toLowerCase() || null;
  const city = slug ? await getCity(slug) : null;
  if (slug && !city) return new Response(`no city "${slug}"\n`, { status: 404 });

  const concerts = await upcomingConcerts({ city: city?.slug, f });
  const parts = [SITE_NAME, city?.name, f ? FILTERS.find((x) => x.key === f)!.label : null].filter(Boolean);
  const host = process.env.SITE_URL ? new URL(process.env.SITE_URL).hostname : "events";
  const body = buildIcs(concerts, { name: parts.join(" · "), host, timezone: city?.timezone ?? null });
  const file = city ? `events-${city.slug}.ics` : "events.ics";
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${file}"`,
      "Cache-Control": "public, max-age=300, s-maxage=300",
    },
  });
}
