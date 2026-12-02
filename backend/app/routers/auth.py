from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.config import settings
from app.models.user import User
from app.models.channel import ConnectedChannel
from app.services.youtube_oauth import YouTubeOAuthService
from app.services.youtube_data_service import YouTubeDataService
from app.schemas.auth import OAuthStatusResponse, AuthUrlResponse
from app.schemas.creator import ChannelInfo

router = APIRouter(prefix="/auth", tags=["Authentication & Google OAuth"])

def get_current_user(db: Session = Depends(get_db)) -> User:
    """Helper to retrieve or initialize the primary local user."""
    user = db.query(User).first()
    if not user:
        user = User(email="local_user@youlytics.app", name="Youlytics User", is_demo_active=False)
        db.add(user)
        db.commit()
        db.refresh(user)
    return user

@router.get("/status", response_model=OAuthStatusResponse)
def get_auth_status(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """Returns Google OAuth configuration status, active connection, and connected channel."""
    is_conf = YouTubeOAuthService.is_oauth_configured()
    creds = YouTubeOAuthService.get_valid_google_credentials(db, user.id)
    is_conn = creds is not None

    channel_info = None
    if is_conn:
        ch = db.query(ConnectedChannel).filter_by(user_id=user.id).first()
        if ch:
            channel_info = ChannelInfo(
                channel_id=ch.channel_id,
                title=ch.title,
                description=ch.description,
                custom_url=ch.custom_url,
                published_at=ch.published_at.isoformat() if ch.published_at else None,
                thumbnail_url=ch.thumbnail_url,
                subscriber_count=ch.subscriber_count or 0,
                view_count=ch.view_count or 0,
                video_count=ch.video_count or 0,
                hidden_subscriber_count=ch.hidden_subscriber_count or False,
                connected=True
            )

    return OAuthStatusResponse(
        is_configured=is_conf,
        is_connected=is_conn,
        email=user.email,
        connected_channel=channel_info,
        granted_scopes=settings.YOUTUBE_SCOPES if is_conn else [],
        demo_mode=user.is_demo_active
    )

@router.get("/login", response_model=AuthUrlResponse)
def get_login_url():
    """Generates server-side Google OAuth 2.0 authorization URL."""
    url, err = YouTubeOAuthService.get_authorization_url()
    return AuthUrlResponse(
        authorization_url=url,
        configured=url is not None,
        message=err or "OAuth authorization URL generated successfully."
    )

@router.get("/callback")
def oauth_callback(
    request: Request,
    code: Optional[str] = None,
    state: Optional[str] = None,
    error: Optional[str] = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Handles Google OAuth redirect callback, exchanges auth code for tokens,
    syncs channel profile, and redirects user to frontend creator view.
    """
    base_url = str(request.base_url).rstrip('/')
    frontend_redirect = f"{base_url}/creator"

    if error:
        return RedirectResponse(url=f"{frontend_redirect}?oauth_error={error}")

    if not code:
        return RedirectResponse(url=f"{frontend_redirect}?oauth_error=no_code")

    try:
        token_data = YouTubeOAuthService.exchange_code_for_tokens(code, state=state)
        YouTubeOAuthService.save_credentials(db, user.id, token_data)

        # Clear stale cached analytics reports from any previous account
        from app.models.cache import CachedAnalyticsResponse
        db.query(CachedAnalyticsResponse).filter_by(user_id=user.id).delete()

        # Record which Google email actually authorized
        google_email = YouTubeOAuthService.fetch_google_email(token_data["access_token"])
        if google_email:
            existing_other = db.query(User).filter(User.email == google_email, User.id != user.id).first()
            if not existing_other:
                user.email = google_email
        db.commit()

        # Immediately sync primary YouTube channel info
        creds = YouTubeOAuthService.get_valid_google_credentials(db, user.id)
        if creds:
            channel = YouTubeDataService.sync_channel_info(db, user.id, creds)
            if not channel:
                return RedirectResponse(
                    url=f"{frontend_redirect}?oauth_error=Your Google account ({google_email or 'connected'}) has no YouTube channel initialized yet."
                )

        return RedirectResponse(url=f"{frontend_redirect}?oauth_success=1")
    except Exception as e:
        return RedirectResponse(url=f"{frontend_redirect}?oauth_error={str(e)}")

@router.post("/disconnect")
def disconnect_account(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """Disconnects Google account and deletes stored tokens."""
    YouTubeOAuthService.disconnect_google_account(db, user.id)
    return {"status": "success", "message": "Google account successfully disconnected."}
