from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models.user import User
from app.models.oauth import OAuthCredential
from app.models.channel import ConnectedChannel
from app.models.history import ImportedHistoryFile, ViewingHistoryRecord
from app.routers.auth import get_current_user
from app.services.youtube_oauth import YouTubeOAuthService

router = APIRouter(prefix="/settings", tags=["Settings & Privacy"])

@router.get("/info")
def get_settings_info(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """Returns application status, privacy declarations, and stored data statistics."""
    records_count = db.query(func.count(ViewingHistoryRecord.id)).filter_by(user_id=user.id).scalar() or 0
    files_count = db.query(func.count(ImportedHistoryFile.id)).filter_by(user_id=user.id).scalar() or 0
    connected_channel = db.query(ConnectedChannel).filter_by(user_id=user.id).first()

    return {
        "oauth_configured": YouTubeOAuthService.is_oauth_configured(),
        "account_connected": connected_channel is not None,
        "connected_channel_title": connected_channel.title if connected_channel else None,
        "connected_channel_id": connected_channel.channel_id if connected_channel else None,
        "imported_records_count": records_count,
        "imported_files_count": files_count,
        "demo_mode_active": user.is_demo_active,
        "privacy": {
            "third_party_ai_sharing": False,
            "external_analytics_tracking": False,
            "data_storage_location": "Local SQLite Database",
            "personal_watch_history_api_disclaimer": "Personal YouTube watch history is solely imported via your own Google Takeout file and is never accessible through standard Google YouTube APIs."
        }
    }

@router.delete("/purge-all")
def purge_all_user_data(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """Completely purges all user data: viewing history, imported files, connected channel, and OAuth credentials."""
    db.query(ViewingHistoryRecord).filter_by(user_id=user.id).delete()
    db.query(ImportedHistoryFile).filter_by(user_id=user.id).delete()
    db.query(ConnectedChannel).filter_by(user_id=user.id).delete()
    db.query(OAuthCredential).filter_by(user_id=user.id).delete()
    user.is_demo_active = False
    db.commit()
    return {"status": "success", "message": "All user data, viewing records, and account connections have been permanently erased."}
