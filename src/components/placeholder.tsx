/**
 * Temporary page body used while the route map is being built (Step 2).
 * Each page replaces it with real data in later steps.
 */
export function Placeholder({
  title,
  description,
  details,
}: {
  title: string;
  description: string;
  details?: Record<string, string>;
}) {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      <p className="max-w-2xl text-zinc-600">{description}</p>
      {details && Object.keys(details).length > 0 && (
        <dl className="grid max-w-xl grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg border border-dashed border-zinc-300 p-4 font-mono text-sm">
          {Object.entries(details).map(([key, value]) => (
            <div key={key} className="contents">
              <dt className="text-zinc-500">{key}</dt>
              <dd className="break-all">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
