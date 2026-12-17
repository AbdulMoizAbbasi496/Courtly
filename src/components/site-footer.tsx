import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-zinc-200 bg-zinc-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-zinc-600 sm:flex-row sm:justify-between">
        <p>Courtly: book sports courts near you.</p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-4">
            <li>
              <Link href="/help" className="hover:text-zinc-900">
                Help centre
              </Link>
            </li>
            <li>
              <Link href="/help/bookings/cancellation" className="hover:text-zinc-900">
                Cancellation policy
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-zinc-900">
                List your venue
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
