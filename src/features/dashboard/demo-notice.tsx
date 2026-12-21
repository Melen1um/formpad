"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { restoreDemoAction } from "@/server/actions/demo";

export function DemoNotice() {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] border border-line bg-paper px-5 py-4">
      <p className="max-w-[560px] text-sm text-ink-soft">
        This is the shared demo account. Other visitors see what you change here. Create your own account to
        keep your forms private.
      </p>
      <Button size="sm" onClick={() => setConfirm(true)}>
        Restore example forms
      </Button>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        destructive={false}
        title="Restore the example forms?"
        description="All forms in the demo account are replaced by the four original examples with their responses."
        confirmLabel="Restore"
        onConfirm={async () => {
          const result = await restoreDemoAction();
          if (!result.ok) {
            toast.error(result.error ?? "Could not restore the examples.");
            return;
          }
          toast("Example forms restored");
          router.refresh();
        }}
      />
    </div>
  );
}
