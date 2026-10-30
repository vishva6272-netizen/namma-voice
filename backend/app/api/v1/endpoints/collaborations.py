from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timezone
from app.core.database import get_db
from app.models.collaboration import (
    Collaboration,
    CollaborationMember,
    CollaborationInvitation,
    Task,
    ResourceContribution
)
from app.models.organisation import Organisation, OrganisationMember
from app.models.issue import Issue, IssueStatusHistory
from app.models.user import User
from app.models.enums import CollabStatus, InvitationStatus, TaskStatus, IssueStatus, UserRole, FulfilmentStatus
from app.schemas.collaboration import (
    CollaborationCreate,
    CollaborationOut,
    CollaborationDetailOut,
    CollaborationMemberOut,
    InvitationCreate,
    InvitationDecision,
    InvitationOut,
    TaskCreate,
    TaskUpdate,
    TaskOut,
    ResourceContributionCreate,
    ResourceContributionUpdate,
    ResourceContributionOut
)
from app.services.auth_service import get_current_user
from app.services.collaboration_service import (
    create_or_get_collaboration,
    send_invitation,
    respond_to_invitation
)
from app.services.issue_service import validate_and_update_issue_status
from app.services.audit_service import log_audit

router = APIRouter()

def serialize_collab(collab: Collaboration) -> dict:
    return {
        "id": collab.id,
        "issue_id": collab.issue_id,
        "issue_title": collab.issue.title if collab.issue else None,
        "lead_org_id": collab.lead_org_id,
        "lead_org_name": collab.lead_org.name if collab.lead_org else None,
        "title": collab.title,
        "objective": collab.objective,
        "status": collab.status,
        "completion_evidence": collab.completion_evidence,
        "created_at": collab.created_at,
        "updated_at": collab.updated_at,
        "members_count": len(collab.members) if collab.members else 0,
        "tasks_count": len(collab.tasks) if collab.tasks else 0,
        "completed_tasks_count": len([t for t in collab.tasks if t.status == TaskStatus.COMPLETED]) if collab.tasks else 0
    }

@router.get("", response_model=List[CollaborationOut])
def get_collaborations(
    issue_id: Optional[int] = None,
    org_id: Optional[int] = None,
    status: Optional[CollabStatus] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Collaboration)
    if issue_id:
        query = query.filter(Collaboration.issue_id == issue_id)
    if status:
        query = query.filter(Collaboration.status == status)
    if org_id:
        query = query.join(CollaborationMember).filter(CollaborationMember.organisation_id == org_id)

    collabs = query.order_by(Collaboration.created_at.desc()).all()
    return [serialize_collab(c) for c in collabs]

@router.post("", response_model=CollaborationDetailOut, status_code=status.HTTP_201_CREATED)
def start_collaboration(
    req: CollaborationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify user belongs to lead org or is admin
    user_is_member = db.query(OrganisationMember).filter(
        OrganisationMember.org_id == req.lead_org_id,
        OrganisationMember.user_id == current_user.id
    ).first()

    if not user_is_member and current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to start a collaboration on behalf of this organisation."
        )

    collab = create_or_get_collaboration(
        db=db,
        issue_id=req.issue_id,
        lead_org_id=req.lead_org_id,
        title=req.title,
        objective=req.objective,
        user=current_user
    )
    if req.internal_notes:
        collab.internal_notes = req.internal_notes
        db.commit()

    return get_collaboration(collab_id=collab.id, db=db, current_user=current_user)

