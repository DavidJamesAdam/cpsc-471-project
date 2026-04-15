from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import models
from database import engine
from routers.users import router as user_router
from routers.recipe import router as recipe_router
from routers.authentication import router as auth_router
from routers.home_inventory import router as home_inventory_router
from routers.ingredients import router as ingredient_router
from routers.grocery_list import router as grocery_list_router
from utils.auth_check import router as auth_check_router


models.Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(recipe_router)
app.include_router(user_router)
app.include_router(auth_router)
app.include_router(home_inventory_router)
app.include_router(ingredient_router)
app.include_router(grocery_list_router)
app.include_router(auth_check_router)


@app.get("/")
def read_root():
    return {"message": "Backend is running"}
