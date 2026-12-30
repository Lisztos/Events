import { SiteBar, SiteFooter } from "@/components/SiteChrome.tsx";
import { CITY_PHOTOS } from "@/lib/city-photos.ts";
import { SITE_NAME } from "@/lib/site.ts";
import { listCities } from "@/lib/queries.ts";

export const dynamic = "force-dynamic";

/** The homepage: the list of cities. */
export default async function Home() {
  const cities = await listCities();

  return (
    <>
      <SiteBar />
      <main>
        <header className="hero dark">
          <div className="wrap">
            <p className="eyebrow">Handpicked events, city by city</p>
            <h1 className="title">{SITE_NAME}</h1>
            <p className="lede">
              The jazz, theater, classical music and festivals I would love to go to, plus anything else worth
              leaving the house for.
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
            <p className="empty">No cities yet.</p>
          ) : (
            <ul className="city-list">
              {cities.map((c) => {
                const photo = CITY_PHOTOS[c.slug];
                return (
                  <li key={c.slug}>
                    <div className="city-card dark">
                      {photo && <img className="city-photo" src={photo.src} alt="" />}
                      <h3 className="city-name">
                        {/* The link's ::after covers the card, so the whole card is clickable. */}
                        <a className="city-link" href={`/${c.slug}`}>
                          {c.name}
                        </a>
                      </h3>
                    </div>
                    {photo && (
                      <p className="city-credit">
                        <a href={photo.source}>Photo</a>: {photo.author}, <a href={photo.licenseUrl}>{photo.license}</a>,
                        cropped
                      </p>
                    )}
                  </li>
                );
              })}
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
