import type { FormDefinition, FormSettings } from "./schema";

/** Ready forms to start from. Ids only have to be unique inside one form, so they are fixed. */
export type Template = {
  id: string;
  name: string;
  description: string;
  definition: FormDefinition;
  settings: FormSettings;
};

export const TEMPLATES: readonly Template[] = [
  {
    id: "contact",
    name: "Contact form",
    description: "Questions sorted by topic",
    settings: { thankYouTitle: "Message received", thankYouMessage: "We usually reply within one working day." },
    definition: {
      version: 1,
      title: "Get in touch",
      theme: { cover: "sheets" },
      blocks: [
        { id: "ct_intro", type: "paragraph", text: "Tell us what you need and we will come back to you by email." },
        { id: "ct_name", type: "short_text", label: "Your name", required: true },
        { id: "ct_email", type: "email", label: "Email", required: true, placeholder: "name@example.com" },
        {
          id: "ct_topic",
          type: "single_choice",
          label: "What is it about?",
          required: true,
          options: [
            { id: "ct_t_sales", label: "A question before buying" },
            { id: "ct_t_order", label: "An existing order" },
            { id: "ct_t_other", label: "Something else" },
          ],
        },
        {
          id: "ct_order",
          type: "short_text",
          label: "Order number",
          help: "You can find it in the confirmation email.",
          required: false,
          logic: { blockId: "ct_topic", operator: "equals", value: "ct_t_order" },
        },
        { id: "ct_message", type: "long_text", label: "Your message", required: true },
      ],
    },
  },
  {
    id: "feedback",
    name: "Customer feedback",
    description: "A rating and the reason for it",
    settings: { thankYouTitle: "Thank you, this helps a lot", thankYouMessage: "We read every answer." },
    definition: {
      version: 1,
      title: "How did we do?",
      theme: { accent: "clay", cover: "arcs" },
      blocks: [
        { id: "cf_rating", type: "rating", label: "How happy are you with us overall?", required: true },
        {
          id: "cf_recommend",
          type: "single_choice",
          label: "Would you recommend us to a friend?",
          required: true,
          options: [
            { id: "cf_r_yes", label: "Yes" },
            { id: "cf_r_maybe", label: "Not sure" },
            { id: "cf_r_no", label: "No" },
          ],
        },
        {
          id: "cf_better",
          type: "long_text",
          label: "What should we do better?",
          required: true,
          logic: { blockId: "cf_recommend", operator: "not_equals", value: "cf_r_yes" },
        },
        {
          id: "cf_liked",
          type: "long_text",
          label: "What did you like most?",
          required: false,
          logic: { blockId: "cf_recommend", operator: "equals", value: "cf_r_yes" },
        },
        { id: "cf_email", type: "email", label: "Your email, if we may follow up", required: false },
      ],
    },
  },
  {
    id: "webinar",
    name: "Webinar registration",
    description: "Sign-ups with a time slot",
    settings: {
      thankYouTitle: "You are registered",
      thankYouMessage: "We will send the link to your email one hour before the start.",
    },
    definition: {
      version: 1,
      title: "Save your seat",
      theme: { accent: "blue", cover: "tiles" },
      blocks: [
        {
          id: "wb_intro",
          type: "paragraph",
          text: "A free live session, 45 minutes plus questions. Pick the time that suits you.",
        },
        { id: "wb_name", type: "short_text", label: "Your name", required: true },
        { id: "wb_email", type: "email", label: "Email for the link", required: true },
        {
          id: "wb_slot",
          type: "single_choice",
          label: "Which session will you join?",
          required: true,
          options: [
            { id: "wb_s_morning", label: "Tuesday, 10:00" },
            { id: "wb_s_evening", label: "Tuesday, 18:00" },
            { id: "wb_s_record", label: "Send me the recording" },
          ],
        },
        { id: "wb_question", type: "long_text", label: "What would you like us to cover?", required: false },
      ],
    },
  },
  {
    id: "coaching",
    name: "Coaching application",
    description: "Goals and budget in two short steps",
    settings: {
      thankYouTitle: "Application received",
      thankYouMessage: "We read it personally and reply within three working days.",
    },
    definition: {
      version: 1,
      title: "Apply for coaching",
      theme: { accent: "plum", background: "tint", cover: "hills" },
      blocks: [
        { id: "co_h1", type: "heading", text: "About you" },
        { id: "co_name", type: "short_text", label: "Your name", required: true },
        { id: "co_email", type: "email", label: "Email", required: true },
        {
          id: "co_link",
          type: "short_text",
          label: "Your website or profile",
          required: false,
          placeholder: "https://",
        },
        { id: "co_page", type: "page_break" },
        { id: "co_h2", type: "heading", text: "Your goals" },
        {
          id: "co_goal",
          type: "long_text",
          label: "What do you want to change in the next three months?",
          required: true,
        },
        {
          id: "co_help",
          type: "multi_choice",
          label: "Where do you need help?",
          required: true,
          options: [
            { id: "co_h_offer", label: "Shaping my offer" },
            { id: "co_h_clients", label: "Finding clients" },
            { id: "co_h_time", label: "Organising my time" },
            { id: "co_h_team", label: "Building a team" },
          ],
        },
        {
          id: "co_budget",
          type: "dropdown",
          label: "Monthly budget",
          required: true,
          options: [
            { id: "co_b_low", label: "Up to $300" },
            { id: "co_b_mid", label: "$300 to $1,000" },
            { id: "co_b_high", label: "More than $1,000" },
          ],
        },
        { id: "co_start", type: "date", label: "When would you like to start?", required: false },
      ],
    },
  },
  {
    id: "order",
    name: "Order request",
    description: "Product, quantity, delivery",
    settings: {
      thankYouTitle: "Your request is in",
      thankYouMessage: "We will confirm the price and the delivery date by email.",
    },
    definition: {
      version: 1,
      title: "Request an order",
      theme: { accent: "ochre", cover: "plain" },
      blocks: [
        {
          id: "or_product",
          type: "dropdown",
          label: "Which product?",
          required: true,
          options: [
            { id: "or_p_small", label: "Small box" },
            { id: "or_p_medium", label: "Medium box" },
            { id: "or_p_large", label: "Large box" },
          ],
        },
        { id: "or_quantity", type: "number", label: "How many?", required: true, placeholder: "10" },
        {
          id: "or_delivery",
          type: "single_choice",
          label: "How should we send it?",
          required: true,
          options: [
            { id: "or_d_ship", label: "Deliver it" },
            { id: "or_d_pickup", label: "I will pick it up" },
          ],
        },
        {
          id: "or_address",
          type: "long_text",
          label: "Delivery address",
          required: true,
          logic: { blockId: "or_delivery", operator: "equals", value: "or_d_ship" },
        },
        { id: "or_date", type: "date", label: "Needed by", required: false },
        { id: "or_email", type: "email", label: "Email for the confirmation", required: true },
      ],
    },
  },
  {
    id: "application",
    name: "Job application",
    description: "Experience, links, first question",
    settings: {
      thankYouTitle: "Application received",
      thankYouMessage: "We reply to every application within five working days.",
    },
    definition: {
      version: 1,
      title: "Join the team",
      theme: { accent: "ink", background: "grey", cover: "sheets" },
      blocks: [
        { id: "jb_intro", type: "paragraph", text: "No cover letter needed. It takes about five minutes." },
        { id: "jb_name", type: "short_text", label: "Full name", required: true },
        { id: "jb_email", type: "email", label: "Email", required: true },
        {
          id: "jb_link",
          type: "short_text",
          label: "Portfolio, GitHub or LinkedIn",
          required: false,
          placeholder: "https://",
        },
        { id: "jb_page", type: "page_break" },
        { id: "jb_years", type: "number", label: "Years of experience", required: true },
        { id: "jb_proud", type: "long_text", label: "What piece of work are you proud of, and why?", required: true },
        { id: "jb_start", type: "date", label: "Earliest start date", required: false },
      ],
    },
  },
];

export function findTemplate(id: unknown): Template | null {
  return TEMPLATES.find((template) => template.id === id) ?? null;
}
