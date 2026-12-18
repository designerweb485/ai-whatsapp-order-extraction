import { NextResponse } from "next/server";
import {
  extractConfidence,
  extractWarnings,
  getConfiguredProviders,
} from "@/lib/ai-providers";
import { parseOrderFallback } from "@/lib/fallback-parser";
import { finalizeOrder, type OrderInput } from "@/lib/order-rules";
import { MAX_ORDER_TEXT_LENGTH } from "@/lib/samples";
import type { ExtractionResponse } from "@/lib/types";

export const runtime = "nodejs";

const MIN_TEXT_LENGTH = 8;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request. Send JSON with an order text." }, { status: 400 });
  }

  const rawText =
    body !== null && typeof body === "object" && "text" in body
      ? (body as { text?: unknown }).text
      : undefined;

  if (typeof rawText !== "string") {
    return NextResponse.json({ error: "Order text is required." }, { status: 400 });
  }

  const text = rawText.trim();

  if (text.length < MIN_TEXT_LENGTH) {
    return NextResponse.json(
      { error: "Order text is too short. Paste a WhatsApp order or choose a sample order." },
      { status: 400 },
    );
  }

  if (text.length > MAX_ORDER_TEXT_LENGTH) {
    return NextResponse.json(
      { error: `Order text is too long. Maximum ${MAX_ORDER_TEXT_LENGTH} characters allowed.` },
      { status: 400 },
    );
  }

  // 1. Real AI providers in priority order. Keys stay on the server only.
  for (const provider of getConfiguredProviders()) {
    try {
      const payload = await provider.run(text);
      const order = finalizeOrder(
        payload as unknown as OrderInput,
        extractConfidence(payload),
        extractWarnings(payload),
      );
      if (order.items.length === 0) {
        throw new Error("AI returned no order items");
      }
      console.info(`[extract-order] AI extraction succeeded with ${provider.name}`);
      const response: ExtractionResponse = {
        order,
        source: "ai",
        provider: provider.name,
        aiConfidence: extractConfidence(payload),
      };
      return NextResponse.json(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      console.warn(`[extract-order] ${provider.name} failed: ${message.slice(0, 240)}`);
    }
  }

  // 2. Rule-based fallback so the demo always works when a key is missing or AI fails.
  const fallback = parseOrderFallback(text);
  if (fallback) {
    // Internal log only. The UI shows a simple trust badge, not technical source details.
    console.info("[extract-order] AI unavailable, used internal fallback extraction");
    const response: ExtractionResponse = {
      order: fallback.order,
      source: "fallback",
      provider: "rules",
      aiConfidence: fallback.baseConfidence,
    };
    return NextResponse.json(response);
  }

  return NextResponse.json(
    { error: "Could not read this order. Try a sample order or add clear item names and prices." },
    { status: 422 },
  );
}
