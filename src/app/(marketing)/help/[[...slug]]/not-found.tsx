import { NotFoundView } from "@/components/not-found-view";

export default function HelpNotFound() {
  return (
    <NotFoundView
      title="Help article not found"
      message="We could not find that help topic or article."
      links={[{ href: "/help", label: "All help topics" }]}
    />
  );
}
