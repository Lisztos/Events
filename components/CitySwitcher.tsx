"use client";

import { useEffect, useRef } from "react";

export interface SwitcherCity {
  slug: string;
  name: string;
  region: string | null;
  upcoming: number;
}

// A <details> menu, so it opens and closes without JavaScript. The script only
// adds closing on Escape and on a click outside.
export function CitySwitcher({
  current, cities, defaultCity,
}: { current: string; cities: SwitcherCity[]; defaultCity?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const here = cities.find((c) => c.slug === current);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const close = () => el.removeAttribute("open");
    const onClick = (e: MouseEvent) => {
      if (el.open && !el.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && el.open) {
        close();
        el.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <details className="switcher" ref={ref}>
      <summary className="switcher-btn">
        <span className="switcher-name">{here?.name ?? current}</span>
        <svg className="switcher-chev" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="M3 5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
        <span className="visually-hidden">, change city</span>
      </summary>
      <div className="switcher-menu">
        <ul>
          {cities.map((c) => {
            const on = c.slug === current;
            return (
              <li key={c.slug}>
                <a
                  className={on ? "switcher-item is-current" : "switcher-item"}
                  href={`/${c.slug}`}
                  aria-current={on ? "page" : undefined}
                >
                  <span className="switcher-item-name">
                    {c.name}
                    {c.slug === defaultCity && <span className="switcher-default">Default</span>}
                  </span>
                  <span className="switcher-item-sub">
                    {c.region ? `${c.region} · ` : ""}
                    {c.upcoming === 0 ? "nothing soon" : `${c.upcoming} soon`}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
        <a className="switcher-all" href="/?choose">
          All cities
        </a>
      </div>
    </details>
  );
}
