"use client";

import { useActionState } from "react";
import { FormMessage, SelectField, SubmitButton, TextArea } from "@/components/form";
import { submitReview, toggleFavourite, type ActionState } from "@/app/actions/player";

export function FavouriteButton({ courtId, saved }: { courtId: number; saved: boolean }) {
  return (
    <form action={toggleFavourite.bind(null, courtId)}>
      <button type="submit" aria-pressed={saved}
        className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:border-brand">
        {saved ? "♥ Saved" : "♡ Save"}
      </button>
    </form>
  );
}

export function ReviewForm({ courtId, rating, body }: { courtId: number; rating?: number | null; body?: string | null }) {
  const [state, action] = useActionState<ActionState, FormData>(submitReview.bind(null, courtId), undefined);
  return (
    <form action={action} className="flex max-w-xl flex-col gap-3 rounded-lg border border-zinc-200 p-4">
      <h3 className="font-semibold">{rating ? "Update your review" : "Review this court"}</h3>
      <FormMessage state={state} />
      <SelectField name="rating" label="Rating" defaultValue={rating ?? ""} errors={state?.fieldErrors?.rating}
        options={[{ value: "", label: "Choose…" }, ...[5, 4, 3, 2, 1].map((n) => ({ value: n, label: `${"★".repeat(n)} (${n})` }))]} />
      <TextArea name="body" label="Your review" defaultValue={body ?? ""} errors={state?.fieldErrors?.body} />
      <SubmitButton>Publish review</SubmitButton>
    </form>
  );
}
