"use client";

import { Switch } from "radix-ui";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/field";
import { useWorkspace } from "@/features/editor/workspace";
import { Section } from "@/features/share/share-panel";
import { LIMITS } from "@/lib/forms/schema";
import { deleteFormAction, updateSettingsAction } from "@/server/actions/forms";

export function SettingsPanel() {
  const { id, definition, settings, setSettings, status, isClosed, setClosed } = useWorkspace();
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const [closing, setClosing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const switchId = useId();

  function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = {
      thankYouTitle: String(data.get("thankYouTitle") ?? "").trim(),
      thankYouMessage: String(data.get("thankYouMessage") ?? "").trim(),
    };
    startSaving(async () => {
      const result = await updateSettingsAction(id, next);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setSettings(next, result.savedAt);
      toast("Settings saved");
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Section title="After submitting">
        <p className="text-[15px] text-muted">What respondents see once their answers are sent.</p>
        <form onSubmit={onSave} className="mt-5 flex flex-col gap-4">
          <Field label="Title" htmlFor="thankYouTitle">
            <Input id="thankYouTitle" name="thankYouTitle" defaultValue={settings.thankYouTitle} maxLength={LIMITS.thankYouTitle} />
          </Field>
          <Field label="Message" htmlFor="thankYouMessage">
            <Textarea
              id="thankYouMessage"
              name="thankYouMessage"
              defaultValue={settings.thankYouMessage}
              maxLength={LIMITS.thankYouMessage}
            />
          </Field>
          <div>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </Section>

      <Section title="Accept responses">
        <div className="flex items-start justify-between gap-6">
          <label htmlFor={switchId} className="text-[15px] text-muted">
            {status === "draft"
              ? "The form is not published yet. Once it is, you can close it here to stop new responses."
              : isClosed
                ? "Closed. The link shows a notice and new responses are rejected."
                : "Open. Anyone with the link can respond. Close the form to stop new responses."}
          </label>
          <Switch.Root
            id={switchId}
            checked={!isClosed}
            disabled={status === "draft" || closing}
            onCheckedChange={async (open) => {
              setClosing(true);
              if (await setClosed(!open)) toast(open ? "The form accepts responses again" : "The form is closed");
              setClosing(false);
            }}
            className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-line-strong transition-colors disabled:opacity-50 data-[state=checked]:bg-accent"
          >
            <Switch.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white transition-transform duration-150 data-[state=checked]:translate-x-[22px]" />
          </Switch.Root>
        </div>
      </Section>

      <Section title="Delete form">
        <p className="text-[15px] text-muted">The form, its link and all responses are deleted for good.</p>
        <Button variant="danger" className="mt-4" onClick={() => setConfirmDelete(true)}>
          Delete form
        </Button>
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title={`Delete "${definition.title.trim() || "Untitled form"}"?`}
          description="The form and all of its responses will be deleted. This cannot be undone."
          confirmLabel="Delete form"
          onConfirm={async () => {
            const result = await deleteFormAction(id);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast("Form deleted");
            router.replace("/forms");
          }}
        />
      </Section>
    </div>
  );
}
