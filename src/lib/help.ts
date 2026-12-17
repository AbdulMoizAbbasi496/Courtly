// Help centre content. It is static and lives in the repo (not the database),
// which is why /help/[[...slug]] can be fully pre-built with SSG.

export type HelpArticle = {
  topic: string;
  slug: string;
  title: string;
  body: string[];
};

export type HelpTopic = {
  slug: string;
  title: string;
  description: string;
};

export const helpTopics: HelpTopic[] = [
  { slug: "bookings", title: "Bookings", description: "Booking, changing and cancelling slots." },
  { slug: "payments", title: "Payments", description: "How and when you pay for a booking." },
  { slug: "venues", title: "For venue owners", description: "Listing your venue and managing courts." },
  { slug: "account", title: "Your account", description: "Sign-in, profile and favourites." },
];

export const helpArticles: HelpArticle[] = [
  {
    topic: "bookings",
    slug: "how-to-book",
    title: "How to book a court",
    body: [
      "Search for a court by city, area or sport, then open the court page.",
      "Pick a date, choose a free slot in the slot grid and press Book. You need to be logged in.",
      "Your booking appears under Account, then Bookings, with status Reserved until the venue confirms it.",
    ],
  },
  {
    topic: "bookings",
    slug: "cancellation",
    title: "Cancellation policy",
    body: [
      "You can cancel a reserved booking from your account up to 6 hours before the slot starts.",
      "Late cancellations and no-shows are recorded and may limit future bookings.",
    ],
  },
  {
    topic: "bookings",
    slug: "slot-already-booked",
    title: "Why does it say the slot was just booked?",
    body: [
      "Slots are booked in real time. If two players press Book at the same moment, only the first booking succeeds.",
      "Pick another slot; the slot grid refreshes automatically.",
    ],
  },
  {
    topic: "payments",
    slug: "pay-at-venue",
    title: "Paying at the venue",
    body: [
      "Bookings are paid at the venue before you play. Prices shown on Courtly are per slot.",
    ],
  },
  {
    topic: "payments",
    slug: "refunds",
    title: "Refunds",
    body: [
      "Because payment happens at the venue, refunds are handled by the venue owner directly.",
    ],
  },
  {
    topic: "venues",
    slug: "list-your-venue",
    title: "List your venue on Courtly",
    body: [
      "Register, then apply as a venue owner. An admin reviews and approves new venues.",
      "Once approved, add your courts, photos, prices and opening hours from the owner dashboard.",
    ],
  },
  {
    topic: "venues",
    slug: "managing-bookings",
    title: "Managing bookings",
    body: [
      "The Bookings page in your owner dashboard lists every booking for your courts.",
      "Mark each booking as confirmed, played or no-show so players can leave reviews.",
    ],
  },
  {
    topic: "account",
    slug: "favourites",
    title: "Saving favourite courts",
    body: ["Press the heart on any court to save it. Your favourites are listed in your account."],
  },
];

export function getTopic(slug: string) {
  return helpTopics.find((t) => t.slug === slug);
}

export function getArticlesForTopic(topic: string) {
  return helpArticles.filter((a) => a.topic === topic);
}

export function getArticle(topic: string, slug: string) {
  return helpArticles.find((a) => a.topic === topic && a.slug === slug);
}
