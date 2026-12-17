import { CourtViewTracker } from "./_components/court-view-tracker";

/**
 * Why a template and not a layout (M1.4):
 *
 * A layout stays mounted when you move from /courts/1 to /courts/2, so its
 * effects do not run again and its client state carries over. A template gets
 * a new key whenever the [id] segment changes, so React remounts it:
 *
 *  1. CourtViewTracker's useEffect runs again, logging one view per court page.
 *  2. Client state under it (selected date, selected slot) resets, so a slot
 *     picked on court 1 can never be booked on court 2 by accident.
 *  3. The enter animation replays on every court-to-court navigation.
 */
export default function CourtTemplate({ children }: { children: React.ReactNode }) {
  return (
    <div className="animate-[fade-in_200ms_ease-out]">
      <CourtViewTracker />
      {children}
    </div>
  );
}
