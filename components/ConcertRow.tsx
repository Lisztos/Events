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
      <span className="rail-wd">{weekday(c.date)}</span>
      {sameMonth ? (
        <span className="rail-day rail-day--run">
          {day(c.date)}–{day(run)}
        </span>
      ) : (
        <span className="rail-day">{day(c.date)}</span>
      )}
      {run && !sameMonth && <span className="rail-until">al {shortDate(run)}</span>}
      {time && <span className="rail-time">{time}</span>}
    </div>
  );
}

export function Chips({ c }: { c: Concert }) {
  const chips = [];
  if (c.label) chips.push(<span key="l" className={`chip chip--${c.tone}`}>{c.label}</span>);
  if (c.city === "Cuernavaca") chips.push(<span key="cu" className="chip chip--c">Cuernavaca</span>);
  if (c.tags.includes("cervantino")) chips.push(<span key="ce" className="chip chip--c">Cervantino</span>);
  if (c.free) chips.push(<span key="f" className="chip chip--free">Entrada libre</span>);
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

export function ConcertRow({ c }: { c: Concert }) {
  const showTicket = c.ticket_url && c.ticket_url !== c.url;
  return (
    <li className={c.emphasis === 0 ? "row row--minor" : "row"}>
      <DateRail c={c} />
      <div className="row-body">
        <Chips c={c} />
        <h4 className="row-title">
          <TitleLink c={c} className="row-link" />
        </h4>
        {c.program && (
          <p className="row-program">
            <Markup text={c.program} />
          </p>
        )}
        <p className="row-meta">
          {c.venue && <span>{c.venue}</span>}
          {c.price && <strong className="price">{c.price}</strong>}
          <Availability c={c} />
          {showTicket && (
            <Ext href={c.ticket_url!} className="ticket-link">
              {c.ticket_vendor || "Boletos"} →
            </Ext>
          )}
        </p>
      </div>
    </li>
  );
}
