from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List, Optional
from datetime import datetime, timezone
from app.models.collaboration import (
    Collaboration,
    CollaborationMember,
    CollaborationInvitation,
    Task,
    ResourceContribution
)
from app.models.organisation import Organisation, OrganisationMember
from app.models.issue import Issue
from app.models.user import User
from app.models.enums import CollabStatus, InvitationStatus, TaskStatus, IssueStatus, UserRole
from app.services.notification_service import create_notification
from app.services.audit_service import log_audit

def create_or_get_collaboration(
    db: Session,
    issue_id: int,
    lead_org_id: int,
    title: str,
    objective: str,
    user: User
) -> Collaboration:
    # Check if a collaboration already exists for this issue
    existing = db.query(Collaboration).filter(Collaboration.issue_id == issue_id).first()
    if existing:
        return existing

    collab = Collaboration(
        issue_id=issue_id,
        lead_org_id=lead_org_id,
        title=title,
        objective=objective,
        status=CollabStatus.ACTIVE
    )
    db.add(collab)
    db.flush()

    # Add lead org as member
    lead_member = CollaborationMember(
        collaboration_id=collab.id,
        organisation_id=lead_org_id,
        role="LEAD"
    )
    db.add(lead_member)

    # Update issue status to IN_PROGRESS
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if issue:
        issue.status = IssueStatus.IN_PROGRESS

    db.commit()
    db.refresh(collab)

    log_audit(
        db=db,
        action="COLLABORATION_CREATED",
        actor_id=user.id,
        target_type="COLLABORATION",
        target_id=collab.id,
        details=f"Created initiative '{title}' with lead org ID {lead_org_id}"
    )

    return collab

def send_invitation(
    db: Session,
    issue_id: int,
    sender: User,
    recipient_org_id: int,
    message: Optional[str] = None
) -> CollaborationInvitation:
    # Check if there is already a pending invitation for this recipient org on this issue
    existing_inv = db.query(CollaborationInvitation).filter(
        CollaborationInvitation.issue_id == issue_id,
        CollaborationInvitation.recipient_org_id == recipient_org_id,
        CollaborationInvitation.status == InvitationStatus.PENDING
    ).first()

    if existing_inv:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A pending invitation has already been sent to this organisation for this issue."
        )

    # Check if recipient org exists
    recipient_org = db.query(Organisation).filter(Organisation.id == recipient_org_id).first()
    if not recipient_org:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recipient organisation not found."
        )

    collab = db.query(Collaboration).filter(Collaboration.issue_id == issue_id).first()

    invitation = CollaborationInvitation(
        collaboration_id=collab.id if collab else None,
        issue_id=issue_id,
        sender_id=sender.id,
        recipient_org_id=recipient_org_id,
        status=InvitationStatus.PENDING,
        message=message
    )
    db.add(invitation)
    db.commit()
    db.refresh(invitation)

    # Send notification to organisation members
    members = db.query(OrganisationMember).filter(OrganisationMember.org_id == recipient_org_id).all()
    for m in members:
        create_notification(
            db=db,
            user_id=m.user_id,
            title="New Collaboration Invitation",
            message=f"Your organisation has been invited to collaborate on issue #{issue_id}.",
            link="/partner/invitations",
            notif_type="INVITATION"
        )

    return invitation

def respond_to_invitation(
    db: Session,
    invitation_id: int,
    user: User,
    decision: InvitationStatus,
    note: Optional[str] = None
) -> CollaborationInvitation:
    invitation = db.query(CollaborationInvitation).filter(CollaborationInvitation.id == invitation_id).first()
    if not invitation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invitation not found.")

    if invitation.status != InvitationStatus.PENDING:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invitation is already resolved.")

    # Check that user belongs to recipient organisation or is admin
    user_is_member = db.query(OrganisationMember).filter(
        OrganisationMember.org_id == invitation.recipient_org_id,
        OrganisationMember.user_id == user.id
    ).first()

    if not user_is_member and user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to respond for this organisation."
        )

    invitation.status = decision
    invitation.updated_at = datetime.now(timezone.utc)

    if decision == InvitationStatus.ACCEPTED:
        # Check if collaboration exists, if not create one with recipient as lead
        collab = db.query(Collaboration).filter(Collaboration.issue_id == invitation.issue_id).first()
        issue = db.query(Issue).filter(Issue.id == invitation.issue_id).first()

        if not collab:
            collab = Collaboration(
                issue_id=invitation.issue_id,
                lead_org_id=invitation.recipient_org_id,
                title=f"Action Initiative: {issue.title if issue else 'Community Resolution'}",
                objective=f"Coordinated civic action to resolve {issue.title if issue else 'local problem'}.",
                status=CollabStatus.ACTIVE
            )
            db.add(collab)
            db.flush()
            invitation.collaboration_id = collab.id

            lead_mem = CollaborationMember(
                collaboration_id=collab.id,
                organisation_id=invitation.recipient_org_id,
                role="LEAD"
            )
            db.add(lead_mem)
        else:
            # Check if member already in collab
            existing_member = db.query(CollaborationMember).filter(
                CollaborationMember.collaboration_id == collab.id,
                CollaborationMember.organisation_id == invitation.recipient_org_id
            ).first()
            if not existing_member:
                new_mem = CollaborationMember(
                    collaboration_id=collab.id,
                    organisation_id=invitation.recipient_org_id,
                    role="PARTNER"
                )
                db.add(new_mem)

        # Update issue status to IN_PROGRESS
        if issue and issue.status in [IssueStatus.VERIFIED, IssueStatus.PARTNER_MATCHING]:
            issue.status = IssueStatus.IN_PROGRESS

    db.commit()
    db.refresh(invitation)

    # Notify sender
    create_notification(
        db=db,
        user_id=invitation.sender_id,
        title=f"Invitation {decision.value}",
        message=f"The collaboration invitation for issue #{invitation.issue_id} was {decision.value.lower()}.",
        link=f"/issues/{invitation.issue_id}",
        notif_type="INVITATION"
    )

    return invitation

