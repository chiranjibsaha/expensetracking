"use client";

import { useEffect, useState, useCallback } from "react";
import { getExpenses, updateExpense, deleteExpense } from "@/lib/api";
import { Expense, EXPENSE_TYPES } from "@/lib/types";

// ─── Constants ────────────────────────────────────────────────────────────────

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const PERSON_OPTIONS = ["All", "Chiranjib", "Anurima", "Family"] as const;
type PersonFilter = (typeof PERSON_OPTIONS)[number];

const CATEGORY_COLORS: Record<string, string> = {
  Groceries: "#34C759",
  Restaurant: "#FF9500",
  Flight: "#007AFF",
  Hotel: "#5AC8FA",
  Transport: "#AF52DE",
  Utilities: "#FF3B30",
  Shopping: "#FF2D55",
  Healthcare: "#64D2FF",
  Entertainment: "#FFCC00",
  Subscriptions: "#FF6B35",
  Other: "#8E8E93",
};

function categoryColor(type: string) {
  return CATEGORY_COLORS[type] ?? "#8E8E93";
}

const inputClass =
  "w-full px-3 py-2.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 transition-all";
const inputStyle: React.CSSProperties = {
  borderColor: "var(--ios-separator)",
  fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif",
};

// ─── Edit Sheet ───────────────────────────────────────────────────────────────

interface EditSheetProps {
  expense: Expense;
  onSave: (updated: Expense) => void;
  onClose: () => void;
}

