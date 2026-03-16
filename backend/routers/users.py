from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import engine, get_db
from typing import List
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm

import models, schemas, auth

models.Base.metadata.create_all(bind=engine)

# Define the OAuth2 scheme for token-based authentication
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

router = APIRouter()

@router.get("/users/", response_model=List[schemas.StandardUser])
async def get_user(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    users = db.query(models.StandardUser).offset(skip).limit(limit).all()
    return users

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    email = auth.verify_token(token)
    print(email)
    if email is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user = db.query(models.User).filter(models.User.email == email).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.get("/users/me", response_model=schemas.User)
async def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user

@router.post("/users/", response_model=schemas.StandardUser)
async def create_user(user: schemas.StandardUserCreate, db: Session = Depends(get_db)):

    # db_user = models.User(**user.model_dump(exclude_unset=True))
    db_user = db.query(models.User).filter(models.User.email == user.user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_password = auth.get_password_hash(user.user.password)
    new_user = models.User(
        name=user.user.name,
        email=user.user.email,
        password=hashed_password)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    db_standard_user = models.StandardUser(
        user_id=new_user.user_id,
        experience_level=user.experience_level
    )

    db.add(db_standard_user)
    db.commit()
    db.refresh(db_standard_user)

    return db_standard_user

# @router.put("/user/{user_uuid}")
# async def update_user():

