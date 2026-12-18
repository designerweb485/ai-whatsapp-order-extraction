import { normalizeConfidence } from "./order-rules";
import type { Confidence } from "./types";

export type ProviderName = "gemini" | "groq" | "openai";

export interface ProviderRun {
  name: ProviderName;
  run: (text: string) => Promise<Record<string, unknown>>;
}

const REQUEST_TIMEOUT_MS = 12_000;

const SYSTEM_PROMPT = `You extract wholesale and retail orders from WhatsApp messages written in English, Urdu or Roman Urdu.

Return only JSON that matches the required schema.
Rules:
- customerName: person or shop name. Empty string if not stated.
- phone: phone number as written. Empty string if not stated.
- address: delivery address or city. Empty string if not stated.
- items: every product in the order. Keep product details like pack size, weight or sheet count inside name. quantity is numeric and 0 if missing. unitPrice is the price per unit in PKR and numeric and 0 if missing. lineTotal is quantity * unitPrice and 0 if either is missing.
- grandTotal: sum of all lineTotal values.
- notes: delivery timing, instructions or other remarks. Do not repeat item lines.
- confidence: HIGH when customer, address, items, quantity and price are clear. MEDIUM when minor details like phone or address are missing. LOW when any price or quantity is missing or the message is unclear.
- warnings: short plain sentences for each missing price, missing quantity, missing address, missing customer name or unclear part. Empty array when nothing is missing.
- Never invent prices, quantities or customer details. If you are unsure, use 0 or an empty string and add a warning.
- Output one JSON object only. No markdown and no extra text.`;

const GEMINI_SCHEMA = {
  type: "OBJECT",
  properties: {
    customerName: { type: "STRING", description: "Customer or shop name, empty string if missing" },
    phone: { type: "STRING", description: "Phone number, empty string if missing" },
    address: { type: "STRING", description: "Delivery address or city, empty string if missing" },
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          quantity: { type: "NUMBER", description: "Quantity, 0 if missing" },
          unitPrice: { type: "NUMBER", description: "Unit price in PKR, 0 if missing" },
          lineTotal: { type: "NUMBER", description: "quantity * unitPrice, 0 if missing" },
        },
        required: ["name", "quantity", "unitPrice", "lineTotal"],
      },
    },
    grandTotal: { type: "NUMBER", description: "Sum of all lineTotal values" },
    notes: { type: "STRING" },
    confidence: { type: "STRING", enum: ["HIGH", "MEDIUM", "LOW"] },
    warnings: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: [
    "customerName",
    "phone",
    "address",
    "items",
    "grandTotal",
    "notes",
    "confidence",
    "warnings",
  ],
};

const STRICT_ORDER_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "customerName",
    "phone",
    "address",
    "items",
    "grandTotal",
    "notes",
    "confidence",
    "warnings",
  ],
  properties: {
    customerName: { type: "string" },
    phone: { type: "string" },
    address: { type: "string" },
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "quantity", "unitPrice", "lineTotal"],
        properties: {
          name: { type: "string" },
          quantity: { type: "number" },
          unitPrice: { type: "number" },
          lineTotal: { type: "number" },
        },
      },
    },
    grandTotal: { type: "number" },
    notes: { type: "string" },
    confidence: { type: "string", enum: ["HIGH", "MEDIUM", "LOW"] },
    warnings: { type: "array", items: { type: "string" } },
  },
};

function userPrompt(text: string): string {
  return `Extract the order from this WhatsApp message:\n"""\n${text}\n"""`;
}

function getPath(value: unknown, ...keys: Array<string | number>): unknown {
  let current: unknown = value;
  for (const key of keys) {
    if (current === null || typeof current !== "object") return undefined;
    current = (current as Record<string | number, unknown>)[key];
  }
  return current;
}

async function postJson(
  url: string,
  headers: Record<string, string>,
  body: unknown,
): Promise<unknown> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`HTTP ${response.status}${detail ? `: ${detail.slice(0, 200)}` : ""}`);
  }

  return response.json();
}

function parseModelJson(raw: string): Record<string, unknown> {
  let cleaned = raw.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) cleaned = cleaned.slice(start, end + 1);
  const parsed: unknown = JSON.parse(cleaned);
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Model output is not a JSON object");
  }
  return parsed as Record<string, unknown>;
}

