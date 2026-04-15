from fastapi import APIRouter, Request, HTTPException, Depends
from sqlalchemy.orm import Session
from database import get_db
import models, auth

router = APIRouter()

@router.get("/auth/check")
def check_auth(request: Request, db: Session = Depends(get_db)):
    token = request.cookies.get("token")
    print(token)
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    email = auth.verify_token(token)
    if email is None:
        raise HTTPException(status_code=401, detail="Invalid token")

    user = db.query(models.User).filter(models.User.email == email).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")

    return {"status": "ok", "user_id": user.user_id, "email": user.email}
