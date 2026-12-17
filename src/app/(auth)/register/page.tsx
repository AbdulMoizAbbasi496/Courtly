import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Create an account" };

// Step 8 wires this form to a validated Server Action.
export default function RegisterPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-semibold">Create an account</h1>
      <form className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="name" className="text-sm font-medium">
            Full name
          </label>
          <input
            id="name"
            name="name"
            autoComplete="name"
            required
            className="rounded-md border border-zinc-300 px-3 py-2"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="email" className="text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="rounded-md border border-zinc-300 px-3 py-2"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="password" className="text-sm font-medium">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            className="rounded-md border border-zinc-300 px-3 py-2"
          />
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium">I want to</legend>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="role" value="player" defaultChecked /> Book courts
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="role" value="owner" /> List my venue
          </label>
        </fieldset>
        <button
          type="submit"
          className="rounded-md bg-brand px-4 py-2 font-medium text-brand-foreground hover:bg-emerald-800"
        >
          Create account
        </button>
      </form>
      <p className="text-center text-sm text-zinc-600">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
