"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CALL_URL } from "@/lib/links";
import { formatRs, getBlockingError, recalculateForEdit } from "@/lib/order-rules";
import { MAX_ORDER_TEXT_LENGTH, SAMPLE_ORDERS, type SampleOrder } from "@/lib/samples";
import type {
  Confidence,
  ExtractedOrder,
  ExtractionResponse,
  ExtractionSource,
  OrderItem,
  OrderStatus,
  SavedOrder,
} from "@/lib/types";

const STORAGE_KEY = "wa-order-demo:saved-orders:v1";
const MIN_LOADING_MS = 900;

interface ExtractionState {
  order: ExtractedOrder;
  source: ExtractionSource;
  provider: string;
  baseConfidence: Confidence;
}

interface ToastState {
  kind: "success" | "error" | "info";
  message: string;
}

const INPUT_BASE =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-600";
const NUMBER_INPUT = `${INPUT_BASE} text-right tabular-nums`;
const LABEL_BASE = "block text-xs font-medium text-slate-600 sm:text-sm";

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseNumberInput(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

function createOrderId(date: Date): string {
  const stamp = date.toISOString().slice(2, 10).replace(/-/g, "");
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ORD-${stamp}-${suffix}`;
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isSavedOrder(value: unknown): value is SavedOrder {
  if (value === null || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  const order = record.order;
  if (order === null || typeof order !== "object") return false;
  const orderRecord = order as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    (record.status === "Approved" || record.status === "Rejected") &&
    typeof record.createdAt === "string" &&
    typeof orderRecord.customerName === "string" &&
    typeof orderRecord.grandTotal === "number" &&
    Array.isArray(orderRecord.items) &&
    Array.isArray(orderRecord.warnings)
  );
}

export default function DemoApp() {
  const [text, setText] = useState(SAMPLE_ORDERS[0].text);
  const [sampleId, setSampleId] = useState<string | null>(SAMPLE_ORDERS[0].id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extraction, setExtraction] = useState<ExtractionState | null>(null);
  const [status, setStatus] = useState<OrderStatus>("Draft");
  const [activeSavedId, setActiveSavedId] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedOrder[]>([]);
  // Blocks a second Approve/Reject click before React re-renders the status.
  const decisionLockRef = useRef(false);
  const [storageReady, setStorageReady] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const order = extraction?.order ?? null;
  const editable = extraction !== null && status === "Draft" && !loading;

  // Load saved demo orders from localStorage after mount (keeps hydration stable).
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            const valid = parsed.filter(isSavedOrder);
            if (active) setSaved(valid);
          }
        }
      } catch {
        // Ignore unreadable storage and start with an empty list.
      }
      if (active) setStorageReady(true);
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  // Persist saved demo orders to localStorage.
  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // Storage can be full or blocked. The demo still works for this session.
    }
  }, [saved, storageReady]);

  // Auto hide the toast.
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const auditSteps = useMemo(() => {
    const received = text.trim().length > 0 || extraction !== null;
    const extracted = extraction !== null;
    const approved = status === "Approved";
    const rejected = status === "Rejected";
    return [
      { label: "Received", done: received, rejected: false },
      { label: "Extracted", done: extracted, rejected: false },
      { label: rejected ? "Rejected" : "Approved", done: approved || rejected, rejected },
      { label: "Recorded", done: approved, rejected: false },
    ];
  }, [text, extraction, status]);

  const approvedCount = useMemo(
    () => saved.filter((entry) => entry.status === "Approved").length,
    [saved],
  );
  const rejectedCount = saved.length - approvedCount;

  const resetOrderState = () => {
    decisionLockRef.current = false;
    setExtraction(null);
    setStatus("Draft");
    setActiveSavedId(null);
    setError(null);
  };

  const handleSample = (sample: SampleOrder) => {
    if (loading) return;
    setSampleId(sample.id);
    setText(sample.text);
    resetOrderState();
  };

  const handleTextChange = (value: string) => {
    setText(value);
    setSampleId(null);
    if (extraction || error || status !== "Draft") resetOrderState();
  };

  const handleExtract = async () => {
    if (loading) return;
    const trimmed = text.trim();
    if (trimmed.length < 8) {
      setError("Could not read this order. Choose a sample order or paste your own order.");
      return;
    }

    setLoading(true);
    setError(null);
    setActiveSavedId(null);
    setStatus("Draft");
    decisionLockRef.current = false;
    const startedAt = Date.now();

    try {
      const response = await fetch("/api/extract-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      const data: unknown = await response.json().catch(() => null);
      const payload = (data ?? {}) as Partial<ExtractionResponse> & { error?: unknown };

      if (!response.ok || !payload.order) {
        const message =
          typeof payload.error === "string" && payload.error
            ? payload.error
            : "Could not read this order. Try a sample order.";
        throw new Error(message);
      }

      // Keep the loading state visible long enough to read it.
      const remaining = MIN_LOADING_MS - (Date.now() - startedAt);
      if (remaining > 0) await wait(remaining);

      const baseConfidence: Confidence = payload.aiConfidence ?? payload.order.confidence;
      setExtraction({
        order: recalculateForEdit(payload.order, baseConfidence),
        source: payload.source === "ai" ? "ai" : "fallback",
        provider: typeof payload.provider === "string" ? payload.provider : "rules",
        baseConfidence,
      });
      setStatus("Draft");
      setToast({ kind: "info", message: "Order extracted. Review and confirm before saving." });
    } catch (caught) {
      setError(
        caught instanceof Error && caught.message
          ? caught.message
          : "Could not read this order. Try a sample order.",
      );
    } finally {
      setLoading(false);
    }
  };

  const mutateOrder = (updater: (current: ExtractedOrder) => ExtractedOrder) => {
    setExtraction((current) => {
      if (!current || status !== "Draft") return current;
      return {
        ...current,
        order: recalculateForEdit(updater(current.order), current.baseConfidence),
      };
    });
  };

  const updateField = (
    field: "customerName" | "phone" | "address" | "notes",
    value: string,
  ) => {
    mutateOrder((current) => ({ ...current, [field]: value }));
  };

  const updateItem = (index: number, patch: Partial<OrderItem>) => {
    mutateOrder((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    }));
  };

  const addItem = () => {
    mutateOrder((current) => ({
      ...current,
      items: [...current.items, { name: "", quantity: 1, unitPrice: 0, lineTotal: 0 }],
    }));
  };

  const removeItem = (index: number) => {
    mutateOrder((current) => ({
      ...current,
      items: current.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const recordOrder = (nextStatus: "Approved" | "Rejected"): SavedOrder | null => {
    if (!extraction || status !== "Draft") return null;
    if (decisionLockRef.current) return null;
    decisionLockRef.current = true;

    const sourceText = text.trim();
    const existing = saved.find(
      (entry) => entry.status === nextStatus && entry.sourceText === sourceText,
    );
    if (existing) {
      // Same order text was already approved (or rejected). Do not add it twice.
      setStatus(nextStatus);
      setActiveSavedId(existing.id);
      setError(null);
      setToast({
        kind: "info",
        message: `This order was already ${nextStatus === "Approved" ? "approved" : "rejected"} (${existing.id}). It is already in the saved list.`,
      });
      return null;
    }

    const now = new Date();
    const entry: SavedOrder = {
      id: createOrderId(now),
      order: extraction.order,
      status: nextStatus,
      source: extraction.source,
      provider: extraction.provider,
      sourceText,
      createdAt: now.toISOString(),
    };
    setSaved((previous) => [entry, ...previous]);
    setStatus(nextStatus);
    setActiveSavedId(entry.id);
    setError(null);
    return entry;
  };

  const focusFirstMissingField = (current: ExtractedOrder) => {
    if (current.items.length === 0) return;
    if (!current.customerName.trim()) {
      document.getElementById("customer-name")?.focus();
      return;
    }
    if (!current.phone.trim()) {
      document.getElementById("customer-phone")?.focus();
      return;
    }
    if (!current.address.trim()) {
      document.getElementById("customer-address")?.focus();
      return;
    }
    const priceIndex = current.items.findIndex((item) => !(item.unitPrice > 0));
    if (priceIndex >= 0) {
      document.getElementById(`item-price-${priceIndex}`)?.focus();
      return;
    }
    const quantityIndex = current.items.findIndex((item) => !(item.quantity > 0));
    if (quantityIndex >= 0) {
      document.getElementById(`item-qty-${quantityIndex}`)?.focus();
      return;
    }
    const nameIndex = current.items.findIndex((item) => !item.name.trim());
    if (nameIndex >= 0) document.getElementById(`item-name-${nameIndex}`)?.focus();
  };

  const handleApprove = () => {
    if (!extraction || status !== "Draft") return;
    const blocking = getBlockingError(extraction.order);
    if (blocking) {
      setToast({ kind: "error", message: blocking });
      focusFirstMissingField(extraction.order);
      return;
    }
    const entry = recordOrder("Approved");
    if (entry) setToast({ kind: "success", message: "Order approved and recorded." });
  };

  const handleReject = () => {
    if (!extraction || status !== "Draft") return;
    const entry = recordOrder("Rejected");
    if (entry) setToast({ kind: "info", message: "Order rejected. Not saved as approved." });
  };

  const handleClear = () => {
    if (loading) return;
    setText("");
    setSampleId(null);
    resetOrderState();
  };

  const removeSaved = (id: string) => {
    setSaved((previous) => previous.filter((entry) => entry.id !== id));
  };

  const clearSaved = () => {
    setSaved([]);
  };

  return (
    <section
      id="demo"
      aria-label="AI WhatsApp order extraction demo"
      className="mx-auto max-w-7xl px-4 sm:px-6"
    >
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-5">
        {/* Step 1: WhatsApp order input */}
        <article className="flex min-w-0 flex-col rounded-2xl bg-white p-4 text-slate-900 shadow-2xl shadow-black/30 ring-1 ring-white/10 sm:p-5">
          <header className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#25D366]/15 text-[#128C4A]">
                <ChatIcon />
              </span>
              <div>
                <h2 className="text-base font-semibold">WhatsApp Order</h2>
                <p className="text-xs text-slate-500">Simulated webhook message</p>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
              Step 1
            </span>
          </header>

          <p className="mt-3 text-sm text-slate-600">
            A simulated WhatsApp order is ready. Pick a sample or paste your own order.
          </p>

          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Sample orders">
            {SAMPLE_ORDERS.map((sample) => {
              const selected = sampleId === sample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleSample(sample)}
                  aria-pressed={selected}
                  disabled={loading}
                  className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    selected
                      ? "border-[#25D366] bg-[#25D366]/15 text-emerald-900"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {sample.label}
                </button>
              );
            })}
          </div>

          <label htmlFor="whatsapp-order-text" className={`mt-4 ${LABEL_BASE}`}>
            WhatsApp order text
          </label>
          <div className="mt-1.5 rounded-xl rounded-tl-sm border border-[#25D366]/40 bg-[#e7fbe0] p-1.5">
            <textarea
              id="whatsapp-order-text"
              value={text}
              onChange={(event) => handleTextChange(event.target.value)}
              rows={7}
              maxLength={MAX_ORDER_TEXT_LENGTH}
              disabled={loading}
              placeholder="Pick a sample order or paste your own order..."
              className="block w-full resize-y rounded-lg border-0 bg-transparent px-2 py-1.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#25D366]/60 disabled:opacity-70"
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>Demo sample data only, not real client data.</span>
            <span className="shrink-0 tabular-nums">
              {text.length}/{MAX_ORDER_TEXT_LENGTH}
            </span>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={handleExtract}
            disabled={loading || text.trim().length === 0}
            className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Spinner /> AI reading order...
              </>
            ) : (
              <>
                <SparkIcon /> Extract Order
              </>
            )}
          </button>

          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
            Demo uses sample WhatsApp order text. In production, WhatsApp Business API webhook
            sends orders automatically.
          </p>
        </article>

        {/* Step 2: AI extracted order */}
        <article className="flex min-w-0 flex-col rounded-2xl bg-white p-4 text-slate-900 shadow-2xl shadow-black/30 ring-1 ring-indigo-400/25 sm:p-5">
          <header className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 text-indigo-600">
                <SparkIcon />
              </span>
              <div>
                <h2 className="text-base font-semibold">AI Extracted Order</h2>
                <p className="text-xs text-slate-500">
                  Human reviews, then the system records
                </p>
              </div>
            </div>
            {extraction && <ConfidenceBadge value={extraction.order.confidence} />}
          </header>

          {loading && (
            <div role="status" aria-live="polite" className="mt-4 flex-1">
              <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-indigo-800">
                  <Spinner /> AI reading order...
                </p>
                <p className="mt-1 text-xs text-indigo-700">
                  Extracting customer, items, quantity and total
                </p>
              </div>
              <div className="mt-4 space-y-3" aria-hidden="true">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
                  <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
                </div>
                <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
                <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
                <div className="h-12 animate-pulse rounded-xl bg-slate-900/10" />
              </div>
            </div>
          )}

          {!loading && !extraction && (
            <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                <SparkIcon />
              </span>
              <p className="mt-3 text-sm font-medium text-slate-800">
                Pick a sample order or paste your own order
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Click Extract Order and let AI read it.
              </p>
            </div>
          )}

          {!loading && extraction && order && (
            <div className="mt-3 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${
                    extraction.source === "ai"
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      : "bg-amber-50 text-amber-800 ring-amber-200"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      extraction.source === "ai" ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                    aria-hidden="true"
                  />
                  {extraction.source === "ai"
                    ? "Live AI extraction"
                    : "Demo fallback, AI unavailable"}
                </span>
                {editable ? (
                  <p className="text-[11px] font-semibold text-indigo-600">
                    You can edit fields before approving
                  </p>
                ) : (
                  <p className="text-[11px] font-semibold text-slate-500">
                    {status === "Approved" ? "Order approved and recorded" : "Order rejected"}
                  </p>
                )}
              </div>

              {order.warnings.length > 0 && (
                <div
                  role="status"
                  className="mt-2 rounded-xl border border-amber-300 bg-amber-50 p-3"
                >
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                    <WarnIcon /> Human review needed
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs leading-relaxed text-amber-900">
                    {order.warnings.map((warning, index) => (
                      <li key={`${warning}-${index}`}>{warning}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="customer-name" className={LABEL_BASE}>
                    Customer name
                  </label>
                  <input
                    id="customer-name"
                    type="text"
                    value={order.customerName}
                    onChange={(event) => updateField("customerName", event.target.value)}
                    disabled={!editable}
                    placeholder="Customer name"
                    className={`mt-1 ${INPUT_BASE}`}
                  />
                </div>
                <div>
                  <label htmlFor="customer-phone" className={LABEL_BASE}>
                    Phone
                  </label>
                  <input
                    id="customer-phone"
                    type="tel"
                    value={order.phone}
                    onChange={(event) => updateField("phone", event.target.value)}
                    disabled={!editable}
                    placeholder="Phone number"
                    className={`mt-1 ${INPUT_BASE}`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="customer-address" className={LABEL_BASE}>
                    Address
                  </label>
                  <input
                    id="customer-address"
                    type="text"
                    value={order.address}
                    onChange={(event) => updateField("address", event.target.value)}
                    disabled={!editable}
                    placeholder="Delivery address"
                    className={`mt-1 ${INPUT_BASE}`}
                  />
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-800">Items</h3>
                  {editable && (
                    <button
                      type="button"
                      onClick={addItem}
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
                    >
                      <PlusIcon /> Add item
                    </button>
                  )}
                </div>

                {order.items.length === 0 && (
                  <p className="mt-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
                    No items yet. Add an item or extract a sample order.
                  </p>
                )}

                <ul className="mt-2 space-y-2">
                  {order.items.map((item, index) => (
                    <li
                      key={index}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <label htmlFor={`item-name-${index}`} className="sr-only">
                          Item {index + 1} name
                        </label>
                        <input
                          id={`item-name-${index}`}
                          type="text"
                          value={item.name}
                          onChange={(event) => updateItem(index, { name: event.target.value })}
                          disabled={!editable}
                          placeholder="Item name"
                          className={`${INPUT_BASE} font-medium`}
                        />
                        {editable && (
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            aria-label={`Remove ${item.name.trim() || `item ${index + 1}`}`}
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          >
                            <TrashIcon />
                          </button>
                        )}
                      </div>
                      <div className="mt-2 grid grid-cols-3 items-end gap-2">
                        <div>
                          <label
                            htmlFor={`item-qty-${index}`}
                            className="block text-[11px] font-medium text-slate-500"
                          >
                            Qty
                          </label>
                          <input
                            id={`item-qty-${index}`}
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            value={item.quantity === 0 ? "" : item.quantity}
                            placeholder="0"
                            onChange={(event) =>
                              updateItem(index, { quantity: parseNumberInput(event.target.value) })
                            }
                            disabled={!editable}
                            className={`mt-0.5 ${NUMBER_INPUT}`}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`item-price-${index}`}
                            className="block text-[11px] font-medium text-slate-500"
                          >
                            Unit price
                          </label>
                          <input
                            id={`item-price-${index}`}
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            value={item.unitPrice === 0 ? "" : item.unitPrice}
                            placeholder="0"
                            onChange={(event) =>
                              updateItem(index, { unitPrice: parseNumberInput(event.target.value) })
                            }
                            disabled={!editable}
                            className={`mt-0.5 ${NUMBER_INPUT}`}
                          />
                        </div>
                        <div>
                          <span className="block text-[11px] font-medium text-slate-500">
                            Line total
                          </span>
                          <p className="mt-0.5 flex min-h-9 items-center justify-end rounded-lg bg-white px-3 py-2 text-sm font-semibold tabular-nums text-slate-900 ring-1 ring-slate-200">
                            {formatRs(item.lineTotal)}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-3 text-white">
                <span className="text-sm font-medium text-slate-300">Grand total</span>
                <span className="text-xl font-bold tabular-nums">{formatRs(order.grandTotal)}</span>
              </div>

              <div className="mt-3">
                <label htmlFor="order-notes" className={LABEL_BASE}>
                  Notes
                </label>
                <textarea
                  id="order-notes"
                  rows={2}
                  value={order.notes}
                  onChange={(event) => updateField("notes", event.target.value)}
                  disabled={!editable}
                  placeholder="Delivery timing or other remarks"
                  className={`mt-1 resize-y ${INPUT_BASE}`}
                />
              </div>
            </div>
          )}
        </article>

        {/* Step 3: Human approval */}
        <article className="flex min-w-0 flex-col rounded-2xl bg-white p-4 text-slate-900 shadow-2xl shadow-black/30 ring-1 ring-white/10 sm:p-5">
          <header className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <ShieldCheckIcon />
              </span>
              <div>
                <h2 className="text-base font-semibold">Human Approval</h2>
                <p className="text-xs text-slate-500">AI prepares. Human confirms. System records.</p>
              </div>
            </div>
            <StatusBadge value={status} />
          </header>

          <div className="mt-4 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
              Demo data
            </span>
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
              Human approval
            </span>
          </div>

          <ol className="mt-4 space-y-2" aria-label="Audit trail">
            {auditSteps.map((step, index) => (
              <li key={step.label} className="flex items-center gap-2 text-sm">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    step.done
                      ? step.rejected
                        ? "bg-red-100 text-red-700"
                        : "bg-emerald-100 text-emerald-700"
                      : "bg-slate-100 text-slate-400"
                  }`}
                  aria-hidden="true"
                >
                  {step.done ? (step.rejected ? "✕" : "✓") : index + 1}
                </span>
                <span
                  className={
                    step.done
                      ? step.rejected
                        ? "font-semibold text-red-700"
                        : "font-semibold text-slate-900"
                      : "text-slate-500"
                  }
                >
                  {step.label}
                </span>
                {step.done && (
                  <span className="ml-auto text-[11px] font-medium text-slate-400">done</span>
                )}
              </li>
            ))}
          </ol>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
            {order ? (
              <dl className="space-y-1.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="shrink-0 text-slate-500">Customer</dt>
                  <dd className="truncate font-medium text-slate-900">
                    {order.customerName.trim() || "Not set"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Items</dt>
                  <dd className="font-medium tabular-nums text-slate-900">{order.items.length}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Grand total</dt>
                  <dd className="font-bold tabular-nums text-slate-900">
                    {formatRs(order.grandTotal)}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-slate-500">
                Extract an order first to enable approval.
              </p>
            )}
          </div>

          {status === "Approved" && (
            <p
              role="status"
              className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm font-medium text-emerald-800"
            >
              Order approved and recorded{activeSavedId ? ` as ${activeSavedId}` : ""}. It now
              appears in Saved Orders below.
            </p>
          )}
          {status === "Rejected" && (
            <p
              role="status"
              className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700"
            >
              Order rejected{activeSavedId ? ` (${activeSavedId})` : ""}. Not saved as approved.
            </p>
          )}

          <div className="mt-auto space-y-2 pt-4">
            <button
              type="button"
              onClick={handleApprove}
              disabled={!editable}
              className="min-h-12 w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
            >
              Approve Order
            </button>
            <button
              type="button"
              onClick={handleReject}
              disabled={!editable}
              className="min-h-11 w-full rounded-xl border-2 border-red-500 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
            >
              Reject
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={loading}
              className="min-h-10 w-full rounded-xl px-4 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Clear
            </button>
            <p className="text-center text-[11px] leading-relaxed text-slate-500">
              AI never saves an order directly. The system records it only after human approval.
            </p>
          </div>
        </article>
      </div>

      {/* Saved orders list */}
      <section id="saved-orders" aria-labelledby="saved-orders-title" className="mt-5 scroll-mt-24">
        <div className="rounded-2xl bg-white p-4 text-slate-900 shadow-2xl shadow-black/30 ring-1 ring-white/10 sm:p-5">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="saved-orders-title" className="text-base font-semibold">
                Saved Orders
              </h2>
              <p className="text-xs text-slate-500">
                Saved in this browser only (localStorage). Demo sample data, not real client data.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                {approvedCount} approved · {rejectedCount} rejected
              </span>
              {saved.length > 0 && (
                <button
                  type="button"
                  onClick={clearSaved}
                  className="min-h-9 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                >
                  Clear saved
                </button>
              )}
            </div>
          </header>

          {saved.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
              No saved orders yet. Extract an order, review it, and click Approve.
            </p>
          ) : (
            <ul className="mt-4 grid gap-3 lg:grid-cols-2">
              {saved.map((entry) => (
                <li
                  key={entry.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                        <span className="truncate">
                          {entry.order.customerName.trim() || "Unnamed customer"}
                        </span>
                        <StatusBadge value={entry.status} />
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {entry.id} · {formatDateTime(entry.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <p className="text-right text-base font-bold tabular-nums text-slate-900">
                        {formatRs(entry.order.grandTotal)}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeSaved(entry.id)}
                        aria-label={`Delete order ${entry.id}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>

                  <details className="mt-2 text-sm">
                    <summary className="cursor-pointer text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                      View items ({entry.order.items.length})
                      {entry.order.address.trim() ? ` · ${entry.order.address.trim()}` : ""}
                    </summary>
                    <ul className="mt-2 space-y-1 border-t border-slate-200 pt-2 text-xs text-slate-600">
                      {entry.order.items.map((item, index) => (
                        <li key={index} className="flex justify-between gap-3">
                          <span>
                            {item.quantity} × {item.name || "Unnamed item"}{" "}
                            <span className="text-slate-400">@ {formatRs(item.unitPrice)}</span>
                          </span>
                          <span className="shrink-0 font-medium tabular-nums text-slate-800">
                            {formatRs(item.lineTotal)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {entry.order.warnings.length > 0 && (
                      <p className="mt-2 text-[11px] leading-relaxed text-amber-700">
                        Warnings kept for audit: {entry.order.warnings.join(" ")}
                      </p>
                    )}
                  </details>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* CTA strip */}
      <div className="mt-5 flex flex-col items-center justify-between gap-3 rounded-2xl border border-indigo-400/30 bg-gradient-to-r from-indigo-600/30 to-violet-600/20 px-5 py-4 sm:flex-row">
        <p className="text-center text-sm font-medium text-white sm:text-left">
          Need this for your business?{" "}
          <span className="text-indigo-200">Book a Discovery Call</span>
        </p>
        <a
          href={CALL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-indigo-50 sm:w-auto"
        >
          Book a Discovery Call
        </a>
      </div>

      {toast && (
        <div className="pointer-events-none fixed inset-x-4 top-20 z-50 flex justify-center sm:inset-x-auto sm:bottom-6 sm:right-6 sm:top-auto sm:justify-end">
          <div
            role="status"
            aria-live="polite"
            className={`pointer-events-auto flex max-w-md items-start gap-2 rounded-xl px-4 py-3 text-sm font-medium shadow-2xl ring-1 ${
              toast.kind === "success"
                ? "bg-emerald-600 text-white ring-emerald-300/40"
                : toast.kind === "error"
                  ? "bg-red-600 text-white ring-red-300/40"
                  : "bg-slate-900 text-white ring-white/20"
            }`}
          >
            <span className="mt-0.5 shrink-0" aria-hidden="true">
              {toast.kind === "success" ? <CheckIcon /> : toast.kind === "error" ? <WarnIcon /> : <SparkIcon />}
            </span>
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </section>
  );
}

function ConfidenceBadge({ value }: { value: Confidence }) {
  const styles: Record<Confidence, string> = {
    HIGH: "bg-emerald-100 text-emerald-800 ring-emerald-600/20",
    MEDIUM: "bg-amber-100 text-amber-800 ring-amber-600/20",
    LOW: "bg-red-100 text-red-700 ring-red-600/20",
  };
  return (
    <span
      title={`Confidence: ${value}`}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${styles[value]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {value} confidence
    </span>
  );
}

function StatusBadge({ value }: { value: OrderStatus }) {
  const styles: Record<OrderStatus, string> = {
    Draft: "bg-slate-100 text-slate-700 ring-slate-500/20",
    Approved: "bg-emerald-100 text-emerald-800 ring-emerald-600/20",
    Rejected: "bg-red-100 text-red-700 ring-red-600/20",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${styles[value]}`}
    >
      {value}
    </span>
  );
}

function Spinner() {
  return (
    <span
      className="inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
      aria-hidden="true"
    />
  );
}

function ChatIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
      <path d="M19 16l.7 1.8L21.5 18.5l-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7L19 16z" />
    </svg>
  );
}

function ShieldCheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

function WarnIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0"
      aria-hidden="true"
    >
      <path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}
