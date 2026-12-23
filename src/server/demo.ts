import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { customAlphabet } from "nanoid";
import type { FormDefinition, FormSettings } from "@/lib/forms/schema";
import { validateSubmission } from "@/lib/forms/validate";
import * as schema from "./db/schema";
import { account, forms, submissions, user } from "./db/schema";

/**
 * Demo account with example forms and responses. Used by `pnpm db:seed` and by the
 * "Restore example forms" button in the demo account. Running it again resets the demo.
 * No "server-only" import here: the seed script runs it outside Next.js.
 */

const textId = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ", 24);

// Deterministic randomness so every run produces the same answers.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rand = mulberry32(20261218);
const pick = <T,>(items: readonly T[]): T => {
  const item = items[Math.floor(rand() * items.length)];
  if (item === undefined) throw new Error("pick() needs a non-empty list");
  return item;
};
/** Takes every item once before any comes again, so texts do not repeat side by side. */
function bag<T>(items: readonly T[]) {
  let left: T[] = [];
  return (): T => {
    if (left.length === 0) left = [...items];
    const [item] = left.splice(Math.floor(rand() * left.length), 1);
    if (item === undefined) throw new Error("bag() needs a non-empty list");
    return item;
  };
}
const chance = (p: number) => rand() < p;
const weighted = <T,>(items: readonly [T, number][]): T => {
  const total = items.reduce((sum, [, w]) => sum + w, 0);
  let roll = rand() * total;
  for (const [item, weight] of items) {
    roll -= weight;
    if (roll <= 0) return item;
  }
  const last = items[items.length - 1];
  if (!last) throw new Error("weighted() needs a non-empty list");
  return last[0];
};

const FIRST = ["Amira", "Lucas", "Sofia", "Daniyar", "Chloe", "Mateo", "Hana", "Oliver", "Leila", "Jonas", "Priya", "Tomasz", "Ines", "Kenji", "Aru", "Marta", "Yusuf", "Elena", "Noah", "Camille", "Timur", "Freya", "Diego", "Nadia", "Arman", "Zoe", "Emil", "Sara"];
const LAST = ["Haddad", "Martin", "Rossi", "Seitkali", "Dubois", "Garcia", "Kim", "Brown", "Nasser", "Becker", "Shah", "Nowak", "Silva", "Sato", "Nurlanova", "Kowalska", "Demir", "Petrova", "Smith", "Laurent", "Akhmetov", "Olsen", "Ramos", "Haddou", "Bekov", "Clarke", "Lund", "Cohen"];
const DOMAINS = ["gmail.com", "outlook.com", "proton.me", "company.io", "studio.design", "mail.com"];

