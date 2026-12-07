"""Uniform error body: {"error": {"code": "...", "message": {"ar": "...", "en": "..."}}}."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

log = logging.getLogger("telsense.errors")


class ApiError(Exception):
    def __init__(self, status: int, code: str, message_en: str, message_ar: str):
        super().__init__(message_en)
        self.status, self.code, self.message_en, self.message_ar = (
            status,
            code,
            message_en,
            message_ar,
        )


def error_body(code: str, message_en: str, message_ar: str, **extra) -> dict:
    return {
        "error": {
            "code": code,
            "message": {"ar": message_ar, "en": message_en},
            **extra,
        }
    }


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    async def _api_error(_: Request, exc: ApiError) -> JSONResponse:
        return JSONResponse(
            error_body(exc.code, exc.message_en, exc.message_ar), status_code=exc.status
        )

    @app.exception_handler(RequestValidationError)
    async def _validation(_: Request, exc: RequestValidationError) -> JSONResponse:
        details = [
            {"loc": list(e.get("loc", [])), "msg": e.get("msg", "")}
            for e in exc.errors()
        ]
        body = error_body(
            "validation_error", "Invalid request.", "الطلب غير صالح.", details=details
        )
        return JSONResponse(body, status_code=422)

    @app.exception_handler(Exception)
    async def _unhandled(request: Request, exc: Exception) -> JSONResponse:
        log.exception("unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse(
            error_body(
                "internal_error", "Internal server error.", "خطأ داخلي في الخادم."
            ),
            500,
        )
