"""Optional single-account HTTPS login for the self-hosted web workspace."""

from __future__ import annotations

import hashlib
import hmac
import os
import secrets
import time
from collections import deque
from getpass import getpass
from html import escape
from pathlib import Path
from threading import BoundedSemaphore, Lock
from urllib.parse import parse_qs, urlencode, urlsplit

from fastapi import FastAPI, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse, Response

_COOKIE = "__Host-repopulse-session"
_SESSION_SECONDS = 12 * 60 * 60
_MAX_SESSIONS = 128
_MAX_ATTEMPTS = 10
_ATTEMPT_WINDOW = 60
_BODY_LIMIT = 8192
_PUBLIC_READ = frozenset({
    "/health", "/api/v1/login/ready", "/login.css", "/brand/repopulse-mark.svg", "/favicon.svg",
})
_MACHINE_REQUESTS = frozenset({
    ("GET", "/api/v1/operator/maintenance"),
    ("POST", "/api/v1/operator/maintenance/enter"),
    ("POST", "/api/v1/operator/maintenance/exit"),
    ("POST", "/api/v1/webhooks/gitea"),
})
_LOGIN_HEADERS = {
    "Cache-Control": "no-store",
    "Content-Security-Policy": (
        "default-src 'none'; style-src 'self'; img-src 'self'; "
        "form-action 'self'; frame-ancestors 'none'; base-uri 'none'"
    ),
    "Referrer-Policy": "same-origin",
}


def _derive(value: bytes, salt: bytes) -> bytes:
    return hashlib.scrypt(value, salt=salt, n=32768, r=8, p=1, maxmem=64 * 1024**2, dklen=32)


def password_verifier(value: str) -> str:
    password = value.encode("utf-8")
    if not password or len(password) > 1024:
        raise ValueError("Password must contain 1–1024 bytes.")
    salt = secrets.token_bytes(16)
    return f"scrypt:{salt.hex()}:{_derive(password, salt).hex()}"


def _redirect_target(value: str) -> str:
    if not value.startswith("/") or value.startswith("//") or "\\" in value:
        return "/"
    if len(value) > 2048 or any(character.isspace() or ord(character) < 32 for character in value):
        return "/"
    parts = urlsplit(value)
    first_segment = parts.path.lstrip("/").split("/", 1)[0].casefold()
    if first_segment in {"login", "logout", "api"} or "%" in first_segment:
        return "/"
    return value


