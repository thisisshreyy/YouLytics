from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.routers.auth import get_current_user

router = APIRouter(prefix="/demo", tags=["Demo Mode"])

@router.get("/status")
def get_demo_status(user: User = Depends(get_current_user)):
    """Returns whether demo mode is currently enabled."""
    return {"demo_mode": user.is_demo_active}

@router.post("/toggle")
def toggle_demo_mode(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """Toggles demo mode on or off for the session."""
    user.is_demo_active = not user.is_demo_active
    db.commit()
    db.refresh(user)
    return {
        "status": "success",
        "demo_mode": user.is_demo_active,
        "message": f"Demo mode {'activated' if user.is_demo_active else 'deactivated'}."
    }
