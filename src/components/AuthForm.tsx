"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/(auth)/actions";
import type { Field } from "@/lib/fields";

export function AuthForm({ action, fields, submit }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  fields: Field[];
  submit: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="flex flex-col gap-4">
      {fields.map((f) => (
        <label key={f.name} className="flex flex-col gap-1 text-sm font-medium">
          {f.label}
          <input className="field" name={f.name} type={f.type} autoComplete={f.autoComplete} required />
        </label>
      ))}
      {state.error && <p role="alert" className="text-sm font-medium text-red-800">{state.error}</p>}
      {state.message && <p role="status" className="text-sm font-medium">{state.message}</p>}
      <button className="btn" disabled={pending}>{pending ? "Please wait…" : submit}</button>
    </form>
  );
}
