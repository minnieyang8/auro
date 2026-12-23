export const USERNAME = /^[a-z0-9_]{3,24}$/;
export const MIN_PASSWORD = 8;

export function cleanEmail(value: unknown): string | null {
  const email = String(value ?? "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export type ProfileInput = { username: string | null; display_name: string; bio: string };

export function parseProfile(form: FormData): { data: ProfileInput } | { error: string } {
  const username = String(form.get("username") ?? "").trim().toLowerCase();
  const display_name = String(form.get("display_name") ?? "").trim();
  const bio = String(form.get("bio") ?? "").trim();
  if (username && !USERNAME.test(username)) return { error: "Usernames are 3–24 letters, numbers or underscores." };
  if (display_name.length > 60) return { error: "Display name is limited to 60 characters." };
  if (bio.length > 280) return { error: "Bio is limited to 280 characters." };
  return { data: { username: username || null, display_name, bio } };
}

/** Only allow same-site relative redirects. */
export function safeNext(value: string | null): string {
  return value && /^\/(?![/\\])[\w\-/]*$/.test(value) ? value : "/auro";
}
