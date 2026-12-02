import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["app"] == "Youlytics"

def test_auth_status():
    response = client.get("/auth/status")
    assert response.status_code == 200
    data = response.json()
    assert "is_configured" in data
    assert "is_connected" in data

def test_auth_login():
    from app.config import settings
    response = client.get("/auth/login")
    assert response.status_code == 200
    data = response.json()
    assert "configured" in data
    expected_configured = bool(settings.GOOGLE_CLIENT_ID and settings.GOOGLE_CLIENT_SECRET)
    assert data["configured"] is expected_configured


def test_pkce_verifier_persisted():
    from app.services.youtube_oauth import YouTubeOAuthService, _PKCE_VERIFIERS
    if not YouTubeOAuthService.is_oauth_configured():
        return
    url, err = YouTubeOAuthService.get_authorization_url(state="test_pkce_state_123")
    assert err is None
    assert url is not None
    assert "test_pkce_state_123" in _PKCE_VERIFIERS
    _PKCE_VERIFIERS.pop("test_pkce_state_123", None)

def test_viewing_analytics():
    response = client.get("/viewing/analytics?demo=true")
    assert response.status_code == 200
    data = response.json()
    assert data["is_demo"] is True
    assert "summary" in data
    assert data["summary"]["total_events"] > 0
    assert data["summary"]["watch_duration_available"] is False
    assert "daily_activity" in data
    assert "hourly_distribution" in data
    assert len(data["hourly_distribution"]) == 24
    assert len(data["day_of_week_distribution"]) == 7
    assert len(data["top_channels"]) > 0

def test_creator_dashboard():
    response = client.get("/creator/dashboard?demo=true&date_range=28d")
    assert response.status_code == 200
    data = response.json()
    assert data["is_demo"] is True
    assert "channel" in data
    assert data["channel"]["title"] == "TechCraft Studio"
    assert "metrics" in data
    assert data["metrics"]["views"] > 0
    assert len(data["trend"]) > 0

def test_creator_videos():
    response = client.get("/creator/videos?demo=true")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "video_id" in data[0]

def test_creator_audience():
    response = client.get("/creator/audience?demo=true&date_range=28d")
    assert response.status_code == 200
    data = response.json()
    assert data["is_demo"] is True
    assert "geographic_distribution" in data
    assert len(data["geographic_distribution"]) > 0

def test_demo_toggle():
    res1 = client.get("/demo/status")
    assert res1.status_code == 200
    initial_status = res1.json()["demo_mode"]

    res2 = client.post("/demo/toggle")
    assert res2.status_code == 200
    assert res2.json()["demo_mode"] != initial_status

    # Toggle back
    res3 = client.post("/demo/toggle")
    assert res3.status_code == 200
    assert res3.json()["demo_mode"] == initial_status

def test_settings_info():
    response = client.get("/settings/info")
    assert response.status_code == 200
    data = response.json()
    assert "privacy" in data
    assert data["privacy"]["third_party_ai_sharing"] is False
