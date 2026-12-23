/**
 * Stands in for the AI model in end-to-end tests: same protocol, fixed answers.
 * A description with "nonsense" is judged unusable, one with "broken" fails.
 */
import { createServer } from "node:http";

const question = (over: object) => ({
  type: "short_text",
  label: "",
  help: "",
  required: false,
  options: [],
  showIfQuestion: "",
  showIfAnswer: "",
  ...over,
});

const workshop = {
  usable: true,
  title: "Marketing workshop",
  intro: "Two days, limited seats.",
  accent: "plum",
  cover: "arcs",
  thankYouTitle: "Your seat is saved",
  thankYouMessage: "We will send the schedule by email.",
  steps: [
    {
      heading: "About you",
      questions: [
        question({ label: "Your name", required: true }),
        question({ type: "email", label: "Email", required: true }),
      ],
    },
    {
      heading: "The workshop",
      questions: [
        question({ type: "single_choice", label: "Will you stay for dinner?", options: ["Yes", "No"], required: true }),
        question({ label: "Dietary needs", showIfQuestion: "Will you stay for dinner?", showIfAnswer: "Yes" }),
      ],
    },
  ],
};

createServer((request, response) => {
  if (request.method !== "POST") return response.end("ok");
  let body = "";
  request.on("data", (chunk) => (body += chunk));
  request.on("end", () => {
    const { messages, model } = JSON.parse(body);
    const description = JSON.stringify(messages);
    response.setHeader("content-type", "application/json");
    if (description.includes("broken")) {
      response.statusCode = 400;
      return response.end(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "stub" } }));
    }
    const answer = description.includes("nonsense") ? { ...workshop, usable: false, steps: [] } : workshop;
    response.end(
      JSON.stringify({
        id: "msg_stub",
        type: "message",
        role: "assistant",
        model,
        content: [{ type: "text", text: JSON.stringify(answer) }],
        stop_reason: "end_turn",
        stop_sequence: null,
        usage: { input_tokens: 1, output_tokens: 1 },
      }),
    );
  });
}).listen(3199);