function EditSheet({ expense, onSave, onClose }: EditSheetProps) {
  const [form, setForm] = useState({
    date: expense.date,
    vendor: expense.vendor ?? "",
    expense_type: expense.expense_type,
    expense_by: expense.expense_by,
    amount: String(expense.amount),
    tax: expense.tax != null ? String(expense.tax) : "",
    tip: expense.tip != null ? String(expense.tip) : "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof typeof form, val: string) =>
    setForm((prev) => ({ ...prev, [key]: val }));

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        date: form.date,
        vendor: form.vendor || null,
        expense_type: form.expense_type,
        expense_by: form.expense_by,
        amount: Number(form.amount),
        tax: form.tax === "" ? null : Number(form.tax),
        tip: form.tip === "" ? null : Number(form.tip),
      };
      const updated = await updateExpense(expense.id, payload);
      onSave(updated);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/40 z-40"
        onClick={onClose}
      />
      {/* Sheet */}
      <div
        className="fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-2xl p-4 max-h-[85vh] overflow-y-auto md:left-1/2 md:-translate-x-1/2 md:max-w-lg md:rounded-2xl md:bottom-4"
        style={{ boxShadow: "0 -4px 24px rgba(0,0,0,0.12)" }}
      >
        {/* Drag handle */}
        <div className="w-10 h-1 rounded-full bg-gray-200 mx-auto mb-4" />

        <h3 className="text-base font-semibold mb-4">Edit Transaction</h3>

        <div className="space-y-3">
          {/* Expense By — segmented */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
              Expense By
            </label>
            <div className="flex rounded-lg p-0.5" style={{ background: "rgba(118,118,128,0.12)" }}>
              {["Chiranjib", "Anurima", "Family"].map((opt) => (
                <button
                  key={opt}
                  onClick={() => set("expense_by", opt)}
                  className={`flex-1 py-1.5 px-2 rounded-md text-[13px] font-semibold transition-all duration-200 ${
                    form.expense_by === opt ? "segment-active text-black" : "text-gray-500"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">Date</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => set("date", e.target.value)}
              className={inputClass}
              style={inputStyle}
            />
          </div>

          {/* Vendor */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">Vendor</label>
            <input
              type="text"
              value={form.vendor}
              onChange={(e) => set("vendor", e.target.value)}
              placeholder="e.g. Whole Foods"
              className={inputClass}
              style={inputStyle}
            />
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">Category</label>
            <select
              value={form.expense_type}
              onChange={(e) => set("expense_type", e.target.value)}
              className={inputClass}
              style={inputStyle}
            >
              {EXPENSE_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {/* Amount / Tax / Tip */}
          <div className="grid grid-cols-3 gap-2">
            {(["amount", "tax", "tip"] as const).map((field) => (
              <div key={field} className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
                  {field.charAt(0).toUpperCase() + field.slice(1)}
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
                    value={form[field]}
                    onChange={(e) => set(field, e.target.value)}
                    placeholder="0"
                    className={`${inputClass} pl-6`}
                    style={inputStyle}
                  />
                </div>
              </div>
            ))}
          </div>

          {error && (
            <p className="text-xs font-medium" style={{ color: "var(--ios-red)" }}>{error}</p>
          )}

          {/* Actions */}
          <div className="space-y-2 pt-1 pb-safe">
            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full py-3 rounded-xl text-white font-semibold text-sm transition-transform active:scale-[0.98] disabled:opacity-60"
              style={{ background: "var(--ios-blue)" }}
            >
              {saving ? "Saving…" : "Save Changes"}
            </button>
            <button
              onClick={onClose}
              className="w-full py-2 text-sm font-medium"
              style={{ color: "var(--ios-secondary)" }}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Transaction Row ──────────────────────────────────────────────────────────

interface TransactionRowProps {
  expense: Expense;
  onEdit: (expense: Expense) => void;
  onDeleted: (id: number) => void;
}

function TransactionRow({ expense, onEdit, onDeleted }: TransactionRowProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteExpense(expense.id);
      setFadeOut(true);
      setTimeout(() => onDeleted(expense.id), 350);
    } catch {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const formattedDate = new Date(expense.date + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div
      className="bg-white rounded-2xl shadow-sm overflow-hidden transition-all duration-300"
      style={{ opacity: fadeOut ? 0 : 1, transform: fadeOut ? "scale(0.96)" : "scale(1)" }}
    >
      {/* Main content row */}
      <div className="flex items-start gap-3 p-4 pb-3">
        {/* Left side */}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate" style={{ color: "#1C1C1E" }}>
            {expense.vendor ?? "Unknown Vendor"}
          </p>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span
              className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
              style={{
                background: `${categoryColor(expense.expense_type)}1A`,
                color: categoryColor(expense.expense_type),
              }}
            >
              {expense.expense_type}
            </span>
            {expense.is_travel && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: "rgba(0,122,255,0.1)", color: "var(--ios-blue)" }}>
                Travel
              </span>
            )}
            <span className="text-[11px]" style={{ color: "var(--ios-secondary)" }}>
              {formattedDate}
            </span>
          </div>
          {expense.tags && expense.tags.length > 0 && (
            <div className="flex items-center gap-1 mt-1 flex-wrap">
              {expense.tags.map((tag) => (
                <span key={tag.id} className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ background: "rgba(175,82,222,0.1)", color: "#AF52DE" }}>
                  {tag.name}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right side */}
        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
          <span className="text-base font-bold" style={{ color: "var(--ios-blue)" }}>
            ${expense.amount.toFixed(2)}
          </span>
          <span
            className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
            style={{ background: "rgba(52,199,89,0.12)", color: "var(--ios-green)" }}
          >
            {expense.expense_by}
          </span>
        </div>
      </div>

      {/* Divider */}
      <div style={{ height: "0.5px", background: "var(--ios-separator)" }} />

      {/* Action row */}
      {confirmDelete ? (
        <div className="flex items-center justify-between px-4 py-2.5">
          <span className="text-xs font-medium" style={{ color: "var(--ios-secondary)" }}>
            Are you sure?
          </span>
          <div className="flex items-center gap-4">
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="text-sm font-semibold transition-transform active:scale-[0.98] disabled:opacity-60"
              style={{ color: "var(--ios-red)" }}
            >
              {deleting ? "Deleting…" : "Confirm Delete"}
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className="text-sm font-medium transition-transform active:scale-[0.98]"
              style={{ color: "var(--ios-secondary)" }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center px-4 py-2.5 gap-0">
          <button
            onClick={() => onEdit(expense)}
            className="flex-1 text-sm font-medium text-center transition-transform active:scale-[0.98]"
            style={{ color: "var(--ios-blue)" }}
          >
            Edit
          </button>
          <div style={{ width: "0.5px", height: 16, background: "var(--ios-separator)" }} />
          <button
            onClick={() => setConfirmDelete(true)}
            className="flex-1 text-sm font-medium text-center transition-transform active:scale-[0.98]"
            style={{ color: "var(--ios-red)" }}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function TransactionsPage() {
  const now = new Date();
  const [personFilter, setPersonFilter] = useState<PersonFilter>("All");
  const [monthIdx, setMonthIdx] = useState(now.getMonth()); // 0-based
  const [year, setYear] = useState(now.getFullYear());

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const PER_PAGE = 20;

  // Derive date range from month/year pickers
  const startDate = `${year}-${String(monthIdx + 1).padStart(2, "0")}-01`;
  const lastDay = new Date(year, monthIdx + 1, 0).getDate();
  const endDate = `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const fetchExpenses = useCallback(
    async (pageNum: number, replace: boolean) => {
      if (replace) setLoading(true);
      else setLoadingMore(true);
      try {
        const params: Parameters<typeof getExpenses>[0] = {
          page: pageNum,
          per_page: PER_PAGE,
          start_date: startDate,
          end_date: endDate,
        };
        if (personFilter !== "All") params.expense_by = personFilter;
        const data = await getExpenses(params);
        setTotal(data.total);
        if (replace) {
          setExpenses(data.expenses);
        } else {
          setExpenses((prev) => [...prev, ...data.expenses]);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [startDate, endDate, personFilter]
  );

  // Refetch from page 1 when filters change
  useEffect(() => {
    setPage(1);
    fetchExpenses(1, true);
  }, [fetchExpenses]);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchExpenses(nextPage, false);
  };

  const handleEdited = (updated: Expense) => {
    setExpenses((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    setEditingExpense(null);
  };

  const handleDeleted = (id: number) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    setTotal((t) => t - 1);
  };

  const handleClear = () => {
    setPersonFilter("All");
    setMonthIdx(now.getMonth());
    setYear(now.getFullYear());
  };

  const hasMore = expenses.length < total;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Transactions</h1>
        <button
          onClick={handleClear}
          className="text-sm font-medium transition-opacity active:opacity-60"
          style={{ color: "var(--ios-blue)" }}
        >
          Clear
        </button>
      </div>

      {/* Filter card */}
      <div className="bg-white rounded-2xl shadow-sm p-4 space-y-3">
        {/* Person segmented control — includes "All" */}
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Person</p>
          <div className="flex rounded-lg p-0.5" style={{ background: "rgba(118,118,128,0.12)" }}>
            {PERSON_OPTIONS.map((opt) => (
              <button
                key={opt}
                onClick={() => setPersonFilter(opt)}
                className={`flex-1 py-1.5 px-1 rounded-md text-[12px] font-semibold transition-all duration-200 ${
                  personFilter === opt ? "segment-active text-black" : "text-gray-500"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {/* Month picker */}
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Month</p>
          <div className="flex items-center justify-between">
            <button
              onClick={() => {
                if (monthIdx === 0) {
                  setMonthIdx(11);
                  setYear((y) => y - 1);
                } else {
                  setMonthIdx((m) => m - 1);
                }
              }}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-transform active:scale-[0.92]"
              style={{ background: "rgba(0,122,255,0.1)" }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ios-blue)" strokeWidth="2.5">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <span className="text-base font-semibold">
              {MONTH_NAMES[monthIdx]}
            </span>
            <button
              onClick={() => {
                if (monthIdx === 11) {
                  setMonthIdx(0);
                  setYear((y) => y + 1);
                } else {
                  setMonthIdx((m) => m + 1);
                }
              }}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-transform active:scale-[0.92]"
              style={{ background: "rgba(0,122,255,0.1)" }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ios-blue)" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Year picker */}
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Year</p>
          <div className="flex items-center justify-between">
            <button
              onClick={() => setYear((y) => y - 1)}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-transform active:scale-[0.92]"
              style={{ background: "rgba(0,122,255,0.1)" }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ios-blue)" strokeWidth="2.5">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <span className="text-base font-semibold w-12 text-center">{year}</span>
            <button
              onClick={() => setYear((y) => y + 1)}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-transform active:scale-[0.92]"
              style={{ background: "rgba(0,122,255,0.1)" }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ios-blue)" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Count label */}
      {!loading && (
        <p className="text-xs px-1" style={{ color: "var(--ios-secondary)" }}>
          {total === 0 ? "No transactions" : `${total} transaction${total !== 1 ? "s" : ""}`}
        </p>
      )}

      {/* Transaction list */}
      {loading ? (
        <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl shadow-sm h-24 animate-pulse" />
          ))}
        </div>
      ) : expenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-2">
          <p className="text-base font-semibold" style={{ color: "#1C1C1E" }}>
            No transactions found
          </p>
          <p className="text-sm text-center" style={{ color: "var(--ios-secondary)" }}>
            Try adjusting the filters or add expenses via the Upload tab.
          </p>
        </div>
      ) : (
        <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
          {expenses.map((expense) => (
            <TransactionRow
              key={expense.id}
              expense={expense}
              onEdit={setEditingExpense}
              onDeleted={handleDeleted}
            />
          ))}
        </div>
      )}

      {/* Load more */}
      {hasMore && !loading && (
        <button
          onClick={handleLoadMore}
          disabled={loadingMore}
          className="w-full py-3 rounded-2xl text-sm font-semibold transition-transform active:scale-[0.98] disabled:opacity-60"
          style={{ background: "rgba(0,122,255,0.1)", color: "var(--ios-blue)" }}
        >
          {loadingMore ? "Loading…" : `Load more (${total - expenses.length} remaining)`}
        </button>
      )}

      {/* Bottom padding for tab bar */}
      <div className="h-4" />

      {/* Edit sheet */}
      {editingExpense && (
        <EditSheet
          expense={editingExpense}
          onSave={handleEdited}
          onClose={() => setEditingExpense(null)}
        />
      )}
    </div>
  );
}
