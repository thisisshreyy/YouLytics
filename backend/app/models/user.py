from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.orm import relationship

from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=True)
    name = Column(String(255), nullable=True)
    picture = Column(String(512), nullable=True)
    is_demo_active = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    oauth_credential = relationship("OAuthCredential", back_populates="user", uselist=False, cascade="all, delete-orphan")
    connected_channels = relationship("ConnectedChannel", back_populates="user", cascade="all, delete-orphan")
    imported_files = relationship("ImportedHistoryFile", back_populates="user", cascade="all, delete-orphan")
    viewing_records = relationship("ViewingHistoryRecord", back_populates="user", cascade="all, delete-orphan")
