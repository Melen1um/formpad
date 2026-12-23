import type { ReactNode } from "react";
import { FormCover } from "@/components/form-cover";
import { buttonClass } from "@/components/ui/button";
import { getPages } from "@/lib/forms/logic";
import { isChoice, isQuestion, type FormDefinition } from "@/lib/forms/schema";
import { TEMPLATES } from "@/lib/forms/templates";
import { resolveTheme, themeVariables } from "@/lib/forms/theme";
import { PROMPT_LIMIT, aiDraftsEnabled } from "@/server/ai";
import { AiDraft } from "./ai-draft";
import { CreateButton, CreatingProvider } from "./create-button";

/** Ways to begin: a blank page, a description or a ready form. Used by "New form" and the empty dashboard. */
export function StartOptions({ blankLabel }: { blankLabel: string }) {
  return (
    <CreatingProvider>
      <section className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-[var(--radius-panel)] border border-line bg-paper px-5 py-6 sm:px-8 sm:py-7">
        <div className="max-w-[460px]">
          <h2 className="text-[20px] font-semibold">Start with a blank page</h2>
          <p className="mt-1.5 text-[15px] text-muted">
            Write your questions the way you write a document. Press <Kbd>/</Kbd> to add any other block.
          </p>
        </div>
        <CreateButton className={buttonClass({ variant: "primary" })} pendingLabel="Creating...">
          {blankLabel}
        </CreateButton>
      </section>

      {aiDraftsEnabled() ? <AiDraft maxLength={PROMPT_LIMIT} /> : null}

      <h2 className="mt-10 text-[20px] font-semibold">Or start from a template</h2>
      <ul aria-label="Templates" className="mt-4 grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map((template) => (
          <li key={template.id}>
            <CreateButton
              template={template.id}
              className="group block w-full rounded-[14px] text-left outline-offset-4 disabled:opacity-60"
            >
              <Miniature definition={template.definition} />
              <span className="mt-3 block font-display text-[16px] font-semibold text-ink">{template.name}</span>
              <span className="mt-0.5 block text-sm text-muted">{template.description}</span>
              <span className="mt-0.5 block text-[13px] text-faint">{sizeOf(template.definition)}</span>
            </CreateButton>
          </li>
        ))}
      </ul>
    </CreatingProvider>
  );
}

function sizeOf(definition: FormDefinition): string {
  const questions = definition.blocks.filter(isQuestion).length;
  const steps = getPages(definition).length;
  return steps > 1 ? `${questions} questions in ${steps} steps` : `${questions} questions`;
}

/** The top of the real form, small. */
function Miniature({ definition }: { definition: FormDefinition }) {
  const { cover } = resolveTheme(definition.theme);
  return (
    <span
      aria-hidden="true"
      style={themeVariables(definition.theme)}
      className="block h-[222px] overflow-hidden rounded-[14px] border border-line-strong bg-[var(--form-page)] transition-[box-shadow,border-color] duration-200 group-hover:border-faint group-hover:shadow-[var(--shadow-lift)]"
    >
      {cover ? <FormCover cover={cover} className="h-14" /> : null}
      <span className="block px-5 pt-3.5">
        <span className="block truncate font-display text-[15px] leading-tight font-semibold text-ink">
          {definition.title}
        </span>
        {definition.blocks
          .filter(isQuestion)
          .slice(0, 3)
          .map((question) => (
            <span key={question.id} className="mt-2.5 block">
              <span className="block truncate text-[11px] leading-tight font-medium text-ink-soft">
                {question.label}
              </span>
              {isChoice(question) && question.type !== "dropdown" ? (
                <span className="mt-1.5 flex gap-1.5">
                  {question.options.slice(0, 3).map((option) => (
                    <span key={option.id} className="h-4 flex-1 rounded border border-line-strong bg-paper" />
                  ))}
                </span>
              ) : question.type === "rating" ? (
                <span className="mt-1.5 flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span key={star} className="size-3.5 rounded-full bg-accent" />
                  ))}
                </span>
              ) : (
                <span className="mt-1.5 block h-4 rounded border border-line-strong bg-paper" />
              )}
            </span>
          ))}
      </span>
    </span>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="mx-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-line-strong bg-canvas px-1.5 font-sans text-[13px] font-medium text-ink">
      {children}
    </kbd>
  );
}
