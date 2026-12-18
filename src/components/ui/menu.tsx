"use client";

import { DropdownMenu as M } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export const Menu = M.Root;
export const MenuTrigger = M.Trigger;

export function MenuContent({ className, children, ...props }: ComponentProps<typeof M.Content>) {
  return (
    <M.Portal>
      <M.Content
        sideOffset={6}
        collisionPadding={12}
        className={cn(
          "z-50 min-w-52 rounded-[14px] border border-line bg-paper p-1.5 shadow-[var(--shadow-pop)]",
          "data-[state=open]:animate-[pop-in_160ms_var(--ease-out-expo)]",
          className,
        )}
        {...props}
      >
        {children}
      </M.Content>
    </M.Portal>
  );
}

export function MenuItem({
  className,
  danger,
  icon,
  children,
  ...props
}: ComponentProps<typeof M.Item> & { danger?: boolean; icon?: ReactNode }) {
  return (
    <M.Item
      className={cn(
        "flex cursor-default items-center gap-2.5 rounded-[var(--radius-control)] px-2.5 py-2 text-sm outline-none select-none",
        "data-[disabled]:opacity-40 data-[highlighted]:bg-hover",
        danger ? "text-danger" : "text-ink",
        className,
      )}
      {...props}
    >
      {icon ? <span className={cn("w-4 text-center", danger ? "text-danger" : "text-muted")}>{icon}</span> : null}
      {children}
    </M.Item>
  );
}

export function MenuSeparator() {
  return <M.Separator className="my-1 h-px bg-line" />;
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <M.Label className="px-2.5 pt-1.5 pb-1 text-xs font-medium text-faint">{children}</M.Label>;
}

export const MenuSub = M.Sub;

export function MenuSubTrigger({
  icon,
  children,
  className,
  ...props
}: ComponentProps<typeof M.SubTrigger> & { icon?: ReactNode }) {
  return (
    <M.SubTrigger
      className={cn(
        "flex cursor-default items-center gap-2.5 rounded-[var(--radius-control)] px-2.5 py-2 text-sm text-ink outline-none select-none",
        "data-[highlighted]:bg-hover data-[state=open]:bg-hover",
        className,
      )}
      {...props}
    >
      {icon ? <span className="w-4 text-center text-muted">{icon}</span> : null}
      {children}
      <span className="ml-auto pl-4 text-faint" aria-hidden="true">
        ›
      </span>
    </M.SubTrigger>
  );
}

export function MenuSubContent({ className, children, ...props }: ComponentProps<typeof M.SubContent>) {
  return (
    <M.Portal>
      <M.SubContent
        sideOffset={4}
        collisionPadding={12}
        className={cn(
          "z-50 max-h-[min(420px,var(--radix-dropdown-menu-content-available-height))] min-w-52 overflow-y-auto rounded-[14px] border border-line bg-paper p-1.5 shadow-[var(--shadow-pop)]",
          className,
        )}
        {...props}
      >
        {children}
      </M.SubContent>
    </M.Portal>
  );
}
