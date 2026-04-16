from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List
from sqlalchemy.orm import Session

from database import get_db
from utils.get_current_user import get_current_user
from utils.get_missing_ingredients import get_missing_ingredients
import models, schemas

router = APIRouter(tags=["Grocery List"])


# Check which recipes are makeable with current inventory
@router.get(
    "/grocery-list/makeable",
    description="Returns a list of recipe IDs that the user can make with their current home inventory.",
)
async def get_makeable_recipes(
    recipe_ids: List[str] = Query(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    makeable = []
    for recipe_id in recipe_ids:
        missing = get_missing_ingredients(db, current_user.user_id, recipe_id)
        if len(missing) == 0:
            makeable.append(recipe_id)
    return makeable


# Get current user's grocery list with all items
@router.get(
    "/grocery-list/",
    response_model=schemas.GroceryListWithItems,
    description="Get current user's grocery list with all items.",
    responses={
        404: {
            "description": "Not found",
            "content": {
                "application/json": {"example": {"detail": "Grocery list not found"}}
            },
        },
    },
)
async def get_my_grocery_list(
    db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)
):
    grocery_list = (
        db.query(models.GroceryList)
        .filter(models.GroceryList.user_id == current_user.user_id)
        .first()
    )
    if not grocery_list:
        raise HTTPException(status_code=404, detail="Grocery list not found")
    return grocery_list


# Add an ingredient to current user's grocery list
@router.post(
    "/grocery-list/items",
    response_model=schemas.GroceryListItem,
    description="Allows user to add an ingredient to current user's grocery list",
    responses={
        404: {
            "description": "Not found",
            "content": {
                "application/json": {"example": {"detail": "Ingredient not found"}}
            },
        },
    },
)
async def add_item_to_grocery_list(
    item: schemas.GroceryListItemAdd,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    grocery_list = (
        db.query(models.GroceryList)
        .filter(models.GroceryList.user_id == current_user.user_id)
        .first()
    )

    ingredient = (
        db.query(models.Ingredient)
        .filter(models.Ingredient.ingredient_type == str(item.ingredient_type))
        .first()
    )

    if ingredient is None:
        raise HTTPException(status_code=404, detail="Ingredient not found")

    existing_item = (
        db.query(models.GroceryListItem)
        .filter(
            models.GroceryListItem.list_id == grocery_list.list_id,
            models.GroceryListItem.ingredient_id == str(ingredient.ingredient_id),
        )
        .first()
    )

    if existing_item:
        raise HTTPException(status_code=400, detail="Item already in grocery list")

    new_item = models.GroceryListItem(
        list_id=grocery_list.list_id,
        qty_needed=item.qty_needed,
        ingredient_id=str(ingredient.ingredient_id),
    )

    db.add(new_item)
    db.commit()
    db.refresh(new_item)

    return new_item


# Get missing recipe ingredients
@router.get(
    "/grocery-list/items/{recipe_id}",
    response_model=List[schemas.MissingIngredient],
    description="Allows user to retrieve missing ingredients for a recipe",
    responses={
        404: {
            "description": "Not found",
            "content": {
                "application/json": {"example": {"detail": "Recipe not found"}}
            },
        },
    },
)
async def get_missing_recipe_ingredients(
    recipe_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    recipe = (
        db.query(models.Recipe).filter(models.Recipe.recipe_id == recipe_id).first()
    )
    if recipe is None:
        raise HTTPException(status_code=404, detail="Recipe not found")

    grocery_list = (
        db.query(models.GroceryList)
        .filter(models.GroceryList.user_id == current_user.user_id)
        .first()
    )

    missingIngredients = get_missing_ingredients(db, current_user.user_id, recipe_id)

    return missingIngredients


# Add missing recipe ingredients to user's grocery list
@router.post(
    "/grocery-list/items/{recipe_id}",
    response_model=List[schemas.GroceryListItem],  # Return a list of added items
    description="Add all missing ingredients for a recipe to the user's grocery list",
    responses={
        404: {
            "description": "Not found",
            "content": {
                "application/json": {"example": {"detail": "Recipe not found"}}
            },
        },
    },
)
async def add_missing_recipe_ingr_to_list(
    recipe_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    recipe = (
        db.query(models.Recipe).filter(models.Recipe.recipe_id == recipe_id).first()
    )
    if recipe is None:
        raise HTTPException(status_code=404, detail="Recipe not found")

    grocery_list = (
        db.query(models.GroceryList)
        .filter(models.GroceryList.user_id == current_user.user_id)
        .first()
    )
    if grocery_list is None:
        raise HTTPException(status_code=404, detail="Grocery list not found")

    missing_ingredients = get_missing_ingredients(db, current_user.user_id, recipe_id)
    added_items = []

    for ingr in missing_ingredients:
        # Check if already in grocery list
        exists = (
            db.query(models.GroceryListItem)
            .filter(
                models.GroceryListItem.list_id == grocery_list.list_id,
                models.GroceryListItem.ingredient_id == ingr["ingredient_id"],
            )
            .first()
        )
        if exists:
            continue  # Skip if already exists

        new_item = models.GroceryListItem(
            list_id=grocery_list.list_id,
            qty_needed=ingr["qty_missing"],
            ingredient_id=ingr["ingredient_id"],
        )
        db.add(new_item)
        db.commit()
        db.refresh(new_item)
        added_items.append(new_item)

    return added_items


# Update quantity of a grocery list item
@router.put(
    "/grocery-list/items/",
    response_model=schemas.GroceryListItem,
    description="Updates the quantity of a grocery list item",
    responses={
        404: {
            "description": "Not found",
            "content": {
                "application/json": {
                    "example": {"detail": "Grocery list item not found"}
                }
            },
        },
    },
)
async def update_grocery_list_item(
    item_update: schemas.GroceryListItemUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    grocery_list = (
        db.query(models.GroceryList)
        .filter(models.GroceryList.user_id == current_user.user_id)
        .first()
    )

    ingredient = (
        db.query(models.Ingredient)
        .filter(models.Ingredient.ingredient_type == item_update.ingredient_type)
        .first()
    )

    db_item = (
        db.query(models.GroceryListItem)
        .filter(
            models.GroceryListItem.list_id == grocery_list.list_id,
            models.GroceryListItem.ingredient_id == str(ingredient.ingredient_id),
        )
        .first()
    )

    if db_item is None:
        raise HTTPException(status_code=404, detail="Grocery list item not found")

    db_item.qty_needed = item_update.qty_needed
    db.commit()
    db.refresh(db_item)

    return db_item


# Delete one item from current user's grocery list
@router.delete(
    "/grocery-list/items/",
    description="Delete one item from current user's grocery list.",
    responses={
        200: {
            "description": "RSuccess",
            "content": {
                "application/json": {
                    "example": {"detail": "Grocery list item successfully deleted"}
                }
            },
        },
        404: {
            "description": "Not found",
            "content": {
                "application/json": {
                    "example": {"detail": "Grocery list item not found"}
                }
            },
        },
    },
)
async def delete_grocery_list_item(
    item_delete: schemas.GroceryListItemDelete,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    grocery_list = (
        db.query(models.GroceryList)
        .filter(models.GroceryList.user_id == current_user.user_id)
        .first()
    )

    ingredient = (
        db.query(models.Ingredient)
        .filter(models.Ingredient.ingredient_type == item_delete.ingredient_type)
        .first()
    )

    db_item = (
        db.query(models.GroceryListItem)
        .filter(
            models.GroceryListItem.list_id == grocery_list.list_id,
            models.GroceryListItem.ingredient_id == str(ingredient.ingredient_id),
        )
        .first()
    )

    if db_item is None:
        raise HTTPException(status_code=404, detail="Grocery list item not found")

    db.delete(db_item)
    db.commit()

    return {"detail: Grocery list item successfully deleted"}


# Clear all items from current user's grocery list
@router.delete(
    "/grocery-list/items/clear/",
    description="Clears all items from current user's grocery list",
    responses={
        200: {
            "description": "Success",
            "content": {
                "application/json": {
                    "example": {"detail": "Grocery list successfully cleared"}
                }
            },
        },
    },
)
async def clear_grocery_list(
    db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)
):
    grocery_list = (
        db.query(models.GroceryList)
        .filter(models.GroceryList.user_id == current_user.user_id)
        .first()
    )

    items = (
        db.query(models.GroceryListItem)
        .filter(models.GroceryListItem.list_id == grocery_list.list_id)
        .all()
    )

    for item in items:
        db.delete(item)

    db.commit()

    return {"detail: Grocery list successfully cleared"}
