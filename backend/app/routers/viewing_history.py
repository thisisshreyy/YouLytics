from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, select, func
from typing import Optional, List
from datetime import datetime

from app.database import get_db
from app.models.user import User
from app.models.history import ImportedHistoryFile, ViewingHistoryRecord
from app.routers.auth import get_current_user
from app.services.history_ingestion import HistoryIngestionService
from app.schemas.history import ImportSummary, PaginatedViewingHistory, ViewingRecordRead

router = APIRouter(prefix="/viewing", tags=["Personal Viewing History"])

@router.post("/import", response_model=ImportSummary)
async def import_watch_history(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Upload and parse YouTube Google Takeout watch history (watch-history.json or watch-history.html).
    Performs streaming deduplication and validation.
    """
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file uploaded.")

    # Read file size or file stream
    file_bytes = await file.read()
    file_size = len(file_bytes)
    
    if file_size == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    import io
    file_obj = io.BytesIO(file_bytes)

    try:
        import_rec = HistoryIngestionService.process_file(
            db=db,
            user_id=user.id,
            file_obj=file_obj,
            filename=file.filename,
            file_size=file_size
        )

        return ImportSummary(
            import_file_id=import_rec.id,
            filename=import_rec.filename,
            file_format=import_rec.file_format,
            file_size_bytes=import_rec.file_size_bytes,
            total_parsed=import_rec.total_records,
            imported_records=import_rec.imported_records,
            duplicate_records=import_rec.duplicate_records,
            malformed_records=import_rec.malformed_records,
            earliest_timestamp=import_rec.earliest_timestamp,
            latest_timestamp=import_rec.latest_timestamp,
            status=import_rec.status,
            error_message=import_rec.error_message
        )
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Failed to process watch history export: {str(e)}")

@router.get("/history", response_model=PaginatedViewingHistory)
def get_viewing_history(
    search: Optional[str] = Query(None, description="Search video title or channel"),
    channel: Optional[str] = Query(None, description="Filter by exact channel name"),
    topic: Optional[str] = Query(None, description="Filter by topic category"),
    only_revisits: bool = Query(False, description="Filter only revisited videos"),
    start_date: Optional[str] = Query(None, description="YYYY-MM-DD"),
    end_date: Optional[str] = Query(None, description="YYYY-MM-DD"),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """Returns paginated, searchable, filterable viewing history records for the user."""
    query = db.query(ViewingHistoryRecord).filter(ViewingHistoryRecord.user_id == user.id)

    if search:
        search_pattern = f"%{search.strip()}%"
        query = query.filter(
            (ViewingHistoryRecord.title.ilike(search_pattern)) | 
            (ViewingHistoryRecord.channel_name.ilike(search_pattern))
        )

    if channel:
        query = query.filter(ViewingHistoryRecord.channel_name == channel)

    if topic:
        query = query.filter(ViewingHistoryRecord.topic_category == topic)

    if only_revisits:
        query = query.filter(ViewingHistoryRecord.is_revisit == True)

    if start_date:
        try:
            dt_s = datetime.fromisoformat(start_date)
            query = query.filter(ViewingHistoryRecord.watched_at >= dt_s)
        except Exception:
            pass

    if end_date:
        try:
            dt_e = datetime.fromisoformat(end_date).replace(hour=23, minute=59, second=59)
            query = query.filter(ViewingHistoryRecord.watched_at <= dt_e)
        except Exception:
            pass

    total = query.count()
    offset = (page - 1) * page_size
    records = query.order_by(desc(ViewingHistoryRecord.watched_at)).offset(offset).limit(page_size).all()
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    items = [
        ViewingRecordRead(
            id=r.id,
            video_id=r.video_id,
            title=r.title,
            title_url=r.title_url,
            channel_name=r.channel_name,
            channel_url=r.channel_url,
            channel_id=r.channel_id,
            watched_at=r.watched_at,
            topic_category=r.topic_category,
            is_revisit=r.is_revisit
        )
        for r in records
    ]

    return PaginatedViewingHistory(
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        items=items
    )

@router.get("/files")
def get_imported_files(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """Lists history files previously imported by the user."""
    files = db.query(ImportedHistoryFile).filter_by(user_id=user.id).order_by(desc(ImportedHistoryFile.created_at)).all()
    return [
        {
            "id": f.id,
            "filename": f.filename,
            "file_format": f.file_format,
            "file_size_bytes": f.file_size_bytes,
            "total_records": f.total_records,
            "imported_records": f.imported_records,
            "duplicate_records": f.duplicate_records,
            "malformed_records": f.malformed_records,
            "earliest_timestamp": f.earliest_timestamp.isoformat() if f.earliest_timestamp else None,
            "latest_timestamp": f.latest_timestamp.isoformat() if f.latest_timestamp else None,
            "status": f.status,
            "created_at": f.created_at.isoformat() if f.created_at else None
        }
        for f in files
    ]

@router.delete("/files/{file_id}")
def delete_imported_file(
    file_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """Deletes an imported history file and all records that were associated with it."""
    file_rec = db.query(ImportedHistoryFile).filter_by(id=file_id, user_id=user.id).first()
    if not file_rec:
        raise HTTPException(status_code=404, detail="Imported file not found.")

    db.delete(file_rec)
    db.commit()
    return {"status": "success", "message": f"File '{file_rec.filename}' and its associated records were removed."}

@router.delete("/clear")
def clear_all_viewing_history(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """Completely clears all imported viewing history records and files for current user."""
    db.query(ViewingHistoryRecord).filter_by(user_id=user.id).delete()
    db.query(ImportedHistoryFile).filter_by(user_id=user.id).delete()
    db.commit()
    return {"status": "success", "message": "All viewing history has been deleted."}
