from __future__ import annotations

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.login import LoginAccess, password_verifier

ORIGIN = "https://pulse.example.test"
USERNAME = "reviewer"
EXAMPLE_PASSPHRASE = "example-test-only"
COOKIE = "__Host-repopulse-session"


@pytest.fixture
def client() -> TestClient:
    app = FastAPI()
    access = LoginAccess(
        origin=ORIGIN, username=USERNAME, verifier=password_verifier(EXAMPLE_PASSPHRASE)
    )
    access.install(app)

    @app.get("/repositories/example/history")
    def history():
        return {"history": True}

    @app.get("/api/v1/scans/example/export")
    def export():
        return {"report": True}

    @app.post("/api/v1/repositories/sync")
    def sync():
        return {"queued": True}

    return TestClient(app, base_url=ORIGIN, follow_redirects=False)


def _sign_in(client: TestClient, next_path: str = "/"):
    return client.post(
        "/login", data={"username": USERNAME, "password": EXAMPLE_PASSPHRASE, "next": next_path},
        headers={"Origin": ORIGIN},
    )


def test_splash_preserves_deep_link_and_protects_exports(client: TestClient) -> None:
    path = "/repositories/example/history?view=trend"
    response = client.get(path)
    assert response.status_code == 303
    splash = client.get(response.headers["location"])
    assert 'value="/repositories/example/history?view=trend"' in splash.text
    assert 'autocomplete="current-password"' in splash.text
    assert splash.headers["cache-control"] == "no-store"
    report_path = "/api/v1/scans/example/export"
    denied = client.get(report_path)
    assert denied.status_code == 401 and denied.json()["code"] == "session_required"
    assert "www-authenticate" not in denied.headers
    assert client.get("/api/v1/login/ready").status_code == 204
    assert client.get("/login.css").status_code == 200

    signed_in = _sign_in(client, path)
    assert signed_in.status_code == 303
    assert signed_in.headers["location"] == path
    cookie = signed_in.headers["set-cookie"]
    assert all(flag in cookie for flag in ("Secure", "HttpOnly", "SameSite=lax", "Path=/"))
    assert client.get(path).json() == {"history": True}
    report = client.get(report_path)
    assert report.json() == {"report": True}
    assert report.headers["cache-control"] == "private, no-store"
    assert client.post("/api/v1/repositories/sync", headers={"Origin": ORIGIN}).status_code == 200


def test_login_logout_and_writes_reject_cross_site_requests(client: TestClient) -> None:
    assert client.post("/login", headers={"Origin": "https://other.example.test"}).status_code == 403
    assert _sign_in(client).status_code == 303
    old_session = client.cookies[COOKIE]
    assert client.post("/api/v1/repositories/sync").status_code == 403
    assert client.post("/logout").status_code == 403
    assert client.post("/logout", headers={"Origin": ORIGIN}).headers["location"] == "/login"
    path = "/api/v1/scans/example/export"
    assert client.get(path, headers={"Cookie": f"{COOKIE}={old_session}"}).status_code == 401


def test_invalid_credentials_and_untrusted_redirects(client: TestClient) -> None:
    response = client.post(
        "/login", data={"username": USERNAME, "password": "example-wrong"},
        headers={"Origin": ORIGIN},
    )
    assert response.status_code == 401
    assert 'role="alert"' in response.text
    assert "www-authenticate" not in response.headers
    assert _sign_in(client, "//other.example.test").headers["location"] == "/"


def test_login_limits_repeated_attempts(client: TestClient) -> None:
    for _ in range(10):
        response = client.post("/login", headers={"Origin": ORIGIN}, data={"username": USERNAME})
        assert response.status_code == 401
    response = _sign_in(client)
    assert response.status_code == 429
    assert response.headers["retry-after"] == "60"
    assert COOKIE not in client.cookies


def test_enabled_login_fails_closed_with_missing_configuration(monkeypatch) -> None:
    monkeypatch.setenv("REPOPULSE_LOGIN_MODE", "form")
    for name in ("ORIGIN", "USERNAME", "VERIFIER"):
        monkeypatch.delenv(f"REPOPULSE_LOGIN_{name}", raising=False)
    with pytest.raises(RuntimeError, match="Invalid RepoPulse login configuration"):
        LoginAccess.from_environment()
