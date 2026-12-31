import type { ReactNode } from "react";
import { SITE_NAME } from "@/lib/site.ts";

/** Dark bar at the top, the same on every page. */
export function SiteBar() {
  return (
    <div className="bar dark">
      <div className="wrap bar-in">
        <a className="brand" href="/">
          <img src="/logo.svg" alt={SITE_NAME} width={176} height={32} />
        </a>
        <nav className="bar-nav" aria-label="Main">
          <a href="/">Cities</a>
        </nav>
      </div>
    </div>
  );
}

/** Dark band at the bottom of every page, with an oversized wordmark and the legal lines. */
export function SiteFooter({ children }: { children?: ReactNode }) {
  return (
    <footer className="footer dark">
      <div className="wrap">
        {children && <div className="footer-text">{children}</div>}
        <p className="wordmark" aria-hidden="true">
          {SITE_NAME}
        </p>
        <div className="legal">
          <p>
            © {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
          </p>
          <p>
            <a href="/privacy">Privacy</a>
          </p>
          <p>
            Event names, pictures and logos belong to their owners. This is a personal list, not affiliated
            with the venues or organizers.
          </p>
        </div>
      </div>
    </footer>
  );
}
