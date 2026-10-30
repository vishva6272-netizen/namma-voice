from sqlalchemy.orm import Session
from typing import List, Dict, Any
from app.models.issue import Issue
from app.models.organisation import Organisation
from app.models.enums import VerificationStatus

def calculate_partner_match(issue: Issue, org: Organisation) -> Dict[str, Any]:
    # 1. Expertise match (40%)
    category_slug = issue.category.slug.lower() if issue.category else ""
    category_name = issue.category.name.lower() if issue.category else ""
    org_expertise = [e.strip().lower() for e in org.expertise.split(",") if e.strip()]
    
    expertise_hit = any(
        kw in cat or cat in kw
        for kw in org_expertise
        for cat in [category_slug, category_name]
    )
    expertise_score = 40 if expertise_hit else 10 # Baseline partial consideration

    # 2. Geographic coverage (25%)
    issue_locality = issue.locality.lower()
    issue_city = (issue.city or "").lower()
    org_areas = [a.strip().lower() for a in org.areas_served.split(",") if a.strip()]
    
    geo_hit = any(
        loc in issue_locality or issue_locality in loc or loc in issue_city
        for loc in org_areas
    )
    geo_score = 25 if geo_hit else (15 if "all tamil nadu" in [a.lower() for a in org_areas] else 5)

    # 3. Available resources (20%)
    org_resources = org.available_resources.lower()
    resource_score = 20 if len(org_resources) > 10 else 10

    # 4. Volunteer capacity (10%)
    if org.volunteer_capacity >= 50:
        capacity_score = 10
    elif org.volunteer_capacity >= 20:
        capacity_score = 7
    else:
        capacity_score = 4

    # 5. Verification bonus (5%)
    verification_score = 5 if org.verification_status == VerificationStatus.VERIFIED else 0

    total_score = min(100, expertise_score + geo_score + resource_score + capacity_score + verification_score)

    # Build human-readable explanation
    reasons = []
    if expertise_hit:
        reasons.append(f"has documented expertise in {issue.category.name if issue.category else 'this domain'}")
    if geo_hit:
        reasons.append(f"actively serves the {issue.locality} area")
    if org.volunteer_capacity >= 20:
        reasons.append(f"possesses active volunteer capacity ({org.volunteer_capacity}+ members)")
    if org.verification_status == VerificationStatus.VERIFIED:
        reasons.append("is an officially verified community partner")

    explanation = "Recommended because this organisation " + (", ".join(reasons) if reasons else "operates community service programs.") + "."

    return {
        "organisation_id": org.id,
        "organisation_name": org.name,
        "org_type": org.org_type.value,
        "areas_served": org.areas_served,
        "expertise": org.expertise,
        "available_resources": org.available_resources,
        "verification_status": org.verification_status.value,
        "match_score": total_score,
        "factors": {
            "expertise_score": expertise_score,
            "geo_score": geo_score,
            "resource_score": resource_score,
            "capacity_score": capacity_score,
            "verification_score": verification_score,
        },
        "explanation": explanation
    }

def get_recommendations_for_issue(db: Session, issue_id: int) -> List[Dict[str, Any]]:
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        return []

    organisations = db.query(Organisation).all()
    results = [calculate_partner_match(issue, org) for org in organisations]
    # Sort descending by match_score
    results.sort(key=lambda x: x["match_score"], reverse=True)
    return results

