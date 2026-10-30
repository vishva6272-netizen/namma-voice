from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, func
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
import math

from app.core.database import get_db
from app.models.issue import (
    Issue,
    IssueCategory,
    IssueAttachment,
    IssueStatusHistory,
    IssueFollow,
    IssueComment,
    ContentFlag,
    Feedback
)
from app.models.user import User
from app.models.enums import IssueStatus, IssuePriority, UserRole, VerificationStatus, DamageType, LocationPrecision
from app.schemas.issue import (
    IssueCreate,
    IssueUpdate,
    IssueStatusUpdate,
    IssueOut,
    IssueDetailOut,
    IssueCommentCreate,
    IssueCommentOut,
    ContentFlagCreate,
    ContentFlagOut,
    FeedbackCreate,
    FeedbackOut,
    DuplicateSuggestionOut,
    IssueVerificationRequest,
    IssueAssignmentRequest,
    IssueProgressUpdateRequest,
    IssueResolutionRequest
)
from app.schemas.collaboration import MatchRecommendationOut
from app.services.auth_service import get_current_user, get_optional_current_user, require_roles
from app.services.issue_service import validate_and_update_issue_status, find_duplicate_suggestions
from app.services.matching_service import get_recommendations_for_issue
from app.services.audit_service import log_audit

router = APIRouter()

