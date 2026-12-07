"""Routes: /api/overview, /api/segments, /api/regions (#B8). Router is registered (and auth-protected) in app/main.py."""

from fastapi import APIRouter

router = APIRouter(tags=["overview"])
