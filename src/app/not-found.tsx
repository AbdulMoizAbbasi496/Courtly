import type { Metadata } from "next";
import { NotFoundView } from "@/components/not-found-view";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Page not found" };

// Root 404: any URL that matches no route. It renders inside the root layout
// only, so it brings its own header and footer.
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4">
        <NotFoundView
          title="We could not find that page"
          message="The link may be broken, or the page may have moved."
          links={[
            { href: "/courts", label: "Find a court" },
            { href: "/help", label: "Help centre" },
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
