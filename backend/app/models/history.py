from datetime import datetime
from sqlalchemy import Column, Integer, BigInteger, String, Text, Boolean, DateTime, ForeignKey, Index
from sqlalchemy.orm import relationship

from app.database import Base

class ImportedHistoryFile(Base):
    __tablename__ = "imported_history_files"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    filename = Column(String(255), nullable=False)
    file_format = Column(String(32), nullable=False)  # 'json' or 'html'
    file_size_bytes = Column(BigInteger, default=0)
    total_records = Column(Integer, default=0)
    imported_records = Column(Integer, default=0)
    duplicate_records = Column(Integer, default=0)
    malformed_records = Column(Integer, default=0)
    earliest_timestamp = Column(DateTime, nullable=True)
    latest_timestamp = Column(DateTime, nullable=True)
    checksum = Column(String(64), nullable=True)
    status = Column(String(32), default="processing")  # 'processing', 'completed', 'failed'
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="imported_files")
    records = relationship("ViewingHistoryRecord", back_populates="import_file", cascade="all, delete-orphan")


class ViewingHistoryRecord(Base):
    __tablename__ = "viewing_history_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    import_file_id = Column(Integer, ForeignKey("imported_history_files.id", ondelete="CASCADE"), nullable=True, index=True)
    
    video_id = Column(String(64), nullable=True, index=True)
    title = Column(Text, nullable=False)
    title_url = Column(Text, nullable=True)
    channel_name = Column(String(255), nullable=True, index=True)
    channel_url = Column(Text, nullable=True)
    channel_id = Column(String(64), nullable=True, index=True)
    watched_at = Column(DateTime, nullable=False, index=True)
    
    # Inferred topic / category from title keywords (Music, Gaming, Tech, Education, Entertainment, News, Sports, Lifestyle)
    topic_category = Column(String(64), nullable=True, index=True)
    
    # Deduplication hash: sha256(user_id:video_id/url:watched_at_iso)
    record_hash = Column(String(64), nullable=False, index=True)
    
    # Identified repeat view flag
    is_revisit = Column(Boolean, default=False, index=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="viewing_records")
    import_file = relationship("ImportedHistoryFile", back_populates="records")

    __table_args__ = (
        Index("ix_viewing_user_hash", "user_id", "record_hash", unique=True),
        Index("ix_viewing_user_watched", "user_id", "watched_at"),
    )
