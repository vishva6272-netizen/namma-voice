from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models.enums import CollabStatus, InvitationStatus, TaskStatus, TaskPriority, ResourceType, FulfilmentStatus

class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    priority: TaskPriority = TaskPriority.MEDIUM
    due_date: Optional[datetime] = None
    assigned_to_user_id: Optional[int] = None

class TaskCreate(TaskBase):
    pass

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[TaskPriority] = None
    status: Optional[TaskStatus] = None
    due_date: Optional[datetime] = None
    assigned_to_user_id: Optional[int] = None

class TaskOut(TaskBase):
    id: int
    collaboration_id: int
    status: TaskStatus
    assigned_to_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class ResourceContributionCreate(BaseModel):
    resource_type: ResourceType
    description: str
    quantity_or_hours: Optional[str] = None

class ResourceContributionUpdate(BaseModel):
    fulfilment_status: FulfilmentStatus
    description: Optional[str] = None
    quantity_or_hours: Optional[str] = None

class ResourceContributionOut(BaseModel):
    id: int
    collaboration_id: int
    contributor_org_id: Optional[int] = None
    contributor_org_name: Optional[str] = None
    contributor_user_id: Optional[int] = None
    contributor_user_name: Optional[str] = None
    resource_type: ResourceType
    description: str
    quantity_or_hours: Optional[str] = None
    fulfilment_status: FulfilmentStatus
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class InvitationCreate(BaseModel):
    issue_id: int
    recipient_org_id: int
    message: Optional[str] = None

class InvitationDecision(BaseModel):
    status: InvitationStatus # ACCEPTED or DECLINED
    response_note: Optional[str] = None

class InvitationOut(BaseModel):
    id: int
    collaboration_id: Optional[int] = None
    issue_id: int
    issue_title: Optional[str] = None
    sender_id: int
    sender_name: Optional[str] = None
    recipient_org_id: int
    recipient_org_name: Optional[str] = None
    status: InvitationStatus
    message: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class CollaborationMemberOut(BaseModel):
    id: int
    organisation_id: int
    organisation_name: str
    role: str
    joined_at: datetime

    class Config:
        from_attributes = True

class CollaborationCreate(BaseModel):
    issue_id: int
    lead_org_id: int
    title: str
    objective: str
    internal_notes: Optional[str] = None

class CollaborationOut(BaseModel):
    id: int
    issue_id: int
    issue_title: Optional[str] = None
    lead_org_id: int
    lead_org_name: Optional[str] = None
    title: str
    objective: str
    status: CollabStatus
    completion_evidence: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    members_count: Optional[int] = 1
    tasks_count: Optional[int] = 0
    completed_tasks_count: Optional[int] = 0

    class Config:
        from_attributes = True

class CollaborationDetailOut(CollaborationOut):
    internal_notes: Optional[str] = None
    members: List[CollaborationMemberOut] = []
    tasks: List[TaskOut] = []
    contributions: List[ResourceContributionOut] = []

class MatchRecommendationOut(BaseModel):
    organisation_id: int
    organisation_name: str
    org_type: str
    areas_served: str
    expertise: str
    available_resources: str
    verification_status: str
    match_score: int # 0 to 100
    factors: dict # explanation breakdown
    explanation: str

