import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

// (marketing): home page and help centre. Same header as the shop, but no
// search box in the header (the home page has its own hero search).
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
