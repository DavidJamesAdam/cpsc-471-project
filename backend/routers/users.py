from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import engine, get_db
from typing import List
from fastapi.security import OAuth2PasswordBearer

from utils.get_current_user import get_current_user

import models, schemas, auth

models.Base.metadata.create_all(bind=engine)

# Define the OAuth2 scheme for token-based authentication
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

router = APIRouter(prefix="/users", tags=["Users"])


# Get all users
@router.get(
    "/",
    response_model=List[schemas.StandardUser],
    description="Gets all users in the database",
)
async def get_user(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """
    Returns a list of all users in the database.
    """
    users = db.query(models.StandardUser).offset(skip).limit(limit).all()
    return users


# Get currently logged in user
@router.get(
    "/me", response_model=schemas.User, description="Gets currently logged in user"
)
async def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user


# Create user
@router.post(
    "/",
    response_model=schemas.StandardUser,
    description="Creates new user. Also creates new grocery list and home inventory unique to user",
    responses={
        409: {
            "description": "Conflict",
            "content": {
                "application/json": {"example": {"detail": "Email already registered"}}
            },
        }
    },
)
async def create_user(user: schemas.StandardUserCreate, db: Session = Depends(get_db)):

    # db_user = models.User(**user.model_dump(exclude_unset=True))
    db_user = db.query(models.User).filter(models.User.email == user.user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_password = auth.get_password_hash(user.user.password)
    new_user = models.User(
        name=user.user.name, email=user.user.email, password=hashed_password
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    db_standard_user = models.StandardUser(
        user_id=new_user.user_id, experience_level=user.experience_level
    )

    db.add(db_standard_user)
    db.commit()
    db.refresh(db_standard_user)

    # Creates new inventory unique to the created user
    home_inventory = models.HomeInventory(user_id=new_user.user_id)

    db.add(home_inventory)
    db.commit()
    db.refresh(home_inventory)

    # Creates new grocery list unique to created user
    grocery_list = models.GroceryList(user_id=new_user.user_id)

    db.add(grocery_list)
    db.commit()
    db.refresh(grocery_list)

    return db_standard_user


# Update user profile
@router.put(
    "/",
    description="Allows user to update their name, email, and experience level",
    responses={},
)
async def update_user(
    update_user = schemas.UpdateStandardUser,
    db: Session = Depends(get_db),
    current_user: models.AdminUser = Depends(get_current_user),
):
    current_user_id = current_user.user_id


# Delete a user (admin only)
@router.delete(
    "/",
    description="Deletes a user. Admin functionality only.",
    responses={
        200: {
            "description": "User successfully deleted",
            "content": {
                "application/json": {"example": {"detail": "User successfully deleted"}}
            },
        },
        404: {
            "description": "User not found",
            "content": {"application/json": {"example": {"detail": "User not found"}}},
        },
    },
)
async def delete_user(
    request: schemas.UserDelete,
    db: Session = Depends(get_db),
    current_user: models.AdminUser = Depends(get_current_user),
):
    permissions = current_user.permissions
    user_email = request.email
    if permissions is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized action",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user_to_delete = (
        db.query(models.User).filter(models.User.email == user_email).first()
    )
    if not user_to_delete:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
        )
    db.delete(user_to_delete)
    db.commit()

    return {"detail": "User successfully deleted"}
