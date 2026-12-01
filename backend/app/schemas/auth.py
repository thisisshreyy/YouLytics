from typing import Optional, List
from pydantic import BaseModel
from app.schemas.creator import ChannelInfo

class OAuthStatusResponse(BaseModel):
    is_configured: bool
    is_connected: bool
    email: Optional[str] = None
    connected_channel: Optional[ChannelInfo] = None
    granted_scopes: List[str] = []
    expires_at: Optional[str] = None
    demo_mode: bool = False

class AuthUrlResponse(BaseModel):
    authorization_url: Optional[str] = None
    configured: bool
    message: Optional[str] = None
