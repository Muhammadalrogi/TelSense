"""Routes: /api/customers, /api/customers/{id}, /api/customers/{id}/usage (#B7). Router is registered (and auth-protected) in app/main.py."""

from fastapi import APIRouter

router = APIRouter(tags=["customers"])
