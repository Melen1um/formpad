import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand";
import { buttonClass } from "@/components/ui/button";
import { DemoButton } from "@/features/auth/demo-button";
import { cn } from "@/lib/cn";
import { getCurrentUser } from "@/server/session";
import designShot from "../../public/shots/design.png";
import editorShot from "../../public/shots/editor.png";
import phoneShot from "../../public/shots/respondent-phone.png";
import resultsShot from "../../public/shots/results.png";
import slashShot from "../../public/shots/slash-menu.png";
import templatesShot from "../../public/shots/templates.png";

const TITLE = "Formpad: forms that feel like writing a document";
const DESCRIPTION = "Type a question, press Enter, publish, share one link and read every answer in one table.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: "Formpad",
    url: "/",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/shots/og.png", width: 1200, height: 630, alt: "The Formpad editor with a registration form" }],
  },
  twitter: { card: "summary_large_image" },
};

export default async function Home() {
  const user = await getCurrentUser();

  return (
    <div className="bg-paper">
      <header className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-5 py-5 sm:px-8">
        <Wordmark />
        <nav className="flex items-center gap-2">
          {user ? (
            <Link href="/forms" className={buttonClass({ variant: "primary" })}>
              Your forms
            </Link>
          ) : (
            <>
              <Link href="/login" className={buttonClass({ variant: "ghost" })}>
                Sign in
              </Link>
              <Link href="/signup" className={buttonClass({ variant: "primary" })}>
                Create a form
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="mx-auto w-full max-w-[1200px] px-5 pt-12 sm:px-8 sm:pt-20">
          {/* Fixed line breaks: the headline must not wrap differently while the font loads. */}
          <h1 className="text-[min(44px,12vw)] leading-[1.04] font-semibold tracking-[-0.03em] whitespace-nowrap sm:text-[56px] lg:text-[68px]">
            Forms that feel <br className="sm:hidden" />
            like <br className="max-sm:hidden" />
            writing <br className="sm:hidden" />a document
          </h1>
          <p className="mt-6 max-w-[646px] text-[18px] leading-relaxed text-ink-soft">
            Type a question and press Enter. Type <Kbd>/</Kbd> for checkboxes, ratings, dates or a new page.
            Publish, share one link, read every answer in one table.
          </p>
          <div className="mt-9 flex max-w-[460px] flex-col gap-3 sm:flex-row">
            <Link href={user ? "/forms" : "/signup"} className={buttonClass({ variant: "primary", size: "lg" })}>
              {user ? "Open your forms" : "Create a form"}
            </Link>
            {user ? null : (
              <div className="sm:min-w-[220px]">
                <DemoButton />
              </div>
            )}
          </div>
          <p className="mt-4 text-sm text-muted">Free, no card. The demo account comes with four example forms.</p>

          <div className="mt-14 overflow-hidden rounded-[var(--radius-panel)] border border-line bg-canvas sm:mt-20">
            <Image
              src={editorShot}
              alt="The Formpad editor: a registration form written as a document, with a heading, text questions and a dropdown"
              priority
              sizes="(min-width: 1200px) 1136px, 100vw"
              className="h-auto w-full"
            />
          </div>
        </section>

        <div className="mx-auto mt-24 flex w-full max-w-[1200px] flex-col gap-24 px-5 pb-28 sm:mt-32 sm:gap-32 sm:px-8">
          <Feature
            title="Write it, don't configure it"
            image={<Shot src={slashShot} alt="The / menu listing question types under a new question" />}
          >
            Every question is a line of text. The <Kbd>/</Kbd> menu adds any of nine question types,
            headings and page breaks. Drag blocks to reorder them. Changes save as you type, and nothing goes
            live until you publish.
          </Feature>

          <Feature
            reverse
            title="Start from a form that works"
            image={<Shot src={templatesShot} alt="Six templates: contact, feedback, webinar, coaching, order and job application" />}
          >
            Six templates cover contact, feedback, webinar sign-ups, coaching, orders and job applications.
            Each one is complete, with its own design and thank-you page. Change the words and publish.
          </Feature>

          <Feature
            title="Make it look like yours"
            image={<Shot src={designShot} alt="The design panel next to a form: colours, backgrounds and covers" />}
          >
            Pick a colour, a background and a cover, and see them on the form as you click. Text stays
            readable in every combination.
          </Feature>

          <Feature
            reverse
            title="One link, any screen"
            image={
              <div className="mx-auto w-[280px] overflow-hidden rounded-[28px] border border-line-strong bg-paper sm:w-[300px]">
                <Image
                  src={phoneShot}
                  alt="A respondent filling in a feedback form on a phone, with a follow-up question shown"
                  sizes="300px"
                  className="h-auto w-full"
                />
              </div>
            }
          >
            Respondents need no account. Long forms split into steps, follow-up questions appear only when
            they apply, and answers are checked before they are sent. Put the form on your own site with one
            snippet.
          </Feature>

          <Feature
            title="Every answer in one place"
            image={<Shot src={resultsShot} alt="Results: views, responses, completion rate and a summary per question" />}
          >
            Views, responses and completion rate at the top, a summary for each question, and every
            response in a table. Export to CSV for Google Sheets or Excel.
          </Feature>
        </div>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted sm:px-8">
          <Wordmark />
          <p>A document-style form builder.</p>
        </div>
      </footer>
    </div>
  );
}

function Feature({
  title,
  children,
  image,
  reverse = false,
}: {
  title: string;
  children: ReactNode;
  image: ReactNode;
  reverse?: boolean;
}) {
  return (
    <section
      className={cn(
        "grid items-center gap-10 md:gap-16",
        // The picture gets the wide column on either side.
        reverse ? "md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]" : "md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
      )}
    >
      <div className={cn(reverse && "md:order-2")}>
        <h2 className="text-[30px] font-semibold sm:text-[38px]">{title}</h2>
        <p className="mt-4 max-w-[520px] text-[17px] leading-relaxed text-ink-soft">{children}</p>
      </div>
      <div className={cn(reverse && "md:order-1")}>{image}</div>
    </section>
  );
}

function Shot({ src, alt }: { src: typeof editorShot; alt: string }) {
  return (
    <div className="overflow-hidden rounded-[var(--radius-panel)] border border-line bg-canvas">
      <Image src={src} alt={alt} sizes="(min-width: 1200px) 660px, 100vw" className="h-auto w-full" />
    </div>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="mx-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-line-strong bg-canvas px-1.5 align-[2px] font-sans text-[14px] font-medium text-ink">
      {children}
    </kbd>
  );
}
