import json
import uuid
import os
from datetime import datetime

from fastapi import APIRouter, Depends, File, Form, UploadFile, HTTPException
from sqlalchemy.orm import Session
from sqlmodel import select

from app.config import settings
from app.database import get_db
from app.models.expense import Expense
from app.models.tag import Tag, ExpenseTag
from app.schemas.expense import ExpenseResponse, ParsedReceiptResponse, TagResponse
from app.utils.image import validate_image, resize_image
from app.services.ocr_client import extract_text, is_ocr_sufficient
from app.services.receipt_parser import parse_receipt

router = APIRouter(prefix="/upload", tags=["upload"])


def _get_tags_for_expense(db: Session, expense_id: int) -> list[TagResponse]:
    stmt = (
        select(Tag)
        .join(ExpenseTag, ExpenseTag.tag_id == Tag.id)
        .where(ExpenseTag.expense_id == expense_id)
    )
    tags = db.execute(stmt).scalars().all()
    return [TagResponse.model_validate(t) for t in tags]


def _expense_to_response(db: Session, expense: Expense) -> dict:
    data = {c: getattr(expense, c) for c in Expense.model_fields}
    data["tags"] = _get_tags_for_expense(db, expense.id)
    return data


@router.post("", response_model=ExpenseResponse, status_code=201)
async def upload_receipt(
    file: UploadFile = File(...),
    expense_by: str = Form(...),
    db: Session = Depends(get_db),
):
    # Validate expense_by
    if expense_by not in ("Chiranjib", "Anurima", "Family"):
        raise HTTPException(status_code=400, detail="expense_by must be Chiranjib, Anurima, or Family")

    # Read and validate image
    image_bytes = await file.read()
    try:
        validate_image(file.content_type, len(image_bytes), settings.max_upload_size_mb)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Resize for API efficiency
    resized = resize_image(image_bytes)

    # Step 1: Try LiteParse OCR
    ocr_text = await extract_text(resized, file.filename or "receipt.jpg", file.content_type)

    # Step 2: Parse with AI (text mode if OCR is good, vision fallback)
    parsed = await parse_receipt(
        image_bytes=resized,
        media_type=file.content_type,
        ocr_text=ocr_text if is_ocr_sufficient(ocr_text) else None,
    )

    # Check for parse errors
    if "error" in parsed and parsed.get("total", 0) == 0:
        raise HTTPException(
            status_code=422,
            detail={
                "message": "Could not parse receipt",
                "parse_error": parsed.get("error"),
                "ocr_text": ocr_text,
            },
        )

    # Save original image
    ext = file.content_type.split("/")[-1].replace("jpeg", "jpg")
    image_filename = f"{uuid.uuid4()}.{ext}"
    image_path = os.path.join(settings.upload_dir, image_filename)
    with open(image_path, "wb") as f:
        f.write(image_bytes)

    # Build expense record
    items = parsed.get("items")
    expense = Expense(
        date=parsed.get("date") or datetime.utcnow().strftime("%Y-%m-%d"),
        time=parsed.get("time"),
        expense_type=parsed.get("expense_type") or "Other",
        expense_by=expense_by,
        amount=parsed.get("total") or 0,
        expense_details=parsed.get("vendor") or parsed.get("notes"),
        vendor=parsed.get("vendor"),
        tax=parsed.get("tax"),
        tip=parsed.get("tip"),
        items_json=json.dumps(items) if items else None,
        receipt_image_path=f"/receipts/{image_filename}",
        raw_parse_json=json.dumps(parsed),
        is_travel=bool(parsed.get("is_travel", False)),
    )

    db.add(expense)
    db.commit()
    db.refresh(expense)
    return _expense_to_response(db, expense)


@router.post("/parse", response_model=ParsedReceiptResponse, status_code=200)
async def parse_receipt_only(
    file: UploadFile = File(...),
    expense_by: str = Form(...),
):
    """Parse a receipt image and return structured data WITHOUT saving to DB."""
    if expense_by not in ("Chiranjib", "Anurima", "Family"):
        raise HTTPException(status_code=400, detail="expense_by must be Chiranjib, Anurima, or Family")

    image_bytes = await file.read()
    try:
        validate_image(file.content_type, len(image_bytes), settings.max_upload_size_mb)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    resized = resize_image(image_bytes)
    ocr_text = await extract_text(resized, file.filename or "receipt.jpg", file.content_type)
    parsed = await parse_receipt(
        image_bytes=resized,
        media_type=file.content_type,
        ocr_text=ocr_text if is_ocr_sufficient(ocr_text) else None,
    )

    if "error" in parsed and parsed.get("total", 0) == 0:
        raise HTTPException(
            status_code=422,
            detail={"message": "Could not parse receipt", "parse_error": parsed.get("error")},
        )

    return ParsedReceiptResponse(
        date=parsed.get("date") or datetime.utcnow().strftime("%Y-%m-%d"),
        time=parsed.get("time"),
        vendor=parsed.get("vendor"),
        expense_type=parsed.get("expense_type") or "Other",
        expense_by=expense_by,
        amount=parsed.get("total") or 0,
        tax=parsed.get("tax"),
        tip=parsed.get("tip"),
        items=parsed.get("items") or [],
        notes=parsed.get("notes"),
        is_travel=bool(parsed.get("is_travel", False)),
    )


@router.post("/parse-text", response_model=ParsedReceiptResponse, status_code=200)
async def parse_text_description(
    text: str = Form(...),
    expense_by: str = Form(...),
):
    """Parse a natural language expense description via AI, without saving to DB."""
    if expense_by not in ("Chiranjib", "Anurima", "Family"):
        raise HTTPException(status_code=400, detail="expense_by must be Chiranjib, Anurima, or Family")

    if not text or not text.strip():
        raise HTTPException(status_code=400, detail="text description is required")

    parsed = await parse_receipt(
        image_bytes=b"",
        media_type="text/plain",
        ocr_text=text.strip(),
    )

    if "error" in parsed and parsed.get("total", 0) == 0:
        raise HTTPException(
            status_code=422,
            detail={"message": "Could not parse expense description", "parse_error": parsed.get("error")},
        )

    return ParsedReceiptResponse(
        date=parsed.get("date") or datetime.utcnow().strftime("%Y-%m-%d"),
        time=parsed.get("time"),
        vendor=parsed.get("vendor"),
        expense_type=parsed.get("expense_type") or "Other",
        expense_by=expense_by,
        amount=parsed.get("total") or 0,
        tax=parsed.get("tax"),
        tip=parsed.get("tip"),
        items=parsed.get("items") or [],
        notes=parsed.get("notes"),
        is_travel=bool(parsed.get("is_travel", False)),
        tag_names=parsed.get("tag_names"),
    )
