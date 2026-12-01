import json
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any, Tuple
from google_auth_oauthlib.flow import Flow
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from sqlalchemy.orm import Session

from app.config import settings
from app.models.oauth import OAuthCredential
from app.models.user import User

class YouTubeOAuthService:
    @staticmethod
    def is_oauth_configured() -> bool:
        """Check if Google Client ID and Secret are provided in environment/config."""
        return bool(settings.GOOGLE_CLIENT_ID and settings.GOOGLE_CLIENT_SECRET)

    @staticmethod
    def create_oauth_flow(state: Optional[str] = None) -> Flow:
        """Creates the Google OAuth 2.0 flow instance with server-side config."""
        client_config = {
            "web": {
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
                "redirect_uris": [settings.GOOGLE_REDIRECT_URI]
            }
        }
        flow = Flow.from_client_config(
            client_config,
            scopes=settings.YOUTUBE_SCOPES,
            state=state
        )
        flow.redirect_uri = settings.GOOGLE_REDIRECT_URI
        return flow

    @staticmethod
    def get_authorization_url(state: str = "youlytics_state") -> Tuple[Optional[str], Optional[str]]:
        """Returns the authorization URL and state parameter for the OAuth redirect."""
        if not YouTubeOAuthService.is_oauth_configured():
            return None, "Google OAuth is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env"
        
        flow = YouTubeOAuthService.create_oauth_flow(state=state)
        auth_url, _ = flow.authorization_url(
            access_type="offline",
            include_granted_scopes="true",
            prompt="consent"
        )
        return auth_url, None

    @staticmethod
    def exchange_code_for_tokens(code: str, state: Optional[str] = None) -> Dict[str, Any]:
        """Exchanges authorization code for access and refresh tokens."""
        flow = YouTubeOAuthService.create_oauth_flow(state=state)
        flow.fetch_token(code=code)
        credentials = flow.credentials
        
        return {
            "access_token": credentials.token,
            "refresh_token": credentials.refresh_token,
            "token_uri": credentials.token_uri,
            "client_id": credentials.client_id,
            "client_secret": credentials.client_secret,
            "scopes": json.dumps(credentials.scopes or []),
            "expiry": credentials.expiry
        }

    @staticmethod
    def save_credentials(db: Session, user_id: int, token_data: Dict[str, Any]) -> OAuthCredential:
        """Persists or updates OAuth credentials for a user."""
        cred = db.query(OAuthCredential).filter_by(user_id=user_id).first()
        if not cred:
            cred = OAuthCredential(
                user_id=user_id,
                access_token=token_data["access_token"],
                refresh_token=token_data.get("refresh_token"),
                token_uri=token_data.get("token_uri", "https://oauth2.googleapis.com/token"),
                client_id=token_data.get("client_id") or settings.GOOGLE_CLIENT_ID,
                client_secret=token_data.get("client_secret") or settings.GOOGLE_CLIENT_SECRET,
                scopes=token_data.get("scopes", "[]"),
                expiry=token_data.get("expiry")
            )
            db.add(cred)
        else:
            cred.access_token = token_data["access_token"]
            if token_data.get("refresh_token"):
                cred.refresh_token = token_data["refresh_token"]
            cred.scopes = token_data.get("scopes", cred.scopes)
            cred.expiry = token_data.get("expiry")
            cred.updated_at = datetime.utcnow()
        
        db.commit()
        db.refresh(cred)
        return cred

    @staticmethod
    def get_valid_google_credentials(db: Session, user_id: int) -> Optional[Credentials]:
        """Loads and auto-refreshes Google OAuth credentials if expired."""
        cred_record = db.query(OAuthCredential).filter_by(user_id=user_id).first()
        if not cred_record or not cred_record.access_token:
            return None

        scopes = json.loads(cred_record.scopes) if cred_record.scopes else settings.YOUTUBE_SCOPES
        creds = Credentials(
            token=cred_record.access_token,
            refresh_token=cred_record.refresh_token,
            token_uri=cred_record.token_uri,
            client_id=cred_record.client_id or settings.GOOGLE_CLIENT_ID,
            client_secret=cred_record.client_secret or settings.GOOGLE_CLIENT_SECRET,
            scopes=scopes
        )

        # Check expiration and refresh if necessary
        if creds.expired and creds.refresh_token:
            try:
                creds.refresh(Request())
                # Update DB record with new token
                cred_record.access_token = creds.token
                cred_record.expiry = creds.expiry
                cred_record.updated_at = datetime.utcnow()
                db.commit()
            except Exception as e:
                # Token may have been revoked
                return None

        return creds

    @staticmethod
    def disconnect_google_account(db: Session, user_id: int) -> bool:
        """Revokes tokens and removes connected channel & credentials for user."""
        cred_record = db.query(OAuthCredential).filter_by(user_id=user_id).first()
        if cred_record:
            db.delete(cred_record)
        
        # Remove connected channels
        from app.models.channel import ConnectedChannel
        db.query(ConnectedChannel).filter_by(user_id=user_id).delete()
        db.commit()
        return True
