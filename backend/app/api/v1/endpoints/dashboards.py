from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Dict, Any
from app.core.database import get_db
from app.models.user import User
from app.models.organisation import Organisation, OrganisationMember
from app.models.issue import Issue, IssueFollow, IssueCategory, ContentFlag
from app.models.collaboration import Collaboration, CollaborationMember, CollaborationInvitation, Task, ResourceContribution
from app.models.volunteer import VolunteerOpportunity, VolunteerApplication
from app.models.notification import Notification
from app.models.enums import UserRole, IssueStatus, VerificationStatus, CollabStatus, TaskStatus, VolunteerAppStatus, FlagStatus
from app.schemas.dashboard import (
    CitizenDashboardOut,
    PartnerDashboardOut,
    ModeratorDashboardOut,
    AdminDashboardOut
)
from app.api.v1.endpoints.issues import serialize_issue
from app.api.v1.endpoints.collaborations import serialize_collab
from app.services.auth_service import get_current_user, require_roles

router = APIRouter()

@router.get("/public-stats")
def get_public_stats(db: Session = Depends(get_db)):
    total_issues = db.query(Issue).count()
    resolved_issues = db.query(Issue).filter(Issue.status == IssueStatus.RESOLVED).count()
    in_progress_issues = db.query(Issue).filter(Issue.status == IssueStatus.IN_PROGRESS).count()
    verified_orgs = db.query(Organisation).filter(Organisation.verification_status == VerificationStatus.VERIFIED).count()
    active_collaborations = db.query(Collaboration).filter(Collaboration.status == CollabStatus.ACTIVE).count()
    total_volunteers = db.query(VolunteerApplication).filter(VolunteerApplication.status == VolunteerAppStatus.ACCEPTED).count()

    return {
        "total_issues": total_issues,
        "resolved_issues": resolved_issues,
        "in_progress_issues": in_progress_issues,
        "verified_organisations": verified_orgs,
        "active_collaborations": active_collaborations,
        "active_volunteers": total_volunteers,
    }

@router.get("/citizen", response_model=CitizenDashboardOut)
def get_citizen_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    my_issues = db.query(Issue).filter(Issue.citizen_id == current_user.id).order_by(Issue.created_at.desc()).all()
    total_reported = len(my_issues)
    total_in_progress = len([i for i in my_issues if i.status == IssueStatus.IN_PROGRESS])
    total_resolved = len([i for i in my_issues if i.status == IssueStatus.RESOLVED])

    # Followed issues
    followed_records = db.query(IssueFollow).filter(IssueFollow.user_id == current_user.id).all()
    followed_issue_ids = [f.issue_id for f in followed_records]
    followed_issues = db.query(Issue).filter(Issue.id.in_(followed_issue_ids)).all() if followed_issue_ids else []

    # Volunteer applications
    v_apps = db.query(VolunteerApplication).filter(VolunteerApplication.user_id == current_user.id).all()
    v_apps_serialized = [
        {
            "id": a.id,
            "opportunity_id": a.opportunity_id,
            "opportunity_title": a.opportunity.title if a.opportunity else None,
            "user_id": a.user_id,
            "user_name": current_user.full_name,
            "user_email": current_user.email,
            "status": a.status,
            "message": a.message,
            "created_at": a.created_at,
            "updated_at": a.updated_at
        }
        for a in v_apps
    ]

    unread_notifs = db.query(Notification).filter(Notification.user_id == current_user.id, Notification.is_read == False).count()

    return {
        "total_reported": total_reported,
        "total_in_progress": total_in_progress,
        "total_resolved": total_resolved,
        "recent_reports": [serialize_issue(i, current_user) for i in my_issues[:5]],
        "followed_issues": [serialize_issue(i, current_user) for i in followed_issues[:5]],
        "volunteer_applications": v_apps_serialized,
        "unread_notifications_count": unread_notifs
    }

