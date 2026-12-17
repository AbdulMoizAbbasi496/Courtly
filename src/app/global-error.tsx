"use client";

// Last-resort boundary: catches errors in the root layout itself. It replaces
// the whole document, so it renders its own <html> and <body> and imports the
// global styles. Metadata exports are not supported here, so <title> is used.
import "./globals.css";
import type { ErrorBoundaryProps } from "@/components/error-view";

export default function GlobalError({ error, retry }: ErrorBoundaryProps) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : undefined;

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-white p-6 font-sans text-zinc-900">
        <title>Something went wrong | Courtly</title>
        <main role="alert" className="flex max-w-md flex-col gap-4">
          <p className="text-xl font-bold text-emerald-700">Courtly</p>
          <h1 className="text-2xl font-bold">Courtly is having trouble right now</h1>
          <p className="text-zinc-600">Please try again in a moment.</p>
          {digest && <p className="font-mono text-xs text-zinc-500">Error reference: {digest}</p>}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => retry()}
              className="rounded-md bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800"
            >
              Try again
            </button>
            {/* A plain <a> on purpose: a full page load resets the broken app. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="rounded-md border border-zinc-300 px-4 py-2 font-medium">
              Home page
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
