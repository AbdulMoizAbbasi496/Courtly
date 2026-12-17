import { NotFoundView } from "@/components/not-found-view";

// Shown when notFound() runs for a court: unknown id, or a court that is not
// published. Renders inside the shop layout, so the header stays.
export default function CourtNotFound() {
  return (
    <NotFoundView
      title="Court not found"
      message="This court does not exist or is no longer listed. It may have been removed by the venue."
      links={[
        { href: "/courts", label: "Browse all courts" },
        { href: "/venues", label: "See venues" },
      ]}
    />
  );
}
