"use client";

import { useState } from "react";
import { ExpenseBy, Expense, EXPENSE_TYPES } from "@/lib/types";
import { createExpense } from "@/lib/api";
import UserSelector from "./UserSelector";
import ExpenseCard from "./ExpenseCard";
import TravelToggle from "./TravelToggle";
import TagSelector from "./TagSelector";

interface Props {
  onAddAnother: () => void;
}

function todayString(): string {
  return new Date().toISOString().split("T")[0];
}

export default function ManualEntryForm({ onAddAnother }: Props) {
  const [expenseBy, setExpenseBy] = useState<ExpenseBy>(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("expenseBy") as ExpenseBy) || "Chiranjib";
    }
    return "Chiranjib";
  });
  const [date, setDate] = useState(todayString());
  const [vendor, setVendor] = useState("");
  const [expenseType, setExpenseType] = useState<string>(EXPENSE_TYPES[0]);
  const [amount, setAmount] = useState("");
  const [tax, setTax] = useState("");
  const [tip, setTip] = useState("");
  const [isTravel, setIsTravel] = useState(false);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [amountError, setAmountError] = useState(false);
  const [savedExpense, setSavedExpense] = useState<Expense | null>(null);

  const handleExpenseByChange = (val: ExpenseBy) => {
    setExpenseBy(val);
    localStorage.setItem("expenseBy", val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0) {
      setError("Amount is required.");
      setAmountError(true);
      return;
    }
    setAmountError(false);
    setStatus("saving");
    setError(null);
    try {
      const expense = await createExpense({
        date,
        vendor: vendor.trim() || undefined,
        expense_type: expenseType,
        expense_by: expenseBy,
        amount: parseFloat(amount),
        tax: tax ? parseFloat(tax) : undefined,
        tip: tip ? parseFloat(tip) : undefined,
        is_travel: isTravel,
        tag_ids: selectedTagIds.length > 0 ? selectedTagIds : undefined,
      });
      setSavedExpense(expense);
      setStatus("done");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save expense";
      setError(msg);
      setStatus("error");
    }
  };

  if (status === "done" && savedExpense) {
    return (
      <div className="card-enter">
        <ExpenseCard expense={savedExpense} onReset={onAddAnother} />
        <button
          onClick={onAddAnother}
          className="mt-3 w-full py-3 rounded-xl font-semibold text-sm transition-transform active:scale-[0.98]"
          style={{ background: "var(--ios-blue)", color: "white" }}
        >
          Add Another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Expense By */}
      <div className="bg-white rounded-2xl p-4 shadow-sm">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 block">
          Expense By
        </label>
        <UserSelector value={expenseBy} onChange={handleExpenseByChange} />
      </div>

      {/* Main fields */}
      <div className="bg-white rounded-2xl p-4 shadow-sm space-y-4">
        {/* Date */}
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block">
            Date <span style={{ color: "var(--ios-red)" }}>*</span>
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="rounded-xl border px-3 py-2.5 w-full focus:outline-none focus:ring-2 text-sm"
            style={{
              borderColor: "var(--ios-separator)",
              // @ts-ignore
              "--tw-ring-color": "var(--ios-blue)",
            }}
          />
        </div>

        {/* Vendor */}
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block">
            Vendor / Description
          </label>
          <input
            type="text"
            value={vendor}
            onChange={(e) => setVendor(e.target.value)}
            placeholder="e.g. Whole Foods, Amazon..."
            className="rounded-xl border px-3 py-2.5 w-full focus:outline-none focus:ring-2 text-sm"
            style={{ borderColor: "var(--ios-separator)" }}
          />
        </div>

        {/* Expense Type */}
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block">
            Expense Type <span style={{ color: "var(--ios-red)" }}>*</span>
          </label>
          <select
            value={expenseType}
            onChange={(e) => setExpenseType(e.target.value)}
            required
            className="rounded-xl border px-3 py-2.5 w-full focus:outline-none focus:ring-2 text-sm bg-white appearance-none"
            style={{ borderColor: "var(--ios-separator)" }}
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
          <TravelToggle value={isTravel} onChange={setIsTravel} />
        </div>
        <TagSelector selectedTagIds={selectedTagIds} onChange={setSelectedTagIds} />

        {/* Amount / Tax / Tip */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block">
              Amount <span style={{ color: "var(--ios-red)" }}>*</span>
            </label>
            <div className="relative">
              <span
                className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium pointer-events-none"
                style={{ color: "var(--ios-secondary)" }}
              >
                $
              </span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                step="0.01"
                min="0"
                required
                className="rounded-xl border pl-6 pr-2 py-2.5 w-full focus:outline-none focus:ring-2 text-sm"
                style={{ borderColor: amountError ? "var(--ios-red)" : "var(--ios-separator)" }}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block">
              Tax
            </label>
            <div className="relative">
              <span
                className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium pointer-events-none"
                style={{ color: "var(--ios-secondary)" }}
              >
                $
              </span>
              <input
                type="number"
                value={tax}
                onChange={(e) => setTax(e.target.value)}
                placeholder="0.00"
                step="0.01"
                min="0"
                className="rounded-xl border pl-6 pr-2 py-2.5 w-full focus:outline-none focus:ring-2 text-sm"
                style={{ borderColor: "var(--ios-separator)" }}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block">
              Tip
            </label>
            <div className="relative">
              <span
                className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium pointer-events-none"
                style={{ color: "var(--ios-secondary)" }}
              >
                $
              </span>
              <input
                type="number"
                value={tip}
                onChange={(e) => setTip(e.target.value)}
                placeholder="0.00"
                step="0.01"
                min="0"
                className="rounded-xl border pl-6 pr-2 py-2.5 w-full focus:outline-none focus:ring-2 text-sm"
                style={{ borderColor: "var(--ios-separator)" }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Error message */}
      {status === "error" && error && (
        <div className="p-3 rounded-xl" style={{ background: "rgba(255,59,48,0.1)" }}>
          <p className="text-sm" style={{ color: "var(--ios-red)" }}>
            {error}
          </p>
        </div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={status === "saving" || !amount || parseFloat(amount) <= 0}
        className="w-full py-3 rounded-xl font-semibold text-sm transition-transform active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ background: "var(--ios-blue)", color: "white" }}
      >
        {status === "saving" ? (
          <>
            <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            Saving...
          </>
        ) : (
          "Save Expense"
        )}
      </button>
    </form>
  );
}
