"use client";

// Client Component: it reacts to every keystroke and reads/writes the URL with
// useSearchParams, usePathname and useRouter.
//
// Behaviour (M1.6):
// - On /courts it searches as you type, 300 ms after you stop (debounced), and
//   uses router.replace so typing does not add one history entry per letter.
// - On any other page it waits for Enter, then goes to /courts?q=... with one
//   router.push (one history entry, so Back returns to where you were).
// - Changing the query resets ?page= but keeps the other filters.
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

const CATALOGUE = "/courts";
const DEBOUNCE_MS = 300;

export function SearchBox({ id = "site-search" }: { id?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";

  const [value, setValue] = useState(urlQuery);
  const [syncedQuery, setSyncedQuery] = useState(urlQuery);
  const [isPending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // If the URL's q changes from outside (Back button, a link), show it in the
  // box. Adjusting state during render is React's recommended pattern here.
  if (urlQuery !== syncedQuery) {
    setSyncedQuery(urlQuery);
    setValue(urlQuery);
  }

  useEffect(() => () => clearTimer(timer), []);

  function buildUrl(query: string) {
    // On the catalogue keep the current filters; elsewhere start fresh.
    const params = new URLSearchParams(pathname === CATALOGUE ? searchParams.toString() : "");
    const trimmed = query.trim();
    if (trimmed) params.set("q", trimmed);
    else params.delete("q");
    params.delete("page"); // a new search starts at page 1
    const qs = params.toString();
    return qs ? `${CATALOGUE}?${qs}` : CATALOGUE;
  }

  function navigate(query: string) {
    const url = buildUrl(query);
    startTransition(() => {
      if (pathname === CATALOGUE) router.replace(url, { scroll: false });
      else router.push(url);
    });
  }

  function handleChange(next: string) {
    setValue(next);
    if (pathname !== CATALOGUE) return; // elsewhere: wait for Enter
    clearTimer(timer);
    timer.current = setTimeout(() => {
      if (next.trim() !== urlQuery) navigate(next);
    }, DEBOUNCE_MS);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearTimer(timer);
    navigate(value);
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="flex" aria-busy={isPending}>
      <label htmlFor={id} className="sr-only">
        Search courts
      </label>
      <input
        id={id}
        name="q"
        type="search"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="Search courts, areas, sports"
        autoComplete="off"
        className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
      />
    </form>
  );
}

function clearTimer(timer: React.RefObject<ReturnType<typeof setTimeout> | null>) {
  if (timer.current) clearTimeout(timer.current);
  timer.current = null;
}

/**
 * Same box without JavaScript: a plain GET form. Used as the <Suspense>
 * fallback while useSearchParams() waits for the request, and it still works
 * if JavaScript fails to load.
 */
export function SearchBoxFallback({ id = "site-search" }: { id?: string }) {
  return (
    <form action={CATALOGUE} role="search" className="flex">
      <label htmlFor={id} className="sr-only">
        Search courts
      </label>
      <input
        id={id}
        name="q"
        type="search"
        placeholder="Search courts, areas, sports"
        className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
      />
    </form>
  );
}
