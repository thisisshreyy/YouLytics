from __future__ import annotations
import hashlib
import io
import os
from datetime import datetime
from typing import BinaryIO, Dict, Any, Tuple, Optional, List, Set
from sqlalchemy.orm import Session
from sqlalchemy import select, func

from app.models.history import ImportedHistoryFile, ViewingHistoryRecord
from app.services.history_parser import HistoryParser, compute_record_hash

BATCH_SIZE = 1000

class HistoryIngestionService:
    @staticmethod
    def process_file(
        db: Session,
        user_id: int,
        file_obj: BinaryIO,
        filename: str,
        file_size: int
    ) -> ImportedHistoryFile:
        """
        Parses and ingests a Google Takeout watch history file (JSON or HTML) with
        streaming, chunked transactions, and deduplication.
        """
        # Read header to determine format and compute sha256 checksum
        hasher = hashlib.sha256()
        chunk = file_obj.read(65536)
        while chunk:
            hasher.update(chunk)
            chunk = file_obj.read(65536)
        file_checksum = hasher.hexdigest()
        file_obj.seek(0)

        # Detect format by extension or peek
        ext = os.path.splitext(filename)[1].lower()
        file_format = "json" if ext in [".json"] else ("html" if ext in [".html", ".htm"] else "unknown")
        
        if file_format == "unknown":
            # Peek first bytes
            sample = file_obj.read(2048).decode("utf-8", errors="ignore").strip()
            file_obj.seek(0)
            if sample.startswith("[") or sample.startswith("{"):
                file_format = "json"
            elif "<html" in sample.lower() or "<div" in sample.lower():
                file_format = "html"
            else:
                file_format = "json"  # default fallback

        # Create import file log entry
        import_record = ImportedHistoryFile(
            user_id=user_id,
            filename=filename,
            file_format=file_format,
            file_size_bytes=file_size,
            checksum=file_checksum,
            status="processing"
        )
        db.add(import_record)
        db.commit()
        db.refresh(import_record)

        total_parsed = 0
        imported_count = 0
        duplicate_count = 0
        malformed_count = 0
        earliest_dt: Optional[datetime] = None
        latest_dt: Optional[datetime] = None

        try:
            # Select appropriate parser generator
            if file_format == "json":
                record_generator = HistoryParser.parse_json_stream(file_obj)
            else:
                # For HTML, read decoded string
                html_str = file_obj.read().decode("utf-8", errors="ignore")
                record_generator = HistoryParser.parse_html_content(html_str)

            # Preload known video_ids for user to track revisits accurately
            existing_user_videos = set(
                row[0] for row in db.execute(
                    select(ViewingHistoryRecord.video_id)
                    .where(ViewingHistoryRecord.user_id == user_id)
                    .where(ViewingHistoryRecord.video_id.isnot(None))
                ).fetchall()
            )

            batch_records = []
            batch_hashes = []

            for item in record_generator:
                total_parsed += 1

                watched_at = item.get("watched_at")
                if not watched_at:
                    malformed_count += 1
                    continue

                video_id = item.get("video_id")
                video_identifier = video_id or item.get("title_url") or item.get("title", "")
                timestamp_str = watched_at.isoformat()
                record_hash = compute_record_hash(user_id, video_identifier, timestamp_str)

                batch_records.append((item, record_hash, watched_at, video_id))
                batch_hashes.append(record_hash)

                if len(batch_records) >= BATCH_SIZE:
                    imp, dup, e_dt, l_dt = HistoryIngestionService._flush_batch(
                        db=db,
                        user_id=user_id,
                        import_file_id=import_record.id,
                        batch_records=batch_records,
                        batch_hashes=batch_hashes,
                        existing_user_videos=existing_user_videos
                    )
                    imported_count += imp
                    duplicate_count += dup
                    if e_dt and (not earliest_dt or e_dt < earliest_dt):
                        earliest_dt = e_dt
                    if l_dt and (not latest_dt or l_dt > latest_dt):
                        latest_dt = l_dt

                    batch_records = []
                    batch_hashes = []

            # Flush remaining batch
            if batch_records:
                imp, dup, e_dt, l_dt = HistoryIngestionService._flush_batch(
                    db=db,
                    user_id=user_id,
                    import_file_id=import_record.id,
                    batch_records=batch_records,
                    batch_hashes=batch_hashes,
                    existing_user_videos=existing_user_videos
                )
                imported_count += imp
                duplicate_count += dup
                if e_dt and (not earliest_dt or e_dt < earliest_dt):
                    earliest_dt = e_dt
                if l_dt and (not latest_dt or l_dt > latest_dt):
                    latest_dt = l_dt

            # Update import record
            import_record.status = "completed"
            import_record.total_records = total_parsed
            import_record.imported_records = imported_count
            import_record.duplicate_records = duplicate_count
            import_record.malformed_records = malformed_count
            import_record.earliest_timestamp = earliest_dt
            import_record.latest_timestamp = latest_dt
            db.commit()
            db.refresh(import_record)

        except Exception as e:
            db.rollback()
            import_record.status = "failed"
            import_record.error_message = str(e)
            db.commit()
            raise e

        return import_record

    @staticmethod
    def _flush_batch(
        db: Session,
        user_id: int,
        import_file_id: int,
        batch_records: list,
        batch_hashes: list,
        existing_user_videos: set
    ) -> Tuple[int, int, Optional[datetime], Optional[datetime]]:
        """
        Flushes a batch of parsed records with hash lookup for deduplication.
        """
        # Find existing hashes in DB
        existing_in_db = set(
            row[0] for row in db.execute(
                select(ViewingHistoryRecord.record_hash)
                .where(ViewingHistoryRecord.user_id == user_id)
                .where(ViewingHistoryRecord.record_hash.in_(batch_hashes))
            ).fetchall()
        )

        seen_in_batch = set()
        new_db_objects = []
        dup_count = 0
        earliest_dt = None
        latest_dt = None

        for item, rec_hash, watched_at, video_id in batch_records:
            if rec_hash in existing_in_db or rec_hash in seen_in_batch:
                dup_count += 1
                continue

            seen_in_batch.add(rec_hash)

            # Check for revisit
            is_revisit = False
            if video_id:
                if video_id in existing_user_videos:
                    is_revisit = True
                else:
                    existing_user_videos.add(video_id)

            if earliest_dt is None or watched_at < earliest_dt:
                earliest_dt = watched_at
            if latest_dt is None or watched_at > latest_dt:
                latest_dt = watched_at

            record = ViewingHistoryRecord(
                user_id=user_id,
                import_file_id=import_file_id,
                video_id=video_id,
                title=item.get("title") or "Unknown Title",
                title_url=item.get("title_url"),
                channel_name=item.get("channel_name"),
                channel_url=item.get("channel_url"),
                channel_id=item.get("channel_id"),
                watched_at=watched_at,
                topic_category=item.get("topic_category"),
                record_hash=rec_hash,
                is_revisit=is_revisit
            )
            new_db_objects.append(record)

        if new_db_objects:
            db.bulk_save_objects(new_db_objects)
            db.commit()

        return len(new_db_objects), dup_count, earliest_dt, latest_dt
