from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import engine, get_db
from typing import List
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from uuid import UUID

from utils.get_current_user import get_current_user

import models, schemas, auth

models.Base.metadata.create_all(bind=engine)

router = APIRouter(tags=["Ingredients"])


# Create new ingredient
@router.post(
    "/ingredients/",
    response_model=schemas.IngredientCreate,
    description="Creates an ingredient.",
)
async def create_ingredient(
    ingredient: schemas.Ingredient,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    db_ingredient = (
        db.query(models.Ingredient)
        .filter(models.Ingredient.ingredient_type == ingredient.ingredient_type)
        .first()
    )
    if db_ingredient:
        raise HTTPException(status_code=400, detail="Ingredient already exists")

    current_user_id = current_user.user_id
    new_db_ingredient = models.Ingredient(
        ingredient_type=ingredient.ingredient_type, user_id=current_user_id
    )

    db.add(new_db_ingredient)
    db.commit()
    db.refresh(new_db_ingredient)

    return new_db_ingredient


# Gets all ingredients
@router.get(
    "/ingredients/",
    response_model=List[schemas.Ingredient],
    description="Gets all ingredients from database.",
)
async def get_all_ingredients(
    skip: int = 0, limit: int = 100, db: Session = Depends(get_db)
):
    ingredients = db.query(models.Ingredient).offset(skip).limit(limit).all()
    return ingredients


# Update name of ingredient (admin only)
@router.put(
    "/ingredients/{ingredient_type}",
    response_model=schemas.Ingredient,
    description="Allows admin to update name of ingredient",
    responses={
        403: {
            "description": "Unauthorized",
            "content": {
                "application/json": {"example": {"detail": "Unauthorized access"}}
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
                    "example": {
                        "detail": "Updated name same as current name. Please choose another ingredient name."
                    }
                }
            },
        },
    },
)
async def update_ingredient(
    ingredient_type: str,  # current type in URL
    update_ingredient: schemas.updateIngredient,  # new type in body
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    user_permissions = current_user.permissions
    if user_permissions is None:
        raise HTTPException(status_code=403, detail="Unauthorized access")

    ingredient = (
        db.query(models.Ingredient)
        .filter(models.Ingredient.ingredient_type == str(ingredient_type))
        .first()
    )
    if ingredient is None:
        raise HTTPException(status_code=404, detail="Ingredient not found")

    if update_ingredient.ingredient_type == ingredient_type:
        raise HTTPException(
            status_code=409,
            detail="Updated name same as current name. Please choose another ingredient name.",
        )

    ingredient.ingredient_type = update_ingredient.ingredient_type
    db.commit()
    db.refresh(ingredient)

    return ingredient


# TODO: Delete ingredient from DB (admin only)
@router.delete(
    "/ingredients/",
    # response_model=schemas.Ingredient,
    description="Allows admin to delete ingredient",
    responses={
        403: {
            "description": "Unauthorized",
            "content": {
                "application/json": {"example": {"detail": "Unauthorized access"}}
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
async def delete_ingredient(
    delete_ingredient: schemas.deleteIngredient,  # new type in body
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    user_permissions = current_user.permissions
    if user_permissions is None:
        raise HTTPException(status_code=403, detail="Unauthorized access")

    ingredient = (
        db.query(models.Ingredient)
        .filter(models.Ingredient.ingredient_type == delete_ingredient.ingredient_type)
        .first()
    )
    if ingredient is None:
        raise HTTPException(status_code=404, detail="Ingredient not found")

    db.delete(ingredient)
    db.commit()

    return {f"Ingredient {ingredient.ingredient_type} successfully deleted."}