def calculate_haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great circle distance in kilometers between two points on Earth."""
    R = 6371.0  # Earth's radius in kilometers
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (math.sin(delta_phi / 2.0) ** 2 +
         math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2)
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return R * c

def serialize_issue(issue: Issue, current_user: Optional[User] = None) -> dict:
    followers_count = len(issue.follows) if issue.follows else 0
    comments_count = len(issue.comments) if issue.comments else 0
    primary_image_url = issue.attachments[0].file_url if (issue.attachments and len(issue.attachments) > 0) else None
    
    # Hide citizen name if anonymous
    citizen_name = "Anonymous Citizen" if issue.is_anonymous else (issue.citizen.full_name if issue.citizen else "Citizen")

    ref_id = issue.reference_id or f"NV-RD-2026-{issue.id:04d}"

    ver_status = issue.verification_status.value if hasattr(issue.verification_status, "value") else str(issue.verification_status or "PENDING")

    return {
        "id": issue.id,
        "reference_id": ref_id,
        "title": issue.title,
        "description": issue.description,
        "category_id": issue.category_id,
        "category_name": issue.category.name if issue.category else None,
        "category_name_ta": issue.category.name_ta if issue.category else None,
        "priority": issue.priority,
        "status": issue.status,
        "damage_type": issue.damage_type,
        "severity": issue.severity or issue.priority,
        "ai_detected_category": issue.ai_detected_category,
        "ai_confidence": issue.ai_confidence,
        "user_confirmed_category": issue.user_confirmed_category,
        "address": issue.address,
        "locality": issue.locality,
        "city": issue.city,
        "latitude": issue.latitude,
        "longitude": issue.longitude,
        "location_type": issue.location_type or ("GPS" if issue.latitude is not None else "UNAVAILABLE"),
        "location_accuracy": issue.location_accuracy,
        "landmark": issue.landmark,
        "verification_status": ver_status,
        "verified_at": issue.verified_at,
        "assigned_department": issue.assigned_department,
        "assigned_team": issue.assigned_team,
        "repair_progress": issue.repair_progress or 0,
        "resolution_notes": issue.resolution_notes,
        "resolved_at": issue.resolved_at,
        "is_anonymous": issue.is_anonymous,
        "citizen_id": issue.citizen_id,
        "citizen_name": citizen_name,
        "duplicate_of_id": issue.duplicate_of_id,
        "created_at": issue.created_at,
        "updated_at": issue.updated_at,
        "followers_count": followers_count,
        "comments_count": comments_count,
        "primary_image_url": primary_image_url
    }

@router.get("", response_model=List[IssueOut])
def get_issues(
    category_id: Optional[int] = None,
    status: Optional[IssueStatus] = None,
    locality: Optional[str] = None,
    search: Optional[str] = None,
    damage_type: Optional[str] = None,
    severity: Optional[IssuePriority] = None,
    verification_status: Optional[VerificationStatus] = None,
    unresolved_only: Optional[bool] = False,
    resolved_only: Optional[bool] = False,
    has_coordinates: Optional[bool] = None,
    min_lat: Optional[float] = None,
    max_lat: Optional[float] = None,
    min_lng: Optional[float] = None,
    max_lng: Optional[float] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    skip: int = 0,
    limit: int = 150,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    query = db.query(Issue)

    # 1. Category and Type Filters
    if category_id:
        query = query.filter(Issue.category_id == category_id)
    if damage_type:
        query = query.filter(Issue.damage_type == damage_type)
    if severity:
        query = query.filter(or_(Issue.severity == severity, Issue.priority == severity))

    # 2. Status Filters
    if status:
        query = query.filter(Issue.status == status)
    if unresolved_only:
        query = query.filter(Issue.status != IssueStatus.RESOLVED)
    elif resolved_only:
        query = query.filter(Issue.status == IssueStatus.RESOLVED)

    if verification_status:
        query = query.filter(Issue.verification_status == verification_status)

    # 3. Locality and Text Search
    if locality:
        query = query.filter(Issue.locality.ilike(f"%{locality}%"))
    if search:
        search_filter = or_(
            Issue.title.ilike(f"%{search}%"),
            Issue.description.ilike(f"%{search}%"),
            Issue.address.ilike(f"%{search}%"),
            Issue.locality.ilike(f"%{search}%"),
            Issue.landmark.ilike(f"%{search}%"),
            Issue.reference_id.ilike(f"%{search}%")
        )
        query = query.filter(search_filter)

    # 4. Coordinate Validity and Map Bounding Box
    if has_coordinates is True:
        query = query.filter(Issue.latitude.isnot(None), Issue.longitude.isnot(None))
    elif has_coordinates is False:
        query = query.filter(or_(Issue.latitude.is_(None), Issue.longitude.is_(None)))

    if min_lat is not None and max_lat is not None:
        query = query.filter(Issue.latitude >= min_lat, Issue.latitude <= max_lat)
    if min_lng is not None and max_lng is not None:
        query = query.filter(Issue.longitude >= min_lng, Issue.longitude <= max_lng)

    # 5. Date Range Filters
    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date.replace("Z", "+00:00"))
            query = query.filter(Issue.created_at >= start_dt)
        except Exception:
            pass

    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date.replace("Z", "+00:00"))
            query = query.filter(Issue.created_at <= end_dt)
        except Exception:
            pass

    query = query.order_by(Issue.created_at.desc())
    issues = query.offset(skip).limit(limit).all()

    return [serialize_issue(i, current_user) for i in issues]

@router.get("/nearby")
def get_nearby_issues(
    latitude: float = Query(..., ge=-90.0, le=90.0, description="Observer latitude"),
    longitude: float = Query(..., ge=-180.0, le=180.0, description="Observer longitude"),
    radius_km: float = Query(10.0, gt=0.0, le=100.0, description="Radius in kilometers"),
    damage_type: Optional[str] = None,
    status: Optional[IssueStatus] = None,
    unresolved_only: bool = False,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    """
    Find road damage reports within a radius (in km) around given coordinates.
    Calculates great-circle distance using Haversine formula and returns sorted results.
    """
    # Rough bounding box filter first for database performance
    lat_delta = radius_km / 111.0
    lon_delta = radius_km / (111.0 * max(0.1, math.cos(math.radians(latitude))))

    query = db.query(Issue).filter(
        Issue.latitude.isnot(None),
        Issue.longitude.isnot(None),
        Issue.latitude >= latitude - lat_delta,
        Issue.latitude <= latitude + lat_delta,
        Issue.longitude >= longitude - lon_delta,
        Issue.longitude <= longitude + lon_delta,
    )

    if damage_type:
        query = query.filter(Issue.damage_type == damage_type)
    if status:
        query = query.filter(Issue.status == status)
    if unresolved_only:
        query = query.filter(Issue.status != IssueStatus.RESOLVED)

    candidates = query.all()
    results = []
    for cand in candidates:
        dist = calculate_haversine_km(latitude, longitude, cand.latitude, cand.longitude)
        if dist <= radius_km:
            serialized = serialize_issue(cand, current_user)
            serialized["distance_km"] = round(dist, 2)
            results.append(serialized)

    results.sort(key=lambda x: x["distance_km"])
    return {
        "center": {"latitude": latitude, "longitude": longitude},
        "radius_km": radius_km,
        "total_found": len(results),
        "issues": results[:limit]
    }

@router.get("/hotspots")
def get_damage_hotspots(
    locality: Optional[str] = None,
    damage_type: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Retrieve real database hotspot analytics:
    - Grouped by locality/area
    - Breakdown by damage category
    - Unresolved vs resolved counts
    - Verified vs pending verification counts
    - Severity distribution
    Honest calculation from real database records.
    """
    base_query = db.query(Issue)
    if locality:
        base_query = base_query.filter(Issue.locality.ilike(f"%{locality}%"))
    if damage_type:
        base_query = base_query.filter(Issue.damage_type == damage_type)

    total_count = base_query.count()
    if total_count == 0:
        return {
            "total_reports": 0,
            "unresolved_count": 0,
            "resolved_count": 0,
            "verified_count": 0,
            "pending_verification_count": 0,
            "localities": [],
            "damage_categories": [],
            "severity_distribution": [],
            "message": "No road damage records match the requested hotspot criteria."
        }

    unresolved_count = base_query.filter(Issue.status != IssueStatus.RESOLVED).count()
    resolved_count = base_query.filter(Issue.status == IssueStatus.RESOLVED).count()
    verified_count = base_query.filter(Issue.verification_status == VerificationStatus.VERIFIED).count()
    pending_ver_count = base_query.filter(Issue.verification_status == VerificationStatus.PENDING).count()

    # Localities breakdown
    loc_rows = (
        db.query(
            Issue.locality,
            func.count(Issue.id).label("total"),
            func.avg(Issue.latitude).label("avg_lat"),
            func.avg(Issue.longitude).label("avg_lng")
        )
        .group_by(Issue.locality)
        .order_by(func.count(Issue.id).desc())
        .limit(15)
        .all()
    )

    localities_data = []
    for loc_name, count, avg_lat, avg_lng in loc_rows:
        unresolved_in_loc = db.query(Issue).filter(
            Issue.locality == loc_name,
            Issue.status != IssueStatus.RESOLVED
        ).count()
        localities_data.append({
            "locality": loc_name,
            "total_reports": count,
            "unresolved_reports": unresolved_in_loc,
            "center_lat": round(avg_lat, 5) if avg_lat is not None else None,
            "center_lng": round(avg_lng, 5) if avg_lng is not None else None
        })

    # Damage Type breakdown
    cat_rows = (
        db.query(Issue.damage_type, func.count(Issue.id))
        .filter(Issue.damage_type.isnot(None))
        .group_by(Issue.damage_type)
        .all()
    )
    damage_categories_data = [{"damage_type": dt, "count": cnt} for dt, cnt in cat_rows]

    # Severity distribution
    sev_rows = (
        db.query(Issue.severity, func.count(Issue.id))
        .group_by(Issue.severity)
        .all()
    )
    severity_distribution = [{"severity": str(s.value if hasattr(s, "value") else s), "count": cnt} for s, cnt in sev_rows]

    return {
        "total_reports": total_count,
        "unresolved_count": unresolved_count,
        "resolved_count": resolved_count,
        "verified_count": verified_count,
        "pending_verification_count": pending_ver_count,
        "localities": localities_data,
        "damage_categories": damage_categories_data,
        "severity_distribution": severity_distribution
    }

