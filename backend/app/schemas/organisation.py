from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime
from app.models.enums import OrgType, VerificationStatus

class OrganisationBase(BaseModel):
    name: str
    org_type: OrgType = OrgType.NGO
    description: str
    contact_email: EmailStr
    contact_phone: Optional[str] = None
    website: Optional[str] = None
    logo_url: Optional[str] = None
    areas_served: str
    expertise: str
    available_resources: str
    volunteer_capacity: int = 50

class OrganisationCreate(OrganisationBase):
    pass

class OrganisationUpdate(BaseModel):
    name: Optional[str] = None
    org_type: Optional[OrgType] = None
    description: Optional[str] = None
    contact_email: Optional[EmailStr] = None
    contact_phone: Optional[str] = None
    website: Optional[str] = None
    logo_url: Optional[str] = None
    areas_served: Optional[str] = None
    expertise: Optional[str] = None
    available_resources: Optional[str] = None
    volunteer_capacity: Optional[int] = None

class OrganisationMemberOut(BaseModel):
    id: int
    user_id: int
    role: str
    created_at: datetime

    class Config:
        from_attributes = True

class OrganisationOut(OrganisationBase):
    id: int
    verification_status: VerificationStatus
    is_demo: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class VerificationRequestCreate(BaseModel):
    documentation_note: str

class VerificationDecision(BaseModel):
    status: VerificationStatus
    admin_feedback: Optional[str] = None

class VerificationRequestOut(BaseModel):
    id: int
    org_id: int
    submitted_by_id: int
    documentation_note: str
    status: VerificationStatus
    admin_feedback: Optional[str] = None
    reviewed_by_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

