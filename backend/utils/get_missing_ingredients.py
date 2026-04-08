from sqlalchemy import func, or_
from models import RecipeIngredient, Ingredient, HomeInventory, HomeInventoryIngredient

def get_missing_ingredients(db, user_id, recipe_ids):
    # If recipe_ids is a single string, wrap it in a list
    if isinstance(recipe_ids, str):
      recipe_ids = [recipe_ids]
    # Get the user's home inventory id
    inventory = db.query(HomeInventory).filter(HomeInventory.user_id == user_id).first()
    inventory_id = inventory.inventory_id if inventory else None

    query = (
        db.query(
            RecipeIngredient.ingredient_id,
            Ingredient.ingredient_type,
            (RecipeIngredient.quantity_required - func.coalesce(HomeInventoryIngredient.current_quantity, 0)).label("qty_missing")
        )
        .join(Ingredient, RecipeIngredient.ingredient_id == Ingredient.ingredient_id)
        .outerjoin(
            HomeInventoryIngredient,
            (HomeInventoryIngredient.ingredient_id == RecipeIngredient.ingredient_id) &
            (HomeInventoryIngredient.inventory_id == inventory_id)
        )
        .filter(
            RecipeIngredient.recipe_id.in_(recipe_ids),
            or_(
                HomeInventoryIngredient.current_quantity == None,
                HomeInventoryIngredient.current_quantity < RecipeIngredient.quantity_required
            )
        )
    )

    results = query.all()
    return [
    {
        "ingredient_id": r[0],
        "ingredient_type": r[1],
        "qty_missing": r[2]
    }
    for r in results
]