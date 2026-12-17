"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/form";
import { cancelBooking, type ActionState } from "@/app/actions/player";

export function CancelBooking({ bookingId }: { bookingId: number }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(async () => cancelBooking(bookingId), undefined);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm("Cancel this booking?")) e.preventDefault();
      }}
      className="flex flex-col gap-2"
    >
      <FormMessage state={state} />
      {!state?.ok && (
        <button
          type="submit"
          disabled={pending}
          className="self-start rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
        >
          {pending ? "Cancelling…" : "Cancel booking"}
        </button>
      )}
    </form>
  );
}
