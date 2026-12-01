from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel

class ViewingRecordRead(BaseModel):
    id: int
    video_id: Optional[str] = None
    title: str
    title_url: Optional[str] = None
    channel_name: Optional[str] = None
    channel_url: Optional[str] = None
    channel_id: Optional[str] = None
    watched_at: datetime
    topic_category: Optional[str] = None
    is_revisit: bool = False

    class Config:
        from_attributes = True

class ImportSummary(BaseModel):
    import_file_id: int
    filename: str
    file_format: str
    file_size_bytes: int
    total_parsed: int
    imported_records: int
    duplicate_records: int
    malformed_records: int
    earliest_timestamp: Optional[datetime] = None
    latest_timestamp: Optional[datetime] = None
    status: str
    error_message: Optional[str] = None

class ViewingHistoryFilter(BaseModel):
    channel: Optional[str] = None
    topic: Optional[str] = None
    search: Optional[str] = None
    start_date: Optional[str] = None  # YYYY-MM-DD
    end_date: Optional[str] = None    # YYYY-MM-DD
    only_revisits: bool = False
    page: int = 1
    page_size: int = 50

class PaginatedViewingHistory(BaseModel):
    total: int
    page: int
    page_size: int
    total_pages: int
    items: List[ViewingRecordRead]
