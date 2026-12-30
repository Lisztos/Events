import { Fragment } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SiteBar, SiteFooter } from "@/components/SiteChrome.tsx";
import { CITY_PHOTOS } from "@/lib/city-photos.ts";
import { DEFAULT_CITY_COOKIE } from "@/lib/prefs.ts";
import { SITE_NAME } from "@/lib/site.ts";
import { listCities } from "@/lib/queries.ts";

export const dynamic = "force-dynamic";

type Search = Promise<Record<string, string | string[] | undefined>>;

// The city picker. With a saved default city, "/" goes straight to it;
// "/?choose" always shows the picker.
export default async function Home({ searchParams }: { searchParams: Search }) {
  const choose = (await searchParams).choose !== undefined;
  const saved = (await cookies()).get(DEFAULT_CITY_COOKIE)?.value;
  const cities = await listCities();
  if (saved && !choose && cities.some((c) => c.slug === saved)) redirect(`/${saved}`);
  const photos = cities.flatMap((c) => CITY_PHOTOS[c.slug] ?? []);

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
            <p className="eyebrow">Handpicked events, city by city</p>
            <h1 className="title">{SITE_NAME}</h1>
            <p className="lede">
              The jazz, theater, classical music and festivals I would love to go to, plus anything else worth
              leaving the house for. Open a city and make it your default to land there next time.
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
                <li key={c.slug} className="city-card dark">
                  {CITY_PHOTOS[c.slug] && <img className="city-photo" src={CITY_PHOTOS[c.slug]?.src} alt="" />}
                  <h3 className="city-name">
                    {/* The link's ::after covers the card, so the whole card is clickable. */}
                    <a className="city-link" href={`/${c.slug}`}>
                      {c.name}
                    </a>
                  </h3>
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
        {photos.length > 0 && (
          <p>
            Photos (cropped):{" "}
            {photos.map((p, i) => (
              <Fragment key={p.src}>
                {i > 0 && "; "}
                <a href={p.source}>{p.subject}</a> by {p.author}, <a href={p.licenseUrl}>{p.license}</a>
              </Fragment>
            ))}
          </p>
        )}
      </SiteFooter>
    </>
  );
}
