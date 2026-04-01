from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from utils.get_current_user import get_current_user

from database import get_db
import models, schemas

router = APIRouter()

# Create new recipe
@router.post("/recipes/", response_model=schemas.Recipe)
async def create_recipe(recipe: schemas.RecipeCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    current_user_id = current_user.user_id
    db_recipe = models.Recipe(
        name_of_recipe = recipe.name_of_recipe,
        instructions = recipe.instructions,
        difficulty_level = recipe.difficulty_level,
        cuisine_type = recipe.cuisine_type,
        servings = recipe.servings,
        user_id = current_user_id
        )
    db.add(db_recipe)
    db.commit()
    db.refresh(db_recipe)
    return db_recipe

# Get all recipes
@router.get("/recipes/", response_model=list[schemas.Recipe])
async def get_recipes(db: Session = Depends(get_db)):
    recipes = db.query(models.Recipe).all()
    return recipes

# Get recipes for currently logged in user
@router.get("/recipes/user", response_model=list[schemas.Recipe])
async def get_user_recipes(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    current_user_id = current_user.user_id
    user_recipes = db.query(models.Recipe).filter(models.Recipe.user_id == current_user_id)
    return user_recipes

# Get specific recipe
@router.get("/recipes/{recipe_id}", response_model=schemas.Recipe)
async def get_recipe(recipe_id: UUID, db: Session = Depends(get_db)):
    db_recipe = db.query(models.Recipe).filter(
        models.Recipe.recipe_id == str(recipe_id)
    ).first()

    if db_recipe is None:
        raise HTTPException(status_code=404, detail="Recipe not found")

    return db_recipe

# Update specific recipe
# TODO: Only user can update their own recipe. Admin get update any recipe
@router.put("/recipes/{recipe_id}", response_model=schemas.Recipe)
async def update_recipe(
    recipe_id: UUID,
    recipe: schemas.RecipeCreate,
    db: Session = Depends(get_db)
):
    db_recipe = db.query(models.Recipe).filter(
        models.Recipe.recipe_id == str(recipe_id)
    ).first()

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
@router.delete("/recipes/{recipe_id}")
async def delete_recipe(recipe_id: UUID, db: Session = Depends(get_db)):
    db_recipe = db.query(models.Recipe).filter(
        models.Recipe.recipe_id == str(recipe_id)
    ).first()

    if db_recipe is None:
        raise HTTPException(status_code=404, detail="Recipe not found")

    db.delete(db_recipe)
    db.commit()

    return {"message": "Recipe deleted successfully"}