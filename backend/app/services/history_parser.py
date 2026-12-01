import re
import hashlib
from datetime import datetime
from typing import Generator, Dict, Any, Optional, Tuple
from urllib.parse import urlparse, parse_qs
from bs4 import BeautifulSoup
import ijson

# Regular expressions for video ID extraction
YOUTUBE_WATCH_REGEX = re.compile(r"(?:v=|\/shorts\/|\/embed\/|youtu\.be\/)([a-zA-Z0-9_-]+)")
CHANNEL_ID_REGEX = re.compile(r"channel\/([a-zA-Z0-9_-]+)")

# Topic keywords classification rules
TOPIC_KEYWORDS = {
    "Tech & Programming": [
        "python", "javascript", "react", "typescript", "code", "coding", "software", "developer",
        "tutorial", "linux", "ai", "machine learning", "hardware", "apple", "google", "windows",
        "chatgpt", "docker", "kubernetes", "api", "database", "sql", "css", "html", "rust", "golang",
        "computer", "tech", "iphone", "android", "review", "gpu", "cpu", "intel", "nvidia", "amd"
    ],
    "Gaming": [
        "gameplay", "walkthrough", "gaming", "playthrough", "minecraft", "fortnite", "valorant",
        "gta", "speedrun", "esports", "roblox", "pokemon", "zelda", "ps5", "xbox", "nintendo",
        "stream highlights", "twitch", "boss fight", "multiplayer", "fps", "rpg"
    ],
    "Music": [
        "official music video", "official audio", "lyrics", "remix", "feat.", "ft.", "live concert",
        "soundtrack", "ost", "album", "cover", "song", "orchestra", "lofi", "acoustic", "bass",
        "guitar", "piano", "beats", "hip hop", "rock", "pop music", "rap"
    ],
    "Education & Science": [
        "explained", "how to", "documentary", "history", "science", "physics", "math", "chemistry",
        "biology", "astronomy", "veritasium", "ted", "tedx", "lecture", "philosophy", "economics",
        "finance", "investing", "psychology", "universe", "space", "why does", "what happens"
    ],
    "Entertainment & Comedy": [
        "funny", "comedy", "stand up", "skit", "podcast", "reaction", "challenge", "vlog", "prank",
        "meme", "trailer", "movie", "film", "episode", "season", "show", "interview", "shorts"
    ],
    "News & Politics": [
        "news", "breaking news", "report", "politics", "election", "live news", "debate", "bbc",
        "cnn", "daily", "press conference", "crisis", "minister", "president", "parliament"
    ],
    "Sports & Fitness": [
        "workout", "fitness", "gym", "football", "basketball", "soccer", "nba", "goals", "highlights",
        "champion", "ufc", "boxing", "marathon", "training", "exercise", "league", "match"
    ],
    "Lifestyle & Travel": [
        "routine", "travel", "food", "recipe", "cooking", "tour", "house tour", "diy", "room tour",
        "morning routine", "day in my life", "vlog", "restaurant", "street food", "budget"
    ]
}

def extract_video_id(url: Optional[str]) -> Optional[str]:
    """Extract standard YouTube video ID from various URL shapes."""
    if not url:
        return None
    match = YOUTUBE_WATCH_REGEX.search(url)
    if match:
        return match.group(1)
    return None

def extract_channel_id(url: Optional[str]) -> Optional[str]:
    """Extract YouTube channel ID (UC...) from channel URL."""
    if not url:
        return None
    match = CHANNEL_ID_REGEX.search(url)
    if match:
        return match.group(1)
    return None

def clean_video_title(raw_title: str) -> str:
    """Normalize raw title by stripping common prefixes like 'Watched '."""
    title = raw_title.strip()
    if title.startswith("Watched "):
        title = title[8:].strip()
    return title

def classify_topic(title: str, channel_name: Optional[str] = None) -> str:
    """Classify video into a high-level topic category based on keyword analysis."""
    text = (title + " " + (channel_name or "")).lower()
    for category, keywords in TOPIC_KEYWORDS.items():
        for kw in keywords:
            if len(kw) <= 3:
                if re.search(r"\b" + re.escape(kw) + r"\b", text):
                    return category
            else:
                if kw in text:
                    return category
    return "Other / Miscellaneous"

