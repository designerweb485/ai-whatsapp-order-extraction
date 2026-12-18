export type Confidence = "HIGH" | "MEDIUM" | "LOW";

export type ExtractionSource = "ai" | "fallback";

export type OrderStatus = "Draft" | "Approved" | "Rejected";

export interface OrderItem {
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface ExtractedOrder {
  customerName: string;
  phone: string;
  address: string;
  items: OrderItem[];
  grandTotal: number;
  notes: string;
  confidence: Confidence;
  warnings: string[];
}

export interface ExtractionResponse {
  order: ExtractedOrder;
  source: ExtractionSource;
  provider: string;
  aiConfidence: Confidence;
}

export interface SavedOrder {
  id: string;
  order: ExtractedOrder;
  status: "Approved" | "Rejected";
  source: ExtractionSource;
  provider: string;
  sourceText: string;
  createdAt: string;
}
