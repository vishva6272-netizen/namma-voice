from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, status
from app.utils.file_upload import save_uploaded_image
from app.models.user import User
from app.services.auth_service import get_current_user

router = APIRouter()

@router.post("/image")
def upload_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    try:
        result = save_uploaded_image(file)
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process file upload: {str(e)}"
        )

