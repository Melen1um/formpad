"use client";

import { faArrowUpRightFromSquare, faCode, faCopy } from "@fortawesome/free-solid-svg-icons";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { useWorkspace } from "@/features/editor/workspace";

const noSubscribe = () => () => {};

/** The site origin in the browser, empty during server rendering. */
export function useOrigin() {
  return useSyncExternalStore(noSubscribe, () => window.location.origin, () => "");
}

export function copyText(text: string, done = "Copied") {
  navigator.clipboard.writeText(text).then(
    () => toast(done),
    () => toast.error("Could not copy. Select the text and copy it manually."),
  );
}

export function SharePanel() {
  const { slug, status, publish, setClosed, hasChanges, definition } = useWorkspace();
  const title = definition.title.trim() || "Form";
  const origin = useOrigin();
  const [busy, setBusy] = useState(false);
  const url = `${origin}/f/${slug}`;

  if (status === "draft") {
    return (
      <Section title="Publish to get a link">
        <p className="max-w-[56ch] text-[15px] text-muted">
          The form is a draft. Publish it and you get a public link that anyone can open without an
          account. You can keep editing after that and publish the changes when they are ready.
        </p>
        <Button
          variant="accent"
          size="lg"
          className="mt-5"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            if (await publish()) toast("Your form is live");
            setBusy(false);
          }}
        >
          {busy ? "Publishing..." : "Publish form"}
        </Button>
      </Section>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {status === "closed" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] bg-ink px-5 py-4 text-white">
          <p className="text-sm">The form is closed. The link shows a closed notice and accepts no responses.</p>
          <Button
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              if (await setClosed(false)) toast("The form accepts responses again");
              setBusy(false);
            }}
          >
            Reopen form
          </Button>
        </div>
      ) : null}

      <Section title="Share the link">
        <p className="text-[15px] text-muted">Anyone with the link can fill in the form. No account needed.</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            readOnly
            value={origin ? url : ""}
            aria-label="Public link"
            onFocus={(event) => event.currentTarget.select()}
            className="h-11 w-full min-w-0 shrink-0 rounded-[var(--radius-control)] border border-line-strong bg-canvas px-3.5 font-medium text-ink outline-none focus-visible:border-accent sm:w-auto sm:flex-1 sm:shrink"
          />
          <div className="flex gap-2">
            <Button variant="primary" size="lg" onClick={() => copyText(url, "Link copied")} disabled={!origin}>
              <Icon icon={faCopy} />
              Copy link
            </Button>
            <a href={`/f/${slug}`} target="_blank" rel="noreferrer" className={buttonClass({ size: "lg" })}>
              <Icon icon={faArrowUpRightFromSquare} />
              Open
            </a>
          </div>
        </div>
        {hasChanges ? (
          <p className="mt-3 text-[13px] text-warning">
            You have edits that are not live yet. Use &ldquo;Publish changes&rdquo; at the top to update the link.
          </p>
        ) : null}
      </Section>

      <Section title="Embed on your site">
        <p className="text-[15px] text-muted">
          Paste this where the form should appear. It fits the width of the page and grows with the form, so
          respondents never scroll inside a box.
        </p>
        <pre className="mt-4 max-h-56 overflow-auto rounded-[var(--radius-control)] bg-ink px-4 py-3.5 text-[12.5px] leading-relaxed whitespace-pre-wrap break-all text-white/90">
          <code>{origin ? embedCode(origin, slug, title) : ""}</code>
        </pre>
        <Button className="mt-3" onClick={() => copyText(embedCode(origin, slug, title), "Embed code copied")} disabled={!origin}>
          <Icon icon={faCode} />
          Copy embed code
        </Button>
      </Section>
    </div>
  );
}

/**
 * iframe plus a tiny listener. The listener accepts messages only from the Formpad origin
 * and only resizes the iframe that sent them, so several embeds on one page work.
 */
export function embedCode(origin: string, slug: string, title: string): string {
  const safeTitle = title.replace(/[<>"&]/g, "");
  return [
    `<iframe src="${origin}/f/${slug}?embed=1" title="${safeTitle}" data-formpad width="100%" height="640" loading="lazy" style="border:0;max-width:720px"></iframe>`,
    `<script>addEventListener("message",function(e){var d=e.data||{};if(e.origin!=="${origin}"||d.type!=="formpad:height"||typeof d.height!=="number")return;document.querySelectorAll("iframe[data-formpad]").forEach(function(f){if(f.contentWindow===e.source)f.style.height=d.height+"px"})})</script>`,
  ].join("\n");
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[var(--radius-panel)] border border-line bg-paper px-5 py-6 sm:px-8 sm:py-7">
      <h2 className="text-[20px] font-semibold">{title}</h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}
