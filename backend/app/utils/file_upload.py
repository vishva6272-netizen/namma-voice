import os
import uuid
from pathlib import Path
from fastapi import UploadFile, HTTPException, status
from PIL import Image
import io
from app.core.config import settings

def save_uploaded_image(file: UploadFile) -> dict:
    # 1. Check content type declared
    if file.content_type not in settings.ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image type: {file.content_type}. Allowed: {settings.ALLOWED_IMAGE_TYPES}"
        )

    # 2. Read bytes and check size
    contents = file.file.read()
    file_size = len(contents)
    max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
    if file_size > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File exceeds maximum allowed size of {settings.MAX_FILE_SIZE_MB}MB"
        )

    # 3. Verify actual image payload using Pillow
    try:
        image = Image.open(io.BytesIO(contents))
        image.verify() # Validates image integrity and structure
        img_format = image.format.lower()
        if img_format not in ["jpeg", "jpg", "png", "webp"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File payload is not a valid JPEG/PNG/WebP image (detected: {img_format})"
            )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Corrupt or invalid image file: {str(e)}"
        )

    # 4. Generate safe server-side filename
    ext = ".jpg" if img_format in ["jpeg", "jpg"] else f".{img_format}"
    safe_filename = f"{uuid.uuid4().hex}{ext}"

    # 5. Ensure uploads dir exists
    upload_path = Path(settings.UPLOAD_DIR)
    upload_path.mkdir(parents=True, exist_ok=True)
    destination = upload_path / safe_filename

    # 6. Save image safely to disk
    with open(destination, "wb") as f:
        f.write(contents)

    return {
        "file_url": f"/uploads/{safe_filename}",
        "file_name": file.filename or safe_filename,
        "file_type": file.content_type,
        "file_size": file_size
    }

