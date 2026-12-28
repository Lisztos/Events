import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DefaultCityForm } from "@/components/DefaultCityForm.tsx";
import { SiteBar, SiteFooter } from "@/components/SiteChrome.tsx";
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
    <>
      <SiteBar
        links={[
          { href: "#cities-h", label: "Cities" },
          { href: "/calendar.ics", label: "Calendar" },
        ]}
      />
      <main>
        <header className="hero dark">
          <div className="wrap">
            <p className="eyebrow">Classical concerts, city by city</p>
            <h1 className="title">Hear it live</h1>
            <p className="lede">
              Classical concerts for the next month, ranked piano first: solo piano and concertos, then orchestras,
              chamber music, recitals and opera. Make a city your default and this page will open it for you next
              time.
            </p>
            <a className="btn" href="#cities-h">
              Choose a city
            </a>
          </div>
        </header>

        <section className="section wrap" aria-labelledby="cities-h">
          <p className="eyebrow">Cities</p>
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

      </main>
      <SiteFooter>
        <p>
          <a href="/calendar.ics">Calendar feed, all cities</a> · <a href="/api/cities">Cities (JSON)</a>
        </p>
      </SiteFooter>
    </>
  );
}
