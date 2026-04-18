from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import engine, get_db
from typing import List
from uuid import UUID

from utils.get_current_user import get_current_user

import models, schemas

models.Base.metadata.create_all(bind=engine)

router = APIRouter(tags=["Home Inventory"])


def get_user_inventory_items(db, inventory_id):
    results = (
        db.query(
            models.HomeInventoryIngredient.current_quantity,
            models.Ingredient.ingredient_type,
        )
        .join(
            models.Ingredient,
            models.HomeInventoryIngredient.ingredient_id
            == models.Ingredient.ingredient_id,
        )
        .filter(models.HomeInventoryIngredient.inventory_id == inventory_id)
        .all()
    )
    return [{"current_quantity": r[0], "ingredient_type": r[1]} for r in results]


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
            models.HomeInventoryIngredient.inventory_id == db_inventory.inventory_id,
            models.HomeInventoryIngredient.ingredient_id
            == str(ingredient.ingredient_id),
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
    home_inventory = (
        db.query(models.HomeInventory)
        .filter(models.HomeInventory.user_id == current_user_id)
        .first()
    )

    # Delete any items with quantity <= 0 before returning
    db.query(models.HomeInventoryIngredient).filter(
        models.HomeInventoryIngredient.inventory_id == home_inventory.inventory_id,
        models.HomeInventoryIngredient.current_quantity <= 0,
    ).delete()
    db.commit()

    return get_user_inventory_items(db, home_inventory.inventory_id)


# Update current quantity of item in current users inventory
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

    if inventory_item.current_quantity <= 0:
        db.delete(inventory_item)
        db.commit()
        return {"Home Inventory item successfully deleted"}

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


# Use a recipe: subtract ingredient quantities from inventory
@router.post(
    "/home_inventory/use_recipe/{recipe_id}",
    description="Uses a recipe. Subtracts required ingredient quantities from the user's home inventory. "
    "If any ingredient is missing or insufficient, no changes are made and a warning is returned.",
    responses={
        200: {
            "description": "Recipe used successfully",
            "content": {
                "application/json": {"example": {"detail": "Recipe used successfully"}}
            },
        },
        400: {
            "description": "Insufficient ingredients",
            "content": {
                "application/json": {
                    "example": {
                        "detail": "You are missing ingredients for this recipe",
                        "missing_ingredients": ["flour", "sugar"],
                    }
                }
            },
        },
        404: {
            "description": "Not found",
            "content": {
                "application/json": {"example": {"detail": "Recipe not found"}}
            },
        },
    },
)
async def use_recipe(
    recipe_id: UUID,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    current_user_id = current_user.user_id

    recipe = (
        db.query(models.Recipe)
        .filter(models.Recipe.recipe_id == str(recipe_id))
        .first()
    )
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")

    home_inventory = (
        db.query(models.HomeInventory)
        .filter(models.HomeInventory.user_id == str(current_user_id))
        .first()
    )
    if not home_inventory:
        raise HTTPException(status_code=404, detail="Home inventory not found")

    recipe_ingredients = (
        db.query(models.RecipeIngredient)
        .filter(models.RecipeIngredient.recipe_id == str(recipe_id))
        .all()
    )

    # First pass: check if all ingredients are sufficient
    missing_ingredients = []
    for ri in recipe_ingredients:
        inv_item = (
            db.query(models.HomeInventoryIngredient)
            .filter(
                models.HomeInventoryIngredient.inventory_id
                == home_inventory.inventory_id,
                models.HomeInventoryIngredient.ingredient_id == ri.ingredient_id,
            )
            .first()
        )

        if inv_item is None or inv_item.current_quantity < ri.quantity_required:
            ingredient = (
                db.query(models.Ingredient)
                .filter(models.Ingredient.ingredient_id == ri.ingredient_id)
                .first()
            )
            missing_ingredients.append(ingredient.ingredient_type)

    if missing_ingredients:
        raise HTTPException(
            status_code=400,
            detail={
                "detail": "You are missing ingredients for this recipe",
                "missing_ingredients": missing_ingredients,
            },
        )

    # Second pass: subtract quantities (only reached if everything is sufficient)
    for ri in recipe_ingredients:
        inv_item = (
            db.query(models.HomeInventoryIngredient)
            .filter(
                models.HomeInventoryIngredient.inventory_id
                == home_inventory.inventory_id,
                models.HomeInventoryIngredient.ingredient_id == ri.ingredient_id,
            )
            .first()
        )
        inv_item.current_quantity -= ri.quantity_required

    db.commit()

    return {"detail": "Recipe used successfully"}
