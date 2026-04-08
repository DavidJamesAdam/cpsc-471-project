from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from utils.get_current_user import get_current_user

from database import get_db
import models, schemas

from typing import List

router = APIRouter(tags=["Recipes"])


# Create new recipe
@router.post(
    "/recipes/",
    description="Creates a recipe",
    responses={
        200: {
            "description": "Recipe created successfully",
            "content": {"application/json": {"example": "Recipe created successfully"}},
        },
        409: {
            "description": "Recipe already exists for current user",
            "content": {
                "application/json": {
                    "example": {"detail": "Recipe already exists for current user"}
                }
            },
        },
    },
)
async def create_recipe(
    recipe: schemas.RecipeCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    current_user_id = current_user.user_id
    existing_recipe = (
        db.query(models.Recipe)
        .filter(
            models.Recipe.name_of_recipe == recipe.name_of_recipe,
            models.Recipe.user_id == current_user_id,
        )
        .first()
    )
    if existing_recipe:
        raise HTTPException(
            status_code=409, detail="Recipe already exists for current user"
        )
    db_recipe = models.Recipe(
        name_of_recipe=recipe.name_of_recipe,
        instructions=recipe.instructions,
        difficulty_level=recipe.difficulty_level,
        cuisine_type=recipe.cuisine_type,
        servings=recipe.servings,
        user_id=current_user_id,
    )
    db.add(db_recipe)
    db.commit()
    db.refresh(db_recipe)

    # 2. Link ingredients
    for ingredient_obj in recipe.ingredients:
        db_ingredient = (
            db.query(models.Ingredient)
            .filter(models.Ingredient.ingredient_type == ingredient_obj.ingredient_type)
            .first()
        )
        # If ingredient doesn't currently exist in db, create new ingredient
        if not db_ingredient:
            new_db_ingredient = models.Ingredient(
                ingredient_type=ingredient_obj.ingredient_type,
                user_id=current_user.user_id,
            )
            db.add(new_db_ingredient)
            db.commit()
            db.refresh(new_db_ingredient)
            db_ingredient = new_db_ingredient
        # Create the recipeItem link
        db_recipe_item = models.RecipeIngredient(
            recipe_id=db_recipe.recipe_id,
            ingredient_id=db_ingredient.ingredient_id,
            quantity_required=ingredient_obj.quantity_required,
            unit=ingredient_obj.unit,
        )
        db.add(db_recipe_item)
    db.commit()
    return "Recipe created successfully"


# Get all recipes
@router.get(
    "/recipes/",
    response_model=list[schemas.GetRecipe],
    description="Gets all recipes in database",
)
async def get_recipes(db: Session = Depends(get_db)):
    recipes = db.query(models.Recipe).all()
    return recipes


# Get recipes for currently logged in user
@router.get(
    "/recipes/user",
    response_model=list[schemas.GetRecipe],
    description="Gets all recipes for currently logged in user",
)
async def get_user_recipes(
    db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)
):
    current_user_id = current_user.user_id
    user_recipes = db.query(models.Recipe).filter(
        models.Recipe.user_id == current_user_id
    )
    return user_recipes


# Get specific recipe
@router.get(
    "/recipes/{recipe_id}",
    response_model=schemas.GetRecipe,
    description="Gets a specific recipe",
    responses={
        404: {
            "description": "Recipe not found",
            "content": {
                "application/json": {"example": {"detail": "Recipe not found"}}
            },
        }
    },
)
async def get_recipe(recipe_id: UUID, db: Session = Depends(get_db)):
    db_recipe = (
        db.query(models.Recipe)
        .filter(models.Recipe.recipe_id == str(recipe_id))
        .first()
    )

    if db_recipe is None:
        raise HTTPException(status_code=404, detail="Recipe not found")

    return db_recipe


# Update specific recipe
# TODO: Only user can update their own recipe. Admin can update any recipe
@router.put(
    "/recipes/{recipe_id}",
    response_model=schemas.GetRecipe,
    description="Updates specific recipe",
)
async def update_recipe(
    recipe_id: UUID, recipe: schemas.RecipeCreate, db: Session = Depends(get_db)
):
    db_recipe = (
        db.query(models.Recipe)
        .filter(models.Recipe.recipe_id == str(recipe_id))
        .first()
    )

    if db_recipe is None:
        raise HTTPException(status_code=404, detail="Recipe not found")

    update_data = recipe.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(db_recipe, key, value)

    db.commit()
    db.refresh(db_recipe)
    return db_recipe


# Delete speicific recipe
# TODO: only user can delete their own recipe. Admin should be able to delete any recipe
@router.delete(
    "/recipes/{recipe_id}",
    description="Deletes a specific recipe.",
    responses={
        200: {
            "description": "Recipe successfully deleted",
            "content": {
                "application/json": {
                    "example": {"detail": "Recipe successfully deleted"}
                }
            },
        },
        404: {
            "description": "Recipe not found",
            "content": {
                "application/json": {"example": {"detail": "Recipe not found"}}
            },
        },
    },
)
async def delete_recipe(recipe_id: UUID, db: Session = Depends(get_db)):
    db_recipe = (
        db.query(models.Recipe)
        .filter(models.Recipe.recipe_id == str(recipe_id))
        .first()
    )

    if db_recipe is None:
        raise HTTPException(status_code=404, detail="Recipe not found")

    db.delete(db_recipe)
    db.commit()

    return {"message": "Recipe successfully"}


# Gets all ingredients for a recipe
@router.get(
    "/recipes/ingredients/",
    response_model=List[schemas.GetRecipeIngredient],
    description="Gets all ingredients for a recipe",
    responses={
        404: {
            "description": "Recipe not found",
            "content": {
                "application/json": {"example": {"detail": "Recipe not found"}}
            },
        }
    },
)
async def get_recipe_ingredients(
    recipe_name: str, skip: int = 0, limit: int = 100, db: Session = Depends(get_db)
):
    recipe = (
        db.query(models.Recipe)
        .filter(models.Recipe.name_of_recipe == recipe_name)
        .first()
    )
    if recipe is None:
        raise HTTPException(status_code=404, detail="Recipe not found")

    recipe_ingredients = (
        db.query(models.RecipeIngredient, models.Ingredient)
        .join(
            models.Ingredient,
            models.RecipeIngredient.ingredient_id == models.Ingredient.ingredient_id,
        )
        .filter(models.RecipeIngredient.recipe_id == recipe.recipe_id)
        .offset(skip)
        .limit(limit)
        .all()
    )
    print(recipe_ingredients)

    # Build the response list
    result = [
        schemas.GetRecipeIngredient(
            ingredient_type=ingredient.ingredient_type,
            quantity_required=recipe_ingredient.quantity_required,
            unit=recipe_ingredient.unit,
        )
        for recipe_ingredient, ingredient in recipe_ingredients
    ]
    return result
