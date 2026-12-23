import { todayMx } from "@/lib/dates.ts";
import { parseFilter, FILTERS } from "@/lib/filters.ts";
import { buildIcs } from "@/lib/ics.ts";
import { upcomingConcerts } from "@/lib/queries.ts";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const f = parseFilter(url.searchParams.get("f"));
  const concerts = await upcomingConcerts(todayMx(), f);
  const label = f ? ` · ${FILTERS.find((x) => x.key === f)!.label}` : "";
  const host = process.env.SITE_URL ? new URL(process.env.SITE_URL).hostname : "cartelera-clasica";
  const body = buildIcs(concerts, { name: `Cartelera Clásica${label}`, host });
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="cartelera-clasica.ics"',
      "Cache-Control": "public, max-age=300, s-maxage=300",
    },
  });
}
