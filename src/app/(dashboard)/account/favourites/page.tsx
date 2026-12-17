import type { Metadata } from "next";
import { Placeholder } from "@/components/placeholder";

export const metadata: Metadata = { title: "Favourites" };

export default function FavouritesPage() {
  return <Placeholder title="Favourites" description="Courts you have saved." />;
}
