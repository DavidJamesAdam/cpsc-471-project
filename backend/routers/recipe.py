from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
import models, schemas

router = APIRouter()


@router.post("/recipes/", response_model=schemas.Recipe)
async def create_recipe(recipe: schemas.RecipeCreate, db: Session = Depends(get_db)):
    db_recipe = models.Recipe(**recipe.model_dump(exclude_unset=True))
    db.add(db_recipe)
    db.commit()
    db.refresh(db_recipe)
    return db_recipe


@router.get("/recipes/", response_model=list[schemas.Recipe])
async def get_recipes(db: Session = Depends(get_db)):
    recipes = db.query(models.Recipe).all()
    return recipes


@router.get("/recipes/{recipe_id}", response_model=schemas.Recipe)
async def get_recipe(recipe_id: UUID, db: Session = Depends(get_db)):
    db_recipe = db.query(models.Recipe).filter(
        models.Recipe.recipe_id == str(recipe_id)
    ).first()

    if db_recipe is None:
        raise HTTPException(status_code=404, detail="Recipe not found")

    return db_recipe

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