from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.orm import Session
from database import engine, get_db
from fastapi.security import OAuth2PasswordRequestForm

import models, schemas, auth

models.Base.metadata.create_all(bind=engine)

router = APIRouter(tags=["Authentication"])


@router.post(
    "/login/", response_model=schemas.Token, description="Uses token to log user in."
)
def login_for_access_token(
    response: Response,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    user = db.query(models.User).filter(models.User.email == form_data.username.lower()).first()
    if not user or not auth.verify_password(form_data.password, user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    admin_user = (
        db.query(models.AdminUser)
        .filter(models.AdminUser.user_id == user.user_id)
        .first()
    )

    admin_permssions = admin_user.permissions if admin_user else "null"

    access_token = auth.create_access_token(
        data={"sub": user.email, "permissions": admin_permssions}
    )

    response.set_cookie(
        key="token",
        value=access_token,
        httponly=True,
        samesite="lax",
        secure=False,  # set True in production with HTTPS
        max_age=60 * 60 * 24,  # 1 day
    )

    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/logout/")
def logout(response: Response):
    response.delete_cookie("token")
    return {"message": "Logged out"}
