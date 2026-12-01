from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import func, select, desc, text, distinct

from app.models.history import ViewingHistoryRecord
from app.schemas.analytics import (
    ViewingSummaryStats, TimeSeriesPoint, HourlyActivityPoint,
    DayOfWeekActivityPoint, TopChannelItem, TopicDistributionItem,
    RevisitVideoItem, HeatmapItem, ViewingAnalyticsResponse
)

DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

class ViewingAnalyticsService:
    @staticmethod
    def get_analytics(
        db: Session,
        user_id: int,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
        is_demo: bool = False
    ) -> ViewingAnalyticsResponse:
        """
        Calculates personal viewing analytics from stored ViewingHistoryRecords.
        """
        # Base query filter
        filters = [ViewingHistoryRecord.user_id == user_id]
        if start_date:
            try:
                dt_start = datetime.fromisoformat(start_date)
                filters.append(ViewingHistoryRecord.watched_at >= dt_start)
            except Exception:
                pass
        if end_date:
            try:
                dt_end = datetime.fromisoformat(end_date)
                # include through end of day
                dt_end = dt_end.replace(hour=23, minute=59, second=59)
                filters.append(ViewingHistoryRecord.watched_at <= dt_end)
            except Exception:
                pass

        # 1. Total events & unique videos & unique channels
        total_events = db.query(func.count(ViewingHistoryRecord.id)).filter(*filters).scalar() or 0
        if total_events == 0:
            return ViewingAnalyticsResponse(
                summary=ViewingSummaryStats(
                    total_events=0,
                    unique_videos=0,
                    unique_channels=0,
                    total_revisits=0
                ),
                daily_activity=[],
                monthly_activity=[],
                hourly_distribution=[],
                day_of_week_distribution=[],
                top_channels=[],
                topic_distribution=[],
                top_revisited_videos=[],
                activity_heatmap=[],
                is_demo=is_demo
            )

        unique_videos = db.query(func.count(distinct(ViewingHistoryRecord.video_id))).filter(*filters).scalar() or 0
        unique_channels = db.query(func.count(distinct(ViewingHistoryRecord.channel_name))).filter(*filters).scalar() or 0
        
        # Date range bounds
        first_record_dt = db.query(func.min(ViewingHistoryRecord.watched_at)).filter(*filters).scalar()
        last_record_dt = db.query(func.max(ViewingHistoryRecord.watched_at)).filter(*filters).scalar()
        
        first_date_str = first_record_dt.strftime("%Y-%m-%d") if first_record_dt else None
        last_date_str = last_record_dt.strftime("%Y-%m-%d") if last_record_dt else None

        # 2. Daily activity time-series
        daily_records = db.query(
            func.strftime("%Y-%m-%d", ViewingHistoryRecord.watched_at).label("day"),
            func.count(ViewingHistoryRecord.id)
        ).filter(*filters).group_by("day").order_by("day").all()

        daily_activity = [
            TimeSeriesPoint(date=row[0], count=row[1])
            for row in daily_records if row[0]
        ]

        # 3. Monthly activity time-series
        monthly_records = db.query(
            func.strftime("%Y-%m", ViewingHistoryRecord.watched_at).label("month"),
            func.count(ViewingHistoryRecord.id)
        ).filter(*filters).group_by("month").order_by("month").all()

        monthly_activity = [
            TimeSeriesPoint(date=row[0], count=row[1])
            for row in monthly_records if row[0]
        ]

        # 4. Hourly distribution (0 to 23)
        hourly_records = db.query(
            func.strftime("%H", ViewingHistoryRecord.watched_at).label("hour"),
            func.count(ViewingHistoryRecord.id)
        ).filter(*filters).group_by("hour").all()

        hourly_map = {int(row[0]): row[1] for row in hourly_records if row[0] is not None}
        hourly_distribution = []
        peak_hour = 0
        peak_hour_count = -1

        for h in range(24):
            cnt = hourly_map.get(h, 0)
            if cnt > peak_hour_count:
                peak_hour_count = cnt
                peak_hour = h
            
            label = f"{h:02d}:00"
            hourly_distribution.append(HourlyActivityPoint(hour=h, label=label, count=cnt))

        # 5. Day-of-week distribution (0=Monday to 6=Sunday in Python, SQLite %w: 0=Sunday..6=Saturday)
        # SQLite %w: 0 is Sunday, 1 is Monday ... 6 is Saturday
        dow_records = db.query(
            func.strftime("%w", ViewingHistoryRecord.watched_at).label("dow"),
            func.count(ViewingHistoryRecord.id)
        ).filter(*filters).group_by("dow").all()

        sqlite_dow_map = {int(row[0]): row[1] for row in dow_records if row[0] is not None}
        # Convert to Monday=0 .. Sunday=6
        day_of_week_distribution = []
        most_active_day_name = None
        max_dow_count = -1

        for mon_idx in range(7):
            # mon_idx 0 (Monday) -> sqlite 1
            # mon_idx 5 (Saturday) -> sqlite 6
            # mon_idx 6 (Sunday) -> sqlite 0
            sqlite_idx = (mon_idx + 1) % 7
            cnt = sqlite_dow_map.get(sqlite_idx, 0)
            day_name = DAY_NAMES[mon_idx]
            if cnt > max_dow_count:
                max_dow_count = cnt
                most_active_day_name = day_name
            day_of_week_distribution.append(
                DayOfWeekActivityPoint(day_index=mon_idx, day_name=day_name, count=cnt)
            )

        # 6. Top channels
        top_channel_records = db.query(
            ViewingHistoryRecord.channel_name,
            ViewingHistoryRecord.channel_url,
            func.count(ViewingHistoryRecord.id).label("views"),
            func.count(distinct(ViewingHistoryRecord.video_id)).label("unique_vids")
        ).filter(*filters).filter(ViewingHistoryRecord.channel_name != "Unknown Channel") \
         .group_by(ViewingHistoryRecord.channel_name, ViewingHistoryRecord.channel_url) \
         .order_by(desc("views")).limit(15).all()

        top_channels = [
            TopChannelItem(
                channel_name=row[0] or "Unknown",
                channel_url=row[1],
                view_count=row[2],
                unique_videos=row[3],
                percentage=round((row[2] / total_events * 100), 1) if total_events > 0 else 0.0
            )
            for row in top_channel_records
        ]

        # 7. Topic classification distribution
        topic_records = db.query(
            ViewingHistoryRecord.topic_category,
            func.count(ViewingHistoryRecord.id).label("cnt")
        ).filter(*filters).group_by(ViewingHistoryRecord.topic_category) \
         .order_by(desc("cnt")).all()

        topic_distribution = [
            TopicDistributionItem(
                topic=row[0] or "Other / Miscellaneous",
                count=row[1],
                percentage=round((row[1] / total_events * 100), 1) if total_events > 0 else 0.0
            )
            for row in topic_records
        ]

        # 8. Top revisited videos
        revisited_query = db.query(
            ViewingHistoryRecord.video_id,
            ViewingHistoryRecord.title,
            ViewingHistoryRecord.channel_name,
            ViewingHistoryRecord.title_url,
            func.count(ViewingHistoryRecord.id).label("watch_count"),
            func.min(ViewingHistoryRecord.watched_at).label("first_seen"),
            func.max(ViewingHistoryRecord.watched_at).label("last_seen")
        ).filter(*filters).filter(ViewingHistoryRecord.video_id.isnot(None)) \
         .group_by(ViewingHistoryRecord.video_id, ViewingHistoryRecord.title, ViewingHistoryRecord.channel_name, ViewingHistoryRecord.title_url) \
         .having(func.count(ViewingHistoryRecord.id) > 1) \
         .order_by(desc("watch_count")).limit(12).all()

        total_revisits = sum(row[4] - 1 for row in revisited_query)

        top_revisited_videos = [
            RevisitVideoItem(
                video_id=row[0],
                title=row[1],
                channel_name=row[2],
                title_url=row[3],
                watch_count=row[4],
                first_watched=row[5].strftime("%Y-%m-%d %H:%M") if row[5] else "",
                last_watched=row[6].strftime("%Y-%m-%d %H:%M") if row[6] else ""
            )
            for row in revisited_query
        ]

        # 9. Activity Heatmap (past 365 days or available daily distribution)
        # Intensity 0..4 based on max daily count
        max_daily_cnt = max((pt.count for pt in daily_activity), default=1)
        activity_heatmap = []
        for pt in daily_activity:
            ratio = pt.count / max(max_daily_cnt, 1)
            intensity = 0 if pt.count == 0 else (1 if ratio < 0.25 else (2 if ratio < 0.5 else (3 if ratio < 0.75 else 4)))
            activity_heatmap.append(HeatmapItem(date=pt.date, count=pt.count, intensity=intensity))

        summary = ViewingSummaryStats(
            total_events=total_events,
            unique_videos=unique_videos,
            unique_channels=unique_channels,
            first_recorded_date=first_date_str,
            last_recorded_date=last_date_str,
            total_revisits=total_revisits,
            most_active_day=most_active_day_name,
            peak_viewing_hour=peak_hour,
            watch_duration_available=False,
            watch_duration_note="Google Takeout watch history logs video start events, not watch duration or completion percentage. Estimated watch time is strictly unavailable to prevent misleading numbers."
        )

        return ViewingAnalyticsResponse(
            summary=summary,
            daily_activity=daily_activity,
            monthly_activity=monthly_activity,
            hourly_distribution=hourly_distribution,
            day_of_week_distribution=day_of_week_distribution,
            top_channels=top_channels,
            topic_distribution=topic_distribution,
            top_revisited_videos=top_revisited_videos,
            activity_heatmap=activity_heatmap,
            is_demo=is_demo
        )
