"use client";

import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { createFormAction } from "@/server/actions/forms";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" size="md" disabled={pending}>
      <Icon icon={faPlus} />
      {pending ? "Creating..." : label}
    </Button>
  );
}

export function NewFormButton({ label = "New form" }: { label?: string }) {
  return (
    <form action={createFormAction}>
      <Submit label={label} />
    </form>
  );
}
