"use client";

import { useFormStatus } from "react-dom";

// Small accessible form controls shared by dashboard forms.
const control = "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm aria-[invalid=true]:border-red-500";

type Base = { name: string; label: string; errors?: string[]; hint?: string };

function Wrap({ name, label, errors, hint, children }: Base & { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="text-sm font-medium">{label}</label>
      {children}
      {hint && !errors && <p className="text-xs text-zinc-500">{hint}</p>}
      {errors && <p id={`${name}-error`} className="text-sm text-red-700">{errors[0]}</p>}
    </div>
  );
}

const aria = (name: string, errors?: string[]) => ({
  "aria-invalid": errors ? true : undefined,
  "aria-describedby": errors ? `${name}-error` : undefined,
});

export function TextField(props: Base & React.InputHTMLAttributes<HTMLInputElement>) {
  const { name, label, errors, hint, ...rest } = props;
  return (
    <Wrap name={name} label={label} errors={errors} hint={hint}>
      <input id={name} name={name} className={control} {...aria(name, errors)} {...rest} />
    </Wrap>
  );
}

export function TextArea(props: Base & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { name, label, errors, hint, ...rest } = props;
  return (
    <Wrap name={name} label={label} errors={errors} hint={hint}>
      <textarea id={name} name={name} rows={4} className={control} {...aria(name, errors)} {...rest} />
    </Wrap>
  );
}

export function SelectField(props: Base & React.SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string | number; label: string }[] }) {
  const { name, label, errors, hint, options, ...rest } = props;
  return (
    <Wrap name={name} label={label} errors={errors} hint={hint}>
      <select id={name} name={name} className={control} {...aria(name, errors)} {...rest}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Wrap>
  );
}

export function SubmitButton({ children, pendingText = "Saving…", className = "" }: { children: React.ReactNode; pendingText?: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}
      className={`rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:bg-emerald-800 disabled:opacity-60 ${className}`}>
      {pending ? pendingText : children}
    </button>
  );
}

export function FormMessage({ state }: { state?: { ok?: string; error?: string } }) {
  if (state?.error) return <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-800">{state.error}</p>;
  if (state?.ok) return <p role="status" className="rounded-md bg-emerald-50 p-2 text-sm text-emerald-800">{state.ok}</p>;
  return null;
}
