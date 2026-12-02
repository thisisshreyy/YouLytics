from typing import Optional, List, Dict, Any
from googleapiclient.discovery import build
from google.oauth2.credentials import Credentials
from sqlalchemy.orm import Session
from datetime import datetime

from app.models.channel import ConnectedChannel
from app.schemas.creator import ChannelInfo, VideoPerformanceItem

class YouTubeDataService:
    @staticmethod
    def get_youtube_client(credentials: Credentials):
        """Constructs an authorized YouTube Data API v3 client."""
        return build("youtube", "v3", credentials=credentials, cache_discovery=False)

    @staticmethod
    def sync_channel_info(db: Session, user_id: int, credentials: Credentials) -> Optional[ConnectedChannel]:
        """Fetches primary authenticated channel from YouTube Data API and updates DB."""
        youtube = YouTubeDataService.get_youtube_client(credentials)
        response = youtube.channels().list(
            part="snippet,contentDetails,statistics",
            mine=True
        ).execute()

        items = response.get("items", [])
        if not items:
            return None

        primary = items[0]
        channel_id = primary["id"]
        snippet = primary.get("snippet", {})
        statistics = primary.get("statistics", {})

        title = snippet.get("title", "YouTube Channel")
        desc = snippet.get("description", "")
        custom_url = snippet.get("customUrl", "")
        published_at_str = snippet.get("publishedAt")
        published_at = datetime.fromisoformat(published_at_str.replace("Z", "+00:00")) if published_at_str else None
        
        thumbnails = snippet.get("thumbnails", {})
        thumbnail_url = (
            thumbnails.get("high", {}).get("url") or 
            thumbnails.get("medium", {}).get("url") or 
            thumbnails.get("default", {}).get("url")
        )

        sub_count = int(statistics.get("subscriberCount", 0))
        view_count = int(statistics.get("viewCount", 0))
        video_count = int(statistics.get("videoCount", 0))
        hidden_sub = bool(statistics.get("hiddenSubscriberCount", False))

        # Remove any stale channels belonging to this user before saving active channel
        db.query(ConnectedChannel).filter(
            ConnectedChannel.user_id == user_id,
            ConnectedChannel.channel_id != channel_id
        ).delete()

        channel = db.query(ConnectedChannel).filter_by(channel_id=channel_id).first()
        if not channel:
            channel = ConnectedChannel(
                user_id=user_id,
                channel_id=channel_id,
                title=title,
                description=desc,
                custom_url=custom_url,
                published_at=published_at,
                thumbnail_url=thumbnail_url,
                subscriber_count=sub_count,
                view_count=view_count,
                video_count=video_count,
                hidden_subscriber_count=hidden_sub,
                last_synced_at=datetime.utcnow()
            )
            db.add(channel)
        else:
            channel.user_id = user_id
            channel.title = title
            channel.description = desc
            channel.custom_url = custom_url
            channel.thumbnail_url = thumbnail_url
            channel.subscriber_count = sub_count
            channel.view_count = view_count
            channel.video_count = video_count
            channel.hidden_subscriber_count = hidden_sub
            channel.last_synced_at = datetime.utcnow()

        db.commit()
        db.refresh(channel)
        return channel

    @staticmethod
    def get_channel_videos(credentials: Credentials, max_results: int = 50) -> List[VideoPerformanceItem]:
        """Fetches recent uploads and their statistics from YouTube Data API."""
        youtube = YouTubeDataService.get_youtube_client(credentials)
        
        # 1. Get uploads playlist id
        channel_resp = youtube.channels().list(
            part="contentDetails",
            mine=True
        ).execute()

        items = channel_resp.get("items", [])
        if not items:
            return []

        uploads_id = items[0]["contentDetails"]["relatedPlaylists"]["uploads"]

        # 2. Get playlist items (videos in uploads playlist)
        playlist_resp = youtube.playlistItems().list(
            part="snippet,contentDetails",
            playlistId=uploads_id,
            maxResults=min(max_results, 50)
        ).execute()

        video_items = playlist_resp.get("items", [])
        if not video_items:
            return []

        video_ids = [v["contentDetails"]["videoId"] for v in video_items if "contentDetails" in v]
        if not video_ids:
            return []

        # 3. Get detailed stats for these videos
        vids_resp = youtube.videos().list(
            part="snippet,statistics",
            id=",".join(video_ids)
        ).execute()

        results = []
        for v in vids_resp.get("items", []):
            vid_id = v["id"]
            snip = v.get("snippet", {})
            stats = v.get("statistics", {})
            thumbs = snip.get("thumbnails", {})
            thumb_url = (
                thumbs.get("high", {}).get("url") or 
                thumbs.get("medium", {}).get("url") or 
                thumbs.get("default", {}).get("url")
            )

            views = int(stats.get("viewCount", 0))
            likes = int(stats.get("likeCount", 0))
            comments = int(stats.get("commentCount", 0))
            pub_at = snip.get("publishedAt", "")[:10]

            results.append(VideoPerformanceItem(
                video_id=vid_id,
                title=snip.get("title", "Untitled Video"),
                published_at=pub_at,
                thumbnail_url=thumb_url,
                views=views,
                estimated_minutes_watched=0,  # From analytics if available
                likes=likes,
                comments=comments,
                average_view_duration_seconds=None
            ))

        return results
