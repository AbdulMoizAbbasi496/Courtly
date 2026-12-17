import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

// (shop): courts, venues and explore pages. Header with a search box, and a
// footer. The header persists while you move between shop pages.
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader search={<HeaderSearch />} />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}

// Step 3 replaces this with a debounced client search box that updates the
// URL query string. This plain GET form already works without JavaScript.
function HeaderSearch() {
  return (
    <form action="/courts" role="search" className="flex">
      <label htmlFor="header-search" className="sr-only">
        Search courts
      </label>
      <input
        id="header-search"
        name="q"
        type="search"
        placeholder="Search courts, areas, sports"
        className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
      />
    </form>
  );
}