class LoginAccess:
    def __init__(self, *, origin: str, username: str, verifier: str) -> None:
        try:
            parts = urlsplit(origin)
            algorithm, salt, digest = verifier.split(":")
            self.salt = bytes.fromhex(salt)
            self.digest = bytes.fromhex(digest)
            if (
                parts.scheme != "https" or not parts.hostname or parts.path
                or parts.query or parts.fragment or parts.username is not None
                or origin != f"https://{parts.netloc}"
                or not username or len(username.encode("utf-8")) > 256
                or algorithm != "scrypt" or len(self.salt) != 16 or len(self.digest) != 32
            ):
                raise ValueError
            _ = parts.port  # Validate the configured port.
        except ValueError:
            raise RuntimeError("Invalid RepoPulse login configuration") from None
        self.origin = origin
        self.username = username.encode("utf-8")
        self._lock = Lock()
        self._verification_slots = BoundedSemaphore(2)
        self._attempts: deque[float] = deque()
        self._sessions: dict[str, float] = {}

    @classmethod
    def from_environment(cls) -> LoginAccess | None:
        mode = os.getenv("REPOPULSE_LOGIN_MODE", "proxy")
        if mode == "proxy":
            return None
        if mode != "form":
            raise RuntimeError("REPOPULSE_LOGIN_MODE must be proxy or form")
        return cls(
            origin=os.getenv("REPOPULSE_LOGIN_ORIGIN", ""),
            username=os.getenv("REPOPULSE_LOGIN_USERNAME", ""),
            verifier=os.getenv("REPOPULSE_LOGIN_VERIFIER", ""),
        )

    def verify(self, username: str, value: str) -> bool | None:
        """Return None when the bounded account-wide attempt limit is reached."""
        with self._lock:
            now = time.monotonic()
            while self._attempts and self._attempts[0] <= now - _ATTEMPT_WINDOW:
                self._attempts.popleft()
            if len(self._attempts) >= _MAX_ATTEMPTS or not self._verification_slots.acquire(False):
                return None
            self._attempts.append(now)
        try:
            value_bytes = value.encode("utf-8")
            if len(value_bytes) > 1024:
                return False
            digest = _derive(value_bytes, self.salt)
            return hmac.compare_digest(digest, self.digest) and hmac.compare_digest(
                username.encode("utf-8"), self.username
            )
        finally:
            self._verification_slots.release()

    def _active(self, key: str | None) -> bool:
        if key is None:
            return False
        with self._lock:
            return self._sessions.get(key, 0) > time.monotonic()

    def _issue(self, replace: str | None) -> str:
        key = secrets.token_urlsafe(32)
        with self._lock:
            now = time.monotonic()
            self._sessions = {
                session: expiry for session, expiry in self._sessions.items()
                if expiry > now and session != replace
            }
            if len(self._sessions) >= _MAX_SESSIONS:
                self._sessions.pop(next(iter(self._sessions)))
            self._sessions[key] = now + _SESSION_SECONDS
        return key

    def install(self, app: FastAPI) -> None:
        directory = Path(__file__).parent
        template = (directory / "login.html").read_text(encoding="utf-8")
        css = (directory / "login.css").read_bytes()

        @app.get("/api/v1/login/ready", include_in_schema=False)
        def ready() -> Response:
            return Response(status_code=204, headers={"Cache-Control": "no-store"})

        def display(target: str, *, error: str = "", status_code: int = 200) -> HTMLResponse:
            feedback = f'<p class="feedback" role="alert">{escape(error)}</p>' if error else ""
            body = template.replace("@@ERROR@@", feedback).replace("@@NEXT@@", escape(target, quote=True))
            headers = dict(_LOGIN_HEADERS)
            if status_code == 429:
                headers["Retry-After"] = str(_ATTEMPT_WINDOW)
            return HTMLResponse(body, status_code=status_code, headers=headers)

        @app.get("/login.css", include_in_schema=False)
        def stylesheet() -> Response:
            return Response(css, media_type="text/css", headers={"Cache-Control": "no-cache"})

        @app.get("/login", include_in_schema=False)
        def show_login(request: Request) -> Response:
            target = _redirect_target(request.query_params.get("next", "/"))
            if self._active(request.cookies.get(_COOKIE)):
                return RedirectResponse(target, status_code=303, headers=_LOGIN_HEADERS)
            return display(target)

        @app.post("/login", include_in_schema=False)
        async def submit_login(request: Request) -> Response:
            if request.headers.get("origin") != self.origin:
                return display("/", error="Open the login page from RepoPulse and try again.", status_code=403)
            if request.headers.get("content-type", "").split(";", 1)[0] != "application/x-www-form-urlencoded":
                return display("/", error="This sign-in request could not be read.", status_code=415)
            body = bytearray()
            async for chunk in request.stream():
                if len(body) + len(chunk) > _BODY_LIMIT:
                    return display("/", error="This sign-in request is too large.", status_code=413)
                body.extend(chunk)
            try:
                fields = parse_qs(body.decode("utf-8"), max_num_fields=3, errors="strict")
            except ValueError:
                return display("/", error="This sign-in request could not be read.", status_code=400)
            target = _redirect_target(fields.get("next", ["/"])[0])
            username = fields.get("username", [""])[0]
            value = fields.get("password", [""])[0]
            verified = await run_in_threadpool(self.verify, username, value)
            if verified is None:
                return display(target, error="Too many sign-in requests. Try again in a minute.", status_code=429)
            if not verified:
                return display(target, error="The username or password is incorrect.", status_code=401)
            response = RedirectResponse(target, status_code=303, headers=_LOGIN_HEADERS)
            response.set_cookie(
                _COOKIE, self._issue(request.cookies.get(_COOKIE)), max_age=_SESSION_SECONDS,
                secure=True, httponly=True, samesite="lax",
            )
            return response

        @app.post("/logout", include_in_schema=False)
        def sign_out(request: Request) -> Response:
            if request.headers.get("origin") != self.origin:
                return JSONResponse({"detail": "Invalid origin."}, status_code=403, headers=_LOGIN_HEADERS)
            with self._lock:
                self._sessions.pop(request.cookies.get(_COOKIE, ""), None)
            response = RedirectResponse("/login", status_code=303, headers=_LOGIN_HEADERS)
            response.delete_cookie(_COOKIE, secure=True, httponly=True, samesite="lax")
            return response

        @app.middleware("http")
        async def require_session(request: Request, call_next):
            path, method = request.url.path, request.method
            safe = method in {"GET", "HEAD"}
            public = path in _PUBLIC_READ or path.startswith("/assets/")
            if (safe and public) or path in {"/login", "/logout"} or (method, path) in _MACHINE_REQUESTS:
                return await call_next(request)
            if not self._active(request.cookies.get(_COOKIE)):
                if path == "/api" or path.startswith("/api/") or not safe:
                    return JSONResponse(
                        {"detail": "Sign in to RepoPulse.", "code": "session_required"},
                        status_code=401, headers={"Cache-Control": "no-store"},
                    )
                target = path + (f"?{request.url.query}" if request.url.query else "")
                return RedirectResponse(
                    "/login?" + urlencode({"next": _redirect_target(target)}),
                    status_code=303, headers={"Cache-Control": "no-store"},
                )
            if not safe and request.headers.get("origin") != self.origin:
                return JSONResponse({"detail": "Invalid origin."}, status_code=403)
            response = await call_next(request)
            response.headers["Cache-Control"] = "private, no-store"
            return response


if __name__ == "__main__":
    print(password_verifier(getpass("RepoPulse password: ")))
