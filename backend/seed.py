# seed.py
from database import SessionLocal, engine
import models
from faker import Faker
from models import Base
import random
from uuid import uuid4
import auth

fake = Faker()


# Works
def seed_users(db):
    users = []
    hashed_password = auth.get_password_hash("Password")

    for _ in range(9):
        first_name = fake.first_name().lower()
        last_name = fake.last_name().lower()
        user = models.User(
            name=f"{first_name} {last_name}",
            email=f"{first_name.lower()}.{last_name.lower()}@example.com",
            password=hashed_password,
        )

        db.add(user)
        users.append(user)
        db.flush()

    # Create the single admin user
    admin_user = models.User(
        name="admin", email="admin@example.com", password=hashed_password
    )
    db.add(admin_user)
    users.append(admin_user)
    db.flush()

    db.commit()

    return users


# Works
def seed_standard_users(db, users):
    standard_users = []

    for user in users[:9]:
        experience_level = fake.random_int(min=1, max=5)
        standard = models.StandardUser(
            user_id=user.user_id, experience_level=experience_level
        )
        db.add(standard)
        standard_users.append(standard)

    db.commit()

    return standard_users


# Works
def seed_admin_users(db, users):
    admins = []

    admin = models.AdminUser(user_id=users[-1].user_id, permissions="all")
    db.add(admin)
    admins.append(admin)

    db.commit()

    return admins


# Works
def seed_recipes(db, standard_users, grocery_lists):
    recipes_all = []

    # assume grocery_lists are in same order / mapped to standard_users; safer to map by user_id
    gl_by_user = {gl.user_id: gl for gl in grocery_lists}

    for user in standard_users:
        gl = gl_by_user.get(user.user_id)
        for _ in range(5):
            servings = fake.random_int(min=1, max=5)
            difficulty_level = fake.random_int(min=1, max=5)
            cuisine_type = fake.random_element(
                elements=(
                    "Italian",
                    "Mexican",
                    "Chinese",
                    "Indian",
                    "American",
                    "French",
                )
            )
            name_of_recipe = f"{fake.word().capitalize()} {fake.word().capitalize()}"
            instructions = fake.paragraph(nb_sentences=2)
            grocery_list_id = gl.list_id if gl is not None else None
            user_id = user.user_id
            recipe = models.Recipe(
                servings=servings,
                cuisine_type=cuisine_type,
                difficulty_level=difficulty_level,
                name_of_recipe=name_of_recipe,
                instructions=instructions,
                grocery_list_id=grocery_list_id,
                user_id=user_id,
            )
            db.add(recipe)
            recipes_all.append(recipe)
        # flush per-user to populate any defaults
        db.flush()

    db.commit()
    return recipes_all


# Works
def seed_grocery_lists(db, standard_users):
    grocery_lists = []

    for user in standard_users:
        grocery_list = models.GroceryList(user_id=user.user_id)
        db.add(grocery_list)
        grocery_lists.append(grocery_list)
        db.flush()

    db.commit()

    return grocery_lists


# Works
def seed_home_inventory(db, standard_users, per_user=3):
    created = []
    for user in standard_users:
        inventory_id = str(uuid4())

        # prefer ingredients owned by user, fall back to global ingredients
        user_ingredients = (
            db.query(models.Ingredient).filter_by(user_id=user.user_id).all()
        )
        if not user_ingredients:
            user_ingredients = db.query(models.Ingredient).all()
            if not user_ingredients:
                continue

        choices = random.sample(user_ingredients, min(per_user, len(user_ingredients)))
        for ingredient in choices:
            # avoid duplicates for (inventory_id, ingredient_id)
            exists = (
                db.query(models.HomeInventory)
                .filter_by(
                    inventory_id=inventory_id, ingredient_id=ingredient.ingredient_id
                )
                .first()
            )
            if exists:
                continue

            hi = models.HomeInventory(
                inventory_id=inventory_id,
                ingredient_id=ingredient.ingredient_id,
                user_id=user.user_id,
                current_quantity=random.randint(1, 12),
            )
            db.add(hi)
            created.append(hi)

    db.commit()
    return created


# Works
def seed_ingredients(db, standard_users):
    ingredients = []

    for user in standard_users:
        ingredient_id = str(uuid4())
        ingredient_type = fake.random_element(
            elements=("Flour", "Milk", "Butter", "Cheese", "Eggs", "Lettuce")
        )
        user_id = user.user_id
        exists = (
            db.query(models.Ingredient)
            .filter_by(ingredient_type=ingredient_type)
            .first()
        )

        # Check for duplicates
        if exists:
            continue

        ingredient = models.Ingredient(
            ingredient_id=ingredient_id,
            ingredient_type=ingredient_type.lower(),
            user_id=user_id,
        )
        db.add(ingredient)
        ingredients.append(ingredient)
        db.flush()

    return ingredients


def seed_recipe_ingredients(
    db, recipes, ingredients, per_recipe=fake.random_int(min=2, max=7)
):
    created = []
    ingredient_list = list(ingredients)
    for recipe in recipes:
        choices = random.sample(ingredient_list, min(per_recipe, len(ingredient_list)))
        for ingredient in choices:
            recipe_ingredient = models.RecipeIngredient(
                recipe_ingredient_id=str(uuid4()),
                recipe_id=recipe.recipe_id,
                ingredient_id=ingredient.ingredient_id,
                quantity_required=random.randint(1, 8),
                unit=random.choice(["g", "kg", "ml", "cup", "tbsp", "tsp", "pcs"]),
            )
            db.add(recipe_ingredient)
            created.append(recipe_ingredient)
        db.flush()
    db.commit()
    return created


# Might not seed
def seed_grocery_list_item(db, grocery_lists, recipe_ingredients):
    grocery_list_items = []


# Might not seed
def seed_pantry_transation(db, standard_user, ingredients):
    pantry_transactions = []


def reset_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


def seed_data():
    db = SessionLocal()
    try:
        # Ensure tables exist in the target database
        models.Base.metadata.create_all(bind=engine)
        users = seed_users(db)
        standard_users = seed_standard_users(db, users)
        admin_users = seed_admin_users(db, users)
        grocery_lists = seed_grocery_lists(db, standard_users)
        recipes = seed_recipes(db, standard_users, grocery_lists)
        ingredients = seed_ingredients(db, standard_users)
        home_inventory = seed_home_inventory(db, standard_users)
        recipe_ingredients = seed_recipe_ingredients(db, recipes, ingredients)

        #     print("Database seeded with initial users!")
        # else:
        #     print("Database already seeded, skipping.")
    except Exception as e:
        db.rollback()
        print(f"An error occurred during seeding: {e}")
    finally:
        db.close()


if __name__ == "__main__":
    reset_db()
    seed_data()
