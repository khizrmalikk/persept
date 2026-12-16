import type { ReactNode } from "react";

// Minimal, dependency-free Markdown → React renderer. No dangerouslySetInnerHTML.
// Server-usable (pure). Supports headings (#, ##, ###), paragraphs, bullet and
// numbered lists, task checkboxes (read-only), **bold**, `inline code`, links,
// fenced code blocks, block quotes, tables and horizontal rules.
//
// Lives in components/ui so both the public proposal pages and the Percy portal
// render files the same way. The wrapper keeps the `wf-md` class for the existing
// proposal styling; callers may pass an extra className.

// Inline pass: `code`, **bold** and [text](url), left-to-right. No nesting.
function inline(text: string, keyBase: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let i = 0;
  let m = re.exec(text);
  while (m !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      nodes.push(<code key={`${keyBase}-c-${i}`}>{m[1]}</code>);
    } else if (m[2] !== undefined) {
      nodes.push(<strong key={`${keyBase}-b-${i}`}>{m[2]}</strong>);
    } else {
      nodes.push(
        <a
          key={`${keyBase}-a-${i}`}
          href={m[4]}
          target="_blank"
          rel="noreferrer noopener"
        >
          {m[3]}
        </a>,
      );
    }
    last = m.index + m[0].length;
    i++;
    m = re.exec(text);
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

const TASK = /^[-*]\s+\[([ xX])\]\s+(.*)$/;
const BULLET = /^[-*]\s+(.*)$/;
const ORDERED = /^(\d+)\.\s+(.*)$/;
const HR = /^(-{3,}|\*{3,}|_{3,})$/;
const TABLE_SEP = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/;

function splitRow(line: string): string[] {
  return line
    .replace(/^\s*\|/, "")
    .replace(/\|\s*$/, "")
    .split("|")
    .map((c) => c.trim());
}

export function Markdown({
  source,
  className,
}: {
  source: string | null | undefined;
  className?: string;
}) {
  if (!source?.trim()) return null;
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let key = 0;

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx].trimEnd();
    const trimmed = line.trim();

    // blank line — skip (block boundaries are handled per block below)
    if (trimmed === "") continue;

    // fenced code block
    const fence = /^```(.*)$/.exec(trimmed);
    if (fence) {
      const body: string[] = [];
      idx++;
      while (idx < lines.length && !/^```/.test(lines[idx].trim())) {
        body.push(lines[idx]);
        idx++;
      }
      blocks.push(
        <pre key={`pre-${key++}`}>
          <code>{body.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    // horizontal rule
    if (HR.test(trimmed)) {
      blocks.push(<hr key={`hr-${key++}`} />);
      continue;
    }

    // heading (#, ##, ###)
    const h = /^(#{1,3})\s+(.*)$/.exec(trimmed);
    if (h) {
      const k = `h-${key++}`;
      const text = inline(h[2], k);
      if (h[1].length === 1) blocks.push(<h3 key={k}>{text}</h3>);
      else if (h[1].length === 2) blocks.push(<h4 key={k}>{text}</h4>);
      else blocks.push(<h5 key={k}>{text}</h5>);
      continue;
    }

    // table: header row followed by a separator row
    if (
      trimmed.includes("|") &&
      idx + 1 < lines.length &&
      TABLE_SEP.test(lines[idx + 1])
    ) {
      const header = splitRow(trimmed);
      idx += 2;
      const rows: string[][] = [];
      while (idx < lines.length && lines[idx].trim().includes("|")) {
        rows.push(splitRow(lines[idx].trim()));
        idx++;
      }
      idx--; // step back; outer loop will advance
      const k = `tbl-${key++}`;
      blocks.push(
        <table key={k}>
          <thead>
            <tr>
              {header.map((c, i) => (
                <th key={`${k}-h-${i}-${c}`}>{inline(c, `${k}-h-${i}`)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={`${k}-r-${ri}-${r[0] ?? ""}`}>
                {r.map((c, ci) => (
                  <td key={`${k}-r-${ri}-${ci}-${c}`}>
                    {inline(c, `${k}-${ri}-${ci}`)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>,
      );
      continue;
    }

    // block quote (one or more consecutive "> " lines)
    if (/^>\s?/.test(trimmed)) {
      const quote: string[] = [];
      while (idx < lines.length && /^>\s?/.test(lines[idx].trim())) {
        quote.push(lines[idx].trim().replace(/^>\s?/, ""));
        idx++;
      }
      idx--;
      const k = `bq-${key++}`;
      blocks.push(
        <blockquote key={k}>{inline(quote.join(" "), k)}</blockquote>,
      );
      continue;
    }

    // ordered list
    if (ORDERED.test(trimmed)) {
      const items: string[] = [];
      while (idx < lines.length && ORDERED.test(lines[idx].trim())) {
        const mm = ORDERED.exec(lines[idx].trim());
        if (mm) items.push(mm[2]);
        idx++;
      }
      idx--;
      const k = `ol-${key++}`;
      blocks.push(
        <ol key={k}>
          {items.map((item, li) => (
            <li key={`${k}-${li}-${item.slice(0, 12)}`}>
              {inline(item, `${k}-${li}`)}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // bullet / task list
    if (BULLET.test(trimmed)) {
      const items: { text: string; task: null | boolean }[] = [];
      while (idx < lines.length && BULLET.test(lines[idx].trim())) {
        const row = lines[idx].trim();
        const t = TASK.exec(row);
        if (t) items.push({ text: t[2], task: t[1].toLowerCase() === "x" });
        else {
          const b = BULLET.exec(row);
          items.push({ text: b ? b[1] : row, task: null });
        }
        idx++;
      }
      idx--;
      const hasTasks = items.some((it) => it.task !== null);
      const k = `ul-${key++}`;
      blocks.push(
        <ul key={k} className={hasTasks ? "wf-tasklist" : undefined}>
          {items.map((it, li) => (
            <li
              key={`${k}-${li}-${it.text.slice(0, 12)}`}
              className={it.task !== null ? "wf-task" : undefined}
            >
              {it.task !== null && (
                <input type="checkbox" checked={it.task} disabled readOnly />
              )}
              <span>{inline(it.text, `${k}-${li}`)}</span>
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // paragraph: gather consecutive non-blank, non-special lines
    const para: string[] = [trimmed];
    while (idx + 1 < lines.length) {
      const next = lines[idx + 1].trim();
      if (
        next === "" ||
        /^(#{1,3})\s+/.test(next) ||
        /^```/.test(next) ||
        BULLET.test(next) ||
        ORDERED.test(next) ||
        /^>\s?/.test(next) ||
        HR.test(next)
      )
        break;
      para.push(next);
      idx++;
    }
    const k = `p-${key++}`;
    blocks.push(<p key={k}>{inline(para.join(" "), k)}</p>);
  }

  return (
    <div className={className ? `wf-md ${className}` : "wf-md"}>{blocks}</div>
  );
}
