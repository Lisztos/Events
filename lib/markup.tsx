import type { ReactNode } from "react";

// Light inline markup: *italic*, **bold**, [text](https://url).
// Everything else is text; React escapes it, so raw HTML never renders.

const TOKEN = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|\*\*(.+?)\*\*|\*([^*\n]+?)\*/;

export function Markup({ text }: { text: string | null | undefined }): ReactNode {
  if (!text) return null;
  return <>{render(text, 0)}</>;
}

function render(text: string, depth: number): ReactNode[] {
  const out: ReactNode[] = [];
  let rest = text;
  let key = 0;
  while (rest) {
    const m = depth > 3 ? null : TOKEN.exec(rest);
    if (!m) {
      out.push(rest);
      break;
    }
    if (m.index > 0) out.push(rest.slice(0, m.index));
    const k = `${depth}-${key++}`;
    if (m[1] !== undefined) {
      out.push(
        <a key={k} href={m[2]} target="_blank" rel="noopener noreferrer">
          {render(m[1], depth + 1)}
        </a>,
      );
    } else if (m[3] !== undefined) {
      out.push(<strong key={k}>{render(m[3], depth + 1)}</strong>);
    } else {
      out.push(<em key={k}>{render(m[4], depth + 1)}</em>);
    }
    rest = rest.slice(m.index + m[0].length);
  }
  return out;
}

/** Markup removed, for plain-text contexts (iCalendar, meta tags). */
export function stripMarkup(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*([^*\n]+?)\*/g, "$1");
}