@router.get("/{collab_id}", response_model=CollaborationDetailOut)
def get_collaboration(
    collab_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    collab = db.query(Collaboration).filter(Collaboration.id == collab_id).first()
    if not collab:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Collaboration not found.")

    res = serialize_collab(collab)

    # Check if user is a member or admin to reveal internal notes
    user_org_ids = [m.org_id for m in db.query(OrganisationMember).filter(OrganisationMember.user_id == current_user.id).all()]
    collab_org_ids = [m.organisation_id for m in collab.members]
    is_collab_member = any(oid in collab_org_ids for oid in user_org_ids) or current_user.role == UserRole.ADMIN

    res["internal_notes"] = collab.internal_notes if is_collab_member else None

    # Members
    res["members"] = [
        {
            "id": m.id,
            "organisation_id": m.organisation_id,
            "organisation_name": m.organisation.name if m.organisation else "Partner",
            "role": m.role,
            "joined_at": m.joined_at
        }
        for m in collab.members
    ]

    # Tasks
    res["tasks"] = [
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
        for t in collab.tasks
    ]

    # Contributions
    res["contributions"] = [
        {
            "id": c.id,
            "collaboration_id": c.collaboration_id,
            "contributor_org_id": c.contributor_org_id,
            "contributor_org_name": c.organisation.name if c.organisation else None,
            "contributor_user_id": c.contributor_user_id,
            "contributor_user_name": c.contributor.full_name if c.contributor else None,
            "resource_type": c.resource_type,
            "description": c.description,
            "quantity_or_hours": c.quantity_or_hours,
            "fulfilment_status": c.fulfilment_status,
            "created_at": c.created_at,
            "updated_at": c.updated_at
        }
        for c in collab.contributions
    ]

    return res

# Invitations
@router.post("/invitations", response_model=InvitationOut, status_code=status.HTTP_201_CREATED)
def invite_partner(
    req: InvitationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in [UserRole.PARTNER, UserRole.MODERATOR, UserRole.ADMIN]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permission denied to send invitations.")

    inv = send_invitation(
        db=db,
        issue_id=req.issue_id,
        sender=current_user,
        recipient_org_id=req.recipient_org_id,
        message=req.message
    )

    return {
        "id": inv.id,
        "collaboration_id": inv.collaboration_id,
        "issue_id": inv.issue_id,
        "issue_title": inv.collaboration.issue.title if (inv.collaboration and inv.collaboration.issue) else "Community Issue",
        "sender_id": inv.sender_id,
        "sender_name": current_user.full_name,
        "recipient_org_id": inv.recipient_org_id,
        "recipient_org_name": inv.recipient_org.name if inv.recipient_org else None,
        "status": inv.status,
        "message": inv.message,
        "created_at": inv.created_at
    }

@router.get("/invitations", response_model=List[InvitationOut])
def list_invitations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Find orgs where current user is a member
    memberships = db.query(OrganisationMember).filter(OrganisationMember.user_id == current_user.id).all()
    user_org_ids = [m.org_id for m in memberships]

    query = db.query(CollaborationInvitation)
    if current_user.role != UserRole.ADMIN:
        query = query.filter(CollaborationInvitation.recipient_org_id.in_(user_org_ids))

    invs = query.order_by(CollaborationInvitation.created_at.desc()).all()

    result = []
    for inv in invs:
        issue = db.query(Issue).filter(Issue.id == inv.issue_id).first()
        result.append({
            "id": inv.id,
            "collaboration_id": inv.collaboration_id,
            "issue_id": inv.issue_id,
            "issue_title": issue.title if issue else "Community Issue",
            "sender_id": inv.sender_id,
            "sender_name": inv.sender.full_name if inv.sender else "Civic Member",
            "recipient_org_id": inv.recipient_org_id,
            "recipient_org_name": inv.recipient_org.name if inv.recipient_org else None,
            "status": inv.status,
            "message": inv.message,
            "created_at": inv.created_at
        })
    return result

@router.post("/invitations/{inv_id}/respond", response_model=InvitationOut)
def respond_invitation_route(
    inv_id: int,
    req: InvitationDecision,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    inv = respond_to_invitation(
        db=db,
        invitation_id=inv_id,
        user=current_user,
        decision=req.status,
        note=req.response_note
    )
    issue = db.query(Issue).filter(Issue.id == inv.issue_id).first()
    return {
        "id": inv.id,
        "collaboration_id": inv.collaboration_id,
        "issue_id": inv.issue_id,
        "issue_title": issue.title if issue else "Community Issue",
        "sender_id": inv.sender_id,
        "sender_name": inv.sender.full_name if inv.sender else "Civic Member",
        "recipient_org_id": inv.recipient_org_id,
        "recipient_org_name": inv.recipient_org.name if inv.recipient_org else None,
        "status": inv.status,
        "message": inv.message,
        "created_at": inv.created_at
    }

# Tasks
@router.post("/{collab_id}/tasks", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(
    collab_id: int,
    req: TaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    collab = db.query(Collaboration).filter(Collaboration.id == collab_id).first()
    if not collab:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Collaboration not found.")

    task = Task(
        collaboration_id=collab_id,
        title=req.title,
        description=req.description,
        priority=req.priority,
        status=TaskStatus.TODO,
        due_date=req.due_date,
        assigned_to_user_id=req.assigned_to_user_id
    )
    db.add(task)
    db.commit()
    db.refresh(task)

    return {
        "id": task.id,
        "collaboration_id": task.collaboration_id,
        "title": task.title,
        "description": task.description,
        "priority": task.priority,
        "status": task.status,
        "due_date": task.due_date,
        "assigned_to_user_id": task.assigned_to_user_id,
        "assigned_to_name": task.assigned_to.full_name if task.assigned_to else None,
        "created_at": task.created_at,
        "updated_at": task.updated_at
    }

@router.patch("/tasks/{task_id}", response_model=TaskOut)
def update_task(
    task_id: int,
    req: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found.")

    if req.title is not None:
        task.title = req.title
    if req.description is not None:
        task.description = req.description
    if req.priority is not None:
        task.priority = req.priority
    if req.status is not None:
        task.status = req.status
    if req.due_date is not None:
        task.due_date = req.due_date
    if req.assigned_to_user_id is not None:
        task.assigned_to_user_id = req.assigned_to_user_id

    task.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(task)

    return {
        "id": task.id,
        "collaboration_id": task.collaboration_id,
        "title": task.title,
        "description": task.description,
        "priority": task.priority,
        "status": task.status,
        "due_date": task.due_date,
        "assigned_to_user_id": task.assigned_to_user_id,
        "assigned_to_name": task.assigned_to.full_name if task.assigned_to else None,
        "created_at": task.created_at,
        "updated_at": task.updated_at
    }

# Resource Contributions
@router.post("/{collab_id}/contributions", response_model=ResourceContributionOut, status_code=status.HTTP_201_CREATED)
def add_contribution(
    collab_id: int,
    req: ResourceContributionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    collab = db.query(Collaboration).filter(Collaboration.id == collab_id).first()
    if not collab:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Collaboration not found.")

    # Find user's org if any
    membership = db.query(OrganisationMember).filter(OrganisationMember.user_id == current_user.id).first()

    contrib = ResourceContribution(
        collaboration_id=collab_id,
        contributor_org_id=membership.org_id if membership else None,
        contributor_user_id=current_user.id,
        resource_type=req.resource_type,
        description=req.description,
        quantity_or_hours=req.quantity_or_hours,
        fulfilment_status=FulfilmentStatus.PLEDGED
    )
    db.add(contrib)
    db.commit()
    db.refresh(contrib)

    return {
        "id": contrib.id,
        "collaboration_id": contrib.collaboration_id,
        "contributor_org_id": contrib.contributor_org_id,
        "contributor_org_name": contrib.organisation.name if contrib.organisation else None,
        "contributor_user_id": contrib.contributor_user_id,
        "contributor_user_name": current_user.full_name,
        "resource_type": contrib.resource_type,
        "description": contrib.description,
        "quantity_or_hours": contrib.quantity_or_hours,
        "fulfilment_status": contrib.fulfilment_status,
        "created_at": contrib.created_at,
        "updated_at": contrib.updated_at
    }

@router.patch("/contributions/{contrib_id}", response_model=ResourceContributionOut)
def update_contribution(
    contrib_id: int,
    req: ResourceContributionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    contrib = db.query(ResourceContribution).filter(ResourceContribution.id == contrib_id).first()
    if not contrib:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contribution not found.")

    if req.fulfilment_status is not None:
        contrib.fulfilment_status = req.fulfilment_status
    if req.description is not None:
        contrib.description = req.description
    if req.quantity_or_hours is not None:
        contrib.quantity_or_hours = req.quantity_or_hours

    contrib.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(contrib)

    return {
        "id": contrib.id,
        "collaboration_id": contrib.collaboration_id,
        "contributor_org_id": contrib.contributor_org_id,
        "contributor_org_name": contrib.organisation.name if contrib.organisation else None,
        "contributor_user_id": contrib.contributor_user_id,
        "contributor_user_name": contrib.contributor.full_name if contrib.contributor else None,
        "resource_type": contrib.resource_type,
        "description": contrib.description,
        "quantity_or_hours": contrib.quantity_or_hours,
        "fulfilment_status": contrib.fulfilment_status,
        "created_at": contrib.created_at,
        "updated_at": contrib.updated_at
    }

