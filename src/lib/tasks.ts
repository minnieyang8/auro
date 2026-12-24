export const PRIORITIES = ["low", "medium", "high"] as const;
export type Priority = (typeof PRIORITIES)[number];
export const VIEWS = ["active", "hidden", "archived"] as const;
export type View = (typeof VIEWS)[number];
export const PAGE_SIZE = 30;

export type Task = {
  id: string; title: string; description: string; priority: Priority;
  start_date: string | null; due_date: string | null; category: string; tags: string[];
  completed_at: string | null; hidden_at: string | null; archived_at: string | null;
};
export type TaskInput = Pick<Task, "title" | "description" | "priority" | "start_date" | "due_date" | "category" | "tags">;

export const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

function parseDate(value: string): string | null | undefined {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(+date) && date.toISOString().startsWith(value) ? value : undefined;
}

export function parseTask(form: FormData): { data: TaskInput } | { error: string } {
  const text = (k: string) => String(form.get(k) ?? "").trim();
  const title = text("title"), description = text("description"), category = text("category");
  const priority = (text("priority") || "medium") as Priority;
  const start_date = parseDate(text("start_date")), due_date = parseDate(text("due_date"));
  const tags = [...new Set(text("tags").split(",").map((t) => t.trim()).filter(Boolean))];
  if (!title || title.length > 200) return { error: "Give the task a title of up to 200 characters." };
  if (description.length > 4000) return { error: "Description is limited to 4000 characters." };
  if (category.length > 40) return { error: "Category is limited to 40 characters." };
  if (!PRIORITIES.includes(priority)) return { error: "Choose a priority." };
  if (start_date === undefined || due_date === undefined) return { error: "Enter a valid date." };
  if (start_date && due_date && start_date > due_date) return { error: "The start date is after the due date." };
  if (tags.length > 10 || tags.some((t) => t.length > 30)) return { error: "Use up to 10 tags of 30 characters each." };
  return { data: { title, description, priority, start_date, due_date, category, tags } };
}

/** Treat user search text literally inside a LIKE pattern. */
export const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;
