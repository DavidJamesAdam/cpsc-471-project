from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import engine, get_db
from typing import List
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from uuid import UUID

from utils.get_current_user import get_current_user

import models, schemas, auth

models.Base.metadata.create_all(bind=engine)

router = APIRouter(
  tags=["Ingredients"]
)

# Create new ingredient
@router.post("/ingredients/", response_model=schemas.IngredientCreate, description="Creates an ingredient.")
async def create_ingredient(ingredient: schemas.Ingredient, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
  db_ingredient = db.query(models.Ingredient).filter(models.Ingredient.ingredient_type == ingredient.ingredient_type).first()
  if db_ingredient:
    raise HTTPException(status_code=400, detail="Ingredient already exists")

  current_user_id = current_user.user_id
  new_db_ingredient = models.Ingredient(
    ingredient_type = ingredient.ingredient_type,
    user_id = current_user_id
  )

  db.add(new_db_ingredient)
  db.commit()
  db.refresh(new_db_ingredient)

  return new_db_ingredient

# Gets all ingredients
@router.get("/ingredients/", response_model=List[schemas.Ingredient], description="Gets all ingredients from database.")
async def get_all_ingredients(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    ingredients = db.query(models.Ingredient).offset(skip).limit(limit).all()
    return ingredients

# TODO: Update name of ingredient (admin only)

# TODO: Delete ingredient from DB (admin only)