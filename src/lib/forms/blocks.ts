import { customAlphabet } from "nanoid";
import { isQuestion, isTextLike, type Block, type BlockType, type ChoiceOption, type FormDefinition } from "./schema";

const alphabet = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** Short random id for blocks and options. */
export const newId = customAlphabet(alphabet, 10);
/** Public form slug: lowercase so it reads well in a URL. */
export const newSlug = customAlphabet("0123456789abcdefghijkmnopqrstuvwxyz", 10);

export type BlockGroup = "question" | "choice" | "layout";

export type BlockMeta = {
  type: BlockType;
  name: string;
  hint: string;
  group: BlockGroup;
  /** Extra words the slash menu matches on. */
  keywords: string[];
};

export const BLOCK_META: Record<BlockType, BlockMeta> = {
  short_text: {
    type: "short_text",
    name: "Short answer",
    hint: "One line of text",
    group: "question",
    keywords: ["text", "input", "name", "line"],
  },
  long_text: {
    type: "long_text",
    name: "Long answer",
    hint: "Several lines of text",
    group: "question",
    keywords: ["textarea", "paragraph", "comment", "feedback"],
  },
  email: {
    type: "email",
    name: "Email",
    hint: "Checks the address format",
    group: "question",
    keywords: ["mail", "contact"],
  },
  number: {
    type: "number",
    name: "Number",
    hint: "Digits only",
    group: "question",
    keywords: ["digit", "amount", "age", "quantity"],
  },
  date: {
    type: "date",
    name: "Date",
    hint: "Pick a day",
    group: "question",
    keywords: ["day", "calendar", "birthday"],
  },
  rating: {
    type: "rating",
    name: "Rating",
    hint: "1 to 5 stars",
    group: "question",
    keywords: ["stars", "score", "nps", "scale"],
  },
  single_choice: {
    type: "single_choice",
    name: "Single choice",
    hint: "Pick one option",
    group: "choice",
    keywords: ["radio", "multiple choice", "one", "yes no"],
  },
  multi_choice: {
    type: "multi_choice",
    name: "Checkboxes",
    hint: "Pick several options",
    group: "choice",
    keywords: ["checkbox", "multiple", "many", "select"],
  },
  dropdown: {
    type: "dropdown",
    name: "Dropdown",
    hint: "Long list of options",
    group: "choice",
    keywords: ["select", "list", "menu"],
  },
  heading: {
    type: "heading",
    name: "Heading",
    hint: "Section title",
    group: "layout",
    keywords: ["title", "h2", "section"],
  },
  paragraph: {
    type: "paragraph",
    name: "Text",
    hint: "Explanation or instructions",
    group: "layout",
    keywords: ["paragraph", "description", "note", "info"],
  },
  page_break: {
    type: "page_break",
    name: "New page",
    hint: "Splits the form into steps",
    group: "layout",
    keywords: ["page break", "step", "break", "next"],
  },
};

export const BLOCK_ORDER: BlockType[] = [
  "short_text",
  "long_text",
  "email",
  "number",
  "date",
  "rating",
  "single_choice",
  "multi_choice",
  "dropdown",
  "heading",
  "paragraph",
  "page_break",
];


/** Block types matching a query, best matches first. Hints are not searched: too noisy. */
export function filterBlockTypes(query: string): BlockType[] {
  const q = query.trim().toLowerCase();
  if (!q) return BLOCK_ORDER;
  const score = (type: BlockType): number | null => {
    const meta = BLOCK_META[type];
    const name = meta.name.toLowerCase();
    const keywords = meta.keywords.map((k) => k.toLowerCase());
    if (name.startsWith(q)) return 0;
    if (name.split(" ").some((word) => word.startsWith(q))) return 1;
    if (keywords.some((k) => k.startsWith(q))) return 2;
    if (name.includes(q)) return 3;
    if (keywords.some((k) => k.includes(q))) return 4;
    return null;
  };
  return BLOCK_ORDER.map((type, order) => ({ type, order, score: score(type) }))
    .filter((item): item is { type: BlockType; order: number; score: number } => item.score !== null)
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .map((item) => item.type);
}

export const GROUP_LABEL: Record<BlockGroup, string> = {
  question: "Questions",
  choice: "Choices",
  layout: "Layout",
};

/** Two empty options; the editor shows "Option 1", "Option 2" as placeholders. */
function defaultOptions(): ChoiceOption[] {
  return [
    { id: newId(), label: "" },
    { id: newId(), label: "" },
  ];
}

/** A fresh block of the given type with sensible defaults. */
export function createBlock(type: BlockType): Block {
  const id = newId();
  switch (type) {
    case "short_text":
    case "long_text":
    case "email":
    case "number":
      return { id, type, label: "", required: false };
    case "single_choice":
    case "multi_choice":
    case "dropdown":
      return { id, type, label: "", required: false, options: defaultOptions() };
    case "date":
    case "rating":
      return { id, type, label: "", required: false };
    case "heading":
    case "paragraph":
      return { id, type, text: "" };
    case "page_break":
      return { id, type };
  }
}

/** Copy of a block with new ids (block and options). Logic is kept. */
export function cloneBlock(block: Block): Block {
  const copy = structuredClone(block);
  copy.id = newId();
  if ("options" in copy) {
    copy.options = copy.options.map((option) => ({ ...option, id: newId() }));
  }
  return copy;
}

/**
 * Change a question to another type and keep what still makes sense:
 * label, help, required, logic; options when both are choice types.
 */
export function convertBlock(block: Block, type: BlockType): Block {
  if (block.type === type) return block;
  const next = createBlock(type);
  next.id = block.id;
  if ("label" in block && "label" in next) {
    next.label = block.label;
    next.required = block.required;
    if (block.help) next.help = block.help;
    if (block.logic) next.logic = block.logic;
  }
  if ("options" in block && "options" in next) {
    next.options = block.options;
  }
  if ("placeholder" in block && block.placeholder && isTextLike(next)) {
    next.placeholder = block.placeholder;
  }
  if ("text" in block && "text" in next) {
    next.text = block.text;
  }
  return next;
}

export function emptyDefinition(title = ""): FormDefinition {
  return { version: 1, title, blocks: [] };
}

/** Label shown for a question with no text yet. */
export function displayLabel(label: string, fallback = "Untitled question"): string {
  const trimmed = label.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

/** The text a creator put before the first question, shortened for link previews. */
export function formIntro(definition: FormDefinition, max = 160): string {
  const firstQuestion = definition.blocks.findIndex(isQuestion);
  const lead = firstQuestion < 0 ? definition.blocks : definition.blocks.slice(0, firstQuestion);
  const text = lead
    .flatMap((block) => (block.type === "paragraph" ? [block.text] : []))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 3);
  const space = cut.lastIndexOf(" ");
  return `${space > 0 ? cut.slice(0, space) : cut}...`;
}
