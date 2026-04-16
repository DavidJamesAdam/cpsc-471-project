from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from database import get_db

import models, auth


async def get_current_user(request: Request, db: Session = Depends(get_db)):
    token = request.cookies.get("token")
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )
    email = auth.verify_token(token)
    if email is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
        )
    user = db.query(models.User).filter(models.User.email == email).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")

    standard_user = db.query(models.StandardUser).filter(models.StandardUser.user_id == user.user_id).first()
    if standard_user is None:
        raise HTTPException(status_code=404, detail="Standard user not found")

    admin_user = (
        db.query(models.AdminUser)
        .filter(models.AdminUser.user_id == user.user_id)
        .first()
    )
    standard_user.permissions = admin_user.permissions if admin_user else None
    return standard_user
