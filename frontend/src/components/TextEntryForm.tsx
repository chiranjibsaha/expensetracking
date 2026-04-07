"use client";

import { useState } from "react";
import { ExpenseBy, Expense, ParsedReceiptData } from "@/lib/types";
import { parseTextDescription, createExpense } from "@/lib/api";
import UserSelector from "./UserSelector";
import ExpenseCard from "./ExpenseCard";
import ExpenseReviewForm from "./ExpenseReviewForm";

type Status = "idle" | "parsing" | "reviewing" | "saving" | "done" | "error";

interface Props {
  onAddAnother: () => void;
}

export default function TextEntryForm({ onAddAnother }: Props) {
  const [text, setText] = useState("");
  const [expenseBy, setExpenseBy] = useState<ExpenseBy>(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("expenseBy") as ExpenseBy) || "Chiranjib";
    }
    return "Chiranjib";
  });
  const [status, setStatus] = useState<Status>("idle");
  const [parsed, setParsed] = useState<ParsedReceiptData | null>(null);
  const [result, setResult] = useState<Expense | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleExpenseByChange = (val: ExpenseBy) => {
    setExpenseBy(val);
    localStorage.setItem("expenseBy", val);
  };

  const handleParse = async () => {
    if (!text.trim()) return;
    setStatus("parsing");
    setError(null);

    try {
      const parsedData = await parseTextDescription(text.trim(), expenseBy);
      setParsed(parsedData);
      setStatus("reviewing");
    } catch (err: any) {
      setError(err.message || "Failed to parse description");
      setStatus("error");
    }
  };

  const handleConfirm = async (data: ParsedReceiptData & { selectedTagIds: number[] }) => {
    setStatus("saving");
    setError(null);
    try {
      const expense = await createExpense({
        date: data.date,
        time: data.time ?? undefined,
        vendor: data.vendor ?? undefined,
        expense_type: data.expense_type,
        expense_by: data.expense_by,
        amount: data.amount,
        tax: data.tax ?? undefined,
        tip: data.tip ?? undefined,
        items_json: data.items?.length ? JSON.stringify(data.items) : undefined,
        is_travel: data.is_travel,
        tag_ids: data.selectedTagIds.length > 0 ? data.selectedTagIds : undefined,
      });
      setResult(expense);
      setStatus("done");
    } catch (err: any) {
      setError(err.message || "Failed to save expense");
      setStatus("error");
    }
  };

  const handleCancel = () => {
    setParsed(null);
    setStatus("idle");
    // text is preserved intentionally
  };

  const handleReset = () => {
    setStatus("idle");
    setError(null);
    setParsed(null);
    setResult(null);
  };

  return (
    <div className="space-y-4">
      {/* User selector — shown only in idle state */}
      {status === "idle" && (
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 block">
            Expense By
          </label>
          <UserSelector value={expenseBy} onChange={handleExpenseByChange} />
        </div>
      )}

      {/* Text input area — shown only in idle state */}
      {status === "idle" && (
        <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
          <div>
            <h3 className="text-base font-semibold">Describe Your Expense</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--ios-secondary)" }}>
              Type naturally — AI will extract the details
            </p>
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`e.g. "Spent $45.50 at Whole Foods on groceries"\n"Delta flight to NYC, $320, yesterday"\n"Lunch at Chipotle, $18 with $2 tip"`}
            className="w-full rounded-2xl border px-4 py-3 text-sm resize-none h-32 focus:outline-none focus:ring-2 focus:ring-[var(--ios-blue)]"
            style={{
              borderColor: "var(--ios-separator)",
              fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif",
            }}
          />

          <button
            onClick={handleParse}
            disabled={!text.trim()}
            className="w-full py-3 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ background: "var(--ios-blue)" }}
          >
            <span style={{ fontSize: "16px", lineHeight: 1 }}>✦</span>
            Parse with AI
          </button>
        </div>
      )}

      {/* Parsing spinner */}
      {status === "parsing" && (
        <div className="bg-white rounded-2xl p-6 shadow-sm flex items-center justify-center gap-3">
          <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium pulse-blue" style={{ color: "var(--ios-blue)" }}>
            AI is parsing your description...
          </span>
        </div>
      )}

      {/* Saving spinner */}
      {status === "saving" && (
        <div className="bg-white rounded-2xl p-6 shadow-sm flex items-center justify-center gap-3">
          <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium" style={{ color: "var(--ios-blue)" }}>
            Saving expense...
          </span>
        </div>
      )}

      {/* Review form */}
      {status === "reviewing" && parsed && (
        <ExpenseReviewForm
          parsed={parsed}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
        />
      )}

      {/* Result card */}
      {status === "done" && result && (
        <div className="card-enter">
          <ExpenseCard expense={result} onReset={handleReset} />
          <button
            onClick={onAddAnother}
            className="w-full mt-3 py-3 rounded-xl font-semibold text-sm transition-transform active:scale-[0.98]"
            style={{ background: "var(--ios-blue)", color: "white" }}
          >
            Add Another
          </button>
        </div>
      )}

      {/* Error state */}
      {status === "error" && (
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="p-3 rounded-xl" style={{ background: "rgba(255,59,48,0.1)" }}>
            <p className="text-sm font-medium" style={{ color: "var(--ios-red)" }}>
              {error}
            </p>
            <button
              onClick={handleReset}
              className="mt-2 text-sm font-medium"
              style={{ color: "var(--ios-blue)" }}
            >
              Try again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
