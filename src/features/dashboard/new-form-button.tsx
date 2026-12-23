import { faPlus } from "@fortawesome/free-solid-svg-icons";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export function NewFormButton() {
  return (
    <Link href="/forms/new" className={buttonClass({ variant: "primary" })}>
      <Icon icon={faPlus} />
      New form
    </Link>
  );
}
