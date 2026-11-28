from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.config import get_cors_origins, settings, validate_runtime_security
from backend.api.routes import router
from backend.database.connection import init_db

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="OLIVINE - AI-Powered Business Operating System",
    version="1.0.0"
)

# Enable CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(router, prefix="/api")

@app.on_event("startup")
def on_startup():
    validate_runtime_security()
    init_db()

@app.get("/")
def root():
    return {
        "app": settings.PROJECT_NAME,
        "tagline": settings.PROJECT_TAGLINE,
        "docs": "/docs",
        "health": "/api/health"
    }
