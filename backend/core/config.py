import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    google_api_key: str = os.getenv("GOOGLE_API_KEY", "")
    upload_dir: str = os.getenv("UPLOAD_DIR", "./uploads")
    vector_store_path: str = os.getenv("VECTOR_STORE_PATH", "./vector_store")
    max_file_size: int = 10 * 1024 * 1024  # 10MB
    allowed_extensions: list = [".pdf", ".docx", ".doc"]
    
    class Config:
        env_file = ".env"

settings = Settings()