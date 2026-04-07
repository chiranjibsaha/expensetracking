"use client";

import { Expense, ParsedItem } from "@/lib/types";

interface Props {
  expense: Expense;
  onReset?: () => void;
}

export default function ExpenseCard({ expense, onReset }: Props) {
  const items: ParsedItem[] = expense.items_json
    ? JSON.parse(expense.items_json)
    : [];

  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold">{expense.vendor || "Unknown Vendor"}</h3>
          <p className="text-xs" style={{ color: "var(--ios-secondary)" }}>
            {expense.date}{expense.time ? ` at ${expense.time}` : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xl font-bold" style={{ color: "var(--ios-blue)" }}>
            ${expense.amount.toFixed(2)}
          </p>
          <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-medium" style={{ background: "rgba(0,122,255,0.1)", color: "var(--ios-blue)" }}>
            {expense.expense_type}
          </span>
        </div>
      </div>

      {/* Badges */}
      <div className="flex gap-2 flex-wrap">
        <span className="px-2.5 py-1 rounded-full text-xs font-medium" style={{ background: "rgba(52,199,89,0.1)", color: "var(--ios-green)" }}>
          {expense.expense_by}
        </span>
        {expense.is_travel && (
          <span className="px-2.5 py-1 rounded-full text-xs font-medium" style={{ background: "rgba(0,122,255,0.1)", color: "var(--ios-blue)" }}>
            Travel
          </span>
        )}
        {expense.tax != null && (
          <span className="px-2.5 py-1 rounded-full text-xs" style={{ background: "rgba(142,142,147,0.1)", color: "var(--ios-secondary)" }}>
            Tax: ${expense.tax.toFixed(2)}
          </span>
        )}
        {expense.tip != null && (
          <span className="px-2.5 py-1 rounded-full text-xs" style={{ background: "rgba(142,142,147,0.1)", color: "var(--ios-secondary)" }}>
            Tip: ${expense.tip.toFixed(2)}
          </span>
        )}
        {expense.tags && expense.tags.map((tag) => (
          <span key={tag.id} className="px-2.5 py-1 rounded-full text-xs font-medium" style={{ background: "rgba(175,82,222,0.1)", color: "#AF52DE" }}>
            {tag.name}
          </span>
        ))}
      </div>

      {/* Items */}
      {items.length > 0 && (
        <div className="pt-2 border-t" style={{ borderColor: "var(--ios-separator)" }}>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Items</p>
          <div className="space-y-1">
            {items.slice(0, 5).map((item, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-gray-700 truncate flex-1">{item.name}</span>
                {item.price != null && (
                  <span className="text-gray-500 ml-2">${item.price.toFixed(2)}</span>
                )}
              </div>
            ))}
            {items.length > 5 && (
              <p className="text-xs" style={{ color: "var(--ios-secondary)" }}>
                +{items.length - 5} more items
              </p>
            )}
          </div>
        </div>
      )}

      {/* Success + New Upload */}
      <div className="flex items-center gap-2 pt-2">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="var(--ios-green)" stroke="white" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <polyline points="9 12 11.5 14.5 16 9.5" fill="none" stroke="white" strokeWidth="2" />
        </svg>
        <span className="text-sm font-medium" style={{ color: "var(--ios-green)" }}>
          Saved to expenses
        </span>
        {onReset && (
          <button
            onClick={onReset}
            className="ml-auto text-sm font-medium"
            style={{ color: "var(--ios-blue)" }}
          >
            Upload Another
          </button>
        )}
      </div>
    </div>
  );
}