def parse_iso_datetime(time_str: str) -> Optional[datetime]:
    """Robust parser for both ISO 8601 and international Google Takeout timestamp formats."""
    if not time_str:
        return None
    raw = time_str.strip()
    
    # 1. ISO 8601 (JSON exports)
    try:
        clean_str = raw.replace("Z", "+00:00")
        return datetime.fromisoformat(clean_str)
    except Exception:
        pass

    # 2. Strip trailing timezone names like IST, UTC, GMT+05:30, EST, PDT
    t_clean = re.sub(r'\s+(?:[A-Za-z]{2,4}|GMT[+-][0-9:]+|UTC[+-][0-9:]+)$', '', raw, flags=re.I).strip()
    
    # Normalize am/pm
    t_clean = re.sub(r'\b(am|pm)\b', lambda m: m.group(1).upper(), t_clean, flags=re.I)

    formats = [
        "%d %b %Y, %I:%M:%S %p",
        "%b %d, %Y, %I:%M:%S %p",
        "%d %B %Y, %I:%M:%S %p",
        "%B %d, %Y, %I:%M:%S %p",
        "%d %b %Y, %H:%M:%S",
        "%b %d, %Y, %H:%M:%S",
        "%d %B %Y, %H:%M:%S",
        "%B %d, %Y, %H:%M:%S",
        "%d/%m/%Y, %H:%M:%S",
        "%d/%m/%Y, %I:%M:%S %p",
        "%m/%d/%Y, %I:%M:%S %p",
        "%Y-%m-%d %H:%M:%S",
        "%d %b %Y",
        "%b %d, %Y",
    ]
    for fmt in formats:
        try:
            return datetime.strptime(t_clean, fmt)
        except Exception:
            continue

    # 3. Regex match for embedded date string
    m = re.search(r'(\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4},?\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm)?)', raw, re.I)
    if not m:
        m = re.search(r'([A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4},?\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm)?)', raw, re.I)
    if m:
        matched_norm = re.sub(r'\b(am|pm)\b', lambda x: x.group(1).upper(), m.group(1).strip(), flags=re.I)
        for fmt in formats:
            try:
                return datetime.strptime(matched_norm, fmt)
            except Exception:
                continue

    return None

def compute_record_hash(user_id: int, video_identifier: str, timestamp_iso: str) -> str:
    """Create a unique deterministic hash for deduplication per user."""
    payload = f"{user_id}:{video_identifier.strip()}:{timestamp_iso.strip()}"
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()

class HistoryParser:
    """Streaming parser supporting both JSON and HTML Google Takeout watch history."""

    @staticmethod
    def parse_json_stream(file_obj) -> Generator[Dict[str, Any], None, None]:
        for item in ijson.items(file_obj, "item"):
            if not isinstance(item, dict):
                continue
            
            raw_title = item.get("title", "")
            title_url = item.get("titleUrl")
            time_raw = item.get("time")

            if not raw_title and not title_url:
                continue

            clean_title = clean_video_title(raw_title) if raw_title else "Unknown Title"
            watched_at = parse_iso_datetime(time_raw) if time_raw else None
            
            channel_name = None
            channel_url = None
            subtitles = item.get("subtitles")
            if isinstance(subtitles, list) and len(subtitles) > 0:
                first_sub = subtitles[0]
                if isinstance(first_sub, dict):
                    channel_name = first_sub.get("name")
                    channel_url = first_sub.get("url")

            video_id = extract_video_id(title_url)
            channel_id = extract_channel_id(channel_url)
            topic = classify_topic(clean_title, channel_name)

            yield {
                "title": clean_title,
                "title_url": title_url,
                "video_id": video_id,
                "channel_name": channel_name or "Unknown Channel",
                "channel_url": channel_url,
                "channel_id": channel_id,
                "watched_at": watched_at,
                "topic_category": topic,
                "raw_time": time_raw,
                "raw_item": item
            }

    @staticmethod
    def parse_html_content(html_content: str) -> Generator[Dict[str, Any], None, None]:
        soup = BeautifulSoup(html_content, "html.parser")
        cells = soup.find_all("div", class_="content-cell")
        
        for cell in cells:
            text = cell.get_text().strip()
            if not text:
                continue

            # Skip metadata cells that aren't watch entries
            if text.startswith("Products:") or text.startswith("Details:") or text == "YouTube":
                continue

            links = cell.find_all("a")
            title_url = None
            raw_title = None
            channel_name = None
            channel_url = None

            if len(links) >= 1:
                title_url = links[0].get("href")
                raw_title = links[0].get_text()
            
            if len(links) >= 2:
                channel_url = links[1].get("href")
                channel_name = links[1].get_text()

            # Skip cells with no title and no link
            if not raw_title and not title_url:
                continue

            # Find the timestamp by inspecting stripped strings in reverse
            lines = [line.strip() for line in cell.stripped_strings if line.strip()]
            watched_at = None
            time_str = None

            # First priority: check lines containing a 4-digit year (e.g. 2024, 2025)
            for line in reversed(lines):
                if re.search(r'\b20\d\d\b', line):
                    dt = parse_iso_datetime(line)
                    if dt:
                        watched_at = dt
                        time_str = line
                        break

            # Second pass: check all lines in reverse
            if not watched_at:
                for line in reversed(lines):
                    dt = parse_iso_datetime(line)
                    if dt:
                        watched_at = dt
                        time_str = line
                        break

            # Fallback: scan whole cell text for date
            if not watched_at:
                dt = parse_iso_datetime(text)
                if dt:
                    watched_at = dt
                    time_str = text

            clean_title = clean_video_title(raw_title) if raw_title else "Unknown Title"
            video_id = extract_video_id(title_url)
            channel_id = extract_channel_id(channel_url)
            topic = classify_topic(clean_title, channel_name)

            yield {
                "title": clean_title,
                "title_url": title_url,
                "video_id": video_id,
                "channel_name": channel_name or "Unknown Channel",
                "channel_url": channel_url,
                "channel_id": channel_id,
                "watched_at": watched_at,
                "topic_category": topic,
                "raw_time": time_str,
                "raw_item": {"html": text[:200]}
            }
