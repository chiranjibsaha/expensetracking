"use client";

import { useState } from "react";
import { ParsedReceiptData, ExpenseBy, EXPENSE_TYPES } from "@/lib/types";
import UserSelector from "./UserSelector";
import TravelToggle from "./TravelToggle";
import TagSelector from "./TagSelector";

interface Props {
  parsed: ParsedReceiptData;
  onConfirm: (data: ParsedReceiptData & { selectedTagIds: number[] }) => void;
  onCancel: () => void;
}

const inputClass =
  "w-full px-3 py-2.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 transition-all";
const inputStyle = {
  borderColor: "var(--ios-separator)",
  fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif",
};
const focusRingStyle = { "--tw-ring-color": "var(--ios-blue)" } as React.CSSProperties;

export default function ExpenseReviewForm({ parsed, onConfirm, onCancel }: Props) {
  const [form, setForm] = useState<ParsedReceiptData>({
    ...parsed,
    is_travel: parsed.is_travel ?? false,
    tag_names: parsed.tag_names ?? null,
  });
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  const set = <K extends keyof ParsedReceiptData>(key: K, value: ParsedReceiptData[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleNumberField = (key: "amount" | "tax" | "tip", raw: string) => {
    const parsed = raw === "" ? null : Number(raw);
    set(key, parsed as any);
  };

  const handleConfirm = () => {
    onConfirm({ ...form, selectedTagIds });
  };

  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm space-y-4 card-enter">
      {/* Section header */}
      <div>
        <h3 className="text-base font-semibold">Review & Edit</h3>
        <p className="text-xs mt-0.5" style={{ color: "var(--ios-secondary)" }}>
          Confirm the parsed details before saving
        </p>
      </div>

      {/* Expense By */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
          Expense By
        </label>
        <UserSelector
          value={form.expense_by as ExpenseBy}
          onChange={(val) => set("expense_by", val)}
        />
      </div>

      {/* Date */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
          Date
        </label>
        <input
          type="date"
          value={form.date}
          onChange={(e) => set("date", e.target.value)}
          className={inputClass}
          style={{ ...inputStyle, ...focusRingStyle }}
        />
      </div>

      {/* Vendor */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
          Vendor
        </label>
        <input
          type="text"
          value={form.vendor ?? ""}
          onChange={(e) => set("vendor", e.target.value || null)}
          placeholder="e.g. Whole Foods"
          className={inputClass}
          style={{ ...inputStyle, ...focusRingStyle }}
        />
      </div>

      {/* Expense Type */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
          Category
        </label>
        <select
          value={form.expense_type}
          onChange={(e) => set("expense_type", e.target.value)}
          className={inputClass}
          style={{ ...inputStyle, ...focusRingStyle }}
        >
          {EXPENSE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Travel toggle + Tags */}
      <div className="flex items-center gap-3">
        <TravelToggle value={form.is_travel} onChange={(val) => set("is_travel", val)} />
      </div>
      <TagSelector selectedTagIds={selectedTagIds} onChange={setSelectedTagIds} />

      {/* Amount / Tax / Tip — three columns */}
      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Amount
          </label>
          <div className="relative">
            <span
              className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium"
              style={{ color: "var(--ios-secondary)" }}
            >
              $
            </span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.amount ?? ""}
              onChange={(e) => handleNumberField("amount", e.target.value)}
              className={`${inputClass} pl-6`}
              style={{ ...inputStyle, ...focusRingStyle }}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Tax
          </label>
          <div className="relative">
            <span
              className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium"
              style={{ color: "var(--ios-secondary)" }}
            >
              $
            </span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.tax ?? ""}
              onChange={(e) => handleNumberField("tax", e.target.value)}
              placeholder="0"
              className={`${inputClass} pl-6`}
              style={{ ...inputStyle, ...focusRingStyle }}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Tip
          </label>
          <div className="relative">
            <span
              className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium"
              style={{ color: "var(--ios-secondary)" }}
            >
              $
            </span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.tip ?? ""}
              onChange={(e) => handleNumberField("tip", e.target.value)}
              placeholder="0"
              className={`${inputClass} pl-6`}
              style={{ ...inputStyle, ...focusRingStyle }}
            />
          </div>
        </div>
      </div>

      {/* Items summary (read-only, collapsible info) */}
      {form.items && form.items.length > 0 && (
        <div
          className="rounded-xl p-3 space-y-1"
          style={{ background: "rgba(142,142,147,0.08)" }}
        >
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Parsed Items ({form.items.length})
          </p>
          {form.items.slice(0, 4).map((item, i) => (
            <div key={i} className="flex justify-between text-sm">
              <span className="text-gray-700 truncate flex-1">{item.name}</span>
              {item.price != null && (
                <span className="text-gray-500 ml-2">${item.price.toFixed(2)}</span>
              )}
            </div>
          ))}
          {form.items.length > 4 && (
            <p className="text-xs" style={{ color: "var(--ios-secondary)" }}>
              +{form.items.length - 4} more items
            </p>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="space-y-2 pt-1">
        <button
          onClick={handleConfirm}
          className="w-full py-3 rounded-xl text-white font-semibold text-sm transition-transform active:scale-[0.98]"
          style={{ background: "var(--ios-blue)" }}
        >
          Confirm &amp; Save
        </button>
        <button
          onClick={onCancel}
          className="w-full py-2 text-sm font-medium"
          style={{ color: "var(--ios-secondary)" }}
        >
          Re-upload
        </button>
      </div>
    </div>
  );
}
