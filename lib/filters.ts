interface Filter {
  key: string;
  label: string;
  /** Matches events with any of these tags. */
  tags?: readonly string[];
  /** Leaves out events with any of these tags. */
  not?: readonly string[];
  free?: boolean;
  /** Still accepted in links and calendar feeds, but not shown as a button. */
  hidden?: boolean;
}

const CLASSICAL = [
  "piano", "piano-concerto", "orchestral", "chamber", "recital", "opera", "choral", "early", "contemporary",
];

const DEFS = [
  { key: "", label: "All" },
  { key: "jazz", label: "Jazz", tags: ["jazz"] },
  { key: "theater", label: "Theater and dance", tags: ["theater", "dance"] },
  { key: "classical", label: "Classical", tags: CLASSICAL, not: ["jazz", "theater", "dance"] },
  { key: "piano", label: "Piano", tags: ["piano", "piano-concerto"] },
  { key: "opera", label: "Opera", tags: ["opera"] },
  { key: "festival", label: "Festivals", tags: ["festival"] },
  { key: "orq", label: "Orchestra", tags: ["orchestral", "piano-concerto"], hidden: true },
  { key: "cam", label: "Chamber", tags: ["chamber", "recital"], hidden: true },
  { key: "libre", label: "Free entry", free: true },
] as const satisfies readonly Filter[];

export type FilterKey = (typeof DEFS)[number]["key"];

export const FILTERS: readonly (Filter & { key: FilterKey })[] = DEFS;

export function parseFilter(v: string | string[] | null | undefined): FilterKey {
  const s = Array.isArray(v) ? v[0] : v;
  return FILTERS.find((f) => f.key === s)?.key ?? "";
}

/** The same rule as filterSql, for events already loaded. */
export function matchesFilter(f: Filter, e: { tags: string[]; free: boolean }): boolean {
  const any = (list: readonly string[]) => list.some((t) => e.tags.includes(t));
  return (!f.tags || any(f.tags)) && (!f.not || !any(f.not)) && (!f.free || e.free);
}

const sqlTags = (tags: readonly string[]) => `c.tags && ARRAY[${tags.map((t) => `'${t}'`).join(",")}]`;

/** SQL fragment (no user input interpolated) for a filter key. */
export function filterSql(key: FilterKey): string {
  const f = FILTERS.find((x) => x.key === key);
  const parts = [f?.tags && sqlTags(f.tags), f?.not && `NOT (${sqlTags(f.not)})`, f?.free && "c.free"].filter(Boolean);
  return parts.length ? `(${parts.join(" AND ")})` : "TRUE";
}
