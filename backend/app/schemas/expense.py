from __future__ import annotations

from pydantic import BaseModel
from typing import Optional, List


# ── Tag schemas ──────────────────────────────────────────────


class TagCreate(BaseModel):
    name: str
    description: Optional[str] = None
    date_from: Optional[str] = None
    date_to: Optional[str] = None


class TagUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    date_from: Optional[str] = None
    date_to: Optional[str] = None


class TagResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    image_path: Optional[str] = None
    date_from: Optional[str] = None
    date_to: Optional[str] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None

    class Config:
        from_attributes = True


# ── Expense schemas ──────────────────────────────────────────


class ExpenseCreate(BaseModel):
    date: str  # YYYY-MM-DD
    time: Optional[str] = None  # HH:MM
    expense_type: str
    expense_by: str
    amount: float
    expense_details: Optional[str] = None
    vendor: Optional[str] = None
    tax: Optional[float] = None
    tip: Optional[float] = None
    items_json: Optional[str] = None
    is_travel: bool = False
    tag_ids: Optional[List[int]] = None


class ExpenseUpdate(BaseModel):
    date: Optional[str] = None
    time: Optional[str] = None
    expense_type: Optional[str] = None
    expense_by: Optional[str] = None
    amount: Optional[float] = None
    expense_details: Optional[str] = None
    vendor: Optional[str] = None
    tax: Optional[float] = None
    tip: Optional[float] = None
    items_json: Optional[str] = None
    is_travel: Optional[bool] = None
    tag_ids: Optional[List[int]] = None


class ExpenseResponse(BaseModel):
    id: int
    date: str
    time: Optional[str] = None
    expense_type: str
    expense_by: str
    amount: float
    expense_details: Optional[str] = None
    vendor: Optional[str] = None
    tax: Optional[float] = None
    tip: Optional[float] = None
    items_json: Optional[str] = None
    receipt_image_path: Optional[str] = None
    is_travel: bool = False
    tags: List[TagResponse] = []
    created_at: Optional[str] = None
    updated_at: Optional[str] = None

    class Config:
        from_attributes = True


class ExpenseListResponse(BaseModel):
    expenses: List[ExpenseResponse]
    total: int
    page: int
    per_page: int


class ParsedReceiptResponse(BaseModel):
    date: str
    time: Optional[str] = None
    vendor: Optional[str] = None
    expense_type: str
    expense_by: str
    amount: float
    tax: Optional[float] = None
    tip: Optional[float] = None
    items: List[dict] = []
    notes: Optional[str] = None
    is_travel: bool = False
    tag_names: Optional[List[str]] = None


class ParsedExpenseRow(BaseModel):
    """Single expense row from multi-expense parsing."""
    date: str
    time: Optional[str] = None
    vendor: Optional[str] = None
    expense_type: str
    expense_by: str
    amount: float
    tax: Optional[float] = None
    tip: Optional[float] = None
    items: List[dict] = []
    notes: Optional[str] = None
    is_travel: bool = False
    tag_names: Optional[List[str]] = None
    missing_fields: List[str] = []  # ["amount", "expense_type"] if required fields are null


class ParsedExpenseListResponse(BaseModel):
    """Response from multi-expense text parsing."""
    expenses: List[ParsedExpenseRow]
