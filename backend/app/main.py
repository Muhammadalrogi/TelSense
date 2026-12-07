from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import __version__, db
from .api import health
from .errors import register_error_handlers
from .settings import get_settings


@asynccontextmanager
async def lifespan(_: FastAPI):
    db.init_db()  # later issues add seeding here when SEED_ON_BOOT is true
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
    for router in (health.router,):
        app.include_router(router, prefix="/api")
    return app


app = create_app()
