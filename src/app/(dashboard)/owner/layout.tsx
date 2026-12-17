import { DashboardShell } from "@/components/dashboard-shell";

// Venue owner area. Step 8 restricts it to role = owner.
const links = [
  { href: "/owner/dashboard", label: "Dashboard" },
  { href: "/owner/courts", label: "Courts" },
  { href: "/owner/bookings", label: "Bookings" },
];

export default function OwnerLayout({ children }: LayoutProps<"/owner">) {
  return (
    <DashboardShell area="Venue owner" links={links}>
      {children}
    </DashboardShell>
  );
}
