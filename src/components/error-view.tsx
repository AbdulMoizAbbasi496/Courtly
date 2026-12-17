"use client";

// Shared UI for every error.tsx. Error boundaries must be Client Components,
// because they catch errors and re-render in the browser.
import Link from "next/link";
import { useEffect } from "react";

export type ErrorBoundaryProps = {
  /** The value that was thrown. Server errors arrive as Error with a digest. */
  error: unknown;
  /** Re-fetches and re-renders the segment (Next.js 16). */
  retry: () => void;
};

export function ErrorView({
  error,
  retry,
  title = "Something went wrong",
  homeHref = "/",
  homeLabel = "Go to the home page",
}: ErrorBoundaryProps & { title?: string; homeHref?: string; homeLabel?: string }) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : undefined;

  useEffect(() => {
    // Step 14 sends this to structured logging. The digest matches the
    // server-side log entry; the message is hidden in production.
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-start gap-4 py-12">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <p className="text-zinc-600">
        We could not load this page. This is usually temporary, so please try again.
      </p>
      {digest && <p className="font-mono text-xs text-zinc-500">Error reference: {digest}</p>}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-md bg-brand px-4 py-2 font-medium text-brand-foreground hover:bg-emerald-800"
        >
          Try again
        </button>
        <Link href={homeHref} className="rounded-md border border-zinc-300 px-4 py-2 font-medium hover:bg-zinc-100">
          {homeLabel}
        </Link>
      </div>
    </div>
  );
}
