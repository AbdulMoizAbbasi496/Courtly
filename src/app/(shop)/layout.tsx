import { Suspense } from "react";
import { SearchBox, SearchBoxFallback } from "@/components/search-box";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

// (shop): courts, venues and explore pages. Header with a search box, and a
// footer. The header persists while you move between shop pages.
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader
        search={
          // useSearchParams() is request-time data, so the box sits inside
          // <Suspense>; the static shell gets the plain GET form instead.
          <Suspense fallback={<SearchBoxFallback />}>
            <SearchBox />
          </Suspense>
        }
      />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
