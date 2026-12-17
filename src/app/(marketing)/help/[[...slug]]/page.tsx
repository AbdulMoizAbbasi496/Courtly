import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleSkeleton } from "@/components/skeletons";
import {
  getArticle,
  getArticlesForTopic,
  getTopic,
  helpArticles,
  helpTopics,
} from "@/lib/help";

// SSG: every help URL is known at build time, so all of them are pre-built.
//   /help                       -> slug: []
//   /help/bookings              -> slug: ["bookings"]
//   /help/bookings/cancellation -> slug: ["bookings", "cancellation"]
export function generateStaticParams() {
  return [
    { slug: [] },
    ...helpTopics.map((t) => ({ slug: [t.slug] })),
    ...helpArticles.map((a) => ({ slug: [a.topic, a.slug] })),
  ];
}

export default function HelpPage(props: PageProps<"/help/[[...slug]]">) {
  return (
    <Suspense fallback={<ArticleSkeleton />}>
      <HelpContent params={props.params} />
    </Suspense>
  );
}

async function HelpContent({ params }: Pick<PageProps<"/help/[[...slug]]">, "params">) {
  const { slug = [] } = await params;
  const [topicSlug, articleSlug, ...rest] = slug;

  if (rest.length > 0) notFound();

  // /help: list every topic
  if (!topicSlug) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl font-bold tracking-tight">Help centre</h1>
        <ul className="grid gap-4 sm:grid-cols-2">
          {helpTopics.map((topic) => (
            <li key={topic.slug}>
              <Link
                href={`/help/${topic.slug}`}
                className="block rounded-lg border border-zinc-200 p-5 hover:border-brand"
              >
                <span className="font-semibold">{topic.title}</span>
                <span className="mt-1 block text-sm text-zinc-600">{topic.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const topic = getTopic(topicSlug);
  if (!topic) notFound();

  // /help/[topic]: list the topic's articles
  if (!articleSlug) {
    return (
      <div className="flex flex-col gap-6">
        <Breadcrumbs items={[{ href: "/help", label: "Help" }]} />
        <h1 className="text-3xl font-bold tracking-tight">{topic.title}</h1>
        <ul className="flex flex-col gap-2">
          {getArticlesForTopic(topic.slug).map((article) => (
            <li key={article.slug}>
              <Link href={`/help/${topic.slug}/${article.slug}`} className="text-brand underline">
                {article.title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  // /help/[topic]/[article]: show one article
  const article = getArticle(topic.slug, articleSlug);
  if (!article) notFound();

  return (
    <article className="flex max-w-2xl flex-col gap-4">
      <Breadcrumbs
        items={[
          { href: "/help", label: "Help" },
          { href: `/help/${topic.slug}`, label: topic.title },
        ]}
      />
      <h1 className="text-3xl font-bold tracking-tight">{article.title}</h1>
      {article.body.map((paragraph) => (
        <p key={paragraph} className="leading-7 text-zinc-700">
          {paragraph}
        </p>
      ))}
    </article>
  );
}

function Breadcrumbs({ items }: { items: { href: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex gap-2 text-sm text-zinc-600">
        {items.map((item) => (
          <li key={item.href} className="after:ml-2 after:content-['/']">
            <Link href={item.href} className="hover:text-zinc-900">
              {item.label}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