const GEMINI_FALLBACK_MODELS = ["gemini-flash-lite-latest", "gemini-3.1-flash-lite"];

async function callGeminiModel(
  model: string,
  key: string,
  text: string,
): Promise<Record<string, unknown>> {
  const data = await postJson(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    { "x-goog-api-key": key },
    {
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: userPrompt(text) }] }],
      generationConfig: {
        temperature: 0,
        responseMimeType: "application/json",
        responseSchema: GEMINI_SCHEMA,
      },
    },
  );

  const parts = getPath(data, "candidates", 0, "content", "parts");
  let raw = "";
  if (Array.isArray(parts)) {
    for (const part of parts) {
      const textPart = getPath(part, "text");
      const isThought = getPath(part, "thought") === true;
      if (!isThought && typeof textPart === "string") raw += textPart;
    }
  }
  if (!raw.trim()) throw new Error("Gemini returned an empty response");
  return parseModelJson(raw);
}

async function callGemini(text: string): Promise<Record<string, unknown>> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  const configured = process.env.GEMINI_MODEL?.trim();
  // If the first Gemini model is busy (503) or times out, try the next one before giving up.
  const models = Array.from(
    new Set([configured || GEMINI_FALLBACK_MODELS[0], ...GEMINI_FALLBACK_MODELS]),
  );
  let lastError: unknown = new Error("Gemini failed");
  for (const model of models) {
    try {
      return await callGeminiModel(model, key, text);
    } catch (error) {
      lastError = error;
      const message = error instanceof Error ? error.message : "Unknown error";
      console.warn(`[extract-order] gemini model ${model} failed: ${message.slice(0, 160)}`);
    }
  }
  throw lastError;
}

async function callOpenAiCompatible(
  label: string,
  url: string,
  key: string,
  model: string,
  text: string,
): Promise<Record<string, unknown>> {
  const baseBody = {
    model,
    temperature: 0,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt(text) },
    ],
  };
  const headers = { Authorization: `Bearer ${key}` };

  let data: unknown;
  try {
    data = await postJson(url, headers, {
      ...baseBody,
      response_format: {
        type: "json_schema",
        json_schema: { name: "whatsapp_order", strict: true, schema: STRICT_ORDER_SCHEMA },
      },
    });
  } catch (error) {
    // Some models support only JSON object mode. Retry once on a 400 response.
    const message = error instanceof Error ? error.message : "";
    if (!message.includes("HTTP 400")) throw error;
    data = await postJson(url, headers, {
      ...baseBody,
      response_format: { type: "json_object" },
    });
  }

  const content = getPath(data, "choices", 0, "message", "content");
  if (typeof content !== "string" || !content.trim()) {
    throw new Error(`${label} returned an empty response`);
  }
  return parseModelJson(content);
}

async function callGroq(text: string): Promise<Record<string, unknown>> {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) throw new Error("GROQ_API_KEY is not set");
  const model = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";
  return callOpenAiCompatible("Groq", "https://api.groq.com/openai/v1/chat/completions", key, model, text);
}

async function callOpenAi(text: string): Promise<Record<string, unknown>> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) throw new Error("OPENAI_API_KEY is not set");
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  return callOpenAiCompatible("OpenAI", "https://api.openai.com/v1/chat/completions", key, model, text);
}

/** Providers in priority order: Gemini, then Groq, then OpenAI. Only configured keys are used. */
export function getConfiguredProviders(): ProviderRun[] {
  const providers: ProviderRun[] = [];
  if (process.env.GEMINI_API_KEY?.trim()) providers.push({ name: "gemini", run: callGemini });
  if (process.env.GROQ_API_KEY?.trim()) providers.push({ name: "groq", run: callGroq });
  if (process.env.OPENAI_API_KEY?.trim()) providers.push({ name: "openai", run: callOpenAi });
  return providers;
}

export function extractConfidence(payload: Record<string, unknown>): Confidence {
  return normalizeConfidence(payload.confidence);
}

export function extractWarnings(payload: Record<string, unknown>): string[] {
  if (!Array.isArray(payload.warnings)) return [];
  return payload.warnings.filter((entry): entry is string => typeof entry === "string");
}
