import { ConcertRow } from "@/components/ConcertRow.tsx";
import { Featured } from "@/components/Featured.tsx";
import { Watch } from "@/components/Watch.tsx";
import { dateInMx, daysBetween, longDate, monthHeading, monthKey, shortDate, todayMx } from "@/lib/dates.ts";
import { FILTERS, parseFilter } from "@/lib/filters.ts";
import { activeWatchItems, featuredConcerts, lastSweep, splitWindow, upcomingConcerts, WINDOW_DAYS } from "@/lib/queries.ts";
import type { Concert } from "@/lib/types.ts";

export const dynamic = "force-dynamic";

const STALE_AFTER_DAYS = 10;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const f = parseFilter((await searchParams).f);
  const today = todayMx();

  const [all, filtered, featured, watch, sweep] = await Promise.all([
    upcomingConcerts(today),
    f ? upcomingConcerts(today, f) : null,
    featuredConcerts(today),
    activeWatchItems(today),
    lastSweep(),
  ]);
  const totals = splitWindow(all, today);
  const { inWindow, later } = splitWindow(filtered ?? all, today);

  const sweepDate = sweep ? dateInMx(new Date(sweep.created_at)) : null;
  const stale = !sweepDate || daysBetween(sweepDate, today) > STALE_AFTER_DAYS;

  return (
    <main className="wrap">
      <header className="masthead">
        <p className="eyebrow">Digest · Ciudad de México &amp; Cuernavaca</p>
        <h1 className="title">
          Cartelera <span className="accent">Clásica</span>
        </h1>
        <p className="lede">
          Classical concerts in Mexico City and Cuernavaca for the next month, ranked piano first: solo piano and
          concertos, then orchestras, chamber music, recitals and opera. Every listing links to the venue and, where
          there is one, straight to the ticket page, with the sale status as of the last sweep.
        </p>
        <ul className="meta">
          <li>
            <span className="meta-k">Today</span> {longDate(today)}
          </li>
          <li>
            <span className="meta-k">Window</span> {shortDate(today)} – {shortDate(totals.edge)}
          </li>
          <li>
            <span className="meta-k">Concerts</span> {totals.inWindow.length} in the next {WINDOW_DAYS} days
          </li>
          <li>
            <span className="meta-k">Last sweep</span> {sweepDate ? shortDate(sweepDate) + " " + sweepDate.slice(0, 4) : "never"}
          </li>
          <li>
            <a className="meta-link" href="/calendar.ics">
              Subscribe (.ics)
            </a>
          </li>
        </ul>
        {stale && (
          <p className="stale" role="status">
            <strong>Heads up:</strong>{" "}
            {sweepDate
              ? `the last sweep was ${daysBetween(sweepDate, today)} days ago.`
              : "this listing has never been swept."}{" "}
            Dates and ticket status may have changed — check the venue before you buy or travel.
          </p>
        )}
      </header>

      {watch.length > 0 && <Watch items={watch} />}
      {featured.length > 0 && <Featured concerts={featured} />}

      <section className="section" id="todo" aria-labelledby="todo-h">
        <h2 className="section-h" id="todo-h">
          Everything, in order
        </h2>
        <nav className="filters" aria-label="Filtrar conciertos">
          {FILTERS.map((x) => (
            <a
              key={x.key}
              href={x.key ? `/?f=${x.key}#todo` : "/#todo"}
              className={x.key === f ? "pill is-active" : "pill"}
              aria-current={x.key === f ? "page" : undefined}
            >
              {x.label}
            </a>
          ))}
        </nav>
        {inWindow.length === 0 ? (
          <p className="empty">Nothing in the next {WINDOW_DAYS} days{f ? " for this filter" : ""}. Try another filter or check back after the next sweep.</p>
        ) : (
          <Months concerts={inWindow} today={today} />
        )}
      </section>

      {later.length > 0 && (
        <section className="section" aria-labelledby="later-h">
          <h2 className="section-h" id="later-h">
            Further out
          </h2>
          <p className="section-sub">Beyond the next {WINDOW_DAYS} days. Tickets for these are usually already on sale.</p>
          <Months concerts={later} today={today} />
        </section>
      )}

      <footer className="footer">
        <p>
          Sources:{" "}
          <a href="https://palacio.inba.gob.mx/cartelera" target="_blank" rel="noopener noreferrer">Palacio de Bellas Artes</a>
          {" · "}
          <a href="https://musica.unam.mx/calendario" target="_blank" rel="noopener noreferrer">Música UNAM</a>
          {" · "}
          <a href="https://osn.inba.gob.mx/temporada/actual" target="_blank" rel="noopener noreferrer">Orquesta Sinfónica Nacional</a>
          {" · "}
          <a href="https://mineria.org.mx/" target="_blank" rel="noopener noreferrer">Sinfónica de Minería</a>
          {" · "}
          <a href="https://www.ticketmaster.com.mx/sala-silvestre-revueltas-boletos-mexico/venue/500903" target="_blank" rel="noopener noreferrer">OFCM (Ticketmaster)</a>
          {" · "}
          <a href="https://boletia.com/billboards/centro-cultural-teopanzolco" target="_blank" rel="noopener noreferrer">Teopanzolco (Boletia)</a>
        </p>
        <p>
          Schedules change without notice. Confirm with the venue before travelling, especially to Cuernavaca.
        </p>
        <p>
          <a href="/calendar.ics">Calendar feed</a> · <a href="/api/concerts">JSON</a>
        </p>
      </footer>
    </main>
  );
}

function Months({ concerts, today }: { concerts: Concert[]; today: string }) {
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
              <ConcertRow key={c.slug} c={c} />
            ))}
          </ol>
        </div>
      ))}
    </>
  );
}
