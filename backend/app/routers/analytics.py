from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from sqlmodel import select
from typing import Optional, List
from datetime import datetime

from app.database import get_db
from app.models.expense import Expense
from app.models.tag import Tag, ExpenseTag

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/monthly-summary")
def monthly_summary(
    year: int = Query(default_factory=lambda: datetime.utcnow().year),
    db: Session = Depends(get_db),
):
    """Monthly totals for a given year, broken down by person."""
    results = (
        db.query(
            func.substr(Expense.date, 6, 2).label("month"),
            Expense.expense_by,
            func.sum(Expense.amount).label("total"),
            func.count(Expense.id).label("count"),
        )
        .filter(func.substr(Expense.date, 1, 4) == str(year))
        .group_by("month", Expense.expense_by)
        .order_by("month")
        .all()
    )

    months = {}
    for row in results:
        m = row.month
        if m not in months:
            months[m] = {"month": int(m), "total": 0, "count": 0, "by_person": {}}
        months[m]["total"] += row.total
        months[m]["count"] += row.count
        months[m]["by_person"][row.expense_by] = round(row.total, 2)

    # Fill missing months
    data = []
    for i in range(1, 13):
        key = f"{i:02d}"
        if key in months:
            entry = months[key]
            entry["total"] = round(entry["total"], 2)
            data.append(entry)
        else:
            data.append({"month": i, "total": 0, "count": 0, "by_person": {}})

    return {"year": year, "data": data}


@router.get("/by-category")
def by_category(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """Totals per expense type."""
    query = db.query(
        Expense.expense_type,
        func.sum(Expense.amount).label("total"),
        func.count(Expense.id).label("count"),
    )
    if start_date:
        query = query.filter(Expense.date >= start_date)
    if end_date:
        query = query.filter(Expense.date <= end_date)

    results = query.group_by(Expense.expense_type).order_by(func.sum(Expense.amount).desc()).all()

    return {
        "data": [
            {"category": r.expense_type, "total": round(r.total, 2), "count": r.count}
            for r in results
        ]
    }


@router.get("/by-person")
def by_person(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """Totals per person."""
    query = db.query(
        Expense.expense_by,
        func.sum(Expense.amount).label("total"),
        func.count(Expense.id).label("count"),
    )
    if start_date:
        query = query.filter(Expense.date >= start_date)
    if end_date:
        query = query.filter(Expense.date <= end_date)

    results = query.group_by(Expense.expense_by).all()

    return {
        "data": [
            {"person": r.expense_by, "total": round(r.total, 2), "count": r.count}
            for r in results
        ]
    }


@router.get("/top-vendors")
def top_vendors(
    limit: int = Query(10, ge=1, le=50),
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """Top vendors by total spend."""
    query = db.query(
        Expense.vendor,
        func.sum(Expense.amount).label("total"),
        func.count(Expense.id).label("count"),
    ).filter(Expense.vendor.isnot(None))

    if start_date:
        query = query.filter(Expense.date >= start_date)
    if end_date:
        query = query.filter(Expense.date <= end_date)

    results = (
        query.group_by(Expense.vendor)
        .order_by(func.sum(Expense.amount).desc())
        .limit(limit)
        .all()
    )

    return {
        "data": [
            {"vendor": r.vendor, "total": round(r.total, 2), "count": r.count}
            for r in results
        ]
    }


@router.get("/daily-trend")
def daily_trend(
    month: str = Query(..., description="YYYY-MM format"),
    db: Session = Depends(get_db),
):
    """Daily spending for a given month."""
    results = (
        db.query(
            Expense.date,
            func.sum(Expense.amount).label("total"),
            func.count(Expense.id).label("count"),
        )
        .filter(func.substr(Expense.date, 1, 7) == month)
        .group_by(Expense.date)
        .order_by(Expense.date)
        .all()
    )

    return {
        "month": month,
        "data": [
            {"date": r.date, "total": round(r.total, 2), "count": r.count}
            for r in results
        ],
    }


@router.get("/summary")
def summary_stats(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """Summary statistics for the date range."""
    query = db.query(Expense)
    if start_date:
        query = query.filter(Expense.date >= start_date)
    if end_date:
        query = query.filter(Expense.date <= end_date)

    expenses = query.all()

    if not expenses:
        return {"total_spend": 0, "avg_per_day": 0, "highest": 0, "count": 0}

    total = sum(e.amount for e in expenses)
    dates = set(e.date for e in expenses)
    num_days = max(len(dates), 1)

    return {
        "total_spend": round(total, 2),
        "avg_per_day": round(total / num_days, 2),
        "highest": round(max(e.amount for e in expenses), 2),
        "count": len(expenses),
    }


def _tag_analytics(db: Session, tag: Tag) -> dict:
    """Compute analytics for a single tag."""
    query = (
        db.query(Expense)
        .join(ExpenseTag, ExpenseTag.expense_id == Expense.id)
        .filter(ExpenseTag.tag_id == tag.id)
    )
    expenses = query.all()

    if not expenses:
        return {
            "tag": {
                "id": tag.id, "name": tag.name, "description": tag.description,
                "image_path": tag.image_path, "date_from": tag.date_from,
                "date_to": tag.date_to,
            },
            "total_spend": 0, "count": 0, "avg_per_day": 0,
            "by_category": [], "by_person": [],
        }

    total = sum(e.amount for e in expenses)
    dates = set(e.date for e in expenses)
    num_days = max(len(dates), 1)

    # Category breakdown
    cat_totals: dict[str, dict] = {}
    for e in expenses:
        cat = e.expense_type
        if cat not in cat_totals:
            cat_totals[cat] = {"category": cat, "total": 0, "count": 0}
        cat_totals[cat]["total"] += e.amount
        cat_totals[cat]["count"] += 1

    # Person breakdown
    person_totals: dict[str, dict] = {}
    for e in expenses:
        p = e.expense_by
        if p not in person_totals:
            person_totals[p] = {"person": p, "total": 0, "count": 0}
        person_totals[p]["total"] += e.amount
        person_totals[p]["count"] += 1

    return {
        "tag": {
            "id": tag.id, "name": tag.name, "description": tag.description,
            "image_path": tag.image_path, "date_from": tag.date_from,
            "date_to": tag.date_to,
        },
        "total_spend": round(total, 2),
        "count": len(expenses),
        "avg_per_day": round(total / num_days, 2),
        "by_category": [
            {**v, "total": round(v["total"], 2)}
            for v in sorted(cat_totals.values(), key=lambda x: x["total"], reverse=True)
        ],
        "by_person": [
            {**v, "total": round(v["total"], 2)}
            for v in person_totals.values()
        ],
    }


@router.get("/by-tag")
def analytics_by_tag(db: Session = Depends(get_db)):
    """Analytics for all tags, sorted by date range."""
    tags = db.execute(
        select(Tag).order_by(Tag.date_from.desc().nullslast(), Tag.created_at.desc())
    ).scalars().all()
    return {"data": [_tag_analytics(db, t) for t in tags]}


@router.get("/by-tag/{tag_id}")
def analytics_by_tag_detail(tag_id: int, db: Session = Depends(get_db)):
    """Detailed analytics for a single tag."""
    tag = db.get(Tag, tag_id)
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found")
    return _tag_analytics(db, tag)
