from datetime import datetime
from app.database import Base, engine, SessionLocal
from app.models.user import User
from app.models.history import ViewingHistoryRecord
from app.services.viewing_analytics_service import ViewingAnalyticsService
from app.services.demo_data_service import DemoDataService

def test_viewing_analytics_empty_db():
    db = SessionLocal()
    # Query with non-existent user id 999999
    analytics = ViewingAnalyticsService.get_analytics(db=db, user_id=999999)
    assert analytics.summary.total_events == 0
    assert analytics.summary.watch_duration_available is False
    assert len(analytics.daily_activity) == 0
    db.close()

def test_viewing_analytics_with_records():
    db = SessionLocal()
    user = db.query(User).filter_by(email="analytics_test@youlytics.local").first()
    if not user:
        user = User(email="analytics_test@youlytics.local", name="Analytics User")
        db.add(user)
        db.commit()
        db.refresh(user)

    # Insert sample records
    records = [
        ViewingHistoryRecord(
            user_id=user.id,
            video_id="v_test_01",
            title="Python Clean Architecture",
            channel_name="TechLead",
            watched_at=datetime(2024, 3, 10, 15, 30),
            topic_category="Tech & Programming",
            record_hash="hash_v1_1"
        ),
        ViewingHistoryRecord(
            user_id=user.id,
            video_id="v_test_01",
            title="Python Clean Architecture",
            channel_name="TechLead",
            watched_at=datetime(2024, 3, 11, 20, 15),
            topic_category="Tech & Programming",
            record_hash="hash_v1_2",
            is_revisit=True
        ),
        ViewingHistoryRecord(
            user_id=user.id,
            video_id="v_test_02",
            title="Top 10 Quantum Discoveries",
            channel_name="ScienceNow",
            watched_at=datetime(2024, 3, 12, 21, 0),
            topic_category="Education & Science",
            record_hash="hash_v2_1"
        ),
    ]
    # Clean previous if any
    db.query(ViewingHistoryRecord).filter_by(user_id=user.id).delete()
    db.add_all(records)
    db.commit()

    analytics = ViewingAnalyticsService.get_analytics(db=db, user_id=user.id)
    assert analytics.summary.total_events == 3
    assert analytics.summary.unique_videos == 2
    assert analytics.summary.unique_channels == 2
    assert analytics.summary.total_revisits == 1
    assert analytics.summary.watch_duration_available is False
    
    # Check top channels
    assert len(analytics.top_channels) == 2
    assert analytics.top_channels[0].channel_name == "TechLead"
    assert analytics.top_channels[0].view_count == 2
    
    # Check revisit items
    assert len(analytics.top_revisited_videos) == 1
    assert analytics.top_revisited_videos[0].video_id == "v_test_01"
    assert analytics.top_revisited_videos[0].watch_count == 2

    # Check topic distribution
    assert len(analytics.topic_distribution) == 2
    
    db.close()

def test_demo_viewing_data_service():
    demo_analytics = DemoDataService.get_demo_viewing_analytics()
    assert demo_analytics.is_demo is True
    assert demo_analytics.summary.total_events > 500
    assert len(demo_analytics.daily_activity) > 30
    assert len(demo_analytics.hourly_distribution) == 24
    assert len(demo_analytics.day_of_week_distribution) == 7
    assert len(demo_analytics.top_channels) > 0
    assert len(demo_analytics.topic_distribution) > 0
    assert len(demo_analytics.activity_heatmap) > 0
