from __future__ import annotations

import os
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from sqlmodel import select

from app.config import settings
from app.database import get_db
from app.models.tag import Tag, ExpenseTag
from app.schemas.expense import TagCreate, TagUpdate, TagResponse

router = APIRouter(prefix="/tags", tags=["tags"])


@router.get("", response_model=list[TagResponse])
def list_tags(db: Session = Depends(get_db)):
    stmt = select(Tag).order_by(Tag.date_from.desc().nullslast(), Tag.created_at.desc())
    tags = db.execute(stmt).scalars().all()
    return tags


@router.get("/{tag_id}", response_model=TagResponse)
def get_tag(tag_id: int, db: Session = Depends(get_db)):
    tag = db.get(Tag, tag_id)
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found")
    return tag


@router.post("", response_model=TagResponse, status_code=201)
def create_tag(data: TagCreate, db: Session = Depends(get_db)):
    existing = db.execute(select(Tag).where(Tag.name == data.name)).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=409, detail="Tag with this name already exists")
    tag = Tag(**data.model_dump())
    db.add(tag)
    db.commit()
    db.refresh(tag)
    return tag


@router.put("/{tag_id}", response_model=TagResponse)
def update_tag(tag_id: int, data: TagUpdate, db: Session = Depends(get_db)):
    tag = db.get(Tag, tag_id)
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found")
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(tag, key, value)
    tag.updated_at = datetime.utcnow().isoformat()
    db.commit()
    db.refresh(tag)
    return tag


@router.post("/{tag_id}/image", response_model=TagResponse)
async def upload_tag_image(tag_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    tag = db.get(Tag, tag_id)
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found")

    ext = os.path.splitext(file.filename or "image.jpg")[1] or ".jpg"
    filename = f"{uuid.uuid4()}{ext}"
    filepath = os.path.join(settings.tag_image_dir, filename)

    contents = await file.read()
    with open(filepath, "wb") as f:
        f.write(contents)

    # Remove old image if exists
    if tag.image_path:
        old_path = os.path.join(settings.tag_image_dir, os.path.basename(tag.image_path))
        if os.path.exists(old_path):
            os.remove(old_path)

    tag.image_path = f"/tag-images/{filename}"
    tag.updated_at = datetime.utcnow().isoformat()
    db.commit()
    db.refresh(tag)
    return tag


@router.delete("/{tag_id}", status_code=204)
def delete_tag(tag_id: int, db: Session = Depends(get_db)):
    tag = db.get(Tag, tag_id)
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found")
    # Delete junction rows
    db.execute(
        ExpenseTag.__table__.delete().where(ExpenseTag.tag_id == tag_id)
    )
    # Delete image file
    if tag.image_path:
        img_path = os.path.join(settings.tag_image_dir, os.path.basename(tag.image_path))
        if os.path.exists(img_path):
            os.remove(img_path)
    db.delete(tag)
    db.commit()
