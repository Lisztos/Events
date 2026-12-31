import type { Metadata } from "next";
import { Ext } from "@/components/Ext.tsx";
import { SiteBar, SiteFooter } from "@/components/SiteChrome.tsx";
import { operator } from "@/lib/operator.ts";
import { SITE_NAME } from "@/lib/site.ts";

// The contact details come from the environment at run time, not at build time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `${SITE_NAME} · Privacy`,
  description: `What data ${SITE_NAME} processes when you visit.`,
};

export default function Privacy() {
  const op = operator();
  return (
    <>
      <SiteBar />
      <main>
        <header className="hero hero--city dark">
          <div className="wrap">
            <h1 className="title">Privacy</h1>
          </div>
        </header>
        <div className="wrap prose">
          <p>
            {SITE_NAME} is a personal, non-commercial project. It has no accounts, forms, advertising or
            analytics, and it does not sell data. Some technical data is still processed whenever you
            open a page. This is what happens to it.
          </p>

          <h2>Who runs this site</h2>
          {op ? (
            <p>
              {op.name}, <a href={`mailto:${op.email}`}>{op.email}</a>
            </p>
          ) : (
            <p className="alert">Contact details are missing. Set OPERATOR_NAME and OPERATOR_EMAIL.</p>
          )}

          <h2>Server logs</h2>
          <p>
            The web server records each request: date and time, the address requested, the response
            status and size, the IP address the request came from, the browser identification (user
            agent) and the page that linked here (referrer). Because requests pass through Cloudflare,
            the recorded IP address may be Cloudflare’s instead of yours. The same applies when a
            calendar app fetches the calendar feed.
          </p>
          <p>
            The logs are used only to keep the site secure and to find faults. They are deleted
            automatically: access logs after about five weeks, error logs after about eleven weeks.
          </p>

          <h2>Hosting and delivery</h2>
          <p>
            The site and its logs are on a server rented from netcup, a hosting company in Germany. All
            requests pass through Cloudflare, a US company that delivers the site and protects it from
            attacks. It processes your IP address and the technical data of the request, and your
            browser may send it an error report if a connection fails. See{" "}
            <Ext href="https://www.cloudflare.com/privacypolicy/">Cloudflare’s privacy policy</Ext>.
          </p>

          <h2>Event pictures</h2>
          <p>
            Event pictures are loaded directly from the websites of venues and organizers or their
            hosting providers. Those servers receive your IP address and technical data about your
            browser, but not the address of the page you are viewing.
          </p>

          <h2>Cookies</h2>
          <p>
            The site itself sets no cookies. Cloudflare may set a technically necessary one when it has
            to check a request to fend off an attack.
          </p>

          <h2>Links and email</h2>
          <p>
            Links to venues and ticket shops lead to other websites, where their own privacy policies
            apply. If you write an email, your address and message are used only to answer you.
          </p>

          <h2>Your data, your choice</h2>
          <p>
            Write to the address above to ask what data there is about you, to have it corrected or
            deleted, or to object to its use. Depending on where you live, you may also have the right
            to complain to your data protection authority.
          </p>

          <p className="prose-date">Last updated: 31 December 2026</p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
