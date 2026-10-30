from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timezone
from pydantic import BaseModel
from app.core.database import get_db
from app.models.user import User
from app.models.organisation import Organisation, OrganisationVerificationRequest
from app.models.issue import ContentFlag, Issue, IssueComment
from app.models.audit import AuditLog
from app.models.enums import UserRole, VerificationStatus, FlagStatus
from app.schemas.user import UserOut
from app.schemas.organisation import VerificationRequestOut, VerificationDecision
from app.schemas.issue import ContentFlagOut
from app.services.auth_service import require_roles
from app.services.audit_service import log_audit
from app.services.notification_service import create_notification

router = APIRouter()

class UserRoleUpdate(BaseModel):
    role: UserRole

class FlagReviewRequest(BaseModel):
    decision: FlagStatus # REVIEWED or DISMISSED
    action_taken: Optional[str] = None # e.g. "HIDDEN", "DISMISSED"

@router.get("/users", response_model=List[UserOut])
def get_users(
    role: Optional[UserRole] = None,
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(require_roles([UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    return query.offset(skip).limit(limit).all()

@router.patch("/users/{user_id}/role", response_model=UserOut)
def update_user_role(
    user_id: int,
    req: UserRoleUpdate,
    current_user: User = Depends(require_roles([UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    old_role = user.role
    user.role = req.role
    db.commit()
    db.refresh(user)

    log_audit(
        db=db,
        action="USER_ROLE_CHANGE",
        actor_id=current_user.id,
        target_type="USER",
        target_id=user.id,
        details=f"Changed role from {old_role.value} to {req.role.value}"
    )

    create_notification(
        db=db,
        user_id=user.id,
        title="Role Updated",
        message=f"Your account role has been updated to {req.role.value} by an administrator.",
        link="/dashboard",
        notif_type="SYSTEM"
    )

    return user

@router.get("/verifications", response_model=List[VerificationRequestOut])
def get_verification_requests(
    current_user: User = Depends(require_roles([UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    return db.query(OrganisationVerificationRequest).order_by(
        OrganisationVerificationRequest.created_at.desc()
    ).all()

@router.post("/verifications/{verif_id}/decide", response_model=VerificationRequestOut)
def decide_verification(
    verif_id: int,
    req: VerificationDecision,
    current_user: User = Depends(require_roles([UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    v_req = db.query(OrganisationVerificationRequest).filter(
        OrganisationVerificationRequest.id == verif_id
    ).first()
    if not v_req:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Verification request not found.")

    v_req.status = req.status
    v_req.admin_feedback = req.admin_feedback
    v_req.reviewed_by_id = current_user.id
    v_req.updated_at = datetime.now(timezone.utc)

    # Update organisation
    org = v_req.organisation
    org.verification_status = req.status

    db.commit()
    db.refresh(v_req)

    log_audit(
        db=db,
        action="ORG_VERIFICATION_DECISION",
        actor_id=current_user.id,
        target_type="ORGANISATION",
        target_id=org.id,
        details=f"Verification set to {req.status.value}. Note: {req.admin_feedback}"
    )

    create_notification(
        db=db,
        user_id=v_req.submitted_by_id,
        title=f"Organisation Verification {req.status.value}",
        message=f"Your organisation '{org.name}' verification was {req.status.value.lower()}.",
        link="/partner/profile",
        notif_type="VERIFICATION"
    )

    return v_req

@router.get("/flags", response_model=List[ContentFlagOut])
def get_flags(
    current_user: User = Depends(require_roles([UserRole.MODERATOR, UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    return db.query(ContentFlag).order_by(ContentFlag.created_at.desc()).all()

@router.post("/flags/{flag_id}/review", response_model=ContentFlagOut)
def review_flag(
    flag_id: int,
    req: FlagReviewRequest,
    current_user: User = Depends(require_roles([UserRole.MODERATOR, UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    flag = db.query(ContentFlag).filter(ContentFlag.id == flag_id).first()
    if not flag:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Content flag not found.")

    flag.status = req.decision
    flag.reviewed_by_id = current_user.id
    flag.updated_at = datetime.now(timezone.utc)

    # If action_taken is HIDDEN and target is comment
    if req.action_taken == "HIDDEN" and flag.target_type == "COMMENT":
        comment = db.query(IssueComment).filter(IssueComment.id == flag.target_id).first()
        if comment:
            comment.is_flagged = True

    db.commit()
    db.refresh(flag)

    log_audit(
        db=db,
        action="FLAG_REVIEWED",
        actor_id=current_user.id,
        target_type="CONTENT_FLAG",
        target_id=flag.id,
        details=f"Decided {req.decision.value}, action: {req.action_taken}"
    )

    return flag

@router.get("/audit-logs")
def get_audit_logs(
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(require_roles([UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).offset(skip).limit(limit).all()
    result = []
    for l in logs:
        result.append({
            "id": l.id,
            "action": l.action,
            "actor_id": l.actor_id,
            "actor_name": l.actor.full_name if l.actor else "System",
            "target_type": l.target_type,
            "target_id": l.target_id,
            "details": l.details,
            "ip_address": l.ip_address,
            "created_at": l.created_at.isoformat()
        })
    return result

