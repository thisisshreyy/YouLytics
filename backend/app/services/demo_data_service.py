from datetime import datetime, timedelta
import random
from typing import List, Dict, Any
from app.schemas.analytics import (
    ViewingSummaryStats, TimeSeriesPoint, HourlyActivityPoint,
    DayOfWeekActivityPoint, TopChannelItem, TopicDistributionItem,
    RevisitVideoItem, HeatmapItem, ViewingAnalyticsResponse
)
from app.schemas.creator import (
    ChannelInfo, CreatorSummaryMetrics, CreatorTrendPoint,
    VideoPerformanceItem, AudienceGeoItem, AudienceAgeGenderItem,
    DeviceCategoryItem, TrafficSourceItem, CreatorDashboardResponse
)

class DemoDataService:
    @staticmethod
    def get_demo_viewing_analytics() -> ViewingAnalyticsResponse:
        """
        Generates realistic personal viewing analytics for demo mode.
        """
        now = datetime.utcnow()
        
        # Generate 180 days of daily activity
        daily_activity: List[TimeSeriesPoint] = []
        heatmap_items: List[HeatmapItem] = []
        random.seed(42)  # Deterministic realistic curves

        total_events = 0
        max_daily = 0
        for i in range(180, -1, -1):
            day_dt = now - timedelta(days=i)
            day_str = day_dt.strftime("%Y-%m-%d")
            
            # Weekend bump
            is_weekend = day_dt.weekday() in [5, 6]
            base = random.randint(12, 28) if is_weekend else random.randint(5, 18)
            # Occasional binge day
            if i in [14, 45, 90, 130]:
                base += random.randint(20, 35)

            daily_activity.append(TimeSeriesPoint(date=day_str, count=base))
            total_events += base
            if base > max_daily:
                max_daily = base

        for pt in daily_activity:
            ratio = pt.count / max(max_daily, 1)
            intensity = 0 if pt.count == 0 else (1 if ratio < 0.25 else (2 if ratio < 0.5 else (3 if ratio < 0.75 else 4)))
            heatmap_items.append(HeatmapItem(date=pt.date, count=pt.count, intensity=intensity))

        # Monthly activity
        monthly_map = {}
        for pt in daily_activity:
            m = pt.date[:7]
            monthly_map[m] = monthly_map.get(m, 0) + pt.count
        monthly_activity = [TimeSeriesPoint(date=k, count=v) for k, v in sorted(monthly_map.items())]

        # Hourly distribution
        # Typical viewing peak in evening 8pm - 11pm (20:00 - 23:00)
        hourly_distribution = []
        hourly_weights = [
            15, 8, 4, 2, 1, 2, 8, 22, 35, 45, 55, 65,
            80, 75, 70, 85, 95, 120, 160, 210, 260, 240, 180, 80
        ]
        peak_hour = 20
        for h in range(24):
            count = int(hourly_weights[h] * (total_events / 1600.0))
            label = f"{h:02d}:00"
            hourly_distribution.append(HourlyActivityPoint(hour=h, label=label, count=count))

        # Day of week distribution (Monday to Sunday)
        day_names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        dow_weights = [1.0, 0.95, 1.05, 1.1, 1.4, 1.6, 1.5]
        day_of_week_distribution = []
        for idx, name in enumerate(day_names):
            cnt = int((total_events / 7.0) * (dow_weights[idx] / 1.23))
            day_of_week_distribution.append(DayOfWeekActivityPoint(day_index=idx, day_name=name, count=cnt))

        # Top channels
        top_channels_data = [
            ("Fireship", "https://youtube.com/@fireship", 248, 142),
            ("Theo - t3.gg", "https://youtube.com/@t3dotgg", 195, 110),
            ("Veritasium", "https://youtube.com/@veritasium", 164, 85),
            ("Lex Fridman", "https://youtube.com/@lexfridman", 142, 62),
            ("Kurzgesagt – In a Nutshell", "https://youtube.com/@kurzgesagt", 128, 54),
            ("MKBHD", "https://youtube.com/@mkbhd", 119, 78),
            ("Lofi Girl", "https://youtube.com/@lofigirl", 104, 32),
            ("Jack Frags", "https://youtube.com/@jackfrags", 92, 45),
            ("Cleo Abram", "https://youtube.com/@cleoabram", 84, 48),
            ("3Blue1Brown", "https://youtube.com/@3blue1brown", 76, 39),
        ]
        top_channels = [
            TopChannelItem(
                channel_name=name,
                channel_url=url,
                view_count=views,
                unique_videos=uv,
                percentage=round((views / total_events) * 100, 1)
            )
            for name, url, views, uv in top_channels_data
        ]

        # Topic distribution
        topics_data = [
            ("Tech & Programming", 840),
            ("Education & Science", 495),
            ("Entertainment & Comedy", 380),
            ("Gaming", 290),
            ("Music", 215),
            ("Lifestyle & Travel", 140),
            ("News & Politics", 95),
            ("Other / Miscellaneous", 75),
        ]
        topic_distribution = [
            TopicDistributionItem(
                topic=t,
                count=c,
                percentage=round((c / total_events) * 100, 1)
            )
            for t, c in topics_data
        ]

        # Top revisited videos
        top_revisited_videos = [
            RevisitVideoItem(
                video_id="dQw4w9WgXcQ",
                title="Building a Full Stack App with Next.js 14, Supabase & Tailwind CSS",
                channel_name="Fireship",
                title_url="https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                watch_count=14,
                first_watched=(now - timedelta(days=120)).strftime("%Y-%m-%d %H:%M"),
                last_watched=(now - timedelta(days=3)).strftime("%Y-%m-%d %H:%M")
            ),
            RevisitVideoItem(
                video_id="lofi001study",
                title="synthwave radio - beats to chill/game to",
                channel_name="Lofi Girl",
                title_url="https://www.youtube.com/watch?v=lofi001study",
                watch_count=12,
                first_watched=(now - timedelta(days=150)).strftime("%Y-%m-%d %H:%M"),
                last_watched=(now - timedelta(days=1)).strftime("%Y-%m-%d %H:%M")
            ),
            RevisitVideoItem(
                video_id="deepneural01",
                title="Neural Networks from Scratch in Python",
                channel_name="3Blue1Brown",
                title_url="https://www.youtube.com/watch?v=deepneural01",
                watch_count=8,
                first_watched=(now - timedelta(days=95)).strftime("%Y-%m-%d %H:%M"),
                last_watched=(now - timedelta(days=12)).strftime("%Y-%m-%d %H:%M")
            ),
            RevisitVideoItem(
                video_id="gitadvbranch",
                title="10 Git Commands Every Engineer Should Know",
                channel_name="Theo - t3.gg",
                title_url="https://www.youtube.com/watch?v=gitadvbranch",
                watch_count=7,
                first_watched=(now - timedelta(days=80)).strftime("%Y-%m-%d %H:%M"),
                last_watched=(now - timedelta(days=18)).strftime("%Y-%m-%d %H:%M")
            )
        ]

        summary = ViewingSummaryStats(
            total_events=total_events,
            unique_videos=int(total_events * 0.74),
            unique_channels=182,
            first_recorded_date=daily_activity[0].date,
            last_recorded_date=daily_activity[-1].date,
            total_revisits=146,
            most_active_day="Saturday",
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
            activity_heatmap=heatmap_items,
            is_demo=True
        )

    @staticmethod
    def get_demo_creator_dashboard(date_range: str = "28d") -> CreatorDashboardResponse:
        """
        Generates realistic YouTube Creator studio analytics for demo mode.
        """
        now = datetime.utcnow()
        days = 28
        if date_range == "7d":
            days = 7
        elif date_range == "90d":
            days = 90
        elif date_range == "365d":
            days = 365

        channel = ChannelInfo(
            channel_id="UC_DEMO_CREATOR_CHANNEL",
            title="TechCraft Studio",
            description="Deep dives into web engineering, distributed systems, and modern software design.",
            custom_url="@techcraftstudio",
            published_at="2021-04-12T00:00:00Z",
            thumbnail_url="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&h=200&fit=crop",
            subscriber_count=48520,
            view_count=3240800,
            video_count=86,
            hidden_subscriber_count=False,
            connected=True
        )

        # Generate trend for the selected days
        trend: List[CreatorTrendPoint] = []
        random.seed(1337)
        total_views = 0
        total_minutes = 0
        total_sub_gain = 0
        total_sub_loss = 0
        total_likes = 0

        for d in range(days, -1, -1):
            dt = now - timedelta(days=d)
            dt_str = dt.strftime("%Y-%m-%d")
            
            # daily views between 2,800 and 6,200
            day_views = random.randint(2800, 6200)
            # average view duration ~4.8 minutes
            day_minutes = int(day_views * random.uniform(4.2, 5.5))
            day_sub_net = random.randint(18, 55)
            day_likes = int(day_views * random.uniform(0.04, 0.08))

            trend.append(CreatorTrendPoint(
                date=dt_str,
                views=day_views,
                estimated_minutes_watched=day_minutes,
                subscribers_net=day_sub_net,
                likes=day_likes
            ))

            total_views += day_views
            total_minutes += day_minutes
            total_sub_gain += (day_sub_net + random.randint(3, 8))
            total_sub_loss += random.randint(3, 8)
            total_likes += day_likes

        metrics = CreatorSummaryMetrics(
            views=total_views,
            estimated_minutes_watched=total_minutes,
            average_view_duration_seconds=round((total_minutes * 60) / max(total_views, 1), 1),
            subscribers_gained=total_sub_gain,
            subscribers_lost=total_sub_loss,
            net_subscribers=total_sub_gain - total_sub_loss,
            likes=total_likes,
            comments=int(total_likes * 0.14),
            shares=int(total_likes * 0.08)
        )

        return CreatorDashboardResponse(
            channel=channel,
            date_range=date_range,
            start_date=(now - timedelta(days=days)).strftime("%Y-%m-%d"),
            end_date=now.strftime("%Y-%m-%d"),
            metrics=metrics,
            trend=trend,
            is_demo=True,
            available_reports={
                "core_metrics": True,
                "audience_geography": True,
                "audience_demographics": True,
                "device_types": True,
                "traffic_sources": True
            }
        )

    @staticmethod
    def get_demo_video_analytics() -> List[VideoPerformanceItem]:
        """Realistic video performance list for Creator Videos view."""
        now = datetime.utcnow()
        return [
            VideoPerformanceItem(
                video_id="v_build_sys_01",
                title="How to Architect Scalable Full-Stack Systems in 2026",
                published_at=(now - timedelta(days=6)).strftime("%Y-%m-%d"),
                thumbnail_url="https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=480&h=270&fit=crop",
                views=42800,
                estimated_minutes_watched=214000,
                likes=3240,
                comments=412,
                average_view_duration_seconds=300.0
            ),
            VideoPerformanceItem(
                video_id="v_fastapi_adv_02",
                title="Mastering FastAPI & Asynchronous Background Tasks",
                published_at=(now - timedelta(days=16)).strftime("%Y-%m-%d"),
                thumbnail_url="https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=480&h=270&fit=crop",
                views=38150,
                estimated_minutes_watched=175490,
                likes=2890,
                comments=338,
                average_view_duration_seconds=276.0
            ),
            VideoPerformanceItem(
                video_id="v_react_compiler_03",
                title="React 19 & React Compiler: Everything You Need to Know",
                published_at=(now - timedelta(days=32)).strftime("%Y-%m-%d"),
                thumbnail_url="https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=480&h=270&fit=crop",
                views=74200,
                estimated_minutes_watched=393260,
                likes=5420,
                comments=695,
                average_view_duration_seconds=318.0
            ),
            VideoPerformanceItem(
                video_id="v_sqlite_scale_04",
                title="SQLite in Production: Why You Might Not Need Postgres",
                published_at=(now - timedelta(days=55)).strftime("%Y-%m-%d"),
                thumbnail_url="https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=480&h=270&fit=crop",
                views=91600,
                estimated_minutes_watched=485480,
                likes=7120,
                comments=984,
                average_view_duration_seconds=318.0
            ),
            VideoPerformanceItem(
                video_id="v_docker_opt_05",
                title="Optimizing Multi-Stage Docker Builds for Ultra Small Images",
                published_at=(now - timedelta(days=82)).strftime("%Y-%m-%d"),
                thumbnail_url="https://images.unsplash.com/photo-1607799279861-4dd421887fb3?w=480&h=270&fit=crop",
                views=58900,
                estimated_minutes_watched=288610,
                likes=4180,
                comments=420,
                average_view_duration_seconds=294.0
            )
        ]

    @staticmethod
    def get_demo_audience_analytics() -> Dict[str, Any]:
        """Realistic audience demographics, geographic breakdown, device, and traffic sources."""
        geo: List[AudienceGeoItem] = [
            AudienceGeoItem(country_code="US", country_name="United States", views=64200, percentage=38.4),
            AudienceGeoItem(country_code="IN", country_name="India", views=32500, percentage=19.4),
            AudienceGeoItem(country_code="GB", country_name="United Kingdom", views=16800, percentage=10.1),
            AudienceGeoItem(country_code="DE", country_name="Germany", views=13400, percentage=8.0),
            AudienceGeoItem(country_code="CA", country_name="Canada", views=11200, percentage=6.7),
            AudienceGeoItem(country_code="AU", country_name="Australia", views=8900, percentage=5.3),
            AudienceGeoItem(country_code="BR", country_name="Brazil", views=7100, percentage=4.2),
            AudienceGeoItem(country_code="OTHER", country_name="Other Regions", views=13100, percentage=7.9),
        ]

        age_gender: List[AudienceAgeGenderItem] = [
            AudienceAgeGenderItem(age_group="13-17", male_percentage=2.1, female_percentage=0.8, other_percentage=0.1),
            AudienceAgeGenderItem(age_group="18-24", male_percentage=26.4, female_percentage=5.8, other_percentage=0.4),
            AudienceAgeGenderItem(age_group="25-34", male_percentage=42.1, female_percentage=8.2, other_percentage=0.6),
            AudienceAgeGenderItem(age_group="35-44", male_percentage=9.4, female_percentage=2.5, other_percentage=0.2),
            AudienceAgeGenderItem(age_group="45-54", male_percentage=1.8, female_percentage=0.5, other_percentage=0.1),
            AudienceAgeGenderItem(age_group="55+", male_percentage=0.4, female_percentage=0.1, other_percentage=0.0),
        ]

        devices: List[DeviceCategoryItem] = [
            DeviceCategoryItem(device_type="DESKTOP", views=98400, percentage=58.9),
            DeviceCategoryItem(device_type="MOBILE", views=54200, percentage=32.4),
            DeviceCategoryItem(device_type="TABLET", views=9100, percentage=5.4),
            DeviceCategoryItem(device_type="TV", views=5500, percentage=3.3),
        ]

        traffic: List[TrafficSourceItem] = [
            TrafficSourceItem(source_type="YouTube Search", views=72400, percentage=43.3),
            TrafficSourceItem(source_type="Suggested Videos", views=46800, percentage=28.0),
            TrafficSourceItem(source_type="External (Google, Twitter, Reddit)", views=23500, percentage=14.1),
            TrafficSourceItem(source_type="Browse Features", views=14200, percentage=8.5),
            TrafficSourceItem(source_type="Channel Pages & Playlists", views=10300, percentage=6.1),
        ]

        return {
            "geographic_distribution": geo,
            "age_gender_distribution": age_gender,
            "device_categories": devices,
            "traffic_sources": traffic,
            "is_demo": True
        }
