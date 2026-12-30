import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { CitySwitcher } from "@/components/CitySwitcher.tsx";
import { ConcertRow } from "@/components/ConcertRow.tsx";
import { DefaultCityForm } from "@/components/DefaultCityForm.tsx";
import { Featured } from "@/components/Featured.tsx";
import { SiteBar, SiteFooter } from "@/components/SiteChrome.tsx";
import { Watch } from "@/components/Watch.tsx";
import { dateIn, daysBetween, longDate, monthHeading, monthKey, shortDate, todayIn } from "@/lib/dates.ts";
import { FILTERS, matchesFilter, parseFilter } from "@/lib/filters.ts";
import { DEFAULT_CITY_COOKIE } from "@/lib/prefs.ts";
import {
  activeWatchItems, featuredConcerts, getCity, lastSweep, listCities, splitWindow, upcomingConcerts, WINDOW_DAYS,
} from "@/lib/queries.ts";
import { SITE_NAME } from "@/lib/site.ts";
import type { Concert } from "@/lib/types.ts";

export const dynamic = "force-dynamic";

const STALE_AFTER_DAYS = 10;

type Params = Promise<{ city: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const city = await getCity((await params).city);
  if (!city) return {};
  const description =
    `Eventos seleccionados en ${city.name}: jazz, teatro, música clásica, festivales y más, ` +
    "con fechas, programas, precios y estado de la venta de boletos.";
  return {
    title: `${SITE_NAME} · ${city.name}`,
    description,
    alternates: { types: { "text/calendar": `/calendar.ics?city=${city.slug}` } },
    openGraph: { title: `${SITE_NAME} · ${city.name}`, description, url: `/${city.slug}` },
    twitter: { title: `${SITE_NAME} · ${city.name}`, description },
  };
}

