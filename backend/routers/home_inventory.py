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

def get_user_inventory_items(db, inventory_id):
    results = (
        db.query(
            models.HomeInventoryIngredient.current_quantity,
            models.Ingredient.ingredient_type
        )
        .join(models.Ingredient, models.HomeInventoryIngredient.ingredient_id == models.Ingredient.ingredient_id)
        .filter(models.HomeInventoryIngredient.inventory_id == inventory_id)
        .all()
    )
    return [
        {"current_quantity": r[0], "ingredient_type": r[1]}
        for r in results
    ]

# Create a new item in current user's home inventory
@router.post(
    "/home_inventory/",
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
async def create_home_inventory_item(
    inventory: schemas.createHomeInventoryIngredient,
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

    return {"Home inventory item successfully added"}


# Get all items in current users inventory
@router.get(
    "/home_inventory/",
    response_model=List[schemas.getHomeInventoryItems],
    description="Gets all items in current users home inventory",
)
async def get_home_inventory_item(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    current_user_id = current_user.user_id
    home_inventory = db.query(models.HomeInventory).filter(
        models.HomeInventory.user_id == current_user_id
    ).first()

    return get_user_inventory_items(db, home_inventory.inventory_id)


# Update current quantity of item in current users inventory
# TODO: User can manually update inventory, but also need to update inventory when they've used a recipe
@router.put(
    "/home_inventory/",
    description="User can update item quantites in their inventory",
    responses={
        200: {
            "description": "Success",
            "content": {
                "application/json": {
                    "example": {"detail": "Home Inventory item successfully updated"}
                }
            },
        }
    },
)
async def update_home_inventory_item(
    update_inventory_item: schemas.updateHomeInventoryIngredient,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    current_user_id = current_user.user_id
    ingredient = (
        db.query(models.Ingredient)
        .filter(
            models.Ingredient.ingredient_type == update_inventory_item.ingredient_type
        )
        .first()
    )
    if ingredient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Ingredient not found"
        )

    home_inventory = (
        db.query(models.HomeInventory)
        .filter(models.HomeInventory.user_id == current_user_id)
        .first()
    )

    inventory_item = (
        db.query(models.HomeInventoryIngredient)
        .filter(
            models.HomeInventoryIngredient.ingredient_id == ingredient.ingredient_id,
            models.HomeInventoryIngredient.inventory_id == home_inventory.inventory_id,
        )
        .first()
    )

    if inventory_item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Inventory item not found"
        )

    update_data = update_inventory_item.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(inventory_item, key, value)

    db.commit()
    db.refresh(inventory_item)

    return {"Home Inventory item successfully updated"}


# Delete items in current users inventory. This will allow user to delete items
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
# - If inventory quantity is negative, add that item to grocery list and notify user recipe can't be cooked