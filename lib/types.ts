export type OnSale = "on_sale" | "not_yet" | "low" | "sold_out" | "unknown";
export type WatchKind = "none" | "soon" | "low" | "new";

export interface Concert {
  slug: string;
  date: string;
  end_date: string | null;
  time: string | null;
  time_note: string | null;
  title: string;
  url: string | null;
  /** Picture on the event's own site. */
  image_url: string | null;
  venue: string | null;
  /** City slug. */
  city: string;
  city_name: string;
  city_region: string | null;
  city_timezone: string;
  label: string | null;
  tone: "a" | "b" | "c";
  tags: string[];
  free: boolean;
  program: string | null;
  price: string | null;
  also: string | null;
  on_sale: OnSale;
  on_sale_date: string | null;
  ticket_url: string | null;
  ticket_vendor: string | null;
  emphasis: number;
  featured_rank: number | null;
  featured_label: string | null;
  featured_title: string | null;
  featured_blurb: string | null;
  featured_why: string | null;
  updated_at: Date;
}

export interface CitySource {
  name: string;
  url: string;
}

export interface City {
  slug: string;
  name: string;
  region: string | null;
  timezone: string;
  sources: CitySource[];
  /** Sweep instructions: venues to read and what to look for. */
  guide: string | null;
}

export interface WatchItem {
  slug: string;
  city: string;
  kind: WatchKind;
  tag: string;
  title: string;
  url: string | null;
  /** Picture on the event's own site. */
  image_url: string | null;
  body: string | null;
  when_text: string | null;
  expires_on: string | null;
}

export interface Sweep {
  source: string | null;
  cities: string[];
  concerts_seen: number;
  notes: string | null;
  created_at: Date;
}
