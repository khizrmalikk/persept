// Tolerant parser for Percy's task files (tasks/khizr.md, tasks/percy.md). Percy
// edits these by hand, so the format drifts: we parse what we recognise and keep
// everything else as plain text. This never throws — a missing or empty file is a
// normal state and returns an empty document.
//
// Shape:
//   ## Section heading
//   - [ ] 2026-12-16 · do the thing · goal name
//   - [x] already done
//   any other line is kept verbatim as a text block
// The date (YYYY-MM-DD) and the trailing goal are both optional.

export type Task = {
  done: boolean;
  date: string | null; // YYYY-MM-DD
  text: string;
  goal: string | null;
  raw: string;
};

export type Block =
  | { kind: "task"; task: Task }
  | { kind: "text"; text: string };

export type Section = {
  heading: string; // text after "## "
  blocks: Block[];
};

export type ParsedTasks = {
  // Content before the first "## " heading, if any.
  preamble: Block[];
  sections: Section[];
};

const HEADING = /^##\s+(.*\S)\s*$/;
const TASK = /^\s*[-*]\s*\[([ xX])\]\s*(.*)$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
// Percy's separator is a middle dot; tolerate surrounding spaces and a run of dots.
const SEP = /\s*·\s*/;

function parseTaskLine(line: string): Task | null {
  const m = line.match(TASK);
  if (!m) return null;
  const done = m[1].toLowerCase() === "x";
  const rest = m[2].trim();
  const parts = rest
    .split(SEP)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  let date: string | null = null;
  let body = parts;
  if (parts.length > 0 && ISO_DATE.test(parts[0])) {
    date = parts[0];
    body = parts.slice(1);
  }

  const text = body.length > 0 ? body[0] : "";
  const goal = body.length > 1 ? body.slice(1).join(" · ") : null;

  return { done, date, text, goal, raw: line };
}

// Flush accumulated plain-text lines into one text block (trimmed of leading/
// trailing blank lines so empty runs don't create noise).
function flushText(buffer: string[], into: Block[]): void {
  const text = buffer.join("\n").replace(/^\n+|\n+$/g, "");
  if (text.trim().length > 0) into.push({ kind: "text", text });
  buffer.length = 0;
}

export function parseTasks(md: string | null | undefined): ParsedTasks {
  const result: ParsedTasks = { preamble: [], sections: [] };
  if (!md) return result;

  try {
    const lines = md.split(/\r?\n/);
    let current: Block[] = result.preamble;
    const textBuf: string[] = [];

    for (const line of lines) {
      const heading = line.match(HEADING);
      if (heading) {
        flushText(textBuf, current);
        const section: Section = { heading: heading[1].trim(), blocks: [] };
        result.sections.push(section);
        current = section.blocks;
        continue;
      }
      const task = parseTaskLine(line);
      if (task) {
        flushText(textBuf, current);
        current.push({ kind: "task", task });
        continue;
      }
      textBuf.push(line);
    }
    flushText(textBuf, current);
  } catch {
    // Defensive: parsing should never throw, but if it somehow does, return
    // whatever we have rather than crashing the screen.
  }
  return result;
}

// Find a section by heading, case-insensitive and trim-tolerant (Percy may write
// "Needle Movers" or "needle movers"). Returns null if absent.
export function findSection(
  parsed: ParsedTasks,
  heading: string,
): Section | null {
  const want = heading.trim().toLowerCase();
  return (
    parsed.sections.find((s) => s.heading.trim().toLowerCase() === want) ?? null
  );
}

// Just the tasks of a section, dropping its plain-text blocks. Convenient for the
// read-only checklists on the Today screen.
export function sectionTasks(section: Section | null): Task[] {
  if (!section) return [];
  return section.blocks.flatMap((b) => (b.kind === "task" ? [b.task] : []));
}
