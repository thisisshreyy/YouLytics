# Youlytics — YouTube Analytics & Viewing Intelligence Platform

Youlytics is an independent, dark-themed YouTube analytics web application that bridges two distinct data experiences:

1. **Personal Viewing Analytics**: Ingests your private YouTube watch history via Google Takeout exports (JSON or HTML), and calculates behavioral viewing patterns without transmitting private viewing logs to external AI or third parties.
2. **Creator Intelligence**: Integrates directly with official YouTube Data API v3 and YouTube Analytics API via secure server-side Google OAuth 2.0 to provide channel statistics, verified view counts, watch time metrics, audience demographics, and video performance.

---

## 1. Architecture & Tech Stack

### Frontend
- **Framework**: React 19 + TypeScript + Vite
- **Styling**: Tailwind CSS (custom dark charcoal palette with restrained violet accents)
- **Charts & Visualizations**: Recharts
- **Icons**: Lucide Icons + Custom SVG
- **Routing**: React Router v7

### Backend
- **Framework**: FastAPI (Python 3.10+)
- **ORM & Database**: SQLAlchemy 2.0 with SQLite
- **Validation**: Pydantic v2
- **Data Ingestion**: Streaming JSON parser via `ijson` and HTML parser via `beautifulsoup4`
- **Google Client**: Official `google-api-python-client`, `google-auth`, `google-auth-oauthlib`

---

## 2. Quickstart with Docker (Easiest & Recommended)

Youlytics comes with a production-ready, multi-stage `Dockerfile` and `docker-compose.yml`. The container builds the React frontend in Stage 1 and bundles it into the lightweight Python FastAPI runtime in Stage 2, persisting SQLite data in a named Docker volume.

