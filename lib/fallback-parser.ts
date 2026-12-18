import type { Confidence, ExtractedOrder, OrderItem } from "./types";
import { finalizeOrder } from "./order-rules";

export interface FallbackResult {
  order: ExtractedOrder;
  baseConfidence: Confidence;
}

const CITIES = [
  "Karachi",
  "Lahore",
  "Islamabad",
  "Rawalpindi",
  "Faisalabad",
  "Multan",
  "Peshawar",
  "Quetta",
  "Sialkot",
  "Gujranwala",
  "Hyderabad",
  "Bahawalpur",
  "Sargodha",
  "Sukkur",
  "Abbottabad",
  "Gujrat",
  "Jhelum",
  "Mardan",
  "Kasur",
];

const UNIT_WORDS =
  "boxes?|box|pcs\\.?|pieces?|units?|cartons?|packs?|packets?|bags?|dozen|kgs?|liters?|litres?|bottles?|btls?|sets?|pairs?";

const GREETING_RE =
  /^(?:assalam[\s-]*(?:o|u|wa)?[\s-]*alaikum|as-?salamu\s+alaikum|salam|salaam|hello|hi|hey|aoa)\b[\s,!.:-]*/i;

const PHONE_RE = /(?:\+92|0092)[\s-]?\d{2,3}[\s-]?\d{7}|\b03\d{2}[\s-]?\d{7}\b/;

const ADDRESS_RE =
  /^(?:delivery|deliver(?:\s+to)?|ship(?:ping)?(?:\s+address|\s+to)?|address|pata|bhej(?:o|do|dein)?)\s*[:\-]?\s*(.+)$/i;

const FROM_RE = /^([A-Za-z][A-Za-z .'&-]{1,40}?)\s+from\s+([A-Za-z][A-Za-z .'&-]{1,30})$/i;

