from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from sqlmodel import select
from typing import Optional, List
from datetime import date, datetime

from app.database import get_db
from app.models.expense import Expense
from app.models.tag import Tag, ExpenseTag
from app.schemas.expense import (
    ExpenseCreate,
    ExpenseUpdate,
    ExpenseResponse,
    ExpenseListResponse,
    TagResponse,
)

router = APIRouter(prefix="/expenses", tags=["expenses"])


def _get_tags_for_expense(db: Session, expense_id: int) -> List[TagResponse]:
    stmt = (
        select(Tag)
        .join(ExpenseTag, ExpenseTag.tag_id == Tag.id)
        .where(ExpenseTag.expense_id == expense_id)
    )
    tags = db.execute(stmt).scalars().all()
    return [TagResponse.model_validate(t) for t in tags]


def _sync_expense_tags(db: Session, expense_id: int, tag_ids: List[int]):
    # Remove old associations
    db.execute(
        ExpenseTag.__table__.delete().where(ExpenseTag.expense_id == expense_id)
    )
    # Add new associations
    for tid in tag_ids:
        db.add(ExpenseTag(expense_id=expense_id, tag_id=tid))


def _expense_to_response(db: Session, expense: Expense) -> dict:
    data = {c: getattr(expense, c) for c in Expense.model_fields}
    data["tags"] = _get_tags_for_expense(db, expense.id)
    return data


@router.get("", response_model=ExpenseListResponse)
def list_expenses(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    expense_by: Optional[str] = None,
    expense_type: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    tag_id: Optional[int] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Expense)

    if expense_by:
        query = query.filter(Expense.expense_by == expense_by)
    if expense_type:
        query = query.filter(Expense.expense_type == expense_type)
    if start_date:
        query = query.filter(Expense.date >= start_date)
    if end_date:
        query = query.filter(Expense.date <= end_date)
    if tag_id:
        query = query.join(ExpenseTag, ExpenseTag.expense_id == Expense.id).filter(
            ExpenseTag.tag_id == tag_id
        )

    total = query.count()
    expenses = (
        query.order_by(desc(Expense.date), desc(Expense.created_at))
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    return ExpenseListResponse(
        expenses=[_expense_to_response(db, e) for e in expenses],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.get("/{expense_id}", response_model=ExpenseResponse)
def get_expense(expense_id: int, db: Session = Depends(get_db)):
    expense = db.query(Expense).filter(Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return _expense_to_response(db, expense)


@router.post("", response_model=ExpenseResponse, status_code=201)
def create_expense(data: ExpenseCreate, db: Session = Depends(get_db)):
    tag_ids = data.tag_ids or []
    expense_data = data.model_dump(exclude={"tag_ids"})
    expense = Expense(**expense_data)
    db.add(expense)
    db.commit()
    db.refresh(expense)

    if tag_ids:
        _sync_expense_tags(db, expense.id, tag_ids)
        db.commit()

    return _expense_to_response(db, expense)


@router.put("/{expense_id}", response_model=ExpenseResponse)
def update_expense(
    expense_id: int, data: ExpenseUpdate, db: Session = Depends(get_db)
):
    expense = db.query(Expense).filter(Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")

    update_data = data.model_dump(exclude_unset=True)
    tag_ids = update_data.pop("tag_ids", None)

    for key, value in update_data.items():
        setattr(expense, key, value)
    expense.updated_at = datetime.utcnow().isoformat()

    if tag_ids is not None:
        _sync_expense_tags(db, expense.id, tag_ids)

    db.commit()
    db.refresh(expense)
    return _expense_to_response(db, expense)


@router.delete("/{expense_id}", status_code=204)
def delete_expense(expense_id: int, db: Session = Depends(get_db)):
    expense = db.query(Expense).filter(Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    # Clean up tag associations
    db.execute(
        ExpenseTag.__table__.delete().where(ExpenseTag.expense_id == expense_id)
    )
    db.delete(expense)
    db.commit()
