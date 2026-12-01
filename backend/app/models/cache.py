from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Index

from app.database import Base

class CachedAnalyticsResponse(Base):
    __tablename__ = "cached_analytics_responses"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    report_type = Column(String(64), nullable=False, index=True)
    cache_key = Column(String(128), nullable=False, index=True)
    data_json = Column(Text, nullable=False)
    expires_at = Column(DateTime, nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        Index("ix_cache_user_key", "user_id", "cache_key", unique=True),
    )
