import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DefaultCityForm } from "@/components/DefaultCityForm.tsx";
import { shortDate } from "@/lib/dates.ts";
import { DEFAULT_CITY_COOKIE } from "@/lib/prefs.ts";
import { listCities, WINDOW_DAYS } from "@/lib/queries.ts";

export const dynamic = "force-dynamic";

type Search = Promise<Record<string, string | string[] | undefined>>;

// The city picker. With a saved default city, "/" goes straight to it;
// "/?choose" always shows the picker.
export default async function Home({ searchParams }: { searchParams: Search }) {
  const choose = (await searchParams).choose !== undefined;
  const saved = (await cookies()).get(DEFAULT_CITY_COOKIE)?.value;
  const cities = await listCities();
  if (saved && !choose && cities.some((c) => c.slug === saved)) redirect(`/${saved}`);

  return (
    <main className="wrap">
      <header className="masthead">
        <p className="eyebrow">Digest · Classical concerts</p>
        <h1 className="title">Events</h1>
        <p className="lede">
          Classical concerts for the next month, ranked piano first: solo piano and concertos, then orchestras,
          chamber music, recitals and opera. Choose a city. Make one your default and this page will open it
          for you next time.
        </p>
      </header>

      <section className="section" aria-labelledby="cities-h">
        <h2 className="section-h" id="cities-h">
          Cities
        </h2>
        {cities.length === 0 ? (
          <p className="empty">No cities yet. They appear here after the first sweep.</p>
        ) : (
          <ul className="city-list">
            {cities.map((c) => (
              <li key={c.slug} className="city-card">
                <a className="city-link" href={`/${c.slug}`}>
                  <span className="city-name">{c.name}</span>
                  {c.region && <span className="city-region">{c.region}</span>}
                </a>
                <p className="city-stats">
                  {c.upcoming === 0
                    ? `Nothing in the next ${WINDOW_DAYS} days`
                    : `${c.upcoming} concert${c.upcoming === 1 ? "" : "s"} in the next ${WINDOW_DAYS} days`}
                  {c.next_date && ` · next ${shortDate(c.next_date)}`}
                </p>
                <DefaultCityForm city={c.slug} isDefault={c.slug === saved} back="/?choose" />
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="footer">
        <p>
          <a href="/calendar.ics">Calendar feed, all cities</a> · <a href="/api/cities">Cities (JSON)</a>
        </p>
      </footer>
    </main>
  );
}
