"use client";

import { useState, useRef } from "react";
import { ExpenseBy, Expense, ParsedReceiptData } from "@/lib/types";
import { parseReceiptOnly, createExpense } from "@/lib/api";
import UserSelector from "./UserSelector";
import ExpenseCard from "./ExpenseCard";
import ExpenseReviewForm from "./ExpenseReviewForm";

type Status = "idle" | "uploading" | "parsing" | "reviewing" | "saving" | "done" | "error";

export default function ReceiptUploader() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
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
  const inputRef = useRef<HTMLInputElement>(null);

  const handleExpenseByChange = (val: ExpenseBy) => {
    setExpenseBy(val);
    localStorage.setItem("expenseBy", val);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setStatus("idle");
    setParsed(null);
    setResult(null);
    setError(null);
  };

  const handleUpload = async () => {
    if (!file) return;
    setStatus("uploading");
    setError(null);

    try {
      setStatus("parsing");
      const parsedData = await parseReceiptOnly(file, expenseBy);
      setParsed(parsedData);
      setStatus("reviewing");
    } catch (err: any) {
      setError(err.message || "Upload failed");
      setStatus("error");
    }
  };

  const handleConfirm = async (editedData: ParsedReceiptData & { selectedTagIds: number[] }) => {
    setStatus("saving");
    setError(null);
    try {
      const expense = await createExpense({
        date: editedData.date,
        time: editedData.time ?? undefined,
        vendor: editedData.vendor ?? undefined,
        expense_type: editedData.expense_type,
        expense_by: editedData.expense_by,
        amount: editedData.amount,
        tax: editedData.tax ?? undefined,
        tip: editedData.tip ?? undefined,
        items_json: editedData.items && editedData.items.length > 0
          ? JSON.stringify(editedData.items)
          : undefined,
        expense_details: editedData.notes ?? undefined,
        is_travel: editedData.is_travel,
        tag_ids: editedData.selectedTagIds.length > 0 ? editedData.selectedTagIds : undefined,
      });
      setResult(expense);
      setStatus("done");
    } catch (err: any) {
      setError(err.message || "Failed to save expense");
      setStatus("error");
    }
  };

  const handleReset = () => {
    setFile(null);
    setPreview(null);
    setStatus("idle");
    setParsed(null);
    setResult(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="space-y-4">
      {/* User selector — hidden while reviewing or done */}
      {status !== "reviewing" && status !== "saving" && status !== "done" && (
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 block">
            Expense By
          </label>
          <UserSelector value={expenseBy} onChange={handleExpenseByChange} />
        </div>
      )}

      {/* Upload area — hidden while reviewing/saving/done */}
      {status !== "reviewing" && status !== "saving" && status !== "done" && (
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
            id="receipt-input"
          />

          {!preview ? (
            <label
              htmlFor="receipt-input"
              className="flex flex-col items-center justify-center py-12 border-2 border-dashed rounded-xl cursor-pointer transition-colors hover:border-blue-400"
              style={{ borderColor: "var(--ios-separator)" }}
            >
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--ios-blue)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-3">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              <span className="text-sm font-medium" style={{ color: "var(--ios-blue)" }}>
                Tap to upload receipt
              </span>
              <span className="text-xs mt-1" style={{ color: "var(--ios-secondary)" }}>
                Photo Library or Camera
              </span>
            </label>
          ) : (
            <div className="space-y-3">
              <div className="relative rounded-xl overflow-hidden">
                <img
                  src={preview}
                  alt="Receipt preview"
                  className="w-full max-h-64 object-contain bg-gray-50 rounded-xl"
                />
                <button
                  onClick={handleReset}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/50 flex items-center justify-center"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>

              {status === "idle" && (
                <button
                  onClick={handleUpload}
                  className="w-full py-3 rounded-xl text-white font-semibold text-sm transition-transform active:scale-[0.98]"
                  style={{ background: "var(--ios-blue)" }}
                >
                  Upload &amp; Parse Receipt
                </button>
              )}
            </div>
          )}

          {/* Parsing spinner */}
          {(status === "uploading" || status === "parsing") && (
            <div className="flex items-center justify-center gap-3 py-6">
              <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm font-medium pulse-blue" style={{ color: "var(--ios-blue)" }}>
                {status === "uploading" ? "Uploading..." : "Parsing receipt with AI..."}
              </span>
            </div>
          )}

          {/* Error state */}
          {status === "error" && (
            <div className="mt-3 p-3 rounded-xl" style={{ background: "rgba(255,59,48,0.1)" }}>
              <p className="text-sm" style={{ color: "var(--ios-red)" }}>{error}</p>
              <button
                onClick={handleReset}
                className="mt-2 text-sm font-medium"
                style={{ color: "var(--ios-blue)" }}
              >
                Try again
              </button>
            </div>
          )}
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
          onCancel={handleReset}
        />
      )}

      {/* Result card */}
      {status === "done" && result && (
        <div className="card-enter">
          <ExpenseCard expense={result} onReset={handleReset} />
        </div>
      )}
    </div>
  );
}
