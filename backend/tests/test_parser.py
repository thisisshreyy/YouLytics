import os
import pytest
from app.services.history_parser import (
    HistoryParser, extract_video_id, clean_video_title, classify_topic, parse_iso_datetime
)
from app.database import Base, engine, SessionLocal
from app.models.user import User
from app.models.history import ImportedHistoryFile, ViewingHistoryRecord
from app.services.history_ingestion import HistoryIngestionService

def test_extract_video_id():
    assert extract_video_id("https://www.youtube.com/watch?v=dQw4w9WgXcQ") == "dQw4w9WgXcQ"
    assert extract_video_id("https://youtu.be/dQw4w9WgXcQ") == "dQw4w9WgXcQ"
    assert extract_video_id("https://www.youtube.com/shorts/dQw4w9WgXcQ") == "dQw4w9WgXcQ"
    assert extract_video_id(None) is None
    assert extract_video_id("https://example.com/other") is None

def test_clean_video_title():
    assert clean_video_title("Watched Building React Apps") == "Building React Apps"
    assert clean_video_title("Already clean title") == "Already clean title"
    assert clean_video_title("   Watched Leading Spaces  ") == "Leading Spaces"

def test_classify_topic():
    assert classify_topic("Learn Python Programming in 10 Hours") == "Tech & Programming"
    assert classify_topic("Minecraft Survival Ep 1", "GamerChannel") == "Gaming"
    assert classify_topic("Lofi Hip Hop chill beats") == "Music"
    assert classify_topic("Quantum physics explained simply") == "Education & Science"

def test_parse_iso_datetime():
    dt = parse_iso_datetime("2024-03-15T18:32:10.123Z")
    assert dt is not None
    assert dt.year == 2024
    assert dt.month == 3
    assert dt.day == 15

def test_json_streaming_parser():
    fixture_path = os.path.join(os.path.dirname(__file__), "fixtures", "sample_watch_history.json")
    with open(fixture_path, "rb") as f:
        records = list(HistoryParser.parse_json_stream(f))
    
    assert len(records) == 6
    # First record check
    assert records[0]["video_id"] == "react19full01"
    assert records[0]["channel_name"] == "Academind"
    assert records[0]["watched_at"] is not None
    # 5th record is removed video (no video_id, but title present)
    assert records[4]["title"] == "a video that has since been removed"
    # 6th record has invalid date
    assert records[5]["watched_at"] is None

def test_html_parser():
    fixture_path = os.path.join(os.path.dirname(__file__), "fixtures", "sample_watch_history.html")
    with open(fixture_path, "r", encoding="utf-8") as f:
        records = list(HistoryParser.parse_html_content(f.read()))
    
    assert len(records) == 2
    assert records[0]["video_id"] == "htmlvideo0001"
    assert records[0]["channel_name"] == "FastAPI Guide"
    assert records[0]["watched_at"] is not None

def test_ingestion_and_deduplication():
    # Setup test DB
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    # Create or get user
    user = db.query(User).filter_by(email="test_user@youlytics.local").first()
    if not user:
        user = User(email="test_user@youlytics.local", name="Test User")
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        # Clean any records from prior test runs
        db.query(ViewingHistoryRecord).filter_by(user_id=user.id).delete()
        db.query(ImportedHistoryFile).filter_by(user_id=user.id).delete()
        db.commit()

    fixture_path = os.path.join(os.path.dirname(__file__), "fixtures", "sample_watch_history.json")
    with open(fixture_path, "rb") as f:
        file_size = os.path.getsize(fixture_path)
        import_rec = HistoryIngestionService.process_file(
            db=db,
            user_id=user.id,
            file_obj=f,
            filename="sample_watch_history.json",
            file_size=file_size
        )
    
    assert import_rec.status == "completed"
    assert import_rec.imported_records >= 4
    assert import_rec.malformed_records == 1  # The one with invalid date

    # Second ingestion of the same file should detect duplicates
    with open(fixture_path, "rb") as f:
        import_rec2 = HistoryIngestionService.process_file(
            db=db,
            user_id=user.id,
            file_obj=f,
            filename="sample_watch_history_second.json",
            file_size=file_size
        )
    assert import_rec2.imported_records == 0
    assert import_rec2.duplicate_records >= 4

    db.close()
