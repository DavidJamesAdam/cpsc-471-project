from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, UniqueConstraint
from sqlalchemy.orm import relationship
from database import Base
from uuid import uuid4


class User(Base):
    __tablename__ = "users"

    user_id = Column(String(36), primary_key=True, index=True, default=lambda: str(uuid4()))
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    password = Column(String, nullable=False)

    # relationships
    recipes = relationship("Recipe", back_populates="user",)
    standard_user = relationship("StandardUser", back_populates="user", uselist=False, cascade="all, delete")
    admin_user = relationship("AdminUser", back_populates="user", uselist=False, cascade="all, delete")
    pantry_transactions = relationship("PantryTransaction", back_populates="user", cascade="all, delete")
    ingredients = relationship("Ingredient", back_populates="user",)
    grocery_list = relationship("GroceryList", back_populates="user", uselist=False, cascade="all, delete")
    owns = relationship("HomeInventory", back_populates="owned_by", cascade="all, delete")


class StandardUser(Base):
    __tablename__ = "standard_users"

    user_id = Column(String(36), ForeignKey("users.user_id"), primary_key=True)
    experience_level = Column(String)

    # relationships
    user = relationship("User", back_populates="standard_user")


class AdminUser(Base):
    __tablename__ = "admin_users"

    user_id = Column(String(36), ForeignKey("users.user_id"), primary_key=True)
    permissions = Column(String)

    # relationships
    user = relationship("User", back_populates="admin_user")


class GroceryList(Base):
    __tablename__ = "grocery_lists"

    list_id = Column(String(36), primary_key=True, index=True, default=lambda: str(uuid4()))
    user_id = Column(String(36), ForeignKey("users.user_id"), nullable=True)

    # relationships
    recipes = relationship("Recipe", back_populates="grocery_list")
    grocery_list_items = relationship("GroceryListItem", back_populates="grocery_list")
    user = relationship("User", back_populates="grocery_list")

class GroceryListItem(Base):
    __tablename__ = "grocery_list_items"

    list_id = Column(String(36), ForeignKey("grocery_lists.list_id"), primary_key=True)
    grocery_item_id = Column(String(36), primary_key=True, default=lambda: str(uuid4()))
    qty_needed = Column(Integer)
    ingredient_id = Column(String(36), ForeignKey("ingredients.ingredient_id"))

    # relationships
    grocery_list = relationship("GroceryList", back_populates="grocery_list_items")
    ingredient = relationship("Ingredient", back_populates="grocery_list_items")

class HomeInventory(Base):
    __tablename__ = "home_inventories"

    inventory_id = Column(String(36), primary_key=True, index=True, default=lambda: str(uuid4()))
    user_id = Column(String(36), ForeignKey("users.user_id"))

    # relationships
    owned_by = relationship("User", back_populates="owns")
    contains = relationship("HomeInventoryIngredient", back_populates="contained_in")

class HomeInventoryIngredient(Base):
    __tablename__ = "home_inventory_ingredient"

    inventory_ingredient_id = Column(String(36), primary_key=True, index=True, default=lambda: str(uuid4()))
    inventory_id = Column(String(36), ForeignKey("home_inventories.inventory_id"), primary_key=True, index=True)
    ingredient_id = Column(String(36), ForeignKey("ingredients.ingredient_id"), primary_key=True, index=True)
    current_quantity= Column(Integer)

    # relationships
    ingredient = relationship("Ingredient", back_populates="home_inventory_ingredient")
    contained_in = relationship("HomeInventory", back_populates="contains")


class Recipe(Base):
    __tablename__ = "recipes"

    recipe_id = Column(String(36), primary_key=True, index=True, default=lambda: str(uuid4()))
    name_of_recipe = Column(String, nullable=False)
    instructions = Column(String)
    difficulty_level = Column(String)
    cuisine_type = Column(String)
    servings = Column(Integer)

    user_id = Column(String(36), ForeignKey("users.user_id", ondelete="SET NULL"), nullable=True)
    grocery_list_id = Column(String(36), ForeignKey("grocery_lists.list_id"))

    # relationships
    user = relationship("User", back_populates="recipes")
    grocery_list = relationship("GroceryList", back_populates="recipes")
    recipe_ingredients = relationship("RecipeIngredient", back_populates="recipe", cascade="all, delete")


class Ingredient(Base):
    __tablename__ = "ingredients"

    ingredient_id = Column(String(36), primary_key=True, index=True, default=lambda: str(uuid4()))
    # ingredient_name = Column(String(255), nullable=False)
    ingredient_type = Column(String(255), nullable=False)
    user_id = Column(String(36), ForeignKey("users.user_id", ondelete="SET NULL"), nullable=True)

    # relationships
    user = relationship("User", back_populates="ingredients", cascade="all, delete")
    recipe_ingredients = relationship("RecipeIngredient", back_populates="ingredient", cascade="all, delete")
    grocery_list_items = relationship("GroceryListItem", back_populates="ingredient", cascade="all, delete")
    pantry_transactions = relationship("PantryTransaction", back_populates="ingredient", cascade="all, delete")
    home_inventory_ingredient = relationship("HomeInventoryIngredient", back_populates="ingredient", cascade="all, delete")

class RecipeIngredient(Base):
    __tablename__ = "recipe_ingredients"

    recipe_ingredient_id = Column(String(36), primary_key=True, default=lambda: str(uuid4()))
    recipe_id = Column(String(36), ForeignKey("recipes.recipe_id"), primary_key=True)
    ingredient_id = Column(String(36), ForeignKey("ingredients.ingredient_id"), primary_key=True)
    quantity_required = Column(Integer)
    unit = Column(String)

    # relationships
    ingredient = relationship("Ingredient", back_populates="recipe_ingredients")
    recipe = relationship("Recipe", back_populates="recipe_ingredients")


class PantryTransaction(Base):
    __tablename__ = "pantry_transactions"

    transaction_id = Column(String(36), primary_key=True, index=True, default=lambda: str(uuid4()))
    transaction_date = Column(DateTime)
    user_id = Column(String(36), ForeignKey("users.user_id"))
    ingredient_id = Column(String(36), ForeignKey("ingredients.ingredient_id"))

    # relationships
    user = relationship("User", back_populates="pantry_transactions")
    ingredient = relationship("Ingredient", back_populates="pantry_transactions")
