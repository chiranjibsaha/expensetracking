export interface Tag {
  id: number;
  name: string;
  description: string | null;
  image_path: string | null;
  date_from: string | null;
  date_to: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface Expense {
  id: number;
  date: string;
  time: string | null;
  expense_type: string;
  expense_by: string;
  amount: number;
  expense_details: string | null;
  vendor: string | null;
  tax: number | null;
  tip: number | null;
  items_json: string | null;
  receipt_image_path: string | null;
  is_travel: boolean;
  tags: Tag[];
  created_at: string | null;
  updated_at: string | null;
}

export interface ExpenseListResponse {
  expenses: Expense[];
  total: number;
  page: number;
  per_page: number;
}

export interface ParsedItem {
  name: string;
  quantity: number | null;
  price: number | null;
}

export type ExpenseBy = "Chiranjib" | "Anurima" | "Family";

export interface ParsedReceiptData {
  date: string;
  time: string | null;
  vendor: string | null;
  expense_type: string;
  expense_by: string;
  amount: number;
  tax: number | null;
  tip: number | null;
  items: ParsedItem[];
  notes: string | null;
  is_travel: boolean;
  tag_names: string[] | null;
}

export interface ParsedExpenseRow extends ParsedReceiptData {
  missing_fields: string[];
}

export interface ParsedExpenseListResponse {
  expenses: ParsedExpenseRow[];
}

export const EXPENSE_TYPES = [
  "Groceries",
  "Restaurant",
  "Flight",
  "Hotel",
  "Transport",
  "Utilities",
  "Shopping",
  "Healthcare",
  "Entertainment",
  "Subscriptions",
  "Other",
] as const;

export interface TagAnalytics {
  tag: Tag;
  total_spend: number;
  count: number;
  avg_per_day: number;
  by_category: { category: string; total: number; count: number }[];
  by_person: { person: string; total: number; count: number }[];
}
