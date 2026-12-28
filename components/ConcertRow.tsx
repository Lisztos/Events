import { day, hhmm, monthKey, shortDate, weekday } from "@/lib/dates.ts";
import { Markup } from "@/lib/markup.tsx";
import type { Concert } from "@/lib/types.ts";
import { Ext } from "./Ext.tsx";

export function DateRail({ c }: { c: Concert }) {
  const run = c.end_date && c.end_date !== c.date ? c.end_date : null;
  const sameMonth = run && monthKey(run) === monthKey(c.date);
  const time = hhmm(c.time) ?? c.time_note;
  return (
    <div className="rail">
      <span className="rail-day">
        {weekday(c.date)} / {day(c.date)}
        {sameMonth && `–${day(run)}`}
      </span>
      {run && !sameMonth && <span className="rail-until">al {shortDate(run)}</span>}
      {time && <span className="rail-time">{time}</span>}
    </div>
  );
}

export function Chips({ c }: { c: Concert }) {
  const chips = [];
  if (c.tags.includes("cervantino")) chips.push(<span key="ce" className="chip chip--c">Cervantino</span>);
  if (c.on_sale === "not_yet") {
    chips.push(
      <span key="n" className="chip chip--b">
        Aún no a la venta{c.on_sale_date ? ` · ${shortDate(c.on_sale_date)}` : ""}
      </span>,
    );
  }
  if (c.also) chips.push(<span key="a" className="chip chip--c">{c.also}</span>);
  return chips.length ? <div className="chips">{chips}</div> : null;
}

export function TitleLink({ c, className, text }: { c: Concert; className: string; text?: string | null }) {
  const href = c.url ?? c.ticket_url;
  const body = <Markup text={text || c.title} />;
  return href ? (
    <Ext href={href} className={className}>
      {body}
    </Ext>
  ) : (
    <span className={className}>{body}</span>
  );
}

export function Availability({ c }: { c: Concert }) {
  if (c.on_sale === "low") return <span className="alert">poca disponibilidad</span>;
  if (c.on_sale === "sold_out") return <span className="alert">agotado</span>;
  return null;
}

// A <details> row, so it opens without JavaScript and in-page search can still find the text.
export function ConcertRow({ c, open }: { c: Concert; open?: boolean }) {
  const showTicket = c.ticket_url && c.ticket_url !== c.url;
  return (
    <li>
      <details className={c.emphasis === 0 ? "row row--minor" : "row"} open={open}>
        <summary className="row-head">
          <DateRail c={c} />
          <div className="row-main">
            <h4 className="row-title">
              <Markup text={c.title} />
            </h4>
            <p className="row-sub">
              {c.venue && <span>{c.venue}</span>}
              {c.label && <span>{c.label}</span>}
              {c.free && <span className="row-free">Entrada libre</span>}
              <Availability c={c} />
            </p>
          </div>
          <span className="row-icon" aria-hidden="true" />
        </summary>
        <div className="row-body">
          <Chips c={c} />
          {c.program && (
            <p className="row-program">
              <Markup text={c.program} />
            </p>
          )}
          {c.price && <p className="price">{c.price}</p>}
          {(c.url || showTicket) && (
            <p className="row-actions">
              {showTicket && (
                <Ext href={c.ticket_url!} className="pill pill--solid">
                  Boletos{c.ticket_vendor ? ` · ${c.ticket_vendor}` : ""}
                </Ext>
              )}
              {c.url && (
                <Ext href={c.url} className="pill">
                  Event page
                </Ext>
              )}
            </p>
          )}
        </div>
      </details>
    </li>
  );
}
