import type { Expense, ParsedReceiptData, ParsedExpenseListResponse, Tag, TagAnalytics } from "./types";

const API_BASE = "/api";

export async function parseTextDescription(text: string, expenseBy: string): Promise<ParsedReceiptData> {
  const form = new FormData();
  form.append("text", text);
  form.append("expense_by", expenseBy);
  const res = await fetch(`${API_BASE}/upload/parse-text`, { method: "POST", body: form });
  if (!res.ok) throw new Error((await res.json()).detail?.message || "Could not parse description");
  return res.json();
}

export async function parseReceiptOnly(file: File, expenseBy: string): Promise<ParsedReceiptData> {
  const form = new FormData();
  form.append("file", file);
  form.append("expense_by", expenseBy);
  const res = await fetch(`${API_BASE}/upload/parse`, { method: "POST", body: form });
  if (!res.ok) throw new Error((await res.json()).detail?.message || "Parse failed");
  return res.json();
}

export async function createExpense(data: Partial<Expense> & { tag_ids?: number[] }): Promise<Expense> {
  const res = await fetch(`${API_BASE}/expenses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to save expense");
  return res.json();
}

export async function uploadReceipt(file: File, expenseBy: string) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("expense_by", expenseBy);

  const res = await fetch(`${API_BASE}/upload`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Upload failed" }));
    throw new Error(typeof err.detail === "string" ? err.detail : JSON.stringify(err.detail));
  }

  return res.json();
}

export async function getExpenses(params?: {
  page?: number;
  per_page?: number;
  expense_by?: string;
  expense_type?: string;
  start_date?: string;
  end_date?: string;
  tag_id?: number;
}) {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        searchParams.set(key, String(val));
      }
    });
  }

  const res = await fetch(`${API_BASE}/expenses?${searchParams}`);
  if (!res.ok) throw new Error("Failed to fetch expenses");
  return res.json();
}

export async function updateExpense(id: number, data: Record<string, unknown>) {
  const res = await fetch(`${API_BASE}/expenses/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update expense");
  return res.json();
}

export async function deleteExpense(id: number) {
  const res = await fetch(`${API_BASE}/expenses/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete expense");
}

export async function getAnalytics(endpoint: string, params?: Record<string, string>) {
  const searchParams = new URLSearchParams(params || {});
  const res = await fetch(`${API_BASE}/analytics/${endpoint}?${searchParams}`);
  if (!res.ok) throw new Error("Failed to fetch analytics");
  return res.json();
}

// ── Tags API ──────────────────────────────────────────────

export async function getTags(): Promise<Tag[]> {
  const res = await fetch(`${API_BASE}/tags`);
  if (!res.ok) throw new Error("Failed to fetch tags");
  return res.json();
}

export async function createTag(data: { name: string; description?: string; date_from?: string; date_to?: string }): Promise<Tag> {
  const res = await fetch(`${API_BASE}/tags`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Failed to create tag" }));
    throw new Error(typeof err.detail === "string" ? err.detail : "Failed to create tag");
  }
  return res.json();
}

export async function updateTag(id: number, data: Record<string, unknown>): Promise<Tag> {
  const res = await fetch(`${API_BASE}/tags/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update tag");
  return res.json();
}

export async function uploadTagImage(tagId: number, file: File): Promise<Tag> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE}/tags/${tagId}/image`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error("Failed to upload tag image");
  return res.json();
}

export async function deleteTag(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/tags/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete tag");
}

export async function getTagAnalytics(): Promise<{ data: TagAnalytics[] }> {
  const res = await fetch(`${API_BASE}/analytics/by-tag`);
  if (!res.ok) throw new Error("Failed to fetch tag analytics");
  return res.json();
}

export async function getTagAnalyticsDetail(tagId: number): Promise<TagAnalytics> {
  const res = await fetch(`${API_BASE}/analytics/by-tag/${tagId}`);
  if (!res.ok) throw new Error("Failed to fetch tag analytics");
  return res.json();
}
