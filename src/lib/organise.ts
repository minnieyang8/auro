// The single definition of hide, archive, restore and delete. New modules register here.
export const KINDS = {
  task: { table: "tasks", path: "/auro/tasks", warning: "Permanently delete this task and its subtasks?" },
  goal: { table: "goals", path: "/auro/goals", warning: "Permanently delete this goal and its milestones? Linked tasks are kept but unlinked." },
  habit: { table: "habits", path: "/auro/habits", warning: "Permanently delete this habit and its whole check-in history?" },
} as const;
export type Kind = keyof typeof KINDS;

export const VIEWS = ["active", "hidden", "archived"] as const;
export type View = (typeof VIEWS)[number];
export const toView = (value?: string): View => VIEWS.find((v) => v === value) ?? "active";

export type Organisable = { id: string; hidden_at: string | null; archived_at: string | null };

export function patchFor(change: string, now = new Date().toISOString()): Partial<Omit<Organisable, "id">> | null {
  switch (change) {
    case "hide": return { hidden_at: now };
    case "unhide": return { hidden_at: null };
    case "archive": return { archived_at: now };
    case "restore": return { archived_at: null, hidden_at: null };
    default: return null;
  }
}

/** Archived wins over hidden, so every item appears in exactly one view. */
export function applyView<Q extends { is(c: string, v: null): Q; not(c: string, o: "is", v: null): Q }>(query: Q, view: View): Q {
  if (view === "archived") return query.not("archived_at", "is", null);
  const live = query.is("archived_at", null);
  return view === "hidden" ? live.not("hidden_at", "is", null) : live.is("hidden_at", null);
}

export const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
