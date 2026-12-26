export const FILTERS = [
  { key: "", label: "Todo" },
  { key: "piano", label: "Piano" },
  { key: "orq", label: "Orquesta" },
  { key: "cam", label: "Cámara" },
  { key: "opera", label: "Ópera" },
  { key: "libre", label: "Entrada libre" },
] as const;

export type FilterKey = (typeof FILTERS)[number]["key"];

export function parseFilter(v: string | string[] | null | undefined): FilterKey {
  const s = Array.isArray(v) ? v[0] : v;
  return (FILTERS.find((f) => f.key === s)?.key ?? "") as FilterKey;
}

/** SQL fragment (no user input interpolated) for a filter key. */
export function filterSql(f: FilterKey): string {
  switch (f) {
    case "piano": return "c.tags && ARRAY['piano','piano-concerto']";
    case "orq": return "c.tags && ARRAY['orchestral','piano-concerto']";
    case "cam": return "c.tags && ARRAY['chamber','recital']";
    case "opera": return "c.tags && ARRAY['opera']";
    case "libre": return "c.free";
    default: return "TRUE";
  }
}
