from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.models.issue import IssueCategory
from app.schemas.issue import IssueCategoryOut

router = APIRouter()

@router.get("", response_model=List[IssueCategoryOut])
def get_categories(db: Session = Depends(get_db)):
    return db.query(IssueCategory).all()

