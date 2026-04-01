from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from utils.get_current_user import get_current_user
import models, schemas

router = APIRouter()


def get_or_create_user_grocery_list(db: Session, current_user: models.User) -> models.GroceryList:
    grocery_list = (
        db.query(models.GroceryList)
        .filter(models.GroceryList.user_id == current_user.user_id)
        .first()
    )

    if grocery_list is None:
        grocery_list = models.GroceryList(user_id=current_user.user_id)
        db.add(grocery_list)
        db.commit()
        db.refresh(grocery_list)

    return grocery_list


# Create grocery list for current user if it does not already exist
@router.post("/grocery-list/", response_model=schemas.GroceryList)
async def create_grocery_list(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    existing_list = (
        db.query(models.GroceryList)
        .filter(models.GroceryList.user_id == current_user.user_id)
        .first()
    )

    if existing_list:
        return existing_list

    grocery_list = models.GroceryList(user_id=current_user.user_id)
    db.add(grocery_list)
    db.commit()
    db.refresh(grocery_list)

    return grocery_list


# Get current user's grocery list with all items
@router.get("/grocery-list/", response_model=schemas.GroceryListWithItems)
async def get_my_grocery_list(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    grocery_list = get_or_create_user_grocery_list(db, current_user)
    return grocery_list


# Get all items in current user's grocery list
@router.get("/grocery-list/items", response_model=list[schemas.GroceryListItem])
async def get_grocery_list_items(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    grocery_list = get_or_create_user_grocery_list(db, current_user)

    items = (
        db.query(models.GroceryListItem)
        .filter(models.GroceryListItem.list_id == grocery_list.list_id)
        .all()
    )

    return items


# Add an ingredient to current user's grocery list
@router.post("/grocery-list/items", response_model=schemas.GroceryListItem)
async def add_item_to_grocery_list(
    item: schemas.GroceryListItemAdd,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    grocery_list = get_or_create_user_grocery_list(db, current_user)

    ingredient = (
        db.query(models.Ingredient)
        .filter(models.Ingredient.ingredient_id == str(item.ingredient_id))
        .first()
    )

    if ingredient is None:
        raise HTTPException(status_code=404, detail="Ingredient not found")

    existing_item = (
        db.query(models.GroceryListItem)
        .filter(
            models.GroceryListItem.list_id == grocery_list.list_id,
            models.GroceryListItem.ingredient_id == str(item.ingredient_id)
        )
        .first()
    )

    if existing_item:
        existing_item.qty_needed = item.qty_needed
        db.commit()
        db.refresh(existing_item)
        return existing_item

    new_item = models.GroceryListItem(
        list_id=grocery_list.list_id,
        qty_needed=item.qty_needed,
        ingredient_id=str(item.ingredient_id)
    )

    db.add(new_item)
    db.commit()
    db.refresh(new_item)

    return new_item


# Update quantity of a grocery list item
@router.put("/grocery-list/items/{grocery_item_id}", response_model=schemas.GroceryListItem)
async def update_grocery_list_item(
    grocery_item_id: UUID,
    item_update: schemas.GroceryListItemUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    grocery_list = get_or_create_user_grocery_list(db, current_user)

    db_item = (
        db.query(models.GroceryListItem)
        .filter(
            models.GroceryListItem.list_id == grocery_list.list_id,
            models.GroceryListItem.grocery_item_id == str(grocery_item_id)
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
@router.delete("/grocery-list/items/{grocery_item_id}")
async def delete_grocery_list_item(
    grocery_item_id: UUID,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    grocery_list = get_or_create_user_grocery_list(db, current_user)

    db_item = (
        db.query(models.GroceryListItem)
        .filter(
            models.GroceryListItem.list_id == grocery_list.list_id,
            models.GroceryListItem.grocery_item_id == str(grocery_item_id)
        )
        .first()
    )

    if db_item is None:
        raise HTTPException(status_code=404, detail="Grocery list item not found")

    db.delete(db_item)
    db.commit()

    return {"message": "Grocery list item deleted successfully"}


# Clear all items from current user's grocery list
@router.delete("/grocery-list/items")
async def clear_grocery_list(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    grocery_list = get_or_create_user_grocery_list(db, current_user)

    items = (
        db.query(models.GroceryListItem)
        .filter(models.GroceryListItem.list_id == grocery_list.list_id)
        .all()
    )

    for item in items:
        db.delete(item)

    db.commit()

    return {"message": "Grocery list cleared successfully"}