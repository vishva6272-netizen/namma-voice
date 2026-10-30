from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from app.schemas.issue import IssueOut
from app.schemas.collaboration import CollaborationOut, InvitationOut, TaskOut
from app.schemas.volunteer import VolunteerApplicationOut, VolunteerOpportunityOut

class CategoryCount(BaseModel):
    category_id: int
    name: str
    name_ta: str
    count: int

class StatusCount(BaseModel):
    status: str
    count: int

class CitizenDashboardOut(BaseModel):
    total_reported: int
    total_in_progress: int
    total_resolved: int
    recent_reports: List[IssueOut]
    followed_issues: List[IssueOut]
    volunteer_applications: List[VolunteerApplicationOut]
    unread_notifications_count: int

class PartnerDashboardOut(BaseModel):
    org_id: Optional[int] = None
    org_name: Optional[str] = None
    verification_status: Optional[str] = None
    active_collaborations: List[CollaborationOut]
    pending_invitations: List[InvitationOut]
    urgent_tasks: List[TaskOut]
    volunteer_opportunities_count: int
    total_contributions_count: int

class ModeratorDashboardOut(BaseModel):
    pending_flags_count: int
    pending_issues_review_count: int
    flagged_items: List[Dict[str, Any]]
    under_review_issues: List[IssueOut]

class AdminDashboardOut(BaseModel):
    total_users: int
    total_citizens: int
    total_partners: int
    total_organisations: int
    verified_organisations: int
    total_issues: int
    resolved_issues: int
    active_collaborations: int
    total_volunteer_applications: int
    total_resource_contributions: int
    status_distribution: List[StatusCount]
    category_distribution: List[CategoryCount]