### Run with Docker Compose:
```bash
docker compose up --build -d
```
Open [http://localhost:8000](http://localhost:8000) in your browser.

- **To view logs**: `docker compose logs -f`
- **To stop**: `docker compose down`
- **Persistent Data**: Database records are safely persisted in the `youlytics_data` volume.

### Or Build & Run with Docker CLI directly:
```bash
docker build -t youlytics .
docker run -d -p 8000:8000 -v youlytics_data:/app/data --name youlytics youlytics
```

---

## 3. Manual Local Development (Without Docker)

### Prerequisites
- Python 3.10+ (tested on Python 3.14)
- Node.js v18+ and npm

### A. Backend Setup

1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```

2. Create and activate a virtual environment:
   ```bash
   python -m venv .venv
   # Windows PowerShell:
   .venv\Scripts\Activate.ps1
   # macOS/Linux:
   source .venv/bin/activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Create your local environment file:
   ```bash
   cp .env.example .env
   ```

5. Start the backend API server:
   ```bash
   python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
   ```
   FastAPI interactive documentation will be accessible at:
   - Swagger UI: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
   - ReDoc: [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)

### B. Frontend Setup

1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   The application dashboard will be accessible at:
   - [http://localhost:5173](http://localhost:5173)

### C. Production Single-Server Mode

The FastAPI backend automatically mounts the compiled React frontend `dist/` bundle:
```bash
# 1. Build frontend bundle:
cd frontend
npm run build

# 2. Start the backend:
cd ../backend
.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Open [http://127.0.0.1:8000](http://127.0.0.1:8000) to access the complete application directly from the backend server!

---

## 4. Google Cloud OAuth 2.0 Setup

To connect a real YouTube channel for **Creator Analytics**, follow these setup steps in Google Cloud Console:

1. **Create or Select a Project**:
   - Go to [Google Cloud Console](https://console.cloud.google.com/).
   - Create a project (e.g. `Youlytics-Analytics`).

2. **Enable Required APIs**:
   - In **APIs & Services > Library**, search for and enable:
     - **YouTube Data API v3**
     - **YouTube Analytics API**

3. **Configure OAuth Consent Screen**:
   - Select **External** user type.
   - Fill in App Name (`Youlytics`) and your developer contact email.
   - Under **Scopes**, add:
     - `https://www.googleapis.com/auth/youtube.readonly`
     - `https://www.googleapis.com/auth/yt-analytics.readonly`
   - Under **Test Users**, add your own Google email address while in development mode.

4. **Create OAuth 2.0 Credentials**:
   - In **APIs & Services > Credentials**, click **Create Credentials > OAuth client ID**.
   - Select Application Type: **Web application**.
   - Set **Authorized redirect URIs** to:
     ```
     http://127.0.0.1:8000/auth/callback
     ```
   - Copy the generated **Client ID** and **Client Secret**.

5. **Update Backend `.env`**:
   In `backend/.env`, set:
   ```ini
   GOOGLE_CLIENT_ID="your_client_id.apps.googleusercontent.com"
   GOOGLE_CLIENT_SECRET="your_client_secret"
   GOOGLE_REDIRECT_URI="http://127.0.0.1:8000/auth/callback"
   ```

*Note: If you do not configure Google credentials, Youlytics automatically enables **Demo Mode** with realistic sample data.*

---

## 5. Google Takeout Export & Import Guide

Personal viewing analytics are imported from your own Google Takeout export:

1. Visit [Google Takeout](https://takeout.google.com/).
2. Click **Deselect all** at the top right.
3. Scroll down and check only **YouTube and YouTube Music**.
4. Click the button labeled **Multiple formats** and change History to **JSON** (HTML is also supported).
5. Click **All YouTube data included**, deselect all boxes, and select only **history**.
6. Click **OK**, scroll down, and click **Next step**.
7. Select **Transfer once** (.zip format) and click **Create export**.
8. Once Google generates your archive, download and extract the ZIP file.
9. Locate `Takeout/YouTube and YouTube Music/history/watch-history.json` (or `.html`).
10. In Youlytics, click **Import Takeout** in the sidebar and drop your file.

### Deduplication & Large File Processing
- Youlytics uses an `ijson` streaming parser that streams large files (up to 500MB+) record-by-record without buffering the entire JSON into RAM.
- Every record is hashed deterministically (`sha256(user_id + video_url + timestamp)`).
- Re-importing newer Takeout files safely skips existing records and only inserts newly watched videos.

---

## 6. Data Transparency & Integrity Disclosures

### A. Watch Duration vs Event Count
Google Takeout watch history logs video start events (`watched_at`), not playback duration or completion percentages. 

**Youlytics does NOT multiply record count by arbitrary duration numbers to fabricate watch time.**
- **Personal Viewing**: Clearly displays recorded viewing events, unique videos, peak hours, and repeat visits.
- **Creator Analytics**: Shows verified official watch duration queried from the YouTube Analytics API.

### B. Privacy Guarantee
- All watch history records and OAuth tokens are stored in your local SQLite database (`youlytics.db` or Docker volume `youlytics_data`).
- Personal viewing records are never shared with external AI services, marketing networks, or telemetry trackers.
- You can permanently purge all data at any time via **Settings > Danger Zone > Purge All Data**.

---

## 7. Testing

The backend includes a comprehensive pytest suite covering parsers, deduplication, SQL aggregations, demo mode, and API routes:

```bash
cd backend
.venv\Scripts\python.exe -m pytest tests/ -v
```

All 19 test cases pass:
- `test_extract_video_id`
- `test_clean_video_title`
- `test_classify_topic`
- `test_parse_iso_datetime`
- `test_json_streaming_parser`
- `test_html_parser`
- `test_ingestion_and_deduplication`
- `test_viewing_analytics_empty_db`
- `test_viewing_analytics_with_records`
- `test_demo_viewing_data_service`
- `test_health`
- `test_auth_status`
- `test_auth_login`
- `test_viewing_analytics`
- `test_creator_dashboard`
- `test_creator_videos`
- `test_creator_audience`
- `test_demo_toggle`
- `test_settings_info`
