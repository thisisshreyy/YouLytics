from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel

class ChannelInfo(BaseModel):
    channel_id: str
    title: str
    description: Optional[str] = None
    custom_url: Optional[str] = None
    published_at: Optional[str] = None
    thumbnail_url: Optional[str] = None
    subscriber_count: int = 0
    view_count: int = 0
    video_count: int = 0
    hidden_subscriber_count: bool = False
    connected: bool = True

class CreatorSummaryMetrics(BaseModel):
    views: int
    estimated_minutes_watched: int
    average_view_duration_seconds: float
    subscribers_gained: int
    subscribers_lost: int
    net_subscribers: int
    likes: int
    comments: int
    shares: int

class CreatorTrendPoint(BaseModel):
    date: str  # YYYY-MM-DD
    views: int
    estimated_minutes_watched: int
    subscribers_net: int
    likes: int

class VideoPerformanceItem(BaseModel):
    video_id: str
    title: str
    published_at: str
    thumbnail_url: Optional[str] = None
    views: int
    estimated_minutes_watched: int
    likes: int
    comments: int
    average_view_duration_seconds: Optional[float] = None

class AudienceGeoItem(BaseModel):
    country_code: str
    country_name: str
    views: int
    percentage: float

class AudienceAgeGenderItem(BaseModel):
    age_group: str  # e.g., "18-24", "25-34"
    male_percentage: float
    female_percentage: float
    other_percentage: float

class DeviceCategoryItem(BaseModel):
    device_type: str  # "DESKTOP", "MOBILE", "TABLET", "TV"
    views: int
    percentage: float

class TrafficSourceItem(BaseModel):
    source_type: str  # "YT_SEARCH", "RELATED_VIDEO", "EXTERNAL", "DIRECT", "SUBSCRIBER"
    views: int
    percentage: float

class CreatorDashboardResponse(BaseModel):
    channel: Optional[ChannelInfo] = None
    date_range: str
    start_date: str
    end_date: str
    metrics: CreatorSummaryMetrics
    trend: List[CreatorTrendPoint]
    is_demo: bool = False
    available_reports: Dict[str, bool]