@router.get("/partner", response_model=PartnerDashboardOut)
def get_partner_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    membership = db.query(OrganisationMember).filter(OrganisationMember.user_id == current_user.id).first()
    org = membership.organisation if membership else None

    org_id = org.id if org else None
    org_name = org.name if org else None
    verification_status = org.verification_status.value if org else "NOT_REGISTERED"

    collabs = []
    invs = []
    tasks = []
    v_opp_count = 0
    contrib_count = 0

    if org_id:
        collab_memberships = db.query(CollaborationMember).filter(CollaborationMember.organisation_id == org_id).all()
        collab_ids = [cm.collaboration_id for cm in collab_memberships]
        active_collabs = db.query(Collaboration).filter(Collaboration.id.in_(collab_ids), Collaboration.status == CollabStatus.ACTIVE).all() if collab_ids else []
        collabs = [serialize_collab(c) for c in active_collabs]

        pending_invs = db.query(CollaborationInvitation).filter(
            CollaborationInvitation.recipient_org_id == org_id,
            CollaborationInvitation.status == "PENDING"
        ).all()
        invs = [
            {
                "id": inv.id,
                "collaboration_id": inv.collaboration_id,
                "issue_id": inv.issue_id,
                "issue_title": inv.collaboration.issue.title if (inv.collaboration and inv.collaboration.issue) else "Community Issue",
                "sender_id": inv.sender_id,
                "sender_name": inv.sender.full_name if inv.sender else "Civic Member",
                "recipient_org_id": inv.recipient_org_id,
                "recipient_org_name": org_name,
                "status": inv.status,
                "message": inv.message,
                "created_at": inv.created_at
            }
            for inv in pending_invs
        ]

        if collab_ids:
            urgent_tasks = db.query(Task).filter(
                Task.collaboration_id.in_(collab_ids),
                Task.status.in_([TaskStatus.TODO, TaskStatus.IN_PROGRESS])
            ).limit(5).all()
            tasks = [
                {
                    "id": t.id,
                    "collaboration_id": t.collaboration_id,
                    "title": t.title,
                    "description": t.description,
                    "priority": t.priority,
                    "status": t.status,
                    "due_date": t.due_date,
                    "assigned_to_user_id": t.assigned_to_user_id,
                    "assigned_to_name": t.assigned_to.full_name if t.assigned_to else None,
                    "created_at": t.created_at,
                    "updated_at": t.updated_at
                }
                for t in urgent_tasks
            ]

        v_opp_count = db.query(VolunteerOpportunity).filter(VolunteerOpportunity.org_id == org_id).count()
        contrib_count = db.query(ResourceContribution).filter(ResourceContribution.contributor_org_id == org_id).count()

    return {
        "org_id": org_id,
        "org_name": org_name,
        "verification_status": verification_status,
        "active_collaborations": collabs,
        "pending_invitations": invs,
        "urgent_tasks": tasks,
        "volunteer_opportunities_count": v_opp_count,
        "total_contributions_count": contrib_count
    }

@router.get("/moderator", response_model=ModeratorDashboardOut)
def get_moderator_dashboard(
    current_user: User = Depends(require_roles([UserRole.MODERATOR, UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    pending_flags = db.query(ContentFlag).filter(ContentFlag.status == FlagStatus.PENDING).all()
    under_review = db.query(Issue).filter(
        Issue.status.in_([IssueStatus.SUBMITTED, IssueStatus.UNDER_REVIEW])
    ).order_by(Issue.created_at.desc()).limit(15).all()

    flagged_items = []
    for f in pending_flags:
        target_info = f"Issue #{f.target_id}" if f.target_type == "ISSUE" else f"Comment #{f.target_id}"
        flagged_items.append({
            "id": f.id,
            "target_type": f.target_type,
            "target_id": f.target_id,
            "target_info": target_info,
            "reason": f.reason,
            "flagged_by": f.flagged_by.full_name if f.flagged_by else "Citizen",
            "created_at": f.created_at.isoformat()
        })

    return {
        "pending_flags_count": len(pending_flags),
        "pending_issues_review_count": len(under_review),
        "flagged_items": flagged_items,
        "under_review_issues": [serialize_issue(i, current_user) for i in under_review]
    }

@router.get("/admin", response_model=AdminDashboardOut)
def get_admin_dashboard(
    current_user: User = Depends(require_roles([UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    total_users = db.query(User).count()
    total_citizens = db.query(User).filter(User.role == UserRole.CITIZEN).count()
    total_partners = db.query(User).filter(User.role == UserRole.PARTNER).count()
    total_orgs = db.query(Organisation).count()
    verified_orgs = db.query(Organisation).filter(Organisation.verification_status == VerificationStatus.VERIFIED).count()

    total_issues = db.query(Issue).count()
    resolved_issues = db.query(Issue).filter(Issue.status == IssueStatus.RESOLVED).count()
    active_collabs = db.query(Collaboration).filter(Collaboration.status == CollabStatus.ACTIVE).count()
    vol_apps = db.query(VolunteerApplication).count()
    contributions = db.query(ResourceContribution).count()

    # Status distribution
    status_counts = db.query(Issue.status, func.count(Issue.id)).group_by(Issue.status).all()
    status_distribution = [{"status": s.value, "count": count} for s, count in status_counts]

    # Category distribution
    categories = db.query(IssueCategory).all()
    category_distribution = []
    for cat in categories:
        count = db.query(Issue).filter(Issue.category_id == cat.id).count()
        category_distribution.append({
            "category_id": cat.id,
            "name": cat.name,
            "name_ta": cat.name_ta,
            "count": count
        })

    return {
        "total_users": total_users,
        "total_citizens": total_citizens,
        "total_partners": total_partners,
        "total_organisations": total_orgs,
        "verified_organisations": verified_orgs,
        "total_issues": total_issues,
        "resolved_issues": resolved_issues,
        "active_collaborations": active_collabs,
        "total_volunteer_applications": vol_apps,
        "total_resource_contributions": contributions,
        "status_distribution": status_distribution,
        "category_distribution": category_distribution
    }

