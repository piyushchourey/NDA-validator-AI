import os
import shutil
from pathlib import Path
from core.config import settings

def ensure_directories():
    """Ensure all required directories exist"""
    directories = [
        settings.upload_dir,
        settings.vector_store_path,
        f"{settings.upload_dir}/approved",
        f"{settings.upload_dir}/pending"
    ]
    
    for directory in directories:
        Path(directory).mkdir(parents=True, exist_ok=True)

def save_uploaded_file(file_content: bytes, filename: str, category: str = "pending") -> str:
    """Save uploaded file to appropriate directory"""
    file_path = os.path.join(settings.upload_dir, category, filename)
    
    with open(file_path, "wb") as buffer:
        buffer.write(file_content)
    
    return file_path

def move_file(source_path: str, target_category: str) -> str:
    """Move file from one category to another"""
    filename = os.path.basename(source_path)
    target_path = os.path.join(settings.upload_dir, target_category, filename)
    
    shutil.move(source_path, target_path)
    return target_path

def delete_file(file_path: str) -> bool:
    """Delete file if it exists"""
    try:
        if os.path.exists(file_path):
            os.remove(file_path)
            return True
        return False
    except Exception:
        return False