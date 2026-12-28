import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DefaultCityForm } from "@/components/DefaultCityForm.tsx";
import { cardDate } from "@/lib/dates.ts";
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
          Choose a city
        </h2>
        {cities.length === 0 ? (
          <p className="empty">No cities yet. They appear here after the first sweep.</p>
        ) : (
          <ul className="city-list">
            {cities.map((c) => (
              <li key={c.slug} className={c.slug === saved ? "city-card is-default" : "city-card"}>
                <h3 className="city-name">
                  {/* The link's ::after covers the card, so the whole card is clickable. */}
                  <a className="city-link" href={`/${c.slug}`}>
                    {c.name}
                  </a>
                </h3>
                {c.region && <p className="city-region">{c.region}</p>}
                {c.upcoming > 0 ? (
                  <p className="city-count">
                    <strong>{c.upcoming}</strong> concert{c.upcoming === 1 ? "" : "s"} in the next {WINDOW_DAYS} days
                  </p>
                ) : (
                  <p className="city-count city-count--none">No concerts in the next {WINDOW_DAYS} days</p>
                )}
                {c.next_date && <p className="city-next">Next concert: {cardDate(c.next_date)}</p>}
                <div className="city-foot">
                  <span className="city-go" aria-hidden="true">
                    {c.next_date ? "See concerts" : "Open city"} →
                  </span>
                  <DefaultCityForm city={c.slug} isDefault={c.slug === saved} back="/?choose" />
                </div>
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
