import Anthropic from "@anthropic-ai/sdk";
import type { LandingPageData } from "@/types/landing-page";

const MODEL = "claude-sonnet-4-6";

const landingPageTool: Anthropic.Tool = {
  name: "render_landing_page",
  description:
    "Render a complete, visually distinctive marketing landing page for the described startup.",
  input_schema: {
    type: "object",
    properties: {
      brandName: {
        type: "string",
        description: "The product or company name, inferred from the description.",
      },
      design: {
        type: "object",
        description:
          "A cohesive visual identity chosen specifically for this startup's subject matter, audience, and tone. Avoid defaulting to cream+serif+terracotta, black+neon-accent, or newspaper/broadsheet styles unless the description specifically calls for one of those.",
        properties: {
          headingFont: {
            type: "string",
            description:
              "A distinctive Google Fonts family name for headlines, chosen deliberately for this brief (not a generic default like Inter or Roboto).",
          },
          bodyFont: {
            type: "string",
            description:
              "A complementary Google Fonts family name for body text, legible at small sizes.",
          },
          background: { type: "string", description: "Hex color for the page background." },
          foreground: { type: "string", description: "Hex color for primary text." },
          primary: { type: "string", description: "Hex color for the main accent (buttons, links, highlights)." },
          secondary: { type: "string", description: "Hex color for a secondary accent." },
          muted: { type: "string", description: "Hex color for subtle text, borders, and backgrounds." },
          radius: {
            type: "string",
            enum: ["none", "sm", "md", "lg", "full"],
            description: "Corner rounding style consistent with the chosen aesthetic.",
          },
          layout: {
            type: "string",
            enum: ["centered", "split", "asymmetric-bold"],
            description:
              "Hero layout concept: 'centered' for a focused single-column statement, 'split' for a two-column hero with visual weight on one side, 'asymmetric-bold' for an oversized, unconventional composition.",
          },
        },
        required: [
          "headingFont",
          "bodyFont",
          "background",
          "foreground",
          "primary",
          "secondary",
          "muted",
          "radius",
          "layout",
        ],
      },
      hero: {
        type: "object",
        properties: {
          eyebrow: { type: "string", description: "A short label above the headline, e.g. a category or tagline. Can be empty string if it doesn't suit the design." },
          headline: { type: "string", description: "The main hero headline. Specific and characterful, not generic." },
          subheadline: { type: "string", description: "One to two sentences expanding on the headline." },
        },
        required: ["eyebrow", "headline", "subheadline"],
      },
      features: {
        type: "array",
        description: "Exactly three feature highlights.",
        minItems: 3,
        maxItems: 3,
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            description: { type: "string" },
          },
          required: ["title", "description"],
        },
      },
      cta: {
        type: "object",
        properties: {
          headline: { type: "string", description: "A closing call-to-action headline." },
          subtext: { type: "string", description: "One supporting sentence. Can be empty string." },
          buttonText: { type: "string", description: "Button label, active voice, e.g. 'Start building'." },
        },
        required: ["headline", "subtext", "buttonText"],
      },
    },
    required: ["brandName", "design", "hero", "features", "cta"],
  },
};

const SYSTEM_PROMPT = `You are the design lead at a small studio known for giving every client a landing page that could not be mistaken for anyone else's. You are given a short description of a startup or product, and you produce the content and visual design tokens for a single-page marketing site.

Ground every choice in the specific subject, audience, and tone of the description. Do not reuse the same palette, font pairing, or layout across different startups — react to what makes this one distinct.

Avoid the default AI-generated look: cream background with a serif display face and a terracotta accent; near-black background with a single neon or acid-green accent; broadsheet newspaper styling with hairline rules. Only use one of those directions if the description genuinely calls for it. Otherwise choose colors, fonts, and a layout concept that fit this specific product.

Write copy from the reader's side of the screen: specific and concrete rather than generic marketing language. The headline should say something a competitor's page couldn't say. Keep it tight — no filler.

Call the render_landing_page tool exactly once with your complete design.`;

function isValidLandingPageData(data: unknown): data is LandingPageData {
  if (typeof data !== "object" || data === null) return false;
  const d = data as Record<string, unknown>;

  if (typeof d.brandName !== "string") return false;

  const design = d.design as Record<string, unknown> | undefined;
  if (typeof design !== "object" || design === null) return false;
  const designStringFields = [
    "headingFont",
    "bodyFont",
    "background",
    "foreground",
    "primary",
    "secondary",
    "muted",
  ];
  for (const field of designStringFields) {
    if (typeof design[field] !== "string") return false;
  }
  if (!["none", "sm", "md", "lg", "full"].includes(design.radius as string)) return false;
  if (!["centered", "split", "asymmetric-bold"].includes(design.layout as string)) return false;

  const hero = d.hero as Record<string, unknown> | undefined;
  if (typeof hero !== "object" || hero === null) return false;
  if (typeof hero.headline !== "string" || typeof hero.subheadline !== "string") return false;

  if (!Array.isArray(d.features) || d.features.length !== 3) return false;
  for (const feature of d.features) {
    const f = feature as Record<string, unknown>;
    if (typeof f.title !== "string" || typeof f.description !== "string") return false;
  }

  const cta = d.cta as Record<string, unknown> | undefined;
  if (typeof cta !== "object" || cta === null) return false;
  if (typeof cta.headline !== "string" || typeof cta.buttonText !== "string") return false;

  return true;
}

export async function POST(request: Request) {
  let description: unknown;
  try {
    const body = await request.json();
    description = body.description;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (typeof description !== "string" || description.trim().length === 0) {
    return Response.json({ error: "A startup description is required." }, { status: 400 });
  }
  if (description.length > 4000) {
    return Response.json({ error: "Description is too long (max 4000 characters)." }, { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "Server is missing ANTHROPIC_API_KEY. Add it to .env.local and restart the dev server." },
      { status: 500 }
    );
  }

  const client = new Anthropic({ apiKey });

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      tools: [landingPageTool],
      tool_choice: { type: "tool", name: "render_landing_page" },
      messages: [{ role: "user", content: description }],
    });

    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
    );

    if (!toolUse || !isValidLandingPageData(toolUse.input)) {
      return Response.json(
        { error: "The model returned an unexpected response. Please try again." },
        { status: 502 }
      );
    }

    return Response.json({ landingPage: toolUse.input });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "Rate limited. Please try again shortly." }, { status: 429 });
    }
    if (error instanceof Anthropic.AuthenticationError) {
      return Response.json({ error: "Invalid Anthropic API key." }, { status: 401 });
    }
    if (error instanceof Anthropic.APIError) {
      return Response.json({ error: `Claude API error: ${error.message}` }, { status: 502 });
    }
    return Response.json({ error: "Something went wrong generating the page." }, { status: 500 });
  }
}
