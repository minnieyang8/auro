"use client";
import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";
import type { FormState } from "@/app/(auth)/actions";

/**
 * Like useActionState, but without React 19's automatic form reset, which put dropdowns back to
 * their old values after saving and wiped input after an error. Spread `form` onto the <form>.
 */
export function useSaveForm(action: (state: FormState, data: FormData) => Promise<FormState>, { resetOnSuccess = false } = {}) {
  const [state, dispatch, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (resetOnSuccess && state.message) ref.current?.reset(); }, [state, resetOnSuccess]);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => dispatch(data));
  };
  return { state, pending, form: { ref, action: dispatch, onSubmit } };
}
