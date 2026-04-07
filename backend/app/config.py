from pydantic_settings import BaseSettings
from typing import Literal
import os


class Settings(BaseSettings):
    ai_provider: Literal["claude", "gemini", "claude-cli"] = "claude"
    anthropic_api_key: str = ""
    gemini_api_key: str = ""
    database_url: str = "sqlite:///data/expenses.db"
    upload_dir: str = "data/receipts"
    max_upload_size_mb: int = 10
    claude_bridge_url: str = "http://host.docker.internal:5001"
    liteparse_url: str = "http://liteparse:3001"
    tag_image_dir: str = "data/tag-images"
    cors_origins: str = "*"

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()

os.makedirs(settings.upload_dir, exist_ok=True)
os.makedirs(settings.tag_image_dir, exist_ok=True)
os.makedirs(os.path.dirname(settings.database_url.replace("sqlite:///", "")), exist_ok=True)
