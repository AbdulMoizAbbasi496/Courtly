import Link from "next/link";
import { NavLink } from "@/components/nav-link";

const mainLinks = [
  { href: "/courts", label: "Courts" },
  { href: "/venues", label: "Venues" },
  { href: "/explore/lahore", label: "Explore" },
  { href: "/help", label: "Help" },
];

/**
 * Site header shared by the (marketing) and (shop) layouts.
 * Server Component: only the NavLink pieces run on the client.
 * `search` lets the shop layout slot in its search box.
 */
export function SiteHeader({ search }: { search?: React.ReactNode }) {
  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <Link href="/" className="text-xl font-bold tracking-tight text-brand">
          Courtly
        </Link>

        <nav aria-label="Main" className="order-3 w-full sm:order-none sm:w-auto">
          <ul className="flex gap-1 text-sm font-medium">
            {mainLinks.map((link) => (
              <li key={link.href}>
                <NavLink
                  href={link.href}
                  className="rounded-md px-3 py-2 text-zinc-700 hover:bg-zinc-100"
                  activeClassName="bg-emerald-50 text-brand"
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {search ? <div className="min-w-0 flex-1">{search}</div> : <div className="flex-1" />}

        <div className="flex items-center gap-2 text-sm font-medium">
          <Link href="/login" className="rounded-md px-3 py-2 text-zinc-700 hover:bg-zinc-100">
            Log in
          </Link>
          <Link
            href="/register"
            className="rounded-md bg-brand px-3 py-2 text-brand-foreground hover:bg-emerald-800"
          >
            Sign up
          </Link>
        </div>
      </div>
    </header>
  );
}
