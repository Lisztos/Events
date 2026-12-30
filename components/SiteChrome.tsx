import type { ReactNode } from "react";
import { SITE_NAME } from "@/lib/site.ts";

export interface NavLink {
  href: string;
  label: string;
}

/** Dark bar at the top of every page. */
export function SiteBar({ links }: { links: NavLink[] }) {
  return (
    <div className="bar dark">
      <div className="wrap bar-in">
        <a className="brand" href="/?choose">
          {SITE_NAME}
        </a>
        <nav className="bar-nav" aria-label="Main">
          {links.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
      </div>
    </div>
  );
}

/** Dark band at the bottom of every page, with an oversized wordmark. */
export function SiteFooter({ children }: { children: ReactNode }) {
  return (
    <footer className="footer dark">
      <div className="wrap">
        <div className="footer-text">{children}</div>
        <p className="wordmark" aria-hidden="true">
          {SITE_NAME}
        </p>
      </div>
    </footer>
  );
}
