import { NewFormView } from "@/features/dashboard/new-form-view";

/** The page needs no data of its own, so its placeholder is the page, not clickable yet. */
export default function Loading() {
  return (
    <div inert aria-busy="true">
      <NewFormView />
    </div>
  );
}
