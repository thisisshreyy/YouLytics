import json
from datetime import datetime, timedelta
from typing import Optional, Dict, Any, List, Tuple
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from google.oauth2.credentials import Credentials
from sqlalchemy.orm import Session

from app.models.cache import CachedAnalyticsResponse
from app.schemas.creator import (
    CreatorDashboardResponse, CreatorSummaryMetrics, CreatorTrendPoint,
    AudienceGeoItem, AudienceAgeGenderItem, DeviceCategoryItem, TrafficSourceItem,
    ChannelInfo
)

CACHE_DURATION_HOURS = 2

class YouTubeAnalyticsService:
    @staticmethod
    def get_analytics_client(credentials: Credentials):
        """Constructs an authorized YouTube Analytics API v2 client."""
        return build("youtubeAnalytics", "v2", credentials=credentials, cache_discovery=False)

    @staticmethod
    def _get_cached_report(db: Session, user_id: int, cache_key: str) -> Optional[Dict[str, Any]]:
        cached = db.query(CachedAnalyticsResponse).filter_by(user_id=user_id, cache_key=cache_key).first()
        if cached and cached.expires_at > datetime.utcnow():
            try:
                return json.loads(cached.data_json)
            except Exception:
                pass
        return None

    @staticmethod
    def _save_cached_report(db: Session, user_id: int, report_type: str, cache_key: str, data: Dict[str, Any]):
        expires_at = datetime.utcnow() + timedelta(hours=CACHE_DURATION_HOURS)
        cached = db.query(CachedAnalyticsResponse).filter_by(user_id=user_id, cache_key=cache_key).first()
        if not cached:
            cached = CachedAnalyticsResponse(
                user_id=user_id,
                report_type=report_type,
                cache_key=cache_key,
                data_json=json.dumps(data),
                expires_at=expires_at
            )
            db.add(cached)
        else:
            cached.data_json = json.dumps(data)
            cached.expires_at = expires_at
        db.commit()

    @staticmethod
    def get_creator_dashboard(
        db: Session,
        user_id: int,
        channel_id: str,
        credentials: Credentials,
        channel_info: Optional[ChannelInfo] = None,
        date_range: str = "28d"
    ) -> CreatorDashboardResponse:
        """
        Queries official YouTube Analytics API for channel-level metrics and trends over the requested date range.
        """
        days_map = {"7d": 7, "28d": 28, "90d": 90, "365d": 365}
        days = days_map.get(date_range, 28)
        
        now = datetime.utcnow()
        end_date = (now - timedelta(days=1)).strftime("%Y-%m-%d")  # YouTube analytics has 1-2 day processing lag
        start_date = (now - timedelta(days=days + 1)).strftime("%Y-%m-%d")
        cache_key = f"dashboard_{channel_id}_{date_range}_{start_date}_{end_date}"

        cached = YouTubeAnalyticsService._get_cached_report(db, user_id, cache_key)
        if cached:
            return CreatorDashboardResponse(**cached)

        yt_analytics = YouTubeAnalyticsService.get_analytics_client(credentials)
        available_reports = {"core_metrics": True}

        try:
            resp = yt_analytics.reports().query(
                ids=f"channel=={channel_id}",
                startDate=start_date,
                endDate=end_date,
                metrics="views,estimatedMinutesWatched,averageViewDuration,subscribersGained,subscribersLost,likes,comments,shares",
                dimensions="day",
                sort="day"
            ).execute()

            column_headers = [col["name"] for col in resp.get("columnHeaders", [])]
            rows = resp.get("rows", [])

            trend_points: List[CreatorTrendPoint] = []
            total_views = 0
            total_minutes = 0
            total_gain = 0
            total_loss = 0
            total_likes = 0
            total_comments = 0
            total_shares = 0

            for row in rows:
                row_dict = dict(zip(column_headers, row))
                day_str = str(row_dict.get("day", ""))
                v = int(row_dict.get("views", 0))
                m = int(row_dict.get("estimatedMinutesWatched", 0))
                sg = int(row_dict.get("subscribersGained", 0))
                sl = int(row_dict.get("subscribersLost", 0))
                lk = int(row_dict.get("likes", 0))
                cm = int(row_dict.get("comments", 0))
                sh = int(row_dict.get("shares", 0))

                trend_points.append(CreatorTrendPoint(
                    date=day_str,
                    views=v,
                    estimated_minutes_watched=m,
                    subscribers_net=sg - sl,
                    likes=lk
                ))

                total_views += v
                total_minutes += m
                total_gain += sg
                total_loss += sl
                total_likes += lk
                total_comments += cm
                total_shares += sh

            avg_dur = round((total_minutes * 60) / max(total_views, 1), 1)

            metrics = CreatorSummaryMetrics(
                views=total_views,
                estimated_minutes_watched=total_minutes,
                average_view_duration_seconds=avg_dur,
                subscribers_gained=total_gain,
                subscribers_lost=total_loss,
                net_subscribers=total_gain - total_loss,
                likes=total_likes,
                comments=total_comments,
                shares=total_shares
            )

            result = CreatorDashboardResponse(
                channel=channel_info,
                date_range=date_range,
                start_date=start_date,
                end_date=end_date,
                metrics=metrics,
                trend=trend_points,
                is_demo=False,
                available_reports=available_reports
            )

            YouTubeAnalyticsService._save_cached_report(db, user_id, "dashboard", cache_key, result.model_dump())
            return result

        except HttpError as err:
            available_reports["core_metrics"] = False
            # Return empty response with error reported
            empty_metrics = CreatorSummaryMetrics(
                views=0, estimated_minutes_watched=0, average_view_duration_seconds=0,
                subscribers_gained=0, subscribers_lost=0, net_subscribers=0,
                likes=0, comments=0, shares=0
            )
            return CreatorDashboardResponse(
                channel=channel_info,
                date_range=date_range,
                start_date=start_date,
                end_date=end_date,
                metrics=empty_metrics,
                trend=[],
                is_demo=False,
                available_reports=available_reports
            )

    @staticmethod
    def get_audience_analytics(
        db: Session,
        user_id: int,
        channel_id: str,
        credentials: Credentials,
        date_range: str = "28d"
    ) -> Dict[str, Any]:
        """
        Queries official YouTube Analytics API for audience breakdowns (geography, age/gender, devices, traffic sources).
        """
        days_map = {"7d": 7, "28d": 28, "90d": 90, "365d": 365}
        days = days_map.get(date_range, 28)
        now = datetime.utcnow()
        end_date = (now - timedelta(days=1)).strftime("%Y-%m-%d")
        start_date = (now - timedelta(days=days + 1)).strftime("%Y-%m-%d")
        cache_key = f"audience_{channel_id}_{date_range}_{start_date}_{end_date}"

        cached = YouTubeAnalyticsService._get_cached_report(db, user_id, cache_key)
        if cached:
            return cached

        yt_analytics = YouTubeAnalyticsService.get_analytics_client(credentials)
        geo_list: List[AudienceGeoItem] = []
        age_gender_list: List[AudienceAgeGenderItem] = []
        devices_list: List[DeviceCategoryItem] = []
        traffic_list: List[TrafficSourceItem] = []
        reports_status = {}

        # 1. Geographic distribution
        try:
            geo_resp = yt_analytics.reports().query(
                ids=f"channel=={channel_id}",
                startDate=start_date,
                endDate=end_date,
                metrics="views",
                dimensions="country",
                sort="-views",
                maxResults=15
            ).execute()
            rows = geo_resp.get("rows", [])
            total_geo_views = sum(r[1] for r in rows) or 1
            for row in rows:
                c_code = row[0]
                v = row[1]
                pct = round((v / total_geo_views) * 100, 1)
                geo_list.append(AudienceGeoItem(country_code=c_code, country_name=c_code, views=v, percentage=pct))
            reports_status["geography"] = True
        except Exception:
            reports_status["geography"] = False

        # 2. Devices
        try:
            dev_resp = yt_analytics.reports().query(
                ids=f"channel=={channel_id}",
                startDate=start_date,
                endDate=end_date,
                metrics="views",
                dimensions="deviceType",
                sort="-views"
            ).execute()
            rows = dev_resp.get("rows", [])
            total_dev_views = sum(r[1] for r in rows) or 1
            for row in rows:
                d_type = row[0]
                v = row[1]
                pct = round((v / total_dev_views) * 100, 1)
                devices_list.append(DeviceCategoryItem(device_type=d_type, views=v, percentage=pct))
            reports_status["devices"] = True
        except Exception:
            reports_status["devices"] = False

        # 3. Traffic sources
        try:
            traf_resp = yt_analytics.reports().query(
                ids=f"channel=={channel_id}",
                startDate=start_date,
                endDate=end_date,
                metrics="views",
                dimensions="insightTrafficSourceType",
                sort="-views"
            ).execute()
            rows = traf_resp.get("rows", [])
            total_traf_views = sum(r[1] for r in rows) or 1
            for row in rows:
                t_type = row[0]
                v = row[1]
                pct = round((v / total_traf_views) * 100, 1)
                traffic_list.append(TrafficSourceItem(source_type=t_type, views=v, percentage=pct))
            reports_status["traffic_sources"] = True
        except Exception:
            reports_status["traffic_sources"] = False

        result = {
            "geographic_distribution": [item.model_dump() for item in geo_list],
            "age_gender_distribution": [item.model_dump() for item in age_gender_list],
            "device_categories": [item.model_dump() for item in devices_list],
            "traffic_sources": [item.model_dump() for item in traffic_list],
            "reports_status": reports_status,
            "is_demo": False
        }

        YouTubeAnalyticsService._save_cached_report(db, user_id, "audience", cache_key, result)
        return result
