from fastapi import APIRouter

router = APIRouter()

@router.get("/")
def read_root():
    return {"Hello": "World"}

# @router.post("/recipes")
# async def create_recipe():
