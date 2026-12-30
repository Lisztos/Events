import { day, hhmm, longDate, monthKey, shortDate, weekday } from "@/lib/dates.ts";
import { Markup } from "@/lib/markup.tsx";
import type { Concert } from "@/lib/types.ts";
import { Ext } from "./Ext.tsx";

/** "Wednesday 6 January, 20:00", or "20 to 21 Jan, 19:30" for a run. */
function when(c: Concert): string {
  let d = longDate(c.date);
  if (c.end_date && c.end_date !== c.date) {
    const from = monthKey(c.date) === monthKey(c.end_date) ? String(day(c.date)) : shortDate(c.date);
    d = `${from} to ${shortDate(c.end_date)}`;
  }
  const t = hhmm(c.time) ?? c.time_note;
  return t ? `${d}, ${t}` : d;
}

/** What to know before buying, or null when tickets are simply on sale or the state is unknown. */
function Status({ c }: { c: Concert }) {
  if (c.on_sale === "sold_out") return <span className="alert">Sold out</span>;
  if (c.on_sale === "low") return <span className="alert">Few tickets left</span>;
  if (c.on_sale === "not_yet") {
    return <span>{c.on_sale_date ? `On sale ${shortDate(c.on_sale_date)}` : "Not on sale yet"}</span>;
  }
  return null;
}

function Picture({ c }: { c: Concert }) {
  if (c.image_url) {
    return (
      <div className="ev-pic pic">
        <img src={c.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
      </div>
    );
  }
  return (
    <div className="ev-pic ev-tile" aria-hidden="true">
      <span className="ev-tile-wd">{weekday(c.date)}</span>
      <span className="ev-tile-day">{day(c.date)}</span>
    </div>
  );
}

export function EventRow({ c }: { c: Concert }) {
  const minor = c.emphasis === 0;
  const pick = c.featured_rank !== null;
  const href = c.url ?? c.ticket_url;
  const title = <Markup text={c.title} />;
  const showTicket = c.ticket_url && c.ticket_url !== c.url;
  return (
    <li className={minor ? "ev ev--minor link-row" : "ev link-row"}>
      {!minor && <Picture c={c} />}
      <p className="ev-when">{when(c)}</p>
      <p className="ev-venue">{c.venue}</p>
      <div className="ev-main">
        {pick && <p className="ev-pick">Adrian’s pick</p>}
        <h3 className="ev-title">
          {/* The link's ::after covers the row, so the whole row is clickable. */}
          {href ? <Ext href={href} className="link-row-a">{title}</Ext> : title}
        </h3>
        <p className="ev-sub">
          {c.label && <span>{c.label}</span>}
          {c.free ? <span>Free entry</span> : c.price && <span>{c.price}</span>}
          {c.tags.includes("cervantino") && <span>Cervantino</span>}
          <Status c={c} />
        </p>
        {c.also && <p className="ev-also">Also {c.also.replace(/^\+\s*/, "")}</p>}
        {pick && c.featured_why && (
          <p className="ev-why">
            <Markup text={c.featured_why} />
          </p>
        )}
        {c.program && (
          <details className="ev-prog">
            <summary>Program</summary>
            <p>
              <Markup text={c.program} />
            </p>
          </details>
        )}
      </div>
      {!minor && (c.url || showTicket) && (
        <p className="ev-actions">
          {c.url && (
            <Ext href={c.url} className="pill">
              Read more
            </Ext>
          )}
          {showTicket && (
            <Ext href={c.ticket_url!} className="pill pill--solid">
              Tickets
            </Ext>
          )}
        </p>
      )}
    </li>
  );
}
