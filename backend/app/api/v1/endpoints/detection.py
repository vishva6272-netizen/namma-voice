from fastapi import APIRouter, UploadFile, File, HTTPException, status
from app.services.detection_service import (
    run_road_damage_inference,
    get_detection_engine_status,
    SUPPORTED_ROAD_DAMAGE_CATEGORIES
)

router = APIRouter()

@router.get("/status")
def detection_status():
    """Return status of the road damage detection model engine."""
    return get_detection_engine_status()

@router.get("/categories")
def get_damage_categories():
    """Return supported road damage categories with multilingual labels."""
    return SUPPORTED_ROAD_DAMAGE_CATEGORIES

@router.post("/detect")
async def detect_road_damage(file: UploadFile = File(...)):
    """
    Upload a road photo and run available computer vision model detection.
    Validates file type and size cap (5MB).
    Returns real predictions when model weights are configured,
    or returns an honest 'model_not_configured' status with supported categories
    for user confirmation.
    """
    # 1. Validate content type
    allowed_types = ["image/jpeg", "image/png", "image/webp"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file type '{file.content_type}'. Supported types: JPEG, PNG, WebP."
        )

    # 2. Read bytes and validate file size (max 5MB)
    content = await file.read()
    max_size_bytes = 5 * 1024 * 1024
    if len(content) > max_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File size exceeds maximum permitted limit of 5MB."
        )

    result = run_road_damage_inference(content, file.filename or "road_image.jpg")
    return result

