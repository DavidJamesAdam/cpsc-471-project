from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import engine, get_db
from typing import List
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from uuid import UUID

from utils.get_current_user import get_current_user

import models, schemas, auth

models.Base.metadata.create_all(bind=engine)

router = APIRouter(tags=["Home Inventory"])


# Create a new item in current user's home inventory
@router.post(
    "/home_inventory/",
    response_model=schemas.HomeInventory,
    description="Creates a new item in current user's home inventory.",
    responses={
        200: {
            "description": "Success",
            "content": {
                "application/json": {
                    "example": {"detail": "Home Inventory item successfully added"}
                }
            },
        },
        404: {
            "description": "Not found",
            "content": {
                "application/json": {"example": {"detail": "Home Inventory not found"}}
            },
        },
        404: {
            "description": "Not found",
            "content": {
                "application/json": {"example": {"detail": "Ingredient not found"}}
            },
        },
        409: {
            "description": "Conflict",
            "content": {
                "application/json": {
                    "example": {"detail": "Home inventory already contains ingredient"}
                }
            },
        },
    },
)
async def updateHomeInventory(
    inventory: schemas.HomeInventoryIngredientBase,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    current_user_id = current_user.user_id

    db_inventory = (
        db.query(models.HomeInventory)
        .filter(models.HomeInventory.user_id == str(current_user_id))
        .first()
    )
    if not inventory:
        raise HTTPException(status_code=404, detail="Home inventory not found")
    inventory_id = db_inventory.inventory_id

    ingredient = (
        db.query(models.Ingredient)
        .filter(models.Ingredient.ingredient_type == inventory.ingredient_type)
        .first()
    )
    if not ingredient:
        raise HTTPException(status_code=404, detail="Ingredient not found")

    db_home_inv_ingr = (
        db.query(models.HomeInventoryIngredient)
        .filter(
            models.HomeInventoryIngredient.ingredient_id
            == str(ingredient.ingredient_id)
        )
        .first()
    )
    if db_home_inv_ingr:
        raise HTTPException(
            status_code=400, detail="Home inventory already contains ingredient"
        )

    new_db_home_inv_ingr = models.HomeInventoryIngredient(
        inventory_id=db_inventory.inventory_id,
        current_quantity=inventory.current_quantity,
        ingredient_id=ingredient.ingredient_id,
    )

    db.add(new_db_home_inv_ingr)
    db.commit()
    db.refresh(new_db_home_inv_ingr)

    return {"detail: Home inventory item successfully added"}


# TODO: Get all items in current users inventory
# @router.get("/home_inventory/", response_model=schemas.HomeInventory)
# async def updateHomeInventory(inventory: schemas.HomeInventoryIngredientBase, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):

# TODO: Update current quantity of item in current users inventory, should go into Pantry Transaction


# TODO: Delete items in current users inventory. This will allow user to delete items
@router.delete(
    "/home_inventory/",
    description="Deletes an item in current users inventory.",
    responses={
        200: {
            "description": "Success",
            "content": {
                "application/json": {
                    "example": {"detail": "Home Inventory item successfully deleted"}
                }
            },
        },
        404: {
            "description": "Not found",
            "content": {
                "application/json": {"example": {"detail": "Home Inventory not found"}}
            },
        },
        404: {
            "description": "Not found",
            "content": {
                "application/json": {"example": {"detail": "Ingredient not found"}}
            },
        },
    },
)
async def userDeleteInventoryItem(
    inventory: schemas.deleteHomeInventoryItem,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    current_user_id = current_user.user_id

    ingredient = (
        db.query(models.Ingredient)
        .filter(models.Ingredient.ingredient_type == inventory.ingredient_type)
        .first()
    )
    if not ingredient:
        raise HTTPException(status_code=404, detail="Ingredient not found")

    user_inventory = (
        db.query(models.HomeInventory)
        .filter(models.HomeInventory.user_id == str(current_user_id))
        .first()
    )
    if not inventory:
        raise HTTPException(status_code=404, detail="Home inventory not found")

    home_inventory_item = (
        db.query(models.HomeInventoryIngredient)
        .filter(
            models.HomeInventoryIngredient.inventory_id == user_inventory.inventory_id,
            models.HomeInventoryIngredient.ingredient_id == ingredient.ingredient_id,
        )
        .first()
    )
    db.delete(home_inventory_item)
    db.commit()

    return {"Detail": "Home inventory Item deleted successfully"}


# TODO: We would also need a delete item from inventory when a recipe is used
# - When a recipe is used, pantry transaction creates  anew transaction that reduces the quantity of item in inventory
# 	- If inventory quantity is negative, add that item to grocery list and notify user recipe can't be cooked