export default async function CityPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const city = await getCity((await params).city);
  if (!city) notFound();
  const f = parseFilter((await searchParams).f);
  const today = todayIn(city.timezone);
  const savedCity = (await cookies()).get(DEFAULT_CITY_COOKIE)?.value;
  const isDefault = savedCity === city.slug;

  const [all, filtered, featured, watch, sweep, cities] = await Promise.all([
    upcomingConcerts({ city: city.slug }),
    f ? upcomingConcerts({ city: city.slug, f }) : null,
    featuredConcerts(city.slug),
    activeWatchItems(city.slug),
    lastSweep(city.slug),
    listCities(),
  ]);
  const totals = splitWindow(all, today);
  const { inWindow, later } = splitWindow(filtered ?? all, today);

  const sweepDate = sweep ? dateIn(city.timezone, new Date(sweep.created_at)) : null;
  const stale = !sweepDate || daysBetween(sweepDate, today) > STALE_AFTER_DAYS;
  const base = `/${city.slug}`;
  // Only offer filters that find something, plus the one in use.
  const filters = FILTERS.filter((x) => x.key === f || (!x.hidden && all.some((c) => matchesFilter(x, c))));

  return (
    <>
      <SiteBar
        links={[
          ...(watch.length > 0 ? [{ href: "#watch-h", label: "Tickets" }] : []),
          ...(featured.length > 0 ? [{ href: "#featured-h", label: "Featured" }] : []),
          { href: "#todo", label: "Events" },
          { href: "/?choose", label: "Cities" },
        ]}
      />
      <main>
        <header className="hero dark">
          <div className="wrap">
            <p className="eyebrow">Handpicked events{city.region ? ` · ${city.region}` : ""}</p>
            <h1 className="title">{city.name}</h1>
            <p className="lede">
              Events I would love to go to in {city.name}: jazz, theater, classical music, festivals and more. Every
              listing links to the venue and, where there is one, straight to the ticket page, with the sale status
              as of the last sweep.
            </p>
            <ul className="meta">
              <li>
                <span className="meta-k">Today</span> {longDate(today)}
              </li>
              <li>
                <span className="meta-k">Window</span> {shortDate(today)} – {shortDate(totals.edge)}
              </li>
              <li>
                <span className="meta-k">Events</span> {totals.inWindow.length} in the next {WINDOW_DAYS} days
              </li>
              <li>
                <span className="meta-k">Last sweep</span>{" "}
                {sweepDate ? shortDate(sweepDate) + " " + sweepDate.slice(0, 4) : "never"}
              </li>
              <li>
                <a className="meta-link" href={`/calendar.ics?city=${city.slug}`}>
                  Subscribe (.ics)
                </a>
              </li>
            </ul>
            <nav className="cities" aria-label="Cities">
              <span className="meta-k">City</span>
              <div className="cities-row">
                <CitySwitcher
                  current={city.slug}
                  defaultCity={savedCity}
                  cities={cities.map(({ slug, name, region, upcoming }) => ({ slug, name, region, upcoming }))}
                />
              </div>
              <DefaultCityForm city={city.slug} isDefault={isDefault} back={base} />
            </nav>
            {stale && (
              <p className="stale" role="status">
                <strong>Heads up:</strong>{" "}
                {sweepDate
                  ? `the last sweep for ${city.name} was ${daysBetween(sweepDate, today)} days ago.`
                  : `${city.name} has never been swept.`}{" "}
                Dates and ticket status may have changed. Check the venue before you buy or travel.
              </p>
            )}
          </div>
        </header>

        {watch.length > 0 && <Watch items={watch} />}
        {featured.length > 0 && <Featured concerts={featured} />}

        <section className="section wrap" id="todo" aria-labelledby="todo-h">
          <p className="eyebrow">Events</p>
          <h2 className="section-h" id="todo-h">
            Everything, in order
          </h2>
          <nav className="filters" aria-label="Filtrar eventos">
            {filters.map((x) => (
              <a
                key={x.key}
                href={x.key ? `${base}?f=${x.key}#todo` : `${base}#todo`}
                className={x.key === f ? "pill is-active" : "pill"}
                aria-current={x.key === f ? "page" : undefined}
              >
                {x.label}
              </a>
            ))}
          </nav>
          {inWindow.length === 0 ? (
            <p className="empty">
              Nothing in the next {WINDOW_DAYS} days{f ? " for this filter" : ""}. Try another filter or check back
              after the next sweep.
            </p>
          ) : (
            <Months concerts={inWindow} today={today} openFirst />
          )}
        </section>

        {later.length > 0 && (
          <section className="section wrap" aria-labelledby="later-h">
            <p className="eyebrow">Later</p>
            <h2 className="section-h" id="later-h">
              Further out
            </h2>
            <p className="section-sub">
              Beyond the next {WINDOW_DAYS} days. Tickets for these are usually already on sale.
            </p>
            <Months concerts={later} today={today} />
          </section>
        )}

      </main>
      <SiteFooter>
        {city.sources.length > 0 && (
          <p>
            Sources:{" "}
            {city.sources.map((s, i) => (
              <span key={s.url}>
                {i > 0 && " · "}
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.name}
                </a>
              </span>
            ))}
          </p>
        )}
        <p>Schedules change without notice. Confirm with the venue before you travel.</p>
        <p>
          <a href={`/calendar.ics?city=${city.slug}`}>Calendar feed</a> ·{" "}
          <a href={`/api/concerts?city=${city.slug}`}>JSON</a>
        </p>
      </SiteFooter>
    </>
  );
}

function Months({ concerts, today, openFirst }: { concerts: Concert[]; today: string; openFirst?: boolean }) {
  const groups = new Map<string, Concert[]>();
  for (const c of concerts) {
    // A run that started before today is filed under the current month.
    const key = monthKey(c.date < today ? today : c.date);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(c);
  }
  return (
    <>
      {[...groups].map(([key, list]) => (
        <div className="month" key={key}>
          <h3 className="month-h">{monthHeading(key)}</h3>
          <ol className="rows">
            {list.map((c) => (
              <ConcertRow key={c.slug} c={c} open={openFirst && c === concerts[0]} />
            ))}
          </ol>
        </div>
      ))}
    </>
  );
}
