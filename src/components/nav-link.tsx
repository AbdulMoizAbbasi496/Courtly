"use client";

// Client Component because it needs usePathname() to know the current URL.
// Kept tiny on purpose: the header and sidebars that use it stay Server Components.
//
// With Cache Components, usePathname() on a dynamic route (/courts/[id]) is
// request-time data, so the hook must sit inside <Suspense>. The static shell
// gets a plain link (the fallback) and the active state streams in after.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

type NavLinkProps = {
  href: string;
  children: React.ReactNode;
  /** Match only the exact path (use for section roots like /account). */
  exact?: boolean;
  className?: string;
  activeClassName?: string;
};

export function NavLink(props: NavLinkProps) {
  return (
    <Suspense
      fallback={
        <Link href={props.href} className={props.className}>
          {props.children}
        </Link>
      }
    >
      <ActiveNavLink {...props} />
    </Suspense>
  );
}

function ActiveNavLink({
  href,
  children,
  exact = false,
  className = "",
  activeClassName = "",
}: NavLinkProps) {
  const pathname = usePathname();
  const isActive = exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`${className} ${isActive ? activeClassName : ""}`.trim()}
    >
      {children}
    </Link>
  );
}
