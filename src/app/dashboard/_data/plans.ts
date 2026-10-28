import { supabaseAdmin } from "@/lib/supabase/server";

// Plan events the live view replays. The bridge writes one `events` row with
// kind='plan' per Percy reply that carries blocks; payload = { message_event_id,
// sessionKey, say, steps:[{kind,key,label,tier?,host?,error?}] }. This app only
// READS them and replays the choreography on screen (Percy already did the work
// on the bridge). Defensive: a missing table/column yields an empty list.

export type OSPlanStepKind =
  | "ops"
  | "campaign"
  | "backlog"
  | "fix"
  | "leads"
  | "approval"
  | "show"
  | "ui";

export type OSPlanStep = {
  kind: OSPlanStepKind;
  key: string;
  label: string;
  tier?: "auto" | "approval";
  host?: boolean;
  error?: string;
};

export type OSPlan = {
  eventId: number; // the plan event's own id
  messageEventId: number; // the assistant message this plan annotates
  sessionKey: string;
  say: string;
  steps: OSPlanStep[];
  ts: string;
};

const STEP_KINDS: OSPlanStepKind[] = [
  "ops",
  "campaign",
  "backlog",
  "fix",
  "leads",
  "approval",
  "show",
  "ui",
];

type EventRow = {
  id: number;
  ts: string | null;
  payload: unknown;
};

function normalizeStep(raw: unknown): OSPlanStep | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;
  const kind = String(s.kind ?? "");
  if (!STEP_KINDS.includes(kind as OSPlanStepKind)) return null;
  return {
    kind: kind as OSPlanStepKind,
    key: String(s.key ?? ""),
    label: String(s.label ?? s.key ?? kind),
    tier:
      s.tier === "approval"
        ? "approval"
        : s.tier === "auto"
          ? "auto"
          : undefined,
    host: s.host === true ? true : undefined,
    error: s.error ? String(s.error) : undefined,
  };
}

export async function loadPlans(limit = 5): Promise<OSPlan[]> {
  try {
    const db = supabaseAdmin();
    const { data } = await db
      .from("events")
      .select("id, ts, payload")
      .eq("kind", "plan")
      .eq("agent_id", "percy")
      .order("id", { ascending: false })
      .limit(limit);
    return ((data as EventRow[] | null) ?? []).map((r) => {
      const p = (r.payload ?? {}) as Record<string, unknown>;
      const steps = Array.isArray(p.steps)
        ? (p.steps.map(normalizeStep).filter(Boolean) as OSPlanStep[])
        : [];
      return {
        eventId: r.id,
        messageEventId: Number(p.message_event_id ?? 0),
        sessionKey: String(p.sessionKey ?? ""),
        say: String(p.say ?? ""),
        steps,
        ts: (r.ts ?? "").trim(),
      };
    });
  } catch {
    return [];
  }
}

// `show` events: Percy opening a specific row on the owner's screen (a SHOW
// block — "open the Halden deal"). payload = { what, ref, id, window, resolved,
// message_event_id }. The live view opens `window` and lands on the row with
// data-pc="<what>-<id>". Also surfaces as a `show` step inside the reply's plan.
export type OSShowWhat =
  | "prospect"
  | "campaign"
  | "approval"
  | "backlog"
  | "lead"
  | "proposal"
  | "fix"
  | "goal"
  | "agent"
  | "window";

export type OSShow = {
  eventId: number;
  what: OSShowWhat;
  ref: string;
  id: string | null;
  window: string; // dock window to open (frontdesk | marketing | … | system)
  resolved: boolean;
  messageEventId: number;
  ts: string;
};

const SHOW_WHATS: OSShowWhat[] = [
  "prospect",
  "campaign",
  "approval",
  "backlog",
  "lead",
  "proposal",
  "fix",
  "goal",
  "agent",
  "window",
];

export async function loadShows(limit = 5): Promise<OSShow[]> {
  try {
    const db = supabaseAdmin();
    const { data } = await db
      .from("events")
      .select("id, ts, payload")
      .eq("kind", "show")
      .eq("agent_id", "percy")
      .order("id", { ascending: false })
      .limit(limit);
    return ((data as EventRow[] | null) ?? []).map((r) => {
      const p = (r.payload ?? {}) as Record<string, unknown>;
      const what = String(p.what ?? "");
      return {
        eventId: r.id,
        what: (SHOW_WHATS.includes(what as OSShowWhat)
          ? what
          : "window") as OSShowWhat,
        ref: String(p.ref ?? ""),
        id: p.id != null ? String(p.id) : null,
        window: String(p.window ?? ""),
        resolved: p.resolved !== false,
        messageEventId: Number(p.message_event_id ?? 0),
        ts: (r.ts ?? "").trim(),
      };
    });
  } catch {
    return [];
  }
}

