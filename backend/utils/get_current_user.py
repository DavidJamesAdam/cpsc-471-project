from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from fastapi.security import OAuth2PasswordBearer

import models, auth

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    email = auth.verify_token(token)
    permissions = auth.verify_token(token)
    if email is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user = db.query(models.User).filter(models.User.email == email).first()
    admin_user = db.query(models.AdminUser).filter(models.AdminUser.user_id == user.user_id).first()
    user.permissions = permissions if admin_user else None
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user