function person() {
  const first = pick(FIRST);
  const last = pick(LAST);
  return {
    name: `${first} ${last}`,
    email: `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, "") + "@" + pick(DOMAINS),
  };
}

type Answers = Record<string, string | string[]>;
type Example = {
  /** Fixed public slug so demo links survive a reset. */
  slug: string;
  definition: FormDefinition;
  settings: FormSettings;
  status: "published" | "draft" | "closed";
  responses: number;
  views: number;
  daysBack: number;
  answer?: () => Answers;
};

const COMPLAINTS = [
  "The parcel arrived two days later than promised and tracking did not update.",
  "Sizes run small. A size chart on the product page would help.",
  "Packaging was nice but too much plastic.",
  "Support took a day to answer a simple question about returns.",
  "The colour looked different from the photos.",
  "Checkout asked for my phone number twice.",
  "Delivery was fine, but nobody told me one item was out of stock.",
  "I could not change the address after paying.",
  "The discount code from your newsletter did not work.",
  "Return label was missing, I had to print it myself.",
  "Good quality, but shipping costs almost as much as the product.",
  "The courier left the box outside in the rain.",
  "I wish I could pick an evening delivery slot.",
  "The zipper feels cheap compared to the rest of the jacket.",
  "Too many emails after one order.",
  "Gift wrapping was promised and forgotten.",
];
let nextComplaint = bag(COMPLAINTS);

const feedback: Example = {
  slug: "demoorderfeedback",
  status: "published",
  responses: 34,
  views: 61,
  daysBack: 21,
  settings: {
    thankYouTitle: "Thank you, this helps a lot",
    thankYouMessage: "We read every answer. If you left your email, we may follow up within a week.",
  },
  definition: {
    version: 1,
    title: "How was your order?",
    theme: { accent: "clay", cover: "arcs" },
    blocks: [
      { id: "fb_intro", type: "paragraph", text: "Two minutes, five questions. Your answers go straight to the team that packed your order." },
      { id: "fb_rating", type: "rating", label: "How happy are you with your order overall?", required: true },
      {
        id: "fb_recommend",
        type: "single_choice",
        label: "Would you recommend us to a friend?",
        required: true,
        options: [
          { id: "fb_r_yes", label: "Yes" },
          { id: "fb_r_maybe", label: "Not sure" },
          { id: "fb_r_no", label: "No" },
        ],
      },
      {
        id: "fb_improve",
        type: "long_text",
        label: "What should we do better?",
        help: "Only shown to people who would not recommend us.",
        required: true,
        placeholder: "Delivery, packaging, the product itself...",
        logic: { blockId: "fb_recommend", operator: "not_equals", value: "fb_r_yes" },
      },
      {
        id: "fb_liked",
        type: "multi_choice",
        label: "What did you like?",
        required: false,
        options: [
          { id: "fb_l_speed", label: "Fast delivery" },
          { id: "fb_l_pack", label: "Packaging" },
          { id: "fb_l_quality", label: "Product quality" },
          { id: "fb_l_support", label: "Customer support" },
          { id: "fb_l_price", label: "Price" },
        ],
      },
      { id: "fb_email", type: "email", label: "Your email, if we may follow up", required: false, placeholder: "name@example.com" },
    ],
  },
  answer() {
    const happy = weighted([["5", 9], ["4", 8], ["3", 4], ["2", 2], ["1", 1]] as const);
    const rec = Number(happy) >= 4 ? weighted([["fb_r_yes", 8], ["fb_r_maybe", 2]] as const) : weighted([["fb_r_maybe", 3], ["fb_r_no", 4]] as const);
    const a: Answers = { fb_rating: happy, fb_recommend: rec };
    if (rec !== "fb_r_yes") {
      a.fb_improve = nextComplaint();
    }
    const liked = ["fb_l_speed", "fb_l_pack", "fb_l_quality", "fb_l_support", "fb_l_price"].filter(() => chance(0.38));
    if (liked.length) a.fb_liked = liked;
    if (chance(0.45)) a.fb_email = person().email;
    return a;
  },
};

const meetup: Example = {
  slug: "demoproductmeetup",
  status: "published",
  responses: 27,
  views: 48,
  daysBack: 12,
  settings: {
    thankYouTitle: "You are on the list",
    thankYouMessage: "We will email the venue details and the schedule one week before the meetup.",
  },
  definition: {
    version: 1,
    title: "Product meetup registration",
    theme: { accent: "blue", cover: "tiles" },
    blocks: [
      { id: "mt_h1", type: "heading", text: "About you" },
      { id: "mt_name", type: "short_text", label: "Full name", required: true, placeholder: "As it should appear on your badge" },
      { id: "mt_email", type: "email", label: "Email", required: true },
      { id: "mt_company", type: "short_text", label: "Company", required: false },
      {
        id: "mt_role",
        type: "dropdown",
        label: "What best describes your role?",
        required: true,
        options: [
          { id: "mt_ro_founder", label: "Founder" },
          { id: "mt_ro_pm", label: "Product manager" },
          { id: "mt_ro_eng", label: "Engineer" },
          { id: "mt_ro_design", label: "Designer" },
          { id: "mt_ro_mkt", label: "Marketing" },
          { id: "mt_ro_other", label: "Other" },
        ],
      },
      { id: "mt_page", type: "page_break" },
      { id: "mt_h2", type: "heading", text: "The day" },
      {
        id: "mt_sessions",
        type: "multi_choice",
        label: "Which sessions will you join?",
        required: true,
        options: [
          { id: "mt_s_key", label: "Keynote: shipping weekly" },
          { id: "mt_s_ws", label: "Workshop: user interviews" },
          { id: "mt_s_panel", label: "Panel: pricing experiments" },
          { id: "mt_s_dinner", label: "Networking dinner" },
        ],
      },
      {
        id: "mt_diet",
        type: "single_choice",
        label: "Dietary needs",
        required: false,
        options: [
          { id: "mt_d_none", label: "None" },
          { id: "mt_d_veg", label: "Vegetarian" },
          { id: "mt_d_vegan", label: "Vegan" },
          { id: "mt_d_gf", label: "Gluten free" },
        ],
        logic: { blockId: "mt_sessions", operator: "equals", value: "mt_s_dinner" },
      },
      { id: "mt_notes", type: "long_text", label: "Anything we should know?", required: false },
    ],
  },
  answer() {
    const p = person();
    const sessions = ["mt_s_key", "mt_s_ws", "mt_s_panel", "mt_s_dinner"].filter((_, i) => chance(i === 0 ? 0.85 : 0.5));
    if (sessions.length === 0) sessions.push("mt_s_key");
    const a: Answers = {
      mt_name: p.name,
      mt_email: p.email,
      mt_role: weighted([["mt_ro_founder", 3], ["mt_ro_pm", 6], ["mt_ro_eng", 5], ["mt_ro_design", 4], ["mt_ro_mkt", 2], ["mt_ro_other", 1]] as const),
      mt_sessions: sessions,
    };
    if (chance(0.6)) a.mt_company = pick(["Northwind", "Brightly", "Kodo Labs", "Paperplane", "Atlas Health", "Fieldwork", "Lumen", "Freelance"]);
    if (sessions.includes("mt_s_dinner")) a.mt_diet = weighted([["mt_d_none", 6], ["mt_d_veg", 3], ["mt_d_vegan", 1], ["mt_d_gf", 1]] as const);
    if (chance(0.2)) a.mt_notes = pick(["I will arrive after lunch.", "Wheelchair access please.", "Happy to help with the workshop.", "Bringing a colleague, she will register separately."]);
    return a;
  },
};

const lunch: Example = {
  slug: "demoteamlunch",
  status: "closed",
  responses: 12,
  views: 14,
  daysBack: 30,
  settings: { thankYouTitle: "Thanks", thankYouMessage: "Results go out in the team channel on Friday." },
  definition: {
    version: 1,
    title: "Team lunch: where do we go?",
    theme: { accent: "olive", background: "tint", cover: "hills" },
    blocks: [
      {
        id: "tl_place",
        type: "single_choice",
        label: "Pick a place",
        required: true,
        options: [
          { id: "tl_p_ramen", label: "Ramen bar" },
          { id: "tl_p_tacos", label: "Taco place" },
          { id: "tl_p_salad", label: "Salad kitchen" },
        ],
      },
      { id: "tl_date", type: "date", label: "Best day for you", required: true },
    ],
  },
  answer() {
    const day = new Date();
    day.setDate(day.getDate() - 20 + Math.floor(rand() * 5));
    return {
      tl_place: weighted([["tl_p_ramen", 5], ["tl_p_tacos", 4], ["tl_p_salad", 2]] as const),
      tl_date: day.toISOString().slice(0, 10),
    };
  },
};

const application: Example = {
  slug: "demojobapplication",
  status: "draft",
  responses: 0,
  views: 0,
  daysBack: 0,
  settings: { thankYouTitle: "Application received", thankYouMessage: "We reply to every application within five working days." },
  definition: {
    version: 1,
    title: "Job application: Frontend Developer",
    theme: { cover: "sheets" },
    blocks: [
      { id: "ja_intro", type: "paragraph", text: "Tell us about yourself. It takes about five minutes." },
      { id: "ja_name", type: "short_text", label: "Full name", required: true },
      { id: "ja_email", type: "email", label: "Email", required: true },
      { id: "ja_link", type: "short_text", label: "Portfolio or GitHub link", required: false, placeholder: "https://" },
      { id: "ja_years", type: "number", label: "Years of experience", required: true },
      { id: "ja_page", type: "page_break" },
      { id: "ja_why", type: "long_text", label: "What would you build first in your first month?", required: true },
      { id: "ja_start", type: "date", label: "Earliest start date", required: false },
    ],
  },
};

export async function seedDemo(
  db: PostgresJsDatabase<typeof schema>,
  email: string,
  password: string,
): Promise<void> {
  rand = mulberry32(20261218);
  nextComplaint = bag(COMPLAINTS);
  const now = Date.now();

  // Demo user: create once, keep the id stable, refresh the password.
  let [demo] = await db.select().from(user).where(eq(user.email, email)).limit(1);
  const hash = await hashPassword(password);
  if (!demo) {
    const id = textId();
    [demo] = await db
      .insert(user)
      .values({ id, name: "Demo Creator", email: email, emailVerified: true })
      .returning();
    await db.insert(account).values({ id: textId(), accountId: id, providerId: "credential", userId: id, password: hash });
  } else {
    await db.update(account).set({ password: hash }).where(eq(account.userId, demo.id));
  }
  if (!demo) throw new Error("Could not create the demo user");

  await db.delete(forms).where(eq(forms.ownerId, demo.id));

  const examples = [application, lunch, meetup, feedback];
  for (const [order, example] of examples.entries()) {
    const published = example.status === "draft" ? null : example.definition;
    const updatedAt = new Date(now - (examples.length - order) * 3600_000);
    const [row] = await db
      .insert(forms)
      .values({
        ownerId: demo.id,
        slug: example.slug,
        title: example.definition.title,
        draft: example.definition,
        published,
        publishedAt: published ? new Date(now - example.daysBack * 86400_000) : null,
        isClosed: example.status === "closed",
        settings: example.settings,
        viewCount: example.views,
        createdAt: new Date(now - (example.daysBack + 1) * 86400_000),
        updatedAt,
      })
      .returning({ id: forms.id });

    const rows = [];
    for (let i = 0; i < example.responses && example.answer; i++) {
      // Every generated answer goes through the same validation as real submissions.
      const result = validateSubmission(example.definition, example.answer());
      if (!result.ok) throw new Error(`Seed answer rejected: ${JSON.stringify(result.errors)}`);
      const age = rand() * example.daysBack * 86400_000;
      if (!row) throw new Error("Could not create a demo form");
      rows.push({ formId: row.id, answers: result.answers, createdAt: new Date(now - age) });
    }
    if (rows.length) await db.insert(submissions).values(rows);
  }
}
