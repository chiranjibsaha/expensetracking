from __future__ import annotations

from sqlmodel import SQLModel, Field, Column
from typing import Optional
from datetime import date as date_type, datetime
import sqlalchemy as sa


class Expense(SQLModel, table=True):
    __tablename__ = "expenses"

    id: Optional[int] = Field(default=None, primary_key=True)
    date: str = Field(index=True)  # ISO format YYYY-MM-DD
    time: Optional[str] = Field(default=None)  # HH:MM
    expense_type: str = Field(index=True)
    expense_by: str = Field(index=True)
    amount: float = Field()
    expense_details: Optional[str] = Field(default=None)
    vendor: Optional[str] = Field(default=None)
    tax: Optional[float] = Field(default=None)
    tip: Optional[float] = Field(default=None)
    items_json: Optional[str] = Field(default=None)
    receipt_image_path: Optional[str] = Field(default=None)
    raw_parse_json: Optional[str] = Field(default=None)
    is_travel: bool = Field(default=False)
    created_at: Optional[str] = Field(
        default_factory=lambda: datetime.utcnow().isoformat()
    )
    updated_at: Optional[str] = Field(
        default_factory=lambda: datetime.utcnow().isoformat()
    )
