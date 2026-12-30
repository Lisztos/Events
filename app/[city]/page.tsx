import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventRow } from "@/components/EventRow.tsx";
import { SiteBar, SiteFooter } from "@/components/SiteChrome.tsx";
import { Watch } from "@/components/Watch.tsx";
import { dateIn, daysBetween, longDate, monthHeading, monthKey, shortDate, todayIn } from "@/lib/dates.ts";
import { FILTERS, matchesFilter, parseFilter } from "@/lib/filters.ts";
import { activeWatchItems, getCity, lastSweep, upcomingConcerts } from "@/lib/queries.ts";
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
    `Handpicked events in ${city.name}: jazz, theater, classical music, festivals and more, ` +
    "with dates, programs, prices and ticket status.";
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
  const query = await searchParams;
  const f = parseFilter(query.f);
  const today = todayIn(city.timezone);

  const [all, filtered, watch, sweep] = await Promise.all([
    upcomingConcerts({ city: city.slug }),
    f ? upcomingConcerts({ city: city.slug, f }) : null,
    activeWatchItems(city.slug),
    lastSweep(city.slug),
  ]);
  const shown = filtered ?? all;
  const showWatch = query.view === "tickets" && watch.length > 0;

  const sweepDate = sweep ? dateIn(city.timezone, new Date(sweep.created_at)) : null;
  const stale = !sweepDate || daysBetween(sweepDate, today) > STALE_AFTER_DAYS;
  const base = `/${city.slug}`;
  // Only offer filters that find something, plus the one in use.
  const filters = FILTERS.filter((x) => x.key === f || (!x.hidden && all.some((c) => matchesFilter(x, c))));

  return (
    <>
      <SiteBar />
      <main>
        <header className="hero hero--city dark">
          <div className="wrap">
            <p className="eyebrow">Handpicked events{city.region ? ` · ${city.region}` : ""}</p>
            <h1 className="title">{city.name}</h1>
            <p className="lede">
              Events I would love to go to in {city.name}: jazz, theater, classical music, festivals and more.
            </p>
            <ul className="meta">
              <li>{all.length} upcoming events</li>
              <li>Last updated {sweepDate ? `${shortDate(sweepDate)} ${sweepDate.slice(0, 4)}` : "never"}</li>
              <li>
                <a href={`/calendar.ics?city=${city.slug}`}>Subscribe to the calendar</a>
              </li>
            </ul>
            {stale && (
              <p className="stale" role="status">
                <strong>Heads up:</strong>{" "}
                {sweepDate
                  ? `these listings were last updated ${daysBetween(sweepDate, today)} days ago.`
                  : "these listings have not been updated yet."}{" "}
                Dates and ticket status may have changed. Check the venue before you buy or travel.
              </p>
            )}
          </div>
          {watch.length > 0 && (
            <nav className="wrap tabs" aria-label={`Views for ${city.name}`}>
              <a href={base} aria-current={showWatch ? undefined : "page"}>
                Calendar
              </a>
              <a href={`${base}?view=tickets`} aria-current={showWatch ? "page" : undefined}>
                Ticket watch
              </a>
            </nav>
          )}
        </header>

        {showWatch ? (
          <Watch items={watch} />
        ) : (
          <div className="wrap" id="calendar">
            <nav className="filters" aria-label="Filter events">
              {filters.map((x) => (
                <a
                  key={x.key}
                  href={x.key ? `${base}?f=${x.key}#calendar` : `${base}#calendar`}
                  className={x.key === f ? "pill is-active" : "pill"}
                  aria-current={x.key === f ? "page" : undefined}
                >
                  {x.label}
                </a>
              ))}
            </nav>
            {shown.length === 0 ? (
              <p className="empty">Nothing here yet. {f ? "Try another filter or check" : "Check"} back later.</p>
            ) : (
              <Months concerts={shown} today={today} />
            )}
          </div>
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

/** Every month in order. Its name stays at the top while its events scroll by. */
function Months({ concerts, today }: { concerts: Concert[]; today: string }) {
  const groups = new Map<string, Concert[]>();
  for (const c of concerts) {
    // A run that started before today is filed under the current month.
    const key = monthKey(c.date < today ? today : c.date);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(c);
  }
  const keys = [...groups.keys()];
  return keys.map((key, i) => (
    <section className="month" key={key} id={`m-${key}`} aria-labelledby={`h-${key}`}>
      <div className="month-bar">
        <h2 className="month-h" id={`h-${key}`}>
          {monthHeading(key)}
        </h2>
        <nav className="month-nav" aria-label="Months">
          <MonthLink to={keys[i - 1]} arrow="←" />
          <MonthLink to={keys[i + 1]} arrow="→" />
        </nav>
      </div>
      <ol className="events">
        {groups.get(key)!.map((c) => (
          <EventRow key={c.slug} c={c} />
        ))}
      </ol>
    </section>
  ));
}

function MonthLink({ to, arrow }: { to?: string; arrow: string }) {
  if (!to) return <span className="month-go" aria-hidden="true">{arrow}</span>;
  return (
    <a className="month-go" href={`#m-${to}`} aria-label={monthHeading(to)} title={monthHeading(to)}>
      {arrow}
    </a>
  );
}
