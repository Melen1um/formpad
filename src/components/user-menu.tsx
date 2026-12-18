"use client";

import { faArrowRightFromBracket } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/ui/icon";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { signOut } from "@/server/actions/auth";

export function UserMenu({ name, email }: { name: string; email: string }) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || email[0]?.toUpperCase();
  return (
    <Menu>
      <MenuTrigger
        className="flex size-9 items-center justify-center rounded-full bg-ink text-[13px] font-semibold text-white hover:bg-ink-soft"
        aria-label="Account menu"
      >
        {initials}
      </MenuTrigger>
      <MenuContent align="end">
        <div className="px-2.5 py-2">
          <p className="truncate text-sm font-medium">{name}</p>
          <p className="truncate text-[13px] text-muted">{email}</p>
        </div>
        <MenuSeparator />
        <MenuItem icon={<Icon icon={faArrowRightFromBracket} />} onSelect={() => void signOut()}>
          Sign out
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
