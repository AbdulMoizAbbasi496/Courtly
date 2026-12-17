import Link from "next/link";
import { NavLink } from "@/components/nav-link";
import { UserMenu } from "@/components/user-menu";

export type SidebarLink = { href: string; label: string; exact?: boolean };

/**
 * Shared shell for the account, owner and admin areas: a slim top bar and a
 * sidebar. It is rendered from each area's layout.tsx, so the sidebar stays
 * mounted (keeps scroll position and state) while you navigate inside an area.
 */
export function DashboardShell({
  area,
  links,
  children,
}: {
  area: string;
  links: SidebarLink[];
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-zinc-200 bg-white">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/" className="text-lg font-bold text-brand">
            Courtly
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-zinc-600">{area}</span>
            <UserMenu />
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col md:flex-row">
        <aside className="border-b border-zinc-200 bg-zinc-50 md:w-60 md:border-r md:border-b-0">
          <nav aria-label={`${area} navigation`}>
            <ul className="flex gap-1 overflow-x-auto p-2 md:flex-col md:p-4">
              {links.map((link) => (
                <li key={link.href} className="shrink-0">
                  <NavLink
                    href={link.href}
                    exact={link.exact}
                    className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-200"
                    activeClassName="bg-emerald-100 text-brand"
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <main id="main" className="flex-1 px-4 py-8 md:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
