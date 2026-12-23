import { todayMx } from "@/lib/dates.ts";
import { parseFilter } from "@/lib/filters.ts";
import { splitWindow, upcomingConcerts } from "@/lib/queries.ts";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const f = parseFilter(new URL(req.url).searchParams.get("f"));
  const today = todayMx();
  const concerts = await upcomingConcerts(today, f);
  const { edge } = splitWindow(concerts, today);
  const body = {
    today,
    window_end: edge,
    filter: f || null,
    count: concerts.length,
    concerts: concerts.map(({ updated_at, ...c }) => ({ ...c, time: c.time?.slice(0, 5) ?? null, updated_at })),
  };
  return Response.json(body, {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=300" },
  });
}
