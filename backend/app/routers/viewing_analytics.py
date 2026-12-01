from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.models.user import User
from app.models.history import ViewingHistoryRecord
from app.routers.auth import get_current_user
from app.services.viewing_analytics_service import ViewingAnalyticsService
from app.services.demo_data_service import DemoDataService
from app.schemas.analytics import ViewingAnalyticsResponse

router = APIRouter(prefix="/viewing", tags=["Personal Viewing Analytics"])

@router.get("/analytics", response_model=ViewingAnalyticsResponse)
def get_viewing_analytics(
    start_date: Optional[str] = Query(None, description="Start date YYYY-MM-DD"),
    end_date: Optional[str] = Query(None, description="End date YYYY-MM-DD"),
    demo: Optional[bool] = Query(None, description="Force demo mode"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Computes aggregated personal viewing analytics from imported history.
    If demo mode is requested or active, returns rich sample demonstration analytics.
    """
    use_demo = demo if demo is not None else user.is_demo_active

    # If demo mode is explicitly requested, return sample analytics
    if use_demo:
        return DemoDataService.get_demo_viewing_analytics()

    # Check if user has real viewing records
    count = db.query(ViewingHistoryRecord).filter_by(user_id=user.id).count()
    if count == 0:
        # If user has no data and hasn't toggled demo off explicitly, provide demo analytics with is_demo flag
        return DemoDataService.get_demo_viewing_analytics()

    return ViewingAnalyticsService.get_analytics(
        db=db,
        user_id=user.id,
        start_date=start_date,
        end_date=end_date,
        is_demo=False
    )
