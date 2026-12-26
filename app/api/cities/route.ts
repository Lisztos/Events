import { listCities } from "@/lib/queries.ts";

export const dynamic = "force-dynamic";

export async function GET() {
  const cities = await listCities();
  return Response.json(
    { cities: cities.map(({ sources, ...c }) => ({ ...c, sources })) },
    { headers: { "Cache-Control": "public, max-age=300, s-maxage=300" } },
  );
}
