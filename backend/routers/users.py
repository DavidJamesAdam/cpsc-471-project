from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import engine, get_db

import models, schemas

router = APIRouter()

@router.get("/users/")
async def get_user():


@router.post("/users/", response_model=schemas.User)
async def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = models.User(**user.model_dump(exclude_unset=True))
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user