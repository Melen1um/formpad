"use client";

import { faTrashCan, faXmark } from "@fortawesome/free-solid-svg-icons";
import { Dialog } from "radix-ui";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import { deleteSubmissionAction } from "@/server/actions/forms";

export type TableColumn = { blockId: string; label: string; removed: boolean };
export type TableRow = { id: string; submitted: string; submittedFull: string; cells: string[] };

export function ResponsesTable({
  formId,
  columns,
  rows,
}: {
  formId: string;
  columns: TableColumn[];
  rows: TableRow[];
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const openIndex = rows.findIndex((row) => row.id === openId);
  const open = openIndex >= 0 ? rows[openIndex] : undefined;

  return (
    <>
      <div className="overflow-x-auto rounded-[var(--radius-panel)] border border-line bg-paper">
        <table className="w-full min-w-max border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className="sticky left-0 z-10 bg-paper px-4 py-3 text-[13px] font-medium whitespace-nowrap text-muted">
                Submitted
              </th>
              {columns.map((column) => (
                <th
                  key={column.blockId}
                  scope="col"
                  className={cn("max-w-[260px] px-4 py-3 text-[13px] font-medium", column.removed ? "text-faint" : "text-ink")}
                >
                  <span className="line-clamp-2">{column.label}</span>
                  {column.removed ? <span className="block text-[12px] font-normal">removed question</span> : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                onClick={() => setOpenId(row.id)}
                className="group cursor-pointer border-b border-line last:border-b-0 hover:bg-hover"
              >
                <th scope="row" className="sticky left-0 z-10 bg-paper px-4 py-3 font-normal whitespace-nowrap group-hover:bg-hover">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setOpenId(row.id);
                    }}
                    className="rounded text-left text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
                    title={row.submittedFull}
                  >
                    {row.submitted}
                  </button>
                </th>
                {row.cells.map((cell, index) => (
                  <td key={columns[index]?.blockId ?? index} className="max-w-[260px] px-4 py-3 align-top text-ink-soft">
                    {cell ? <span className="line-clamp-2">{cell}</span> : <span className="text-faint">No answer</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ResponseDrawer
        formId={formId}
        columns={columns}
        row={open}
        position={openIndex + 1}
        total={rows.length}
        onClose={() => setOpenId(null)}
        onStep={(delta) => {
          const next = rows[openIndex + delta];
          if (next) setOpenId(next.id);
        }}
      />
    </>
  );
}

function ResponseDrawer({
  formId,
  columns,
  row,
  position,
  total,
  onClose,
  onStep,
}: {
  formId: string;
  columns: TableColumn[];
  row: TableRow | undefined;
  position: number;
  total: number;
  onClose: () => void;
  onStep: (delta: number) => void;
}) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  return (
    <Dialog.Root open={Boolean(row)} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/25 data-[state=open]:animate-[fade-in_160ms_ease-out]" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[520px] flex-col bg-paper shadow-[var(--shadow-pop)] focus:outline-none data-[state=open]:animate-[slide-in_240ms_var(--ease-out-expo)]">
          {row ? (
            <>
              <div className="flex items-start justify-between gap-3 border-b border-line px-6 py-5">
                <div>
                  <Dialog.Title className="font-display text-lg font-semibold">
                    Response {total - position + 1} of {total}
                  </Dialog.Title>
                  <Dialog.Description className="mt-0.5 text-[13px] text-muted">{row.submittedFull}</Dialog.Description>
                </div>
                <Dialog.Close asChild>
                  <Button variant="ghost" size="icon" aria-label="Close">
                    <Icon icon={faXmark} />
                  </Button>
                </Dialog.Close>
              </div>
              <dl className="flex-1 overflow-y-auto px-6 py-5">
                {columns.map((column, index) => (
                  <div key={column.blockId} className="border-b border-line py-4 first:pt-0 last:border-b-0">
                    <dt className={cn("text-[13px] font-medium", column.removed ? "text-faint" : "text-muted")}>
                      {column.label}
                      {column.removed ? " (removed question)" : ""}
                    </dt>
                    <dd className="mt-1 text-[15px] whitespace-pre-line text-ink">
                      {row.cells[index] || <span className="text-faint">No answer</span>}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="flex items-center justify-between gap-2 border-t border-line px-6 py-4">
                <Button variant="ghost" size="sm" className="text-danger hover:text-danger" onClick={() => setConfirm(true)}>
                  <Icon icon={faTrashCan} />
                  Delete
                </Button>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => onStep(-1)} disabled={position <= 1}>
                    Newer
                  </Button>
                  <Button size="sm" onClick={() => onStep(1)} disabled={position >= total}>
                    Older
                  </Button>
                </div>
              </div>
              <ConfirmDialog
                open={confirm}
                onOpenChange={setConfirm}
                title="Delete this response?"
                description="It will be removed from the table and the CSV export. This cannot be undone."
                confirmLabel="Delete response"
                onConfirm={async () => {
                  const result = await deleteSubmissionAction(formId, row.id);
                  if (!result.ok) {
                    toast.error(result.error);
                    return;
                  }
                  toast("Response deleted");
                  onClose();
                  router.refresh();
                }}
              />
            </>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
