from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import __version__, db
from .api import (
    admin,
    alerts,
    customers,
    health,
    imports,
    market,
    notifications,
    overview,
    pipeline,
    recommendations,
)
from .api import (
    auth as auth_api,
)
from .auth import current_user, require_role
from .errors import register_error_handlers
from .services import seed
from .settings import get_settings


@asynccontextmanager
async def lifespan(_: FastAPI):
    db.init_db()
    if get_settings().seed_on_boot:
        seed.seed_if_empty()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title="TelSense API", version=__version__, lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_methods=["*"],
        allow_headers=["*"],
        allow_credentials=False,
    )
    register_error_handlers(app)
    for router in (
        health.router,
        auth_api.router,
    ):  # public (/auth/me checks its own token)
        app.include_router(router, prefix="/api")
    for router in (
        customers.router,
        overview.router,
        recommendations.router,
        notifications.router,
        alerts.router,
        market.router,
        pipeline.router,
        imports.router,
    ):
        app.include_router(router, prefix="/api", dependencies=[Depends(current_user)])
    app.include_router(
        admin.router, prefix="/api", dependencies=[Depends(require_role("admin"))]
    )
    return app


app = create_app()
