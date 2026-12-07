"""Routes: /api/recommendations/* (#B9). Router is registered (and auth-protected) in app/main.py."""

from fastapi import APIRouter

router = APIRouter(tags=["recommendations"])
