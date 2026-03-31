from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import engine, get_db
from typing import List
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from uuid import UUID

from utils.get_current_user import get_current_user

import models, schemas, auth

models.Base.metadata.create_all(bind=engine)

router = APIRouter()

@router.post("/home_inventory/", response_model=schemas.HomeInventory)
async def updateHomeInventory(inventory: schemas.HomeInventoryIngredientBase, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
  current_user_id = current_user.user_id

  db_inventory = db.query(models.HomeInventory).filter(models.HomeInventory.user_id == str(current_user_id)).first()
  if not inventory:
    raise HTTPException(status_code=404, detail="Home inventory not found")
  inventory_id = db_inventory.inventory_id

  db_home_inv_ingr = db.query(models.HomeInventoryIngredient).filter(
        models.HomeInventoryIngredient.inventory_ingredient_id == str(inventory_id)
    ).first()

  if db_home_inv_ingr:
    raise HTTPException(status_code=400, detail="Home inventory already contains ingredient")

  ingredient = db.query(models.Ingredient).filter(
      models.Ingredient.ingredient_type == inventory.ingredient_type
  ).first()
  if not ingredient:
      raise HTTPException(status_code=404, detail="Ingredient not found")

  new_db_home_inv_ingr = models.HomeInventoryIngredient(
    inventory_id = db_inventory.inventory_id,
    current_quantity = inventory.current_quantity,
    ingredient_id = ingredient.ingredient_id
  )

  db.add(new_db_home_inv_ingr)
  db.commit()
  db.refresh(new_db_home_inv_ingr)

  return new_db_home_inv_ingr