@router.post("", response_model=IssueDetailOut, status_code=status.HTTP_201_CREATED)
def create_issue(
    req: IssueCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Coordinate validation: reject invalid latitude/longitude
    if req.latitude is not None:
        if not (-90.0 <= req.latitude <= 90.0):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Latitude must be between -90 and 90 degrees."
            )
    if req.longitude is not None:
        if not (-180.0 <= req.longitude <= 180.0):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Longitude must be between -180 and 180 degrees."
            )

    # Verify category
    cat = db.query(IssueCategory).filter(IssueCategory.id == req.category_id).first()
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue category not found.")

    loc_type = req.location_type or ("GPS" if req.latitude is not None else "UNAVAILABLE")

    issue = Issue(
        title=req.title,
        description=req.description,
        category_id=req.category_id,
        priority=req.priority,
        status=IssueStatus.SUBMITTED,
        damage_type=req.damage_type,
        severity=req.severity or req.priority,
        ai_detected_category=req.ai_detected_category,
        ai_confidence=req.ai_confidence,
        user_confirmed_category=req.user_confirmed_category,
        address=req.address,
        locality=req.locality,
        city=req.city,
        latitude=req.latitude,
        longitude=req.longitude,
        location_type=loc_type,
        location_accuracy=req.location_accuracy,
        landmark=req.landmark,
        is_anonymous=req.is_anonymous,
        citizen_id=current_user.id
    )
    db.add(issue)
    db.flush()

    # Assign reference ID
    issue.reference_id = f"NV-RD-2026-{issue.id:04d}"

    # Initial status history
    hist = IssueStatusHistory(
        issue_id=issue.id,
        previous_status=None,
        new_status=IssueStatus.SUBMITTED,
        changed_by_id=current_user.id,
        comment="Issue reported by citizen with road damage verification details."
    )
    db.add(hist)

    # Attachments
    if req.attachment_urls:
        for url in req.attachment_urls:
            att = IssueAttachment(
                issue_id=issue.id,
                file_url=url,
                file_name="attachment.jpg",
                file_type="image/jpeg",
                file_size=1024
            )
            db.add(att)

    db.commit()
    db.refresh(issue)

    log_audit(db=db, action="ISSUE_CREATED", actor_id=current_user.id, target_type="ISSUE", target_id=issue.id)

    res = serialize_issue(issue, current_user)
    res["attachments"] = issue.attachments
    res["status_history"] = issue.status_history
    res["is_followed_by_current_user"] = False
    res["has_collaboration"] = False
    return res

