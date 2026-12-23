export type Field = { name: string; label: string; type: string; autoComplete: string };

export const EMAIL: Field = { name: "email", label: "Email", type: "email", autoComplete: "email" };
export const password = (autoComplete: "current-password" | "new-password"): Field =>
  ({ name: "password", label: "Password", type: "password", autoComplete });
