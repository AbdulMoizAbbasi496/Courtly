"use client";

import { useActionState } from "react";
import { login, register, type AuthState } from "../actions";

const input = "rounded-md border border-zinc-300 px-3 py-2 aria-[invalid=true]:border-red-500";

function Field({ name, label, type = "text", autoComplete, errors, defaultValue }: {
  name: string; label: string; type?: string; autoComplete?: string; errors?: string[]; defaultValue?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="text-sm font-medium">{label}</label>
      <input id={name} name={name} type={type} autoComplete={autoComplete} defaultValue={defaultValue}
        aria-invalid={errors ? true : undefined} aria-describedby={errors ? `${name}-error` : undefined} className={input} />
      {errors && <p id={`${name}-error`} className="text-sm text-red-700">{errors[0]}</p>}
    </div>
  );
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button type="submit" disabled={pending}
      className="rounded-md bg-brand px-4 py-2 font-medium text-brand-foreground hover:bg-emerald-800 disabled:opacity-60">
      {pending ? "Please wait…" : children}
    </button>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(login, undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      {state?.error && <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-800">{state.error}</p>}
      <Field name="email" label="Email" type="email" autoComplete="email" errors={state?.fieldErrors?.email} defaultValue={state?.email} />
      <Field name="password" label="Password" type="password" autoComplete="current-password" errors={state?.fieldErrors?.password} />
      <Submit pending={pending}>Log in</Submit>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(register, undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      {state?.error && <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-800">{state.error}</p>}
      <Field name="name" label="Full name" autoComplete="name" errors={state?.fieldErrors?.name} defaultValue={state?.values?.name} />
      <Field name="email" label="Email" type="email" autoComplete="email" errors={state?.fieldErrors?.email} defaultValue={state?.email} />
      <Field name="phone" label="Phone (optional)" type="tel" autoComplete="tel" errors={state?.fieldErrors?.phone} defaultValue={state?.values?.phone} />
      <Field name="password" label="Password" type="password" autoComplete="new-password" errors={state?.fieldErrors?.password} />
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">I want to</legend>
        <label className="flex items-center gap-2 text-sm"><input type="radio" name="role" value="player" defaultChecked={state?.values?.role !== "owner"} /> Book courts</label>
        <label className="flex items-center gap-2 text-sm"><input type="radio" name="role" value="owner" defaultChecked={state?.values?.role === "owner"} /> List my venue</label>
      </fieldset>
      <Submit pending={pending}>Create account</Submit>
    </form>
  );
}
