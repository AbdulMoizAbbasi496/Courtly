import { DashboardShell } from "@/components/dashboard-shell";

// Admin area. Step 8 restricts it to role = admin.
const links = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/venues", label: "Venues" },
  { href: "/admin/moderation", label: "Moderation" },
  { href: "/admin/reports", label: "Reports" },
];

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <DashboardShell area="Admin" links={links}>
      {children}
    </DashboardShell>
  );
}
