from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, UUID
from sqlalchemy.orm import relationship
from database import Base

class User(Base):
  __tablename__ = "user"

  user_id = Column(UUID, primary_key=True, index=True)
  name = Column(String, index=True)
  email = Column(String)
  password = Column(String)

  standard_user = relationship("StandardUser", back_populates="standard_user")

class StandardUser(Base):
  __tablename__ = "standard_user"

  user_id = Column(UUID, ForeignKey("user.user_id"), primary_key=True, index=True)
  experience_level = Column(String)
  description = Column(String)
  speaker_id = Column(Integer, ForeignKey("speakers.id"))
  start_time = Column(DateTime)
  end_time = Column(DateTime)

  speaker = relationship("User", back_populates="user")

class AdminUser(Base):
  __tablename__ = "admin_user"

  user_id = Column(UUID, ForeignKey("user.user_id"), primary_key=True, index=True)
  permissions = Column(String)

class Recipe(Base):
  __tablename__ = "recipe"

  recipe_id = Column(UUID, primary_key=True, index=True)
  name_of_recipe = Column(String)
  instructions = Column(String) #might change this to a JSON object
  servings = Column(Integer)
  cuisine_type = Column(String)
  difficulty = Column(String)
  grocery_list_id = Column(UUID, ForeignKey("grocery_list.list_id"))
  user_id = Column(UUID, ForeignKey("user.user_id"))

class Ingredient(Base):
  __tablename__ = "ingredient"

  ingredient_id = Column(UUID, primary_key=True, index=True)
  ingredient_type = Column(String)
  user_id = Column(UUID, ForeignKey("user.user_id"))

class RecipeIngredient(Base):
  __tablename__ = "recipe_ingredient"

  recipe_ingredient_id = Column(UUID, primary_key=True)
  ingredient_id = Column(UUID, primary_key=True, index=True)
  recipe_id = Column(UUID, primary_key=True, index=True)
  qty_req = Column(Integer)
  unit = Column(String)

class GroceryList(Base):
  __tablename__ = "grocery_list"

  list_id = Column(UUID, primary_key=True)

class GroceryListItem(Base):
  __tablename__ = "grocery_list_item"

  grocery_item_id = Column(UUID, primary_key=True, index=True)
  grocery_list_id = Column(UUID, ForeignKey("grocery_list.list_id"))
  qty_needed = Column(Integer)
  ingredient_id = Column(UUID, ForeignKey("ingredient.ingredient_id"))

class HomeInventory(Base):
  __tablename__ = "home_inventory"

  inventory_id = Column(UUID, primary_key=True, index=True)

class PantryTransaction(Base):
  __tablename__ = "pantry_transaction"

  transaction_id = Column(UUID, primary_key=True, index=True)
  transaction_date = Column(DateTime)
  user_id = Column(UUID, ForeignKey("user.user_id"))
  ingredient_id = Column(UUID, ForeignKey("ingredient.ingredient_id"))

class HomeInventoryContent(Base):
  __tablename__ = "home_inventory_content"

  inventory_id = Column(UUID, ForeignKey("home_inventory.inventory_id"))
  ingredient_id = Column(UUID, ForeignKey("ingredient.ingredient_id"))
  current_quantity = Column (Integer)

