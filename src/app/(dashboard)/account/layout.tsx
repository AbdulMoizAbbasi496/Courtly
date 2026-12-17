import { DashboardShell } from "@/components/dashboard-shell";

// Player area. Step 8 protects it (proxy.ts + a session check here);
// every page under it is rendered per request (SSR) and never shared.
const links = [
  { href: "/account", label: "Overview", exact: true },
  { href: "/account/bookings", label: "My bookings" },
  { href: "/account/favourites", label: "Favourites" },
];

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <DashboardShell area="My account" links={links}>
      {children}
    </DashboardShell>
  );
}
