from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.models.volunteer import VolunteerOpportunity, VolunteerApplication
from app.models.collaboration import Collaboration
from app.models.organisation import OrganisationMember
from app.models.user import User
from app.models.enums import VolunteerStatus, VolunteerAppStatus, UserRole
from app.schemas.volunteer import (
    VolunteerOpportunityCreate,
    VolunteerOpportunityOut,
    VolunteerApplicationCreate,
    VolunteerApplicationDecision,
    VolunteerApplicationOut
)
from app.services.auth_service import get_current_user, get_optional_current_user
from app.services.volunteer_service import apply_for_opportunity, decide_volunteer_application
from app.services.audit_service import log_audit

router = APIRouter()

def serialize_opp(opp: VolunteerOpportunity, current_user: Optional[User] = None) -> dict:
    applied_count = len(opp.applications) if opp.applications else 0
    accepted_count = len([a for a in opp.applications if a.status == VolunteerAppStatus.ACCEPTED]) if opp.applications else 0
    is_user_applied = False
    if current_user:
        is_user_applied = any(a.user_id == current_user.id for a in opp.applications) if opp.applications else False

    return {
        "id": opp.id,
        "collaboration_id": opp.collaboration_id,
        "org_id": opp.org_id,
        "org_name": opp.organisation.name if opp.organisation else None,
        "title": opp.title,
        "description": opp.description,
        "skills_required": opp.skills_required,
        "capacity": opp.capacity,
        "location": opp.location,
        "event_date": opp.event_date,
        "status": opp.status,
        "applied_count": applied_count,
        "accepted_count": accepted_count,
        "is_user_applied": is_user_applied,
        "created_at": opp.created_at
    }

@router.get("/opportunities", response_model=List[VolunteerOpportunityOut])
def get_opportunities(
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    opps = db.query(VolunteerOpportunity).order_by(VolunteerOpportunity.created_at.desc()).all()
    return [serialize_opp(o, current_user) for o in opps]

@router.post("/opportunities", response_model=VolunteerOpportunityOut, status_code=status.HTTP_201_CREATED)
def create_opportunity(
    req: VolunteerOpportunityCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    collab = db.query(Collaboration).filter(Collaboration.id == req.collaboration_id).first()
    if not collab:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Collaboration not found.")

    # Check partner role or admin
    if current_user.role not in [UserRole.PARTNER, UserRole.ADMIN]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only partner organisations can create volunteer opportunities.")

    opp = VolunteerOpportunity(
        collaboration_id=req.collaboration_id,
        org_id=collab.lead_org_id,
        title=req.title,
        description=req.description,
        skills_required=req.skills_required,
        capacity=req.capacity,
        location=req.location,
        event_date=req.event_date,
        status=VolunteerStatus.OPEN
    )
    db.add(opp)
    db.commit()
    db.refresh(opp)

    log_audit(db=db, action="VOLUNTEER_OPPORTUNITY_CREATED", actor_id=current_user.id, target_type="VOLUNTEER_OPP", target_id=opp.id)
    return serialize_opp(opp, current_user)

@router.post("/opportunities/{opp_id}/apply", response_model=VolunteerApplicationOut, status_code=status.HTTP_201_CREATED)
def apply_opportunity(
    opp_id: int,
    req: VolunteerApplicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    app = apply_for_opportunity(db=db, opportunity_id=opp_id, user=current_user, message=req.message)
    return {
        "id": app.id,
        "opportunity_id": app.opportunity_id,
        "opportunity_title": app.opportunity.title if app.opportunity else None,
        "user_id": app.user_id,
        "user_name": current_user.full_name,
        "user_email": current_user.email,
        "status": app.status,
        "message": app.message,
        "created_at": app.created_at,
        "updated_at": app.updated_at
    }

@router.get("/my-applications", response_model=List[VolunteerApplicationOut])
def get_my_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    apps = db.query(VolunteerApplication).filter(VolunteerApplication.user_id == current_user.id).all()
    result = []
    for a in apps:
        result.append({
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
        })
    return result

@router.get("/opportunities/{opp_id}/applications", response_model=List[VolunteerApplicationOut])
def get_opportunity_applications(
    opp_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    opp = db.query(VolunteerOpportunity).filter(VolunteerOpportunity.id == opp_id).first()
    if not opp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Opportunity not found.")

    apps = db.query(VolunteerApplication).filter(VolunteerApplication.opportunity_id == opp_id).all()
    result = []
    for a in apps:
        result.append({
            "id": a.id,
            "opportunity_id": a.opportunity_id,
            "opportunity_title": opp.title,
            "user_id": a.user_id,
            "user_name": a.user.full_name if a.user else None,
            "user_email": a.user.email if a.user else None,
            "status": a.status,
            "message": a.message,
            "created_at": a.created_at,
            "updated_at": a.updated_at
        })
    return result

@router.post("/applications/{app_id}/decide", response_model=VolunteerApplicationOut)
def decide_application(
    app_id: int,
    req: VolunteerApplicationDecision,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    app = decide_volunteer_application(db=db, application_id=app_id, decision=req.status, reviewer=current_user)
    return {
        "id": app.id,
        "opportunity_id": app.opportunity_id,
        "opportunity_title": app.opportunity.title if app.opportunity else None,
        "user_id": app.user_id,
        "user_name": app.user.full_name if app.user else None,
        "user_email": app.user.email if app.user else None,
        "status": app.status,
        "message": app.message,
        "created_at": app.created_at,
        "updated_at": app.updated_at
    }

