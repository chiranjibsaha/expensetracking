from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import create_db_and_tables
from app.routers import expenses, upload, analytics, tags


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    yield


app = FastAPI(
    title="Expense Tracker API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(expenses.router)
app.include_router(upload.router)
app.include_router(analytics.router)
app.include_router(tags.router)

# Serve uploaded receipt images
app.mount("/receipts", StaticFiles(directory=settings.upload_dir), name="receipts")
app.mount("/tag-images", StaticFiles(directory=settings.tag_image_dir), name="tag-images")


@app.get("/health")
def health_check():
    return {"status": "ok"}