const ORDER_HEADER_RE = /^([A-Za-z0-9][A-Za-z0-9 .'&-]{1,40}?)\s+(?:ka\s+)?orders?$/i;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findCity(value: string): string {
  for (const city of CITIES) {
    if (new RegExp(`\\b${escapeRegExp(city)}\\b`, "i").test(value)) return city;
  }
  return "";
}

function titleCaseName(value: string): string {
  const trimmed = value.replace(/\s+/g, " ").trim();
  if (!trimmed) return "";
  const isUniformCase = trimmed === trimmed.toLowerCase() || trimmed === trimmed.toUpperCase();
  if (!isUniformCase) return trimmed;
  return trimmed
    .toLowerCase()
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

/** Removes thousand separators and protects decimals so clause splitting is safe. */
function normalizeText(input: string): string {
  let text = input.replace(/\r/g, "\n");
  text = text.replace(/(\d),(\d{3})\b/g, "$1$2");
  text = text.replace(/(\d),(\d{3})\b/g, "$1$2");
  text = text.replace(/(\d)\.(\d)/g, "$1_$2");
  text = text.replace(/\brs\.?\s*/gi, "Rs ");
  text = text.replace(/[ \t]+/g, " ");
  return text;
}

function toNumber(token: string): number {
  const parsed = Number(token.replace(/_/g, ".").replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

interface ParsedItem {
  name: string;
  quantity: number;
  unitPrice: number;
}

function parseItemClause(clause: string): ParsedItem | null {
  const text = clause.trim();
  if (!text) return null;

  let quantity = 0;
  let unitPrice = 0;
  let rest = text;

  // "20 boxes Facial Tissue ..." -> quantity 20, rest "Facial Tissue ..."
  const qtyMatch = text.match(
    new RegExp(`^(\\d+(?:[._]\\d+)?)\\s*(?:(?:${UNIT_WORDS})\\s+)?(.+)$`, "i"),
  );
  if (qtyMatch) {
    quantity = toNumber(qtyMatch[1]);
    rest = qtyMatch[2];
  }

  // "Rs 250 each" or "250 each" or "250/-"
  const priceMatch =
    rest.match(/(?:Rs|pkr|rupees?)\s*(\d+(?:[._]\d+)?)/i) ??
    rest.match(/(\d+(?:[._]\d+)?)\s*(?:Rs\b|pkr\b|each\b|per\s+\w+|\/-)/i);
  if (priceMatch) {
    unitPrice = toNumber(priceMatch[1]);
    rest = rest.replace(priceMatch[0], " ");
  }

  const name = rest
    .replace(/\b(?:each|per\s+\w+)\b/gi, " ")
    .replace(/\b(?:rs|pkr|rupees?)\b\.?/gi, " ")
    .replace(/[/\\-]+$/g, " ")
    .replace(/\s+/g, " ")
    .replace(/_/g, ".")
    .trim();

  if (!/[\p{L}]/u.test(name)) return null;
  if (quantity <= 0 && unitPrice <= 0) return null;

  return { name, quantity, unitPrice };
}

/**
 * Rule-based fallback parser. Used when no AI key is configured or every AI provider fails.
 * It handles common English and Roman Urdu order patterns, and never invents prices or quantities.
 */
export function parseOrderFallback(input: string): FallbackResult | null {
  const normalized = normalizeText(input);
  const phone = (normalized.match(PHONE_RE)?.[0] ?? "").replace(/[\s-]/g, "");

  const clauses = normalized
    .split(/[.,;:\n]+|\s+and\s+/i)
    .map((clause) => clause.replace(/_/g, ".").replace(/\s+/g, " ").trim())
    .filter(Boolean);

  let customerName = "";
  let address = "";
  let greetingSeen = false;
  let seenItem = false;
  const items: OrderItem[] = [];
  const notes: string[] = [];

  for (const rawClause of clauses) {
    let clause = rawClause;

    // Remove phone and labels like "phone:" from the clause.
    if (phone) clause = clause.replace(PHONE_RE, " ");
    clause = clause
      .replace(/\b(?:phone|whatsapp|contact|mobile|cell|number|no\.?)\s*[:\-]?\s*(?=\s*$)/gi, " ")
      .replace(/\s+/g, " ")
      .replace(/^[:\-\s]+|[:\-\s]+$/g, "")
      .trim();

    const withoutGreeting = clause.replace(GREETING_RE, "").trim();
    if (!withoutGreeting) {
      greetingSeen = true;
      continue;
    }
    clause = withoutGreeting;

    // Item lines first, so numbers stay with products.
    const parsedItem = parseItemClause(clause);
    if (parsedItem) {
      seenItem = true;
      items.push({
        name: parsedItem.name,
        quantity: parsedItem.quantity,
        unitPrice: parsedItem.unitPrice,
        lineTotal: 0,
      });
      continue;
    }

    // Address line: "Delivery Gulberg Lahore", "Address Clifton Karachi".
    const addressMatch = clause.match(ADDRESS_RE);
    if (addressMatch && addressMatch[1].trim()) {
      address = addressMatch[1].replace(/\s+/g, " ").trim();
      continue;
    }

    // Name line: "Ahmed from Lahore".
    const fromMatch = clause.match(FROM_RE);
    if (fromMatch && !customerName) {
      customerName = titleCaseName(fromMatch[1]);
      const city = fromMatch[2].trim();
      if (city) {
        if (!address) address = city;
      }
      continue;
    }

    // Shop line: "Demo Mart Lahore order".
    const orderMatch = clause.match(ORDER_HEADER_RE);
    if (orderMatch && !customerName) {
      let name = orderMatch[1].trim();
      const city = findCity(name);
      if (city) {
        name = name.replace(new RegExp(`\\b${escapeRegExp(city)}\\b`, "i"), " ").trim();
        if (!address) address = city;
      }
      customerName = titleCaseName(name);
      continue;
    }

    // Plain name line before any item, for example "Ali Traders".
    if (!customerName && !seenItem && !/\d/.test(clause) && clause.length >= 2 && clause.length <= 48) {
      const city = findCity(clause);
      let name = clause.replace(/\b(?:orders?|ka)\b/gi, " ").replace(/\s+/g, " ").trim();
      if (city) {
        name = name.replace(new RegExp(`\\b${escapeRegExp(city)}\\b`, "i"), " ").replace(/\s+/g, " ").trim();
        if (!address) address = city;
      }
      if (name) {
        customerName = titleCaseName(name);
        continue;
      }
    }

    notes.push(clause);
  }

  if (items.length === 0) return null;

  // Noise like a standalone greeting word should not become a note.
  const cleanedNotes = notes
    .filter((note) => !GREETING_RE.test(note) && !(greetingSeen && note.length < 2))
    .join(" · ");

  const baseConfidence: Confidence = customerName && address ? "HIGH" : "MEDIUM";
  const order = finalizeOrder(
    {
      customerName,
      phone,
      address,
      items,
      notes: cleanedNotes,
    },
    baseConfidence,
  );

  return { order, baseConfidence };
}