// `ui` events: Percy driving the screen (a UI block). payload = { steps:
// [{ action, target, value?, ms?, error? }], message_event_id }. The executor
// (LiveView) resolves each target as [data-pc="<target>"] and performs the
// action. Steps carrying `error` were refused by the bridge and are skipped.
export type OSUiAction =
  | "open"
  | "click"
  | "type"
  | "select"
  | "scroll"
  | "highlight"
  | "wait"
  | "close";

export type OSUiStep = {
  action: OSUiAction;
  target: string;
  value?: string;
  ms?: number;
  error?: string;
};

export type OSUi = {
  eventId: number;
  messageEventId: number;
  steps: OSUiStep[];
  ts: string;
};

const UI_ACTIONS: OSUiAction[] = [
  "open",
  "click",
  "type",
  "select",
  "scroll",
  "highlight",
  "wait",
  "close",
];

function normalizeUiStep(raw: unknown): OSUiStep | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;
  const action = String(s.action ?? "");
  if (!UI_ACTIONS.includes(action as OSUiAction)) return null;
  return {
    action: action as OSUiAction,
    target: String(s.target ?? ""),
    value: s.value != null ? String(s.value) : undefined,
    ms: typeof s.ms === "number" ? s.ms : undefined,
    error: s.error ? String(s.error) : undefined,
  };
}

export async function loadUis(limit = 5): Promise<OSUi[]> {
  try {
    const db = supabaseAdmin();
    const { data } = await db
      .from("events")
      .select("id, ts, payload")
      .eq("kind", "ui")
      .eq("agent_id", "percy")
      .order("id", { ascending: false })
      .limit(limit);
    return ((data as EventRow[] | null) ?? []).map((r) => {
      const p = (r.payload ?? {}) as Record<string, unknown>;
      const steps = Array.isArray(p.steps)
        ? (p.steps.map(normalizeUiStep).filter(Boolean) as OSUiStep[])
        : [];
      return {
        eventId: r.id,
        messageEventId: Number(p.message_event_id ?? 0),
        steps,
        ts: (r.ts ?? "").trim(),
      };
    });
  } catch {
    return [];
  }
}

// The live view's fast lane. One reply can produce a show, a ui AND a plan row
// within ~300ms of each other, so a single poll must return EVERY plan/show/ui
// event newer than the caller's cursor — not just the newest few — oldest first
// (the order the client replays them in), capped so a cold tab can't pull the
// whole history. Returns `{ plans, shows, uis }` + the max event id seen so the
// client can advance its cursor even when a batch is all one kind.
export async function loadLiveSince(
  afterId: number,
  cap = 50,
): Promise<{ plans: OSPlan[]; shows: OSShow[]; uis: OSUi[]; lastId: number }> {
  try {
    const db = supabaseAdmin();
    const { data } = await db
      .from("events")
      .select("id, kind, ts, payload")
      .in("kind", ["plan", "show", "ui"])
      .eq("agent_id", "percy")
      .gt("id", afterId)
      .order("id", { ascending: true })
      .limit(cap);
    const rows = (data as (EventRow & { kind: string })[] | null) ?? [];
    const plans: OSPlan[] = [];
    const shows: OSShow[] = [];
    const uis: OSUi[] = [];
    let lastId = afterId;
    for (const r of rows) {
      if (r.id > lastId) lastId = r.id;
      const p = (r.payload ?? {}) as Record<string, unknown>;
      const ts = (r.ts ?? "").trim();
      if (r.kind === "plan") {
        const steps = Array.isArray(p.steps)
          ? (p.steps.map(normalizeStep).filter(Boolean) as OSPlanStep[])
          : [];
        plans.push({
          eventId: r.id,
          messageEventId: Number(p.message_event_id ?? 0),
          sessionKey: String(p.sessionKey ?? ""),
          say: String(p.say ?? ""),
          steps,
          ts,
        });
      } else if (r.kind === "show") {
        const what = String(p.what ?? "");
        shows.push({
          eventId: r.id,
          what: (SHOW_WHATS.includes(what as OSShowWhat)
            ? what
            : "window") as OSShowWhat,
          ref: String(p.ref ?? ""),
          id: p.id != null ? String(p.id) : null,
          window: String(p.window ?? ""),
          resolved: p.resolved !== false,
          messageEventId: Number(p.message_event_id ?? 0),
          ts,
        });
      } else {
        const steps = Array.isArray(p.steps)
          ? (p.steps.map(normalizeUiStep).filter(Boolean) as OSUiStep[])
          : [];
        uis.push({
          eventId: r.id,
          messageEventId: Number(p.message_event_id ?? 0),
          steps,
          ts,
        });
      }
    }
    return { plans, shows, uis, lastId };
  } catch {
    return { plans: [], shows: [], uis: [], lastId: afterId };
  }
}
