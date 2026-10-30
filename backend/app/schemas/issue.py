from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models.enums import IssueStatus, IssuePriority, FlagStatus, VerificationStatus, DamageType, LocationPrecision

class IssueCategoryOut(BaseModel):
    id: int
    slug: str
    name: str
    name_ta: str
    description: Optional[str] = None
    icon: str

    class Config:
        from_attributes = True

class IssueAttachmentOut(BaseModel):
    id: int
    file_url: str
    file_name: str
    file_type: str
    file_size: int
    created_at: datetime

    class Config:
        from_attributes = True

class IssueStatusHistoryOut(BaseModel):
    id: int
    previous_status: Optional[IssueStatus] = None
    new_status: IssueStatus
    changed_by_id: int
    comment: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class IssueCommentCreate(BaseModel):
    content: str

class IssueCommentOut(BaseModel):
    id: int
    user_id: int
    user_name: Optional[str] = None
    content: str
    is_official: bool
    is_flagged: bool
    created_at: datetime

    class Config:
        from_attributes = True

class IssueCreate(BaseModel):
    title: str
    description: str
    category_id: int
    priority: IssuePriority = IssuePriority.MEDIUM
    address: str
    locality: str
    city: str = "Chennai"
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    damage_type: Optional[str] = None
    severity: Optional[IssuePriority] = None
    ai_detected_category: Optional[str] = None
    ai_confidence: Optional[float] = None
    user_confirmed_category: Optional[str] = None
    location_type: Optional[str] = "MANUAL_MAP"
    location_accuracy: Optional[float] = None
    landmark: Optional[str] = None
    is_anonymous: bool = False
    attachment_urls: Optional[List[str]] = []

class IssueUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[int] = None
    priority: Optional[IssuePriority] = None
    damage_type: Optional[str] = None
    severity: Optional[IssuePriority] = None
    address: Optional[str] = None
    locality: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    landmark: Optional[str] = None

class IssueStatusUpdate(BaseModel):
    new_status: IssueStatus
    comment: Optional[str] = None
    duplicate_of_id: Optional[int] = None

class IssueVerificationRequest(BaseModel):
    verification_status: VerificationStatus
    notes: Optional[str] = None

class IssueAssignmentRequest(BaseModel):
    assigned_department: str
    assigned_team: Optional[str] = None
    notes: Optional[str] = None

class IssueProgressUpdateRequest(BaseModel):
    repair_progress: int
    notes: Optional[str] = None

class IssueResolutionRequest(BaseModel):
    resolution_notes: str
    after_image_url: Optional[str] = None

class IssueOut(BaseModel):
    id: int
    reference_id: Optional[str] = None
    title: str
    description: str
    category_id: int
    category_name: Optional[str] = None
    category_name_ta: Optional[str] = None
    priority: IssuePriority
    status: IssueStatus
    damage_type: Optional[str] = None
    severity: Optional[IssuePriority] = None
    ai_detected_category: Optional[str] = None
    ai_confidence: Optional[float] = None
    user_confirmed_category: Optional[str] = None
    address: str
    locality: str
    city: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    location_type: Optional[str] = "MANUAL_MAP"
    location_accuracy: Optional[float] = None
    landmark: Optional[str] = None
    verification_status: Optional[str] = "PENDING"
    verified_at: Optional[datetime] = None
    assigned_department: Optional[str] = None
    assigned_team: Optional[str] = None
    repair_progress: Optional[int] = 0
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
    is_anonymous: bool
    citizen_id: int
    citizen_name: Optional[str] = None
    duplicate_of_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    followers_count: Optional[int] = 0
    comments_count: Optional[int] = 0
    primary_image_url: Optional[str] = None

    class Config:
        from_attributes = True

class IssueDetailOut(IssueOut):
    attachments: List[IssueAttachmentOut] = []
    status_history: List[IssueStatusHistoryOut] = []
    is_followed_by_current_user: Optional[bool] = False
    has_collaboration: Optional[bool] = False
    collaboration_id: Optional[int] = None

class ContentFlagCreate(BaseModel):
    target_type: str # "ISSUE" or "COMMENT"
    target_id: int
    reason: str

class ContentFlagOut(BaseModel):
    id: int
    target_type: str
    target_id: int
    flagged_by_id: int
    reason: str
    status: FlagStatus
    reviewed_by_id: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True

class FeedbackCreate(BaseModel):
    rating: int # 1 to 5
    comments: Optional[str] = None

class FeedbackOut(BaseModel):
    id: int
    issue_id: int
    user_id: int
    rating: int
    comments: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class DuplicateSuggestionOut(BaseModel):
    issue_id: int
    title: str
    locality: str
    status: IssueStatus
    similarity_reason: str

