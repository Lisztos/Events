import { Markup } from "@/lib/markup.tsx";
import type { WatchItem } from "@/lib/types.ts";
import { Ext } from "./Ext.tsx";

export function Watch({ items }: { items: WatchItem[] }) {
  return (
    <section className="section wrap" aria-labelledby="watch-h">
      <p className="eyebrow">Tickets</p>
      <h2 className="section-h" id="watch-h">
        Ticket watch
      </h2>
      <ul className="watch">
        {items.map((w) => (
          <li key={w.slug} className="watch-row">
            <span className={`wtag wtag--${w.kind}`}>{w.tag}</span>
            <div className="watch-body">
              <p className="watch-title">
                {w.url ? <Ext href={w.url}><Markup text={w.title} /></Ext> : <Markup text={w.title} />}
              </p>
              {w.body && (
                <p className="watch-text">
                  <Markup text={w.body} />
                </p>
              )}
              {w.when_text && <p className="watch-when">{w.when_text}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
