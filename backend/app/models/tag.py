from __future__ import annotations

from sqlmodel import SQLModel, Field
from typing import Optional
from datetime import datetime


class Tag(SQLModel, table=True):
    __tablename__ = "tags"

    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True, unique=True)
    description: Optional[str] = Field(default=None)
    image_path: Optional[str] = Field(default=None)
    date_from: Optional[str] = Field(default=None)  # ISO YYYY-MM-DD
    date_to: Optional[str] = Field(default=None)  # ISO YYYY-MM-DD
    created_at: Optional[str] = Field(
        default_factory=lambda: datetime.utcnow().isoformat()
    )
    updated_at: Optional[str] = Field(
        default_factory=lambda: datetime.utcnow().isoformat()
    )


class ExpenseTag(SQLModel, table=True):
    __tablename__ = "expense_tags"

    expense_id: int = Field(foreign_key="expenses.id", primary_key=True)
    tag_id: int = Field(foreign_key="tags.id", primary_key=True)
