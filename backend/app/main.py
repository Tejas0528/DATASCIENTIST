"""LiveBoard AI FastAPI entrypoint."""

from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from slowapi.util import get_remote_address

from app.core.config import get_settings
from app.database.collections import ensure_indexes
from app.database.connection import check_database_health, close_database
from app.routers import (
    analytics,
    auth,
    chatbot,
    datasets,
    forecasting,
    insights,
    recommendations,
    reports,
)
from app.utils.logging_config import setup_logging

settings = get_settings()
setup_logging(debug=settings.DEBUG)
logger = logging.getLogger("liveboard.main")

limiter = Limiter(key_func=get_remote_address, default_limits=["240/minute"])


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize database indexes on startup and release resources on shutdown."""
    try:
        ensure_indexes()
        logger.info("LiveBoard AI backend initialized successfully.")
    except Exception as exc:
        logger.warning("Index initialization deferred/skipped: %s", exc)
    yield
    close_database()


app = FastAPI(
    title="LiveBoard AI API",
    description="AI-Powered Business Intelligence, Analytics, Forecasting & Reporting Platform",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)


@app.exception_handler(Exception)
async def global_exception_handler(_request: Request, exc: Exception):
    """Return safe, non-leaking JSON error responses for unhandled exceptions."""
    logger.exception("Unhandled server error: %s", exc)
    return JSONResponse(
        status_code=500,
        content={"success": False, "detail": "An unexpected internal error occurred."},
    )


@app.get("/api/health", tags=["Health"])
def health_check():
    """Health check endpoint verifying API and MongoDB status."""
    db_status = check_database_health()
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "database": db_status,
    }


api_prefix = settings.API_PREFIX.rstrip("/")
app.include_router(auth.router, prefix=api_prefix)
app.include_router(datasets.router, prefix=api_prefix)
app.include_router(analytics.router, prefix=api_prefix)
app.include_router(insights.router, prefix=api_prefix)
app.include_router(recommendations.router, prefix=api_prefix)
app.include_router(forecasting.router, prefix=api_prefix)
app.include_router(chatbot.router, prefix=api_prefix)
app.include_router(reports.router, prefix=api_prefix)

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://datascientist-flame.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
