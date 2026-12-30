import { Markup } from "@/lib/markup.tsx";
import type { WatchItem } from "@/lib/types.ts";
import { Ext } from "./Ext.tsx";

/** Only what changes when to buy. A sale opening soon says when, in its tag. */
function label(w: WatchItem): string | null {
  switch (w.kind) {
    case "soon":
      return w.tag.replace(/\s+/g, " ");
    case "low":
      return "Few tickets left";
    case "none":
      return "Tickets not on sale yet";
    case "new":
      return null;
  }
}

export function Watch({ items }: { items: WatchItem[] }) {
  return (
    <section className="section wrap" id="tickets" aria-labelledby="watch-h">
      <p className="eyebrow">Tickets</p>
      <h2 className="section-h" id="watch-h">
        Ticket watch
      </h2>
      <ul className="watch">
        {items.map((w) => (
          <li key={w.slug} className="watch-row link-row">
            <div className="watch-body">
              {label(w) && <p className={`wtag wtag--${w.kind}`}>{label(w)}</p>}
              <p className="watch-title">
                {/* The link's ::after covers the row, so the whole row is clickable. */}
                {w.url ? <Ext href={w.url} className="link-row-a"><Markup text={w.title} /></Ext> : <Markup text={w.title} />}
              </p>
              {w.body && (
                <p className="watch-text">
                  <Markup text={w.body} />
                </p>
              )}
              {w.when_text && <p className="watch-when">{w.when_text}</p>}
            </div>
            {w.image_url && (
              <div className="watch-img pic">
                <img src={w.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
