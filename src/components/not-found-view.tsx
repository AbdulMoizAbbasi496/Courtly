import Link from "next/link";

/** Shared body for not-found.tsx files. Server Component. */
export function NotFoundView({
  title,
  message,
  links,
}: {
  title: string;
  message: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-start gap-4 py-12">
      <p className="font-mono text-sm font-semibold text-brand">404</p>
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <p className="text-zinc-600">{message}</p>
      <ul className="flex flex-wrap gap-3">
        {links.map((link, i) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className={
                i === 0
                  ? "inline-block rounded-md bg-brand px-4 py-2 font-medium text-brand-foreground hover:bg-emerald-800"
                  : "inline-block rounded-md border border-zinc-300 px-4 py-2 font-medium hover:bg-zinc-100"
              }
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
