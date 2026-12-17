import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Log in" };

// Step 8 wires this form to a validated Server Action and the ?next= redirect.
export default function LoginPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-semibold">Log in</h1>
      <form className="flex flex-col gap-4">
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
            autoComplete="current-password"
            required
            className="rounded-md border border-zinc-300 px-3 py-2"
          />
        </div>
        <button
          type="submit"
          className="rounded-md bg-brand px-4 py-2 font-medium text-brand-foreground hover:bg-emerald-800"
        >
          Log in
        </button>
      </form>
      <p className="text-center text-sm text-zinc-600">
        New to Courtly?{" "}
        <Link href="/register" className="font-medium text-brand underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
