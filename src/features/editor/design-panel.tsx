"use client";

import { faBan, faPalette } from "@fortawesome/free-solid-svg-icons";
import { Popover } from "radix-ui";
import { useState, type CSSProperties, type ReactNode } from "react";
import { FormCover } from "@/components/form-cover";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import { setTheme } from "@/lib/forms/edits";
import { ACCENT_IDS, BACKGROUND_IDS, COVER_IDS } from "@/lib/forms/schema";
import { ACCENTS, BACKGROUNDS, COVERS, resolveTheme, themeColors, themeVariables } from "@/lib/forms/theme";
import { useWorkspace } from "./workspace";

/** Colour, background and cover of the form. Every choice shows in the editor behind the panel. */
export function DesignPanel() {
  const { definition, update } = useWorkspace();
  const theme = resolveTheme(definition.theme);
  const [side, setSide] = useState<"right" | "bottom">("bottom");

  return (
    <Popover.Root
      onOpenChange={(open) => {
        // With room next to the sheet (760 px plus the panel on each side), leave the form uncovered.
        if (open) setSide(document.documentElement.clientWidth >= 1400 ? "right" : "bottom");
      }}
    >
      <Popover.Trigger className={buttonClass({ variant: "secondary", size: "sm" })}>
        <Icon icon={faPalette} />
        Design
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side={side}
          align={side === "right" ? "start" : "end"}
          sideOffset={8}
          collisionPadding={12}
          aria-label="Form design"
          onOpenAutoFocus={(event) => {
            // Start at the chosen colour, not at the first one.
            event.preventDefault();
            if (event.currentTarget instanceof HTMLElement) {
              event.currentTarget.querySelector<HTMLElement>("input:checked")?.focus();
            }
          }}
          style={themeVariables(definition.theme)}
          className="z-50 flex max-h-[var(--radix-popover-content-available-height)] w-[300px] flex-col gap-5 overflow-y-auto rounded-[14px] border border-line bg-paper p-4 shadow-[var(--shadow-pop)] data-[state=open]:animate-[pop-in_160ms_var(--ease-out-expo)]"
        >
          <Group legend="Colour" className="grid-cols-8">
            {ACCENT_IDS.map((accent) => (
              <Choice
                key={accent}
                name="Colour"
                label={ACCENTS[accent].name}
                checked={theme.accent === accent}
                onSelect={() => update((d) => setTheme(d, { accent }))}
                className="aspect-square rounded-full"
                style={{ background: ACCENTS[accent].color }}
              />
            ))}
          </Group>

          <Group legend="Background" className="grid-cols-3">
            {BACKGROUND_IDS.map((background) => (
              <Choice
                key={background}
                name="Background"
                label={BACKGROUNDS[background].name}
                showLabel
                checked={theme.background === background}
                onSelect={() => update((d) => setTheme(d, { background }))}
                className="h-11 rounded-lg border border-line-strong"
                style={{ background: themeColors({ accent: theme.accent, background }).page }}
              />
            ))}
          </Group>

          <Group legend="Cover" className="grid-cols-3">
            <Choice
              name="Cover"
              label="No cover"
              showLabel
              checked={theme.cover === null}
              onSelect={() => update((d) => setTheme(d, { cover: null }))}
              className="flex h-11 items-center justify-center rounded-lg border border-line-strong text-[13px] text-faint"
            >
              <Icon icon={faBan} />
            </Choice>
            {COVER_IDS.map((cover) => (
              <Choice
                key={cover}
                name="Cover"
                label={COVERS[cover].name}
                showLabel
                checked={theme.cover === cover}
                onSelect={() => update((d) => setTheme(d, { cover }))}
                className="h-11 overflow-hidden rounded-lg"
              >
                <FormCover cover={cover} className="h-full" />
              </Choice>
            ))}
          </Group>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Group({ legend, className, children }: { legend: string; className: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-medium text-ink">{legend}</legend>
      <div className={cn("grid gap-2", className)}>{children}</div>
    </fieldset>
  );
}

/** A native radio button that looks like the thing it selects. */
function Choice({
  name,
  label,
  showLabel = false,
  checked,
  onSelect,
  className,
  style,
  children,
}: {
  name: string;
  label: string;
  showLabel?: boolean;
  checked: boolean;
  onSelect: () => void;
  className: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <label className="relative block cursor-pointer" title={showLabel ? undefined : label}>
      <input
        type="radio"
        name={`design-${name}`}
        value={label}
        checked={checked}
        onChange={onSelect}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={cn(
          "block outline-offset-2 transition-[outline-color] duration-150",
          "peer-focus-visible:outline-accent",
          checked ? "outline-2 outline-ink" : "outline-2 outline-transparent hover:outline-line-strong",
          className,
        )}
        style={style}
      >
        {children}
      </span>
      <span
        className={
          showLabel
            ? cn("mt-1.5 block text-center text-xs", checked ? "font-medium text-ink" : "text-muted")
            : "sr-only"
        }
      >
        {label}
      </span>
    </label>
  );
}
