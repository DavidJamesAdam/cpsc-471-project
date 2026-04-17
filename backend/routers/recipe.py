from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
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
        ingredient_type_lower = ingredient_obj.ingredient_type.lower()
        db_ingredient = (
            db.query(models.Ingredient)
            .filter(models.Ingredient.ingredient_type == ingredient_type_lower)
            .first()
        )
        # If ingredient doesn't currently exist in db, create new ingredient
        if not db_ingredient:
            new_db_ingredient = models.Ingredient(
                ingredient_type=ingredient_type_lower,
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


# Admin Update specific recipe
@router.put(
    "/recipes/admin/{recipe_id}",
    description="Updates specific recipe. Admin can update any recipe.",
    responses={
        200: {
            "description": "Recipe successfully updated",
            "content": {
                "application/json": {
                    "example": {"detail": "Recipe successfully updated"}
                }
            },
        },
        401: {
            "description": "Unauthorized",
            "content": {
                "application/json": {"example": {"detail": "Unauthorized access"}}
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
async def admin_update_recipe(
    recipe_id: UUID,
    update_recipe: schemas.updateRecipe,
    db: Session = Depends(get_db),
    current_user: models.AdminUser = Depends(get_current_user),
):
    permissions = current_user.permissions
    if permissions is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized action",
        )
    recipe = (
        db.query(models.Recipe)
        .filter(models.Recipe.recipe_id == str(recipe_id))
        .first()
    )

    if recipe is None:
        raise HTTPException(status_code=404, detail="Recipe not found")

    update_data = update_recipe.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(recipe, key, value)

    db.commit()
    db.refresh(recipe)
    return {f"Recipe successfully updated."}


# Admin add ingredient to any recipe
@router.post(
    "/recipes/admin/{recipe_id}/ingredients",
    description="Admin adds an ingredient to any recipe.",
    responses={
        200: {
            "description": "Ingredient added to recipe",
            "content": {
                "application/json": {
                    "example": {"detail": "Ingredient added to recipe"}
                }
            },
        },
        401: {
            "description": "Unauthorized",
            "content": {
                "application/json": {"example": {"detail": "Unauthorized action"}}
            },
        },
        404: {
            "description": "Recipe not found",
            "content": {
                "application/json": {"example": {"detail": "Recipe not found"}}
            },
        },
        409: {
            "description": "Ingredient already in recipe",
            "content": {
                "application/json": {
                    "example": {"detail": "Ingredient already in recipe"}
                }
            },
        },
    },
)
async def admin_add_recipe_ingredient(
    recipe_id: UUID,
    ingredient: schemas.IngredientInRecipe,
    db: Session = Depends(get_db),
    current_user: models.AdminUser = Depends(get_current_user),
):
    if current_user.permissions is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized action",
        )

    recipe = (
        db.query(models.Recipe)
        .filter(models.Recipe.recipe_id == str(recipe_id))
        .first()
    )
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")

    db_ingredient = (
        db.query(models.Ingredient)
        .filter(models.Ingredient.ingredient_type == ingredient.ingredient_type)
        .first()
    )
    if not db_ingredient:
        db_ingredient = models.Ingredient(
            ingredient_type=ingredient.ingredient_type,
        )
        db.add(db_ingredient)
        db.commit()
        db.refresh(db_ingredient)

    existing_link = (
        db.query(models.RecipeIngredient)
        .filter(
            models.RecipeIngredient.recipe_id == str(recipe_id),
            models.RecipeIngredient.ingredient_id == db_ingredient.ingredient_id,
        )
        .first()
    )
    if existing_link:
        raise HTTPException(status_code=409, detail="Ingredient already in recipe")

    db_recipe_item = models.RecipeIngredient(
        recipe_id=str(recipe_id),
        ingredient_id=db_ingredient.ingredient_id,
        quantity_required=ingredient.quantity_required,
        unit=ingredient.unit,
    )
    db.add(db_recipe_item)
    db.commit()
    return {"detail": "Ingredient added to recipe"}


# Admin remove ingredient from any recipe
@router.delete(
    "/recipes/admin/{recipe_id}/ingredients/{ingredient_type}",
    description="Admin removes an ingredient from any recipe.",
    responses={
        200: {
            "description": "Ingredient removed from recipe",
            "content": {
                "application/json": {
                    "example": {"detail": "Ingredient removed from recipe"}
                }
            },
        },
        401: {
            "description": "Unauthorized",
            "content": {
                "application/json": {"example": {"detail": "Unauthorized action"}}
            },
        },
        404: {
            "description": "Not found",
            "content": {
                "application/json": {
                    "example": {"detail": "Recipe or ingredient not found"}
                }
            },
        },
    },
)
async def admin_remove_recipe_ingredient(
    recipe_id: UUID,
    ingredient_type: str,
    db: Session = Depends(get_db),
    current_user: models.AdminUser = Depends(get_current_user),
):
    if current_user.permissions is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized action",
        )

    recipe = (
        db.query(models.Recipe)
        .filter(models.Recipe.recipe_id == str(recipe_id))
        .first()
    )
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")

    db_ingredient = (
        db.query(models.Ingredient)
        .filter(models.Ingredient.ingredient_type == ingredient_type)
        .first()
    )
    if not db_ingredient:
        raise HTTPException(status_code=404, detail="Ingredient not found")

    recipe_ingredient = (
        db.query(models.RecipeIngredient)
        .filter(
            models.RecipeIngredient.recipe_id == str(recipe_id),
            models.RecipeIngredient.ingredient_id == db_ingredient.ingredient_id,
        )
        .first()
    )
    if not recipe_ingredient:
        raise HTTPException(status_code=404, detail="Ingredient not found in recipe")

    db.delete(recipe_ingredient)
    db.commit()
    return {"detail": "Ingredient removed from recipe"}


# User update a recipe they created
@router.put(
    "/recipes/{recipe_id}",
    description="Updates specific recipe user owns. User cannot update a recipe they have not created.",
    responses={
        200: {
            "description": "Recipe successfully updated",
            "content": {
                "application/json": {
                    "example": {"detail": "Recipe successfully updated"}
                }
            },
        },
        404: {
            "description": "Not found",
            "content": {
                "application/json": {"example": {"detail": "Recipe not found"}}
            },
        },
        409: {
            "description": "Conflict",
            "content": {
                "application/json": {"example": {"detail": "Recipe already exists"}}
            },
        },
    },
)
async def user_update_recipe(
    recipe_id: UUID,
    update_recipe: schemas.updateRecipe,
    db: Session = Depends(get_db),
    current_user: models.AdminUser = Depends(get_current_user),
):
    current_user_id = current_user.user_id
    user_recipe = (
        db.query(models.Recipe)
        .filter(
            models.Recipe.recipe_id == str(recipe_id),
            models.Recipe.user_id == str(current_user_id),
        )
        .first()
    )

    if user_recipe is None:
        raise HTTPException(status_code=404, detail="Recipe not found")

    existing_recipe = (
        db.query(models.Recipe)
        .filter(
            models.Recipe.name_of_recipe == update_recipe.name_of_recipe,
        )
        .first()
    )

    if existing_recipe:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Recipe already exists"
        )

    update_data = update_recipe.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(user_recipe, key, value)

    db.commit()
    db.refresh(user_recipe)
    return {f"Recipe successfully updated."}


# Add ingredient to a recipe the user owns
@router.post(
    "/recipes/{recipe_id}/ingredients",
    description="Adds an ingredient to a recipe the current user owns.",
    responses={
        200: {
            "description": "Ingredient added to recipe",
            "content": {
                "application/json": {
                    "example": {"detail": "Ingredient added to recipe"}
                }
            },
        },
        404: {
            "description": "Recipe not found",
            "content": {
                "application/json": {"example": {"detail": "Recipe not found"}}
            },
        },
        409: {
            "description": "Ingredient already in recipe",
            "content": {
                "application/json": {
                    "example": {"detail": "Ingredient already in recipe"}
                }
            },
        },
    },
)
async def add_recipe_ingredient(
    recipe_id: UUID,
    ingredient: schemas.IngredientInRecipe,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    recipe = (
        db.query(models.Recipe)
        .filter(
            models.Recipe.recipe_id == str(recipe_id),
            models.Recipe.user_id == str(current_user.user_id),
        )
        .first()
    )
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")

    # Find or create the ingredient
    db_ingredient = (
        db.query(models.Ingredient)
        .filter(models.Ingredient.ingredient_type == ingredient.ingredient_type)
        .first()
    )
    if not db_ingredient:
        db_ingredient = models.Ingredient(
            ingredient_type=ingredient.ingredient_type,
            user_id=current_user.user_id,
        )
        db.add(db_ingredient)
        db.commit()
        db.refresh(db_ingredient)

    # Check if this ingredient is already linked to the recipe
    existing_link = (
        db.query(models.RecipeIngredient)
        .filter(
            models.RecipeIngredient.recipe_id == str(recipe_id),
            models.RecipeIngredient.ingredient_id == db_ingredient.ingredient_id,
        )
        .first()
    )
    if existing_link:
        raise HTTPException(status_code=409, detail="Ingredient already in recipe")

    db_recipe_item = models.RecipeIngredient(
        recipe_id=str(recipe_id),
        ingredient_id=db_ingredient.ingredient_id,
        quantity_required=ingredient.quantity_required,
        unit=ingredient.unit,
    )
    db.add(db_recipe_item)
    db.commit()
    return {"detail": "Ingredient added to recipe"}


# Remove ingredient from a recipe the user owns
@router.delete(
    "/recipes/{recipe_id}/ingredients/{ingredient_type}",
    description="Removes an ingredient from a recipe the current user owns.",
    responses={
        200: {
            "description": "Ingredient removed from recipe",
            "content": {
                "application/json": {
                    "example": {"detail": "Ingredient removed from recipe"}
                }
            },
        },
        404: {
            "description": "Not found",
            "content": {
                "application/json": {
                    "example": {"detail": "Recipe or ingredient not found"}
                }
            },
        },
    },
)
async def remove_recipe_ingredient(
    recipe_id: UUID,
    ingredient_type: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    recipe = (
        db.query(models.Recipe)
        .filter(
            models.Recipe.recipe_id == str(recipe_id),
            models.Recipe.user_id == str(current_user.user_id),
        )
        .first()
    )
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")

    db_ingredient = (
        db.query(models.Ingredient)
        .filter(models.Ingredient.ingredient_type == ingredient_type)
        .first()
    )
    if not db_ingredient:
        raise HTTPException(status_code=404, detail="Ingredient not found")

    recipe_ingredient = (
        db.query(models.RecipeIngredient)
        .filter(
            models.RecipeIngredient.recipe_id == str(recipe_id),
            models.RecipeIngredient.ingredient_id == db_ingredient.ingredient_id,
        )
        .first()
    )
    if not recipe_ingredient:
        raise HTTPException(status_code=404, detail="Ingredient not found in recipe")

    db.delete(recipe_ingredient)
    db.commit()
    return {"detail": "Ingredient removed from recipe"}


# Admin Deletes speicific recipe
@router.delete(
    "/recipes/admin/{recipe_id}",
    description="Deletes a specific recipe. Admin can delete any recipe.",
    responses={
        200: {
            "description": "Recipe successfully deleted",
            "content": {
                "application/json": {
                    "example": {"detail": "Recipe successfully deleted"}
                }
            },
        },
        401: {
            "description": "Unauthorized",
            "content": {
                "application/json": {"example": {"detail": "Unauthorized Access"}}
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
async def admin_delete_recipe(
    recipe_id: UUID,
    db: Session = Depends(get_db),
    current_user: models.AdminUser = Depends(get_current_user),
):
    permissions = current_user.permissions
    if permissions is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized action",
        )
    db_recipe = (
        db.query(models.Recipe)
        .filter(models.Recipe.recipe_id == str(recipe_id))
        .first()
    )

    if db_recipe is None:
        raise HTTPException(status_code=404, detail="Recipe not found")

    db.delete(db_recipe)
    db.commit()

    return {"message": "Recipe successfully deleted"}


# User deletes a recipe they own
@router.delete(
    "/recipes/{recipe_id}",
    description="Deletes a specific recipe. User can only delete a recipe they've created.",
    responses={
        200: {
            "description": "Recipe successfully deleted",
            "content": {
                "application/json": {
                    "example": {"detail": "Recipe successfully deleted"}
                }
            },
        },
        401: {
            "description": "Unauthorized",
            "content": {
                "application/json": {"example": {"detail": "Unauthorized Access"}}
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
async def user_delete_recipe(
    recipe_id: UUID,
    db: Session = Depends(get_db),
    current_user: models.AdminUser = Depends(get_current_user),
):
    current_user_id = current_user.user_id
    user_recipe = (
        db.query(models.Recipe)
        .filter(
            models.Recipe.recipe_id == str(recipe_id),
            models.Recipe.user_id == str(current_user_id),
        )
        .first()
    )

    if user_recipe is None:
        raise HTTPException(status_code=404, detail="Recipe not found")

    db.delete(user_recipe)
    db.commit()

    return {"message": "Recipe successfully deleted"}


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
