from sqlalchemy.orm import Session
from sqlalchemy import or_
from fastapi import HTTPException, status
from typing import List, Optional
from app.models.issue import Issue, IssueStatusHistory, IssueFollow, IssueCategory
from app.models.user import User
from app.models.enums import IssueStatus, UserRole
from app.services.notification_service import create_notification
from app.services.audit_service import log_audit

VALID_TRANSITIONS = {
    IssueStatus.SUBMITTED: [IssueStatus.UNDER_REVIEW, IssueStatus.VERIFIED, IssueStatus.REJECTED, IssueStatus.DUPLICATE],
    IssueStatus.UNDER_REVIEW: [IssueStatus.VERIFIED, IssueStatus.REJECTED, IssueStatus.DUPLICATE, IssueStatus.ON_HOLD],
    IssueStatus.VERIFIED: [IssueStatus.PARTNER_MATCHING, IssueStatus.IN_PROGRESS, IssueStatus.ON_HOLD],
    IssueStatus.PARTNER_MATCHING: [IssueStatus.IN_PROGRESS, IssueStatus.ON_HOLD, IssueStatus.VERIFIED],
    IssueStatus.IN_PROGRESS: [IssueStatus.RESOLVED, IssueStatus.ON_HOLD],
    IssueStatus.ON_HOLD: [IssueStatus.UNDER_REVIEW, IssueStatus.PARTNER_MATCHING, IssueStatus.IN_PROGRESS, IssueStatus.REJECTED],
    IssueStatus.RESOLVED: [IssueStatus.IN_PROGRESS], # Can be reopened by Admin if feedback indicates incomplete
    IssueStatus.REJECTED: [IssueStatus.UNDER_REVIEW],
    IssueStatus.DUPLICATE: [IssueStatus.UNDER_REVIEW],
}

def validate_and_update_issue_status(
    db: Session,
    issue: Issue,
    new_status: IssueStatus,
    current_user: User,
    comment: Optional[str] = None,
    duplicate_of_id: Optional[int] = None
) -> Issue:
    # Check permissions
    if current_user.role == UserRole.CITIZEN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Citizens cannot modify issue status directly."
        )

    if current_user.role == UserRole.PARTNER:
        # Partners can only update issues to IN_PROGRESS, ON_HOLD, or RESOLVED if they are collaborating
        allowed_partner_statuses = [IssueStatus.IN_PROGRESS, IssueStatus.ON_HOLD, IssueStatus.RESOLVED]
        if new_status not in allowed_partner_statuses:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Partners can only transition issues to IN_PROGRESS, ON_HOLD, or RESOLVED."
            )

    # Validate transition
    allowed = VALID_TRANSITIONS.get(issue.status, [])
    if new_status not in allowed and current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status transition from {issue.status.value} to {new_status.value}."
        )

    old_status = issue.status
    issue.status = new_status
    if duplicate_of_id and new_status == IssueStatus.DUPLICATE:
        issue.duplicate_of_id = duplicate_of_id

    # Create status history
    history = IssueStatusHistory(
        issue_id=issue.id,
        previous_status=old_status,
        new_status=new_status,
        changed_by_id=current_user.id,
        comment=comment
    )
    db.add(history)
    db.commit()
    db.refresh(issue)

    # Notify author
    if issue.citizen_id:
        create_notification(
            db=db,
            user_id=issue.citizen_id,
            title=f"Issue Status Updated: {issue.title[:30]}...",
            message=f"Status changed from {old_status.value} to {new_status.value}. {comment or ''}",
            link=f"/issues/{issue.id}",
            notif_type="STATUS_CHANGE"
        )

    # Notify followers
    followers = db.query(IssueFollow).filter(IssueFollow.issue_id == issue.id).all()
    for f in followers:
        if f.user_id != issue.citizen_id:
            create_notification(
                db=db,
                user_id=f.user_id,
                title=f"Followed Issue Update: {issue.title[:30]}...",
                message=f"Status changed to {new_status.value}.",
                link=f"/issues/{issue.id}",
                notif_type="STATUS_CHANGE"
            )

    log_audit(
        db=db,
        action="ISSUE_STATUS_UPDATE",
        actor_id=current_user.id,
        target_type="ISSUE",
        target_id=issue.id,
        details=f"From {old_status.value} to {new_status.value}. Reason: {comment}"
    )

    return issue

def find_duplicate_suggestions(db: Session, title: str, category_id: int, locality: str, current_issue_id: Optional[int] = None):
    # Simple heuristic: same locality or same category with overlapping words
    query = db.query(Issue).filter(
        Issue.status.notin_([IssueStatus.REJECTED, IssueStatus.DUPLICATE])
    )
    if current_issue_id:
        query = query.filter(Issue.id != current_issue_id)
    
    candidates = query.filter(
        or_(
            Issue.locality.ilike(f"%{locality}%"),
            Issue.category_id == category_id
        )
    ).all()

    suggestions = []
    keywords = set([w.lower() for w in title.split() if len(w) > 3])

    for c in candidates:
        candidate_words = set([w.lower() for w in c.title.split() if len(w) > 3])
        common = keywords.intersection(candidate_words)
        same_loc = c.locality.lower() == locality.lower()

        if same_loc and len(common) > 0:
            suggestions.append({
                "issue_id": c.id,
                "title": c.title,
                "locality": c.locality,
                "status": c.status,
                "similarity_reason": f"Same locality '{locality}' and matching keywords: {', '.join(common)}"
            })
        elif len(common) >= 2:
            suggestions.append({
                "issue_id": c.id,
                "title": c.title,
                "locality": c.locality,
                "status": c.status,
                "similarity_reason": f"Multiple matching keywords: {', '.join(common)}"
            })
    return suggestions[:5]

