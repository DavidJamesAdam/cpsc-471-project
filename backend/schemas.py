from pydantic import BaseModel, ConfigDict
from typing import Optional


# -----------------------------
# User Schemas
# -----------------------------
class UserBase(BaseModel):
    name: str
    email: str


class UserCreate(UserBase):
    password: str


class User(UserBase):
    user_id: int

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Standard User Schemas
# -----------------------------
class StandardUserBase(BaseModel):
    experience_level: Optional[str] = None
    home_inventory_id: Optional[int] = None


class StandardUserCreate(StandardUserBase):
    user_id: int


class StandardUser(StandardUserBase):
    user_id: int

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Admin User Schemas
# -----------------------------
class AdminUserBase(BaseModel):
    permissions: Optional[str] = None


class AdminUserCreate(AdminUserBase):
    user_id: int


class AdminUser(AdminUserBase):
    user_id: int

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Ingredient Schemas
# -----------------------------
class IngredientBase(BaseModel):
    ingredient_type: str
    user_id: Optional[int] = None


class IngredientCreate(IngredientBase):
    pass


class Ingredient(IngredientBase):
    ingredient_id: int

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Grocery List Schemas
# -----------------------------
class GroceryListBase(BaseModel):
    pass


class GroceryListCreate(GroceryListBase):
    pass


class GroceryList(GroceryListBase):
    list_id: int

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Recipe Schemas
# -----------------------------
class RecipeBase(BaseModel):
    name_of_recipe: str
    instructions: Optional[str] = None
    difficulty_level: Optional[str] = None
    cuisine_type: Optional[str] = None
    servings: Optional[int] = None
    user_id: Optional[int] = None
    grocery_list_id: Optional[int] = None


class RecipeCreate(RecipeBase):
    pass


class Recipe(RecipeBase):
    recipe_id: int

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Grocery List Item Schemas
# -----------------------------
class GroceryListItemBase(BaseModel):
    qty_needed: Optional[int] = None
    ingredient_id: Optional[int] = None


class GroceryListItemCreate(GroceryListItemBase):
    list_id: int
    grocery_item_id: int


class GroceryListItem(GroceryListItemBase):
    list_id: int
    grocery_item_id: int

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Recipe Ingredient Schemas
# -----------------------------
class RecipeIngredientBase(BaseModel):
    quantity_required: Optional[int] = None
    unit: Optional[str] = None


class RecipeIngredientCreate(RecipeIngredientBase):
    ingredient_id: int
    recipe_id: int
    recipe_ingredient_id: int


class RecipeIngredient(RecipeIngredientBase):
    ingredient_id: int
    recipe_id: int
    recipe_ingredient_id: int

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Home Inventory Schemas
# -----------------------------
class HomeInventoryBase(BaseModel):
    pass


class HomeInventoryCreate(HomeInventoryBase):
    pass


class HomeInventory(HomeInventoryBase):
    inventory_id: int

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Pantry Transaction Schemas
# -----------------------------
class PantryTransactionBase(BaseModel):
    transaction_date: Optional[str] = None
    user_id: Optional[int] = None
    ingredient_id: Optional[int] = None


class PantryTransactionCreate(PantryTransactionBase):
    pass


class PantryTransaction(PantryTransactionBase):
    transaction_id: int

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Home Inventory Contains Schemas
# -----------------------------
class HomeInventoryContainsBase(BaseModel):
    current_quantity: Optional[int] = None


class HomeInventoryContainsCreate(HomeInventoryContainsBase):
    inventory_id: int
    ingredient_id: int


class HomeInventoryContains(HomeInventoryContainsBase):
    inventory_id: int
    ingredient_id: int

    model_config = ConfigDict(from_attributes=True)