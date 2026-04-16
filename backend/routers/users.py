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
    "/me", response_model=schemas.StandardUser, description="Gets currently logged in user"
)
async def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user


# Create user
@router.post(
    "/register/",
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
        name=user.user.name, email=user.user.email.lower(), password=hashed_password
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
    responses={
        200: {
            "description": "Success",
            "content": {
                "application/json": {"example": {"detail": "User successfully deleupdatedted"}}
            },
        },
        400: {
            "description": "Bad Request",
            "content": {"application/json": {"example": {"detail": "Email already registered"}}},
        },
    },
)
async def update_user(
    update_data: schemas.UpdateStandardUser,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    standard_user = (
        db.query(models.StandardUser)
        .filter(models.StandardUser.user_id == current_user.user_id)
        .first()
    )
    if not standard_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Standard user profile not found",
        )

    # Update User table fields (name, email)
    if update_data.name is not None:
        standard_user.user.name = update_data.name
    if update_data.email is not None:
        existing = (
            db.query(models.User)
            .filter(
                models.User.email == update_data.email,
                models.User.user_id != current_user.user_id,
            )
            .first()
        )
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")
        standard_user.user.email = update_data.email

    # Update StandardUser table field (experience_level)
    if update_data.experience_level is not None:
        standard_user.experience_level = update_data.experience_level

    db.commit()
    db.refresh(standard_user)
    return {"User successfully updated"}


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