@router.get("/{issue_id}", response_model=IssueDetailOut)
def get_issue(
    issue_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found.")

    res = serialize_issue(issue, current_user)
    res["attachments"] = issue.attachments
    res["status_history"] = issue.status_history

    is_followed = False
    if current_user:
        followed = db.query(IssueFollow).filter(
            IssueFollow.issue_id == issue.id,
            IssueFollow.user_id == current_user.id
        ).first()
        is_followed = followed is not None

    res["is_followed_by_current_user"] = is_followed
    res["has_collaboration"] = issue.collaboration is not None
    res["collaboration_id"] = issue.collaboration.id if issue.collaboration else None
    return res

@router.patch("/{issue_id}", response_model=IssueOut)
def update_issue(
    issue_id: int,
    req: IssueUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found.")

    if issue.citizen_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot edit an issue reported by another user.")

    # Validate coordinates
    if req.latitude is not None:
        if not (-90.0 <= req.latitude <= 90.0):
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Latitude must be between -90 and 90.")
        issue.latitude = req.latitude
    if req.longitude is not None:
        if not (-180.0 <= req.longitude <= 180.0):
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Longitude must be between -180 and 180.")
        issue.longitude = req.longitude

    if req.title is not None:
        issue.title = req.title
    if req.description is not None:
        issue.description = req.description
    if req.category_id is not None:
        issue.category_id = req.category_id
    if req.priority is not None:
        issue.priority = req.priority
    if req.damage_type is not None:
        issue.damage_type = req.damage_type
    if req.severity is not None:
        issue.severity = req.severity
    if req.address is not None:
        issue.address = req.address
    if req.locality is not None:
        issue.locality = req.locality
    if req.landmark is not None:
        issue.landmark = req.landmark

    db.commit()
    db.refresh(issue)
    return serialize_issue(issue, current_user)

@router.post("/{issue_id}/verify", response_model=IssueDetailOut)
def verify_issue(
    issue_id: int,
    req: IssueVerificationRequest,
    current_user: User = Depends(require_roles([UserRole.MODERATOR, UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    """Moderator or Admin verifies or rejects a reported issue."""
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found.")

    issue.verification_status = req.verification_status
    issue.verified_by_id = current_user.id
    issue.verified_at = datetime.now(timezone.utc)

    if req.verification_status == VerificationStatus.VERIFIED:
        if issue.status in [IssueStatus.SUBMITTED, IssueStatus.UNDER_REVIEW]:
            issue.status = IssueStatus.VERIFIED
    elif req.verification_status == VerificationStatus.REJECTED:
        issue.status = IssueStatus.REJECTED

    comment_text = req.notes or f"Report verified as {req.verification_status.value} by {current_user.full_name}."
    hist = IssueStatusHistory(
        issue_id=issue.id,
        previous_status=issue.status,
        new_status=issue.status,
        changed_by_id=current_user.id,
        comment=comment_text
    )
    db.add(hist)
    db.commit()
    db.refresh(issue)

    log_audit(db=db, action="ISSUE_VERIFIED", actor_id=current_user.id, target_type="ISSUE", target_id=issue.id)

    res = serialize_issue(issue, current_user)
    res["attachments"] = issue.attachments
    res["status_history"] = issue.status_history
    res["has_collaboration"] = issue.collaboration is not None
    res["collaboration_id"] = issue.collaboration.id if issue.collaboration else None
    return res

@router.post("/{issue_id}/assign", response_model=IssueDetailOut)
def assign_issue(
    issue_id: int,
    req: IssueAssignmentRequest,
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.MODERATOR])),
    db: Session = Depends(get_db)
):
    """Assign responsible department and team to repair the road damage."""
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found.")

    issue.assigned_department = req.assigned_department
    if req.assigned_team:
        issue.assigned_team = req.assigned_team

    if issue.status in [IssueStatus.SUBMITTED, IssueStatus.VERIFIED]:
        issue.status = IssueStatus.PARTNER_MATCHING

    hist = IssueStatusHistory(
        issue_id=issue.id,
        previous_status=issue.status,
        new_status=issue.status,
        changed_by_id=current_user.id,
        comment=f"Assigned to {req.assigned_department} ({req.assigned_team or 'Unassigned Team'}). {req.notes or ''}".strip()
    )
    db.add(hist)
    db.commit()
    db.refresh(issue)

    log_audit(db=db, action="ISSUE_ASSIGNED", actor_id=current_user.id, target_type="ISSUE", target_id=issue.id)

    res = serialize_issue(issue, current_user)
    res["attachments"] = issue.attachments
    res["status_history"] = issue.status_history
    res["has_collaboration"] = issue.collaboration is not None
    res["collaboration_id"] = issue.collaboration.id if issue.collaboration else None
    return res

@router.post("/{issue_id}/progress", response_model=IssueDetailOut)
def update_repair_progress(
    issue_id: int,
    req: IssueProgressUpdateRequest,
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.MODERATOR, UserRole.PARTNER])),
    db: Session = Depends(get_db)
):
    """Update repair progress percentage (0 - 100%) and notes."""
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found.")

    progress = max(0, min(100, req.repair_progress))
    issue.repair_progress = progress

    if progress > 0 and progress < 100 and issue.status != IssueStatus.IN_PROGRESS:
        issue.status = IssueStatus.IN_PROGRESS

    hist = IssueStatusHistory(
        issue_id=issue.id,
        previous_status=issue.status,
        new_status=issue.status,
        changed_by_id=current_user.id,
        comment=f"Repair progress updated to {progress}%. {req.notes or ''}".strip()
    )
    db.add(hist)
    db.commit()
    db.refresh(issue)

    log_audit(db=db, action="PROGRESS_UPDATED", actor_id=current_user.id, target_type="ISSUE", target_id=issue.id)

    res = serialize_issue(issue, current_user)
    res["attachments"] = issue.attachments
    res["status_history"] = issue.status_history
    res["has_collaboration"] = issue.collaboration is not None
    res["collaboration_id"] = issue.collaboration.id if issue.collaboration else None
    return res

