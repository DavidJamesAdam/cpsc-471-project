from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from database import Base


class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    password = Column(String, nullable=False)

    # relationship: one user can create many recipes
    recipes = relationship("Recipe", back_populates="user")


class Recipe(Base):
    __tablename__ = "recipes"

    recipe_id = Column(Integer, primary_key=True, index=True)
    name_of_recipe = Column(String, nullable=False)
    instructions = Column(String)
    difficulty_level = Column(String)
    cuisine_type = Column(String)
    servings = Column(Integer)

    user_id = Column(Integer, ForeignKey("users.user_id"))

    # relationship back to user
    user = relationship("User", back_populates="recipes")


class Ingredient(Base):
    __tablename__ = "ingredients"

    ingredient_id = Column(Integer, primary_key=True, index=True)
    ingredient_type = Column(String, nullable=False)