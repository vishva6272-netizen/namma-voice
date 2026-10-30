from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models.enums import VolunteerStatus, VolunteerAppStatus

class VolunteerOpportunityCreate(BaseModel):
    collaboration_id: int
    title: str
    description: str
    skills_required: Optional[str] = None
    capacity: int = 10
    location: str
    event_date: Optional[datetime] = None

class VolunteerOpportunityOut(BaseModel):
    id: int
    collaboration_id: int
    org_id: int
    org_name: Optional[str] = None
    title: str
    description: str
    skills_required: Optional[str] = None
    capacity: int
    location: str
    event_date: Optional[datetime] = None
    status: VolunteerStatus
    applied_count: Optional[int] = 0
    accepted_count: Optional[int] = 0
    is_user_applied: Optional[bool] = False
    created_at: datetime

    class Config:
        from_attributes = True

class VolunteerApplicationCreate(BaseModel):
    message: Optional[str] = None

class VolunteerApplicationDecision(BaseModel):
    status: VolunteerAppStatus # ACCEPTED or DECLINED

class VolunteerApplicationOut(BaseModel):
    id: int
    opportunity_id: int
    opportunity_title: Optional[str] = None
    user_id: int
    user_name: Optional[str] = None
    user_email: Optional[str] = None
    status: VolunteerAppStatus
    message: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