@router.post("/{issue_id}/resolve", response_model=IssueDetailOut)
def resolve_issue(
    issue_id: int,
    req: IssueResolutionRequest,
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.MODERATOR, UserRole.PARTNER])),
    db: Session = Depends(get_db)
):
    """Mark road damage report as officially resolved with resolution notes and completion proof."""
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found.")

    issue.status = IssueStatus.RESOLVED
    issue.repair_progress = 100
    issue.resolution_notes = req.resolution_notes
    issue.resolved_at = datetime.now(timezone.utc)
    issue.resolved_by_id = current_user.id

    if req.after_image_url:
        att = IssueAttachment(
            issue_id=issue.id,
            file_url=req.after_image_url,
            file_name="completion_proof.jpg",
            file_type="image/jpeg",
            file_size=1024
        )
        db.add(att)

    hist = IssueStatusHistory(
        issue_id=issue.id,
        previous_status=issue.status,
        new_status=IssueStatus.RESOLVED,
        changed_by_id=current_user.id,
        comment=f"Repair completed and verified. {req.resolution_notes}"
    )
    db.add(hist)
    db.commit()
    db.refresh(issue)

    log_audit(db=db, action="ISSUE_RESOLVED", actor_id=current_user.id, target_type="ISSUE", target_id=issue.id)

    res = serialize_issue(issue, current_user)
    res["attachments"] = issue.attachments
    res["status_history"] = issue.status_history
    res["has_collaboration"] = issue.collaboration is not None
    res["collaboration_id"] = issue.collaboration.id if issue.collaboration else None
    return res

