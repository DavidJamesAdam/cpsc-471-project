from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import models, schemas
from database import engine, get_db
from routers.users import router as user_router
from routers.recipe import router as recipe_router
from routers.authentication import router as auth_router
from routers.home_inventory import router as home_inventory_router
from routers.ingredients import router as ingredient_router
from routers.grocery_list import router as grocery_list_router


models.Base.metadata.create_all(bind=engine)

app = FastAPI()

app.include_router(recipe_router)
app.include_router(user_router)
app.include_router(auth_router)
app.include_router(home_inventory_router)
app.include_router(ingredient_router)
app.include_router(grocery_list_router)

@app.get("/")
def read_root():
    return {"message": "Backend is running"}