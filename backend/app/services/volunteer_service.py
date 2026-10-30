from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List, Optional
from datetime import datetime, timezone
from app.models.volunteer import VolunteerOpportunity, VolunteerApplication
from app.models.user import User
from app.models.enums import VolunteerStatus, VolunteerAppStatus
from app.services.notification_service import create_notification
from app.services.audit_service import log_audit

def apply_for_opportunity(
    db: Session,
    opportunity_id: int,
    user: User,
    message: Optional[str] = None
) -> VolunteerApplication:
    opp = db.query(VolunteerOpportunity).filter(VolunteerOpportunity.id == opportunity_id).first()
    if not opp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Opportunity not found.")

    if opp.status != VolunteerStatus.OPEN:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This opportunity is no longer open.")

    # Check existing applications
    existing = db.query(VolunteerApplication).filter(
        VolunteerApplication.opportunity_id == opportunity_id,
        VolunteerApplication.user_id == user.id,
        VolunteerApplication.status.in_([VolunteerAppStatus.PENDING, VolunteerAppStatus.ACCEPTED])
    ).first()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You already have an active application for this opportunity."
        )

    # Check capacity limit
    accepted_count = db.query(VolunteerApplication).filter(
        VolunteerApplication.opportunity_id == opportunity_id,
        VolunteerApplication.status == VolunteerAppStatus.ACCEPTED
    ).count()

    if accepted_count >= opp.capacity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This volunteer opportunity has reached maximum capacity."
        )

    app = VolunteerApplication(
        opportunity_id=opportunity_id,
        user_id=user.id,
        status=VolunteerAppStatus.PENDING,
        message=message
    )
    db.add(app)
    db.commit()
    db.refresh(app)

    create_notification(
        db=db,
        user_id=user.id,
        title="Volunteer Application Submitted",
        message=f"You applied for: {opp.title}",
        link="/volunteer",
        notif_type="VOLUNTEER"
    )

    return app

def decide_volunteer_application(
    db: Session,
    application_id: int,
    decision: VolunteerAppStatus,
    reviewer: User
) -> VolunteerApplication:
    app = db.query(VolunteerApplication).filter(VolunteerApplication.id == application_id).first()
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")

    opp = app.opportunity
    if decision == VolunteerAppStatus.ACCEPTED:
        # Check capacity
        accepted_count = db.query(VolunteerApplication).filter(
            VolunteerApplication.opportunity_id == opp.id,
            VolunteerApplication.status == VolunteerAppStatus.ACCEPTED
        ).count()
        if accepted_count >= opp.capacity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot accept: Opportunity capacity is full."
            )

    app.status = decision
    app.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(app)

    create_notification(
        db=db,
        user_id=app.user_id,
        title=f"Volunteer Application {decision.value}",
        message=f"Your volunteer application for '{opp.title}' was {decision.value.lower()}.",
        link="/volunteer",
        notif_type="VOLUNTEER"
    )

    return app

