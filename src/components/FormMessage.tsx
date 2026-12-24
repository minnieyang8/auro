import type { FormState } from "@/app/(auth)/actions";

export function FormMessage({ state }: { state: FormState }) {
  if (state.error) return <p role="alert" className="text-sm font-medium text-red-800 sm:col-span-2">{state.error}</p>;
  return state.message ? <p role="status" className="text-sm font-medium sm:col-span-2">{state.message}</p> : null;
}
