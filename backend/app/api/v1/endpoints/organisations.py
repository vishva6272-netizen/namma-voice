from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
from app.core.database import get_db
from app.models.organisation import Organisation, OrganisationMember, OrganisationVerificationRequest
from app.models.user import User
from app.models.enums import OrgType, VerificationStatus, UserRole
from app.schemas.organisation import (
    OrganisationCreate,
    OrganisationUpdate,
    OrganisationOut,
    VerificationRequestCreate,
    VerificationRequestOut
)
from app.services.auth_service import get_current_user, require_roles
from app.services.audit_service import log_audit

router = APIRouter()

@router.get("", response_model=List[OrganisationOut])
def get_organisations(
    org_type: Optional[OrgType] = None,
    verification_status: Optional[VerificationStatus] = None,
    area: Optional[str] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    query = db.query(Organisation)
    if org_type:
        query = query.filter(Organisation.org_type == org_type)
    if verification_status:
        query = query.filter(Organisation.verification_status == verification_status)
    if area:
        query = query.filter(Organisation.areas_served.ilike(f"%{area}%"))
    if search:
        search_filter = or_(
            Organisation.name.ilike(f"%{search}%"),
            Organisation.description.ilike(f"%{search}%"),
            Organisation.expertise.ilike(f"%{search}%")
        )
        query = query.filter(search_filter)

    return query.offset(skip).limit(limit).all()

@router.post("", response_model=OrganisationOut, status_code=status.HTTP_201_CREATED)
def create_organisation(
    req: OrganisationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Check duplicate name
    existing = db.query(Organisation).filter(Organisation.name == req.name).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An organisation with this name is already registered."
        )

    org = Organisation(
        name=req.name,
        org_type=req.org_type,
        description=req.description,
        contact_email=req.contact_email,
        contact_phone=req.contact_phone,
        website=req.website,
        logo_url=req.logo_url,
        areas_served=req.areas_served,
        expertise=req.expertise,
        available_resources=req.available_resources,
        volunteer_capacity=req.volunteer_capacity,
        verification_status=VerificationStatus.PENDING,
        is_demo=False
    )
    db.add(org)
    db.flush()

    # Add creator as organisation ADMIN
    membership = OrganisationMember(
        org_id=org.id,
        user_id=current_user.id,
        role="ADMIN"
    )
    db.add(membership)

    # Upgrade user to PARTNER role if currently CITIZEN
    if current_user.role == UserRole.CITIZEN:
        current_user.role = UserRole.PARTNER

    db.commit()
    db.refresh(org)

    log_audit(db=db, action="ORGANISATION_REGISTERED", actor_id=current_user.id, target_type="ORGANISATION", target_id=org.id)
    return org

@router.get("/{org_id}", response_model=OrganisationOut)
def get_organisation(org_id: int, db: Session = Depends(get_db)):
    org = db.query(Organisation).filter(Organisation.id == org_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organisation not found.")
    return org

@router.patch("/{org_id}", response_model=OrganisationOut)
def update_organisation(
    org_id: int,
    req: OrganisationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    org = db.query(Organisation).filter(Organisation.id == org_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organisation not found.")

    # Check permission: User must be org ADMIN or platform ADMIN
    is_org_admin = db.query(OrganisationMember).filter(
        OrganisationMember.org_id == org_id,
        OrganisationMember.user_id == current_user.id,
        OrganisationMember.role == "ADMIN"
    ).first()

    if not is_org_admin and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permission denied to manage this organisation.")

    update_data = req.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(org, field, val)

    db.commit()
    db.refresh(org)
    return org

@router.post("/{org_id}/verify-request", response_model=VerificationRequestOut, status_code=status.HTTP_201_CREATED)
def submit_verification_request(
    org_id: int,
    req: VerificationRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    org = db.query(Organisation).filter(Organisation.id == org_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organisation not found.")

    v_req = OrganisationVerificationRequest(
        org_id=org_id,
        submitted_by_id=current_user.id,
        documentation_note=req.documentation_note,
        status=VerificationStatus.PENDING
    )
    db.add(v_req)
    db.commit()
    db.refresh(v_req)

    log_audit(db=db, action="VERIFICATION_REQUESTED", actor_id=current_user.id, target_type="ORGANISATION", target_id=org_id)
    return v_req

