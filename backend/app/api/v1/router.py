from fastapi import APIRouter
from app.api.v1.endpoints import (
    auth,
    categories,
    issues,
    organisations,
    collaborations,
    volunteers,
    notifications,
    dashboards,
    admin,
    uploads,
    detection
)

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(categories.router, prefix="/categories", tags=["Categories"])
api_router.include_router(issues.router, prefix="/issues", tags=["Issues"])
api_router.include_router(detection.router, prefix="/detection", tags=["Road Damage Detection"])
api_router.include_router(organisations.router, prefix="/organisations", tags=["Organisations"])
api_router.include_router(collaborations.router, prefix="/collaborations", tags=["Collaboration Workspaces"])
api_router.include_router(volunteers.router, prefix="/volunteers", tags=["Volunteers"])
api_router.include_router(notifications.router, prefix="/notifications", tags=["Notifications"])
api_router.include_router(dashboards.router, prefix="/dashboards", tags=["Dashboards & Analytics"])
api_router.include_router(admin.router, prefix="/admin", tags=["Administration & Moderation"])
api_router.include_router(uploads.router, prefix="/uploads", tags=["File Uploads"])

