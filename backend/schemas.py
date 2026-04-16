from pydantic import BaseModel, ConfigDict, EmailStr, Field
from uuid import UUID
from datetime import datetime
from typing import Optional, List


# -----------------------------
# User Schemas
# -----------------------------
class UserBase(BaseModel):
    name: str
    email: EmailStr


class UserCreate(UserBase):
    password: str


class User(UserBase):
    user_id: UUID

    model_config = ConfigDict(from_attributes=True)


class UserDelete(BaseModel):
    email: EmailStr


# -----------------------------
# Standard User Schemas
# -----------------------------
class StandardUserBase(BaseModel):
    experience_level: Optional[str] = None
    home_inventory_id: Optional[UUID] = None


class StandardUserCreate(StandardUserBase):
    user: UserCreate


class StandardUser(StandardUserBase):
    user: User
    permissions: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class UpdateStandardUser(UserBase):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    experience_level: Optional[str] = None

class UserData(BaseModel):
    email: str
    password: str


# -----------------------------
# Admin User Schemas
# -----------------------------
class AdminUserBase(BaseModel):
    permissions: Optional[str] = None


class AdminUserCreate(AdminUserBase):
    user_id: UUID


class AdminUser(AdminUserBase):
    user_id: UUID

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Token Schemas
# -----------------------------
class Token(BaseModel):
    access_token: str
    token_type: str


# -----------------------------
# Ingredient Schemas
# -----------------------------
class IngredientBase(BaseModel):
    ingredient_type: str
    user_id: Optional[UUID] = None


class IngredientCreate(IngredientBase):
    pass


class Ingredient(IngredientBase):
    ingredient_id: Optional[UUID] = None
    model_config = ConfigDict(from_attributes=True)


class updateIngredient(BaseModel):
    ingredient_type: str
    model_config = ConfigDict(from_attributes=True)


class deleteIngredient(BaseModel):
    ingredient_type: str


# -----------------------------
# Grocery List Schemas
# -----------------------------
class GroceryListBase(BaseModel):
    pass


class GroceryListCreate(GroceryListBase):
    pass


class GroceryList(GroceryListBase):
    list_id: UUID

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Recipe Schemas
# -----------------------------
class GetRecipe(BaseModel):
    name_of_recipe: str
    instructions: Optional[str] = None
    difficulty_level: Optional[str] = None
    cuisine_type: Optional[str] = None
    servings: Optional[int] = None
    user_id: Optional[UUID] = None
    recipe_id: UUID
    model_config = ConfigDict(from_attributes=True)


class IngredientInRecipe(BaseModel):
    ingredient_type: str
    quantity_required: int
    unit: str


class RecipeCreate(BaseModel):
    name_of_recipe: str
    instructions: Optional[str] = None
    difficulty_level: Optional[str] = None
    cuisine_type: Optional[str] = None
    servings: Optional[int] = None
    ingredients: List[IngredientInRecipe]
    user_id: Optional[UUID] = None


class updateRecipe(BaseModel):
    name_of_recipe: Optional[str] = None
    instructions: Optional[str] = None
    difficulty_level: Optional[str] = None
    cuisine_type: Optional[str] = None
    servings: Optional[int] = None


# -----------------------------
# Recipe Ingredient Schemas
# -----------------------------
class RecipeIngredientBase(BaseModel):
    quantity_required: Optional[int] = None
    unit: Optional[str] = None


class RecipeIngredientCreate(RecipeIngredientBase):
    ingredient_id: UUID
    recipe_id: UUID
    recipe_ingredient_id: UUID


class RecipeIngredient(RecipeIngredientBase):
    ingredient_id: UUID
    recipe_id: UUID
    recipe_ingredient_id: UUID

    model_config = ConfigDict(from_attributes=True)


class GetRecipeIngredient(BaseModel):
    ingredient_type: str
    quantity_required: int
    unit: str


class MissingIngredient(BaseModel):
    ingredient_id: str
    ingredient_type: str
    qty_missing: int


# -----------------------------
# Grocery List Item Schemas
# -----------------------------
class GroceryListItemBase(BaseModel):
    qty_needed: Optional[int] = None
    ingredient_id: Optional[UUID] = None


class GroceryListItemCreate(GroceryListItemBase):
    list_id: UUID
    grocery_item_id: UUID


class GroceryListItem(GroceryListItemBase):
    list_id: UUID
    grocery_item_id: UUID

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Grocery List Extra Schemas
# -----------------------------
class GroceryListItemAdd(BaseModel):
    ingredient_type: str
    qty_needed: int


class GroceryListItemUpdate(BaseModel):
    ingredient_type: str
    qty_needed: int


class GroceryListItemDelete(BaseModel):
    ingredient_type: str


class GroceryListWithItems(BaseModel):
    list_id: UUID
    user_id: Optional[UUID] = None
    grocery_list_items: list["GroceryListItem"] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Home Inventory Schemas
# -----------------------------
class HomeInventoryBase(BaseModel):
    pass


class HomeInventoryCreate(HomeInventoryBase):
    pass


class HomeInventory(HomeInventoryBase):
    inventory_id: UUID

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Home Inventory Ingredient Schemas
# -----------------------------
class createHomeInventoryIngredient(BaseModel):
    current_quantity: int
    ingredient_type: str


class getHomeInventoryItems(BaseModel):
    current_quantity: int
    ingredient_type: str


class updateHomeInventoryIngredient(BaseModel):
    current_quantity: int
    ingredient_type: str


class deleteHomeInventoryItem(BaseModel):
    ingredient_type: str


# -----------------------------
# Pantry Transaction Schemas
# -----------------------------
class PantryTransactionBase(BaseModel):
    transaction_date: Optional[datetime] = None
    user_id: Optional[UUID] = None
    ingredient_id: Optional[UUID] = None


class PantryTransactionCreate(PantryTransactionBase):
    pass


class PantryTransaction(PantryTransactionBase):
    transaction_id: UUID

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Home Inventory Contains Schemas
# -----------------------------
class HomeInventoryContainsBase(BaseModel):
    current_quantity: Optional[int] = None


class HomeInventoryContainsCreate(HomeInventoryContainsBase):
    inventory_id: UUID
    ingredient_id: UUID


class HomeInventoryContains(HomeInventoryContainsBase):
    inventory_id: UUID
    ingredient_id: UUID

    model_config = ConfigDict(from_attributes=True)
