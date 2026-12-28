import { hhmm, longDate, shortDate } from "@/lib/dates.ts";
import { Markup } from "@/lib/markup.tsx";
import type { Concert } from "@/lib/types.ts";
import { Availability, TitleLink } from "./ConcertRow.tsx";
import { Ext } from "./Ext.tsx";

function when(c: Concert): string {
  const d = c.end_date && c.end_date !== c.date ? `${shortDate(c.date)} – ${shortDate(c.end_date)}` : longDate(c.date).replace(/ de \d{4}$/, "");
  const t = hhmm(c.time) ?? c.time_note;
  return t ? `${d} · ${t}` : d;
}

export function Featured({ concerts }: { concerts: Concert[] }) {
  return (
    <section className="section section--band dark" aria-labelledby="featured-h">
      <div className="wrap">
        <p className="eyebrow">Featured</p>
        <h2 className="section-h" id="featured-h">
          Head of the queue
        </h2>
        <ol className="featured">
          {concerts.map((c, i) => {
            const where = c.venue ?? "";
            const label = c.featured_label ?? c.label;
            return (
              <li key={c.slug} className="feat">
                <p className="feat-label">
                  {String(i + 1).padStart(2, "0")}
                  {label ? ` · ${label}` : ""}
                </p>
                <h3 className="feat-title">
                  <TitleLink c={c} className="feat-link" text={c.featured_title} />
                </h3>
                <p className="feat-when">
                  {when(c)}
                  {where && ` · ${where}`}
                  {c.price && ` · ${c.price}`}
                  {c.free && " · Entrada libre"} <Availability c={c} />
                </p>
                {c.featured_blurb && (
                  <p className="feat-blurb">
                    <Markup text={c.featured_blurb} />
                  </p>
                )}
                {c.featured_why && (
                  <div className="feat-why">
                    <span className="feat-why-k">Why</span>
                    <p>
                      <Markup text={c.featured_why} />
                    </p>
                  </div>
                )}
                {c.ticket_url && (
                  <Ext href={c.ticket_url} className="btn">
                    Boletos{c.ticket_vendor ? ` · ${c.ticket_vendor}` : ""} →
                  </Ext>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