@router.post("/{issue_id}/status", response_model=IssueDetailOut)
def update_issue_status(
    issue_id: int,
    req: IssueStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found.")

    updated_issue = validate_and_update_issue_status(
        db=db,
        issue=issue,
        new_status=req.new_status,
        current_user=current_user,
        comment=req.comment,
        duplicate_of_id=req.duplicate_of_id
    )

    res = serialize_issue(updated_issue, current_user)
    res["attachments"] = updated_issue.attachments
    res["status_history"] = updated_issue.status_history
    res["has_collaboration"] = updated_issue.collaboration is not None
    res["collaboration_id"] = updated_issue.collaboration.id if updated_issue.collaboration else None
    return res

@router.post("/{issue_id}/follow")
def toggle_follow_issue(
    issue_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found.")

    follow = db.query(IssueFollow).filter(
        IssueFollow.issue_id == issue_id,
        IssueFollow.user_id == current_user.id
    ).first()

    if follow:
        db.delete(follow)
        db.commit()
        return {"followed": False, "message": "Unfollowed issue"}
    else:
        new_follow = IssueFollow(issue_id=issue_id, user_id=current_user.id)
        db.add(new_follow)
        db.commit()
        return {"followed": True, "message": "Now following issue"}

@router.get("/{issue_id}/comments", response_model=List[IssueCommentOut])
def get_issue_comments(issue_id: int, db: Session = Depends(get_db)):
    comments = db.query(IssueComment).filter(
        IssueComment.issue_id == issue_id,
        IssueComment.is_flagged == False
    ).order_by(IssueComment.created_at.asc()).all()

    result = []
    for c in comments:
        result.append({
            "id": c.id,
            "user_id": c.user_id,
            "user_name": c.user.full_name if c.user else "Citizen",
            "content": c.content,
            "is_official": c.is_official,
            "is_flagged": c.is_flagged,
            "created_at": c.created_at
        })
    return result

@router.post("/{issue_id}/comments", response_model=IssueCommentOut, status_code=status.HTTP_201_CREATED)
def add_issue_comment(
    issue_id: int,
    req: IssueCommentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found.")

    is_official = current_user.role in [UserRole.PARTNER, UserRole.MODERATOR, UserRole.ADMIN]

    comment = IssueComment(
        issue_id=issue_id,
        user_id=current_user.id,
        content=req.content,
        is_official=is_official,
        is_flagged=False
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)

    return {
        "id": comment.id,
        "user_id": comment.user_id,
        "user_name": current_user.full_name,
        "content": comment.content,
        "is_official": comment.is_official,
        "is_flagged": comment.is_flagged,
        "created_at": comment.created_at
    }

@router.post("/{issue_id}/flags", response_model=ContentFlagOut, status_code=status.HTTP_201_CREATED)
def flag_issue(
    issue_id: int,
    req: ContentFlagCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found.")

    flag = ContentFlag(
        target_type="ISSUE",
        target_id=issue_id,
        flagged_by_id=current_user.id,
        reason=req.reason
    )
    db.add(flag)
    db.commit()
    db.refresh(flag)
    return flag

@router.post("/{issue_id}/feedback", response_model=FeedbackOut, status_code=status.HTTP_201_CREATED)
def submit_feedback(
    issue_id: int,
    req: FeedbackCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found.")

    if issue.citizen_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Feedback can only be submitted by the citizen who reported the issue."
        )

    if issue.status != IssueStatus.RESOLVED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Feedback can only be submitted once the issue is resolved."
        )

    fb = Feedback(
        issue_id=issue_id,
        user_id=current_user.id,
        rating=max(1, min(5, req.rating)),
        comments=req.comments
    )
    db.add(fb)
    db.commit()
    db.refresh(fb)
    return fb

@router.get("/{issue_id}/duplicates", response_model=List[DuplicateSuggestionOut])
def check_duplicates(issue_id: int, db: Session = Depends(get_db)):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found.")

    return find_duplicate_suggestions(
        db=db,
        title=issue.title,
        category_id=issue.category_id,
        locality=issue.locality,
        current_issue_id=issue.id
    )

@router.get("/{issue_id}/recommendations", response_model=List[MatchRecommendationOut])
def get_issue_recommendations(issue_id: int, db: Session = Depends(get_db)):
    return get_recommendations_for_issue(db=db, issue_id=issue_id)
