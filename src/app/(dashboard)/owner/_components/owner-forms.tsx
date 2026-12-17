"use client";

import { useActionState } from "react";
import { FormMessage, SelectField, SubmitButton, TextArea, TextField } from "@/components/form";
import { createVenue, deleteCourt, generateSlots, saveCourt, type FormState } from "../actions";

type Option = { value: number; label: string };
const hours = Array.from({ length: 25 }, (_, h) => ({ value: h, label: h === 24 ? "Midnight" : `${h % 12 || 12}:00 ${h < 12 ? "am" : "pm"}` }));

export function VenueForm({ areas }: { areas: Option[] }) {
  const [state, action] = useActionState<FormState, FormData>(createVenue, undefined);
  const e = state?.fieldErrors;
  return (
    <form action={action} className="flex max-w-xl flex-col gap-4">
      <FormMessage state={state} />
      <TextField name="name" label="Venue name" required errors={e?.name} />
      <SelectField name="locationId" label="Area" options={[{ value: "", label: "Choose an area" }, ...areas]} errors={e?.locationId} />
      <TextField name="address" label="Address" required errors={e?.address} />
      <TextField name="phone" label="Phone" type="tel" errors={e?.phone} />
      <TextArea name="description" label="Description" errors={e?.description} />
      <div className="grid grid-cols-2 gap-3">
        <SelectField name="opensAt" label="Opens (weekdays)" defaultValue={16} options={hours.slice(0, 24)} errors={e?.opensAt} />
        <SelectField name="closesAt" label="Closes" defaultValue={24} options={hours.slice(1)} errors={e?.closesAt} />
      </div>
      <SubmitButton>Submit for approval</SubmitButton>
    </form>
  );
}

export type CourtFormValues = {
  id?: number; title: string; sportId: number | ""; description: string; price: number | "";
  surface: string; indoor: boolean; slotMinutes: number; published: boolean;
};

export function CourtForm({ sports, initial }: { sports: Option[]; initial: CourtFormValues }) {
  const [state, action] = useActionState<FormState, FormData>(saveCourt, undefined);
  const e = state?.fieldErrors;
  return (
    <form action={action} className="flex max-w-xl flex-col gap-4">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <FormMessage state={state} />
      <TextField name="title" label="Title" defaultValue={initial.title} required errors={e?.title} hint='For example "Padel Court 1 (Indoor)"' />
      <SelectField name="sportId" label="Sport" defaultValue={initial.sportId} options={[{ value: "", label: "Choose a sport" }, ...sports]} errors={e?.sportId} />
      <TextField name="price" label="Price per slot (Rs, off-peak)" type="number" min={100} step={100} defaultValue={initial.price} errors={e?.price} hint="Peak hours (after 7 pm, weekends) are charged 20% more." />
      <SelectField name="slotMinutes" label="Slot length" defaultValue={initial.slotMinutes}
        options={[30, 60, 90, 120].map((m) => ({ value: m, label: `${m} minutes` }))} errors={e?.slotMinutes} />
      <TextField name="surface" label="Surface" defaultValue={initial.surface} errors={e?.surface} />
      <TextArea name="description" label="Description" defaultValue={initial.description} errors={e?.description} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="indoor" defaultChecked={initial.indoor} /> Indoor</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="publish" defaultChecked={initial.published} /> Published (visible to players)</label>
      <SubmitButton>{initial.id ? "Save changes" : "Create court"}</SubmitButton>
    </form>
  );
}

export function SlotGenerator({ courtId }: { courtId: number }) {
  const [state, action] = useActionState<FormState, FormData>(generateSlots.bind(null, courtId), undefined);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <SelectField name="days" label="Open slots for the next" defaultValue={7}
        options={[1, 3, 7, 14, 30].map((d) => ({ value: d, label: `${d} ${d === 1 ? "day" : "days"}` }))} />
      <SubmitButton pendingText="Generating…">Generate slots</SubmitButton>
      <div className="w-full"><FormMessage state={state} /></div>
    </form>
  );
}

export function DeleteCourt({ courtId }: { courtId: number }) {
  const [state, action] = useActionState<FormState, FormData>(async () => deleteCourt(courtId), undefined);
  return (
    <form action={action} onSubmit={(ev) => { if (!confirm("Delete this court permanently?")) ev.preventDefault(); }} className="flex flex-col gap-2">
      <FormMessage state={state} />
      <button type="submit" className="self-start rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50">
        Delete court
      </button>
    </form>
  );
}
