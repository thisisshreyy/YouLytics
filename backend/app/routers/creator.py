from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from typing import Optional, List, Dict, Any

from app.database import get_db
from app.models.user import User
from app.models.channel import ConnectedChannel
from app.routers.auth import get_current_user
from app.services.youtube_oauth import YouTubeOAuthService
from app.services.youtube_data_service import YouTubeDataService
from app.services.youtube_analytics_service import YouTubeAnalyticsService
from app.services.demo_data_service import DemoDataService
from app.schemas.creator import CreatorDashboardResponse, VideoPerformanceItem, ChannelInfo

router = APIRouter(prefix="/creator", tags=["YouTube Creator Analytics"])

@router.get("/dashboard", response_model=CreatorDashboardResponse)
def get_creator_dashboard(
    date_range: str = Query("28d", pattern="^(7d|28d|90d|365d)$"),
    demo: Optional[bool] = Query(None, description="Force demo mode"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Returns channel overview and time-series performance metrics.
    Uses official YouTube Analytics API when Google account is connected,
    or realistic demonstration data if demo mode is enabled / OAuth not connected.
    """
    use_demo = demo if demo is not None else user.is_demo_active
    creds = YouTubeOAuthService.get_valid_google_credentials(db, user.id)

    # If demo mode forced or no Google account connected, return demo data
    if use_demo or not creds:
        return DemoDataService.get_demo_creator_dashboard(date_range=date_range)

    # Connected: load channel
    channel = db.query(ConnectedChannel).filter_by(user_id=user.id).first()
    if not channel:
        # Try syncing channel info
        channel = YouTubeDataService.sync_channel_info(db, user.id, creds)
        if not channel:
            return DemoDataService.get_demo_creator_dashboard(date_range=date_range)

    channel_info = ChannelInfo(
        channel_id=channel.channel_id,
        title=channel.title,
        description=channel.description,
        custom_url=channel.custom_url,
        published_at=channel.published_at.isoformat() if channel.published_at else None,
        thumbnail_url=channel.thumbnail_url,
        subscriber_count=channel.subscriber_count or 0,
        view_count=channel.view_count or 0,
        video_count=channel.video_count or 0,
        hidden_subscriber_count=channel.hidden_subscriber_count or False,
        connected=True
    )

    return YouTubeAnalyticsService.get_creator_dashboard(
        db=db,
        user_id=user.id,
        channel_id=channel.channel_id,
        credentials=creds,
        channel_info=channel_info,
        date_range=date_range
    )

@router.get("/videos", response_model=List[VideoPerformanceItem])
def get_creator_videos(
    demo: Optional[bool] = Query(None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Returns channel video upload list with performance statistics.
    """
    use_demo = demo if demo is not None else user.is_demo_active
    creds = YouTubeOAuthService.get_valid_google_credentials(db, user.id)

    if use_demo or not creds:
        return DemoDataService.get_demo_video_analytics()

    try:
        videos = YouTubeDataService.get_channel_videos(creds, max_results=50)
        return videos if videos else DemoDataService.get_demo_video_analytics()
    except Exception:
        return DemoDataService.get_demo_video_analytics()

@router.get("/audience")
def get_creator_audience(
    date_range: str = Query("28d", pattern="^(7d|28d|90d|365d)$"),
    demo: Optional[bool] = Query(None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Returns audience demographic, geographic, device, and traffic reports.
    """
    use_demo = demo if demo is not None else user.is_demo_active
    creds = YouTubeOAuthService.get_valid_google_credentials(db, user.id)

    if use_demo or not creds:
        return DemoDataService.get_demo_audience_analytics()

    channel = db.query(ConnectedChannel).filter_by(user_id=user.id).first()
    if not channel:
        return DemoDataService.get_demo_audience_analytics()

    return YouTubeAnalyticsService.get_audience_analytics(
        db=db,
        user_id=user.id,
        channel_id=channel.channel_id,
        credentials=creds,
        date_range=date_range
    )
