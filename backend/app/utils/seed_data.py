from sqlalchemy.orm import Session
from datetime import datetime, timezone, timedelta
from app.core.database import SessionLocal, engine, Base
from app.core.security import get_password_hash
from app.core.config import settings
from app.models.enums import (
    UserRole,
    IssueStatus,
    IssuePriority,
    OrgType,
    VerificationStatus,
    CollabStatus,
    InvitationStatus,
    TaskStatus,
    TaskPriority,
    ResourceType,
    FulfilmentStatus,
    VolunteerStatus,
    VolunteerAppStatus,
    DamageType,
    LocationPrecision
)
from app.models.user import User, UserProfile
from app.models.organisation import Organisation, OrganisationMember, OrganisationVerificationRequest
from app.models.issue import (
    IssueCategory,
    Issue,
    IssueAttachment,
    IssueStatusHistory,
    IssueFollow,
    IssueComment
)
from app.models.collaboration import (
    Collaboration,
    CollaborationMember,
    CollaborationInvitation,
    Task,
    ResourceContribution
)
from app.models.volunteer import VolunteerOpportunity, VolunteerApplication
from app.models.notification import Notification

DEFAULT_CATEGORIES = [
    {
        "slug": "roads-and-potholes",
        "name": "Roads & Potholes",
        "name_ta": "சாலைகள் & குழிகள்",
        "description": "Damaged roads, hazardous potholes, unfinished trenching, and asphalt wear.",
        "icon": "AlertTriangle"
    },
    {
        "slug": "broken-streetlights",
        "name": "Broken Streetlights",
        "name_ta": "பழுதடைந்த தெருவிளக்குகள்",
        "description": "Dark lanes, damaged light poles, flickering or non-functional lighting.",
        "icon": "Sun"
    },
    {
        "slug": "garbage-and-sanitation",
        "name": "Garbage & Sanitation",
        "name_ta": "குப்பை & சுகாதாரம்",
        "description": "Overflowing public bins, unattended waste piles, and unsanitary dump sites.",
        "icon": "Trash2"
    },
    {
        "slug": "water-supply-and-leakage",
        "name": "Water Supply & Leakage",
        "name_ta": "குடிநீர் வழங்கல் & கசிவு",
        "description": "Broken pipelines, contaminated tap water, low pressure, and roadside water wastage.",
        "icon": "Droplets"
    },
    {
        "slug": "drainage-and-flooding",
        "name": "Drainage & Flooding",
        "name_ta": "வடிகால் & வெள்ளம்",
        "description": "Clogged storm drains, stagnant monsoon pools, and sewage overflow.",
        "icon": "ShieldAlert"
    },
    {
        "slug": "public-transport-and-bus-stops",
        "name": "Public Transport & Bus Shelters",
        "name_ta": "பொதுப் போக்குவரத்து & பேருந்து நிறுத்தங்கள்",
        "description": "Damaged bus shelters, missing timetables, and unsafe boarding locations.",
        "icon": "Bus"
    },
    {
        "slug": "public-facilities",
        "name": "Public Facilities & Parks",
        "name_ta": "பொது வசதிகள் & பூங்காக்கள்",
        "description": "Damaged park benches, broken playground fixtures, and neglected community spaces.",
        "icon": "Building2"
    },
    {
        "slug": "accessibility-barriers",
        "name": "Accessibility Barriers",
        "name_ta": "அணுகல்தன்மை தடைகள்",
        "description": "Missing ramps, blocked wheelchair paths, and pedestrian hurdles for elders and persons with disabilities.",
        "icon": "Accessibility"
    },
    {
        "slug": "environmental-concerns",
        "name": "Environmental & Lake Concerns",
        "name_ta": "சுற்றுச்சூழல் & ஏரிகள்",
        "description": "Lake encroachment, illegal tree felling, toxic discharges, and debris in green belts.",
        "icon": "Trees"
    },
    {
        "slug": "other-community-issues",
        "name": "Other Community Issues",
        "name_ta": "இதர சமூகப் பிரச்சனைகள்",
        "description": "General civic issues requiring civic collaboration and attention.",
        "icon": "HelpCircle"
    }
]

def seed_database(db: Session = None):
    should_close = False
    if db is None:
        Base.metadata.create_all(bind=engine)
        db = SessionLocal()
        should_close = True

    try:
        # 1. Seed Categories (Civic categories are always seeded)
        categories_map = {}
        for cat_data in DEFAULT_CATEGORIES:
            cat = db.query(IssueCategory).filter(IssueCategory.slug == cat_data["slug"]).first()
            if not cat:
                cat = IssueCategory(**cat_data)
                db.add(cat)
                db.flush()
            categories_map[cat.slug] = cat

        # In production: DO NOT create demo accounts with known passwords.
        # Instead, create one admin account only if ADMIN_EMAIL and ADMIN_PASSWORD are provided.
        if settings.ENVIRONMENT.lower() == "production":
            admin_email = (settings.ADMIN_EMAIL or "").strip().lower()
            admin_password = (settings.ADMIN_PASSWORD or "").strip()
            if admin_email and admin_password:
                existing_admin = db.query(User).filter(User.email == admin_email).first()
                if not existing_admin:
                    admin_user = User(
                        email=admin_email,
                        hashed_password=get_password_hash(admin_password),
                        full_name="Platform Administrator",
                        role=UserRole.ADMIN,
                        is_active=True
                    )
                    db.add(admin_user)
                    db.flush()
                    profile = UserProfile(
                        user_id=admin_user.id,
                        locality="Tamil Nadu",
                        city="Chennai",
                        state="Tamil Nadu",
                        preferred_language="en",
                        bio="Platform Administrator"
                    )
                    db.add(profile)
                    db.commit()
                    print(f"Production Admin user created for {admin_email}.")
                else:
                    print(f"Production Admin ({admin_email}) already exists.")
            else:
                print("Production environment: No ADMIN_EMAIL / ADMIN_PASSWORD configured. Skipping demo user creation.")
            db.commit()
            return

        # 2. Seed Users (Development / Testing Demo Accounts)
        users_data = [
            {
                "email": "admin@nammavoice.org",
                "password": "AdminPassword123!",
                "full_name": "Admin Selvam",
                "phone": "+91 98401 22334",
                "role": UserRole.ADMIN,
                "locality": "Chennai Central",
                "bio": "NAMMA VOICE Platform Administrator & Civic Coordinator."
            },
            {
                "email": "moderator@nammavoice.org",
                "password": "ModeratorPassword123!",
                "full_name": "Moderator Priya",
                "phone": "+91 98402 33445",
                "role": UserRole.MODERATOR,
                "locality": "Adyar",
                "bio": "Civic Verification & Content Moderation Lead."
            },
            {
                "email": "partner@nammavoice.org",
                "password": "PartnerPassword123!",
                "full_name": "Kavitha Raman",
                "phone": "+91 98403 44556",
                "role": UserRole.PARTNER,
                "locality": "Anna Nagar",
                "bio": "Director at Green Neighbourhood Collective (Demo Partner)."
            },
            {
                "email": "citizen@nammavoice.org",
                "password": "CitizenPassword123!",
                "full_name": "Murugan Sundaram",
                "phone": "+91 98404 55667",
                "role": UserRole.CITIZEN,
                "locality": "Velachery",
                "bio": "Active resident and civic volunteer in South Chennai."
            },
            {
                "email": "anitha.student@nammavoice.org",
                "password": "StudentPassword123!",
                "full_name": "Anitha Rajan",
                "phone": "+91 98405 66778",
                "role": UserRole.CITIZEN,
                "locality": "Guindy",
                "bio": "Engineering student and youth volunteer coordinator."
            }
        ]

        users_map = {}
        for u_data in users_data:
            user = db.query(User).filter(User.email == u_data["email"]).first()
            if not user:
                user = User(
                    email=u_data["email"],
                    hashed_password=get_password_hash(u_data["password"]),
                    full_name=u_data["full_name"],
                    phone=u_data["phone"],
                    role=u_data["role"],
                    is_active=True
                )
                db.add(user)
                db.flush()

                profile = UserProfile(
                    user_id=user.id,
                    bio=u_data["bio"],
                    locality=u_data["locality"],
                    city="Chennai",
                    state="Tamil Nadu",
                    preferred_language="en"
                )
                db.add(profile)
            users_map[user.email] = user

        # 3. Seed Organisations (fictional demonstration partners)
        orgs_data = [
            {
                "name": "Green Neighbourhood Collective (Demo NGO)",
                "org_type": OrgType.NGO,
                "description": "Fictional NGO focused on community sanitation drives, urban forestry, and waste reduction across Chennai neighbourhoods.",
                "contact_email": "contact@greenneighbourhood.demo",
                "contact_phone": "+91 44 2621 1122",
                "website": "https://greenneighbourhood.demo",
                "areas_served": "Anna Nagar, Kilpauk, Shenoy Nagar, Aminjikarai, Chennai",
                "expertise": "Sanitation, Drainage, Environmental, Waste Management",
                "available_resources": "60 Volunteers, Cleaning Tools, Trash Bins, Compost Kits",
                "volunteer_capacity": 85,
                "verification_status": VerificationStatus.VERIFIED,
                "is_demo": True
            },
            {
                "name": "Community Skills Network (Demo Volunteer Group)",
                "org_type": OrgType.VOLUNTEER_GROUP,
                "description": "Fictional network of skilled tradespeople, civil engineers, and local handymen volunteering repair assistance.",
                "contact_email": "hello@communityskills.demo",
                "contact_phone": "+91 44 2235 4455",
                "website": "https://communityskills.demo",
                "areas_served": "Guindy, Saidapet, Ekkatuthangal, Alandur, Chennai",
                "expertise": "Roads, Streetlights, Public Facilities, Accessibility",
                "available_resources": "Cold Asphalt Mix, Safety Cones, Hand Tools, Solar Lamps",
                "volunteer_capacity": 40,
                "verification_status": VerificationStatus.VERIFIED,
                "is_demo": True
            },
            {
                "name": "Campus Civic Circle (Demo College Group)",
                "org_type": OrgType.COLLEGE,
                "description": "Fictional college NSS and youth civic corps mobilising engineering students for field surveys and local initiatives.",
                "contact_email": "info@campuscivic.demo",
                "contact_phone": "+91 44 2434 8899",
                "website": "https://campuscivic.demo",
                "areas_served": "T. Nagar, Kodambakkam, West Mambalam, Chennai",
                "expertise": "Sanitation, Public Transport, Environmental, Lake Concerns",
                "available_resources": "120 Student Volunteers, Digital Survey Kits, Public Awareness Megaphones",
                "volunteer_capacity": 150,
                "verification_status": VerificationStatus.VERIFIED,
                "is_demo": True
            },
            {
                "name": "South Chennai Water Watch (Demo Community Group)",
                "org_type": OrgType.COMMUNITY_GROUP,
                "description": "Fictional resident welfare coalition tracking water leaks, drainage canals, and monsoon flood resilience.",
                "contact_email": "support@waterwatch.demo",
                "contact_phone": "+91 44 2243 9900",
                "website": "https://waterwatch.demo",
                "areas_served": "Velachery, Adyar, Thiruvanmiyur, Besant Nagar, Chennai",
                "expertise": "Water Supply, Drainage, Lake Concerns",
                "available_resources": "Submersible Pumps, Sandbags, Water Quality Testing Kits",
                "volunteer_capacity": 55,
                "verification_status": VerificationStatus.PENDING,
                "is_demo": True
            }
        ]

        orgs_map = {}
        for o_data in orgs_data:
            org = db.query(Organisation).filter(Organisation.name == o_data["name"]).first()
            if not org:
                org = Organisation(**o_data)
                db.add(org)
                db.flush()
            orgs_map[org.name] = org

        # Link partner user to Green Neighbourhood Collective
        lead_org = orgs_map["Green Neighbourhood Collective (Demo NGO)"]
        partner_user = users_map["partner@nammavoice.org"]
        membership = db.query(OrganisationMember).filter(
            OrganisationMember.org_id == lead_org.id,
            OrganisationMember.user_id == partner_user.id
        ).first()
        if not membership:
            db.add(OrganisationMember(org_id=lead_org.id, user_id=partner_user.id, role="ADMIN"))

        # 4. Seed Issues
        citizen = users_map["citizen@nammavoice.org"]
        student = users_map["anitha.student@nammavoice.org"]

        sample_issues_data = [
            {
                "title": "Severe Pothole Cluster on Velachery Main Road",
                "description": "Deep trenching and dangerous potholes have developed directly opposite the MRTS station bus bay. Motorcyclists frequently skid during evening hours.",
                "category_slug": "roads-and-potholes",
                "damage_type": "POTHOLE",
                "priority": IssuePriority.HIGH,
                "severity": IssuePriority.HIGH,
                "status": IssueStatus.IN_PROGRESS,
                "verification_status": VerificationStatus.VERIFIED,
                "address": "Opposite Velachery MRTS Station, Velachery Main Road",
                "locality": "Velachery",
                "city": "Chennai",
                "latitude": 12.9788,
                "longitude": 80.2195,
                "location_type": "GPS",
                "location_accuracy": 4.5,
                "repair_progress": 60,
                "citizen": citizen,
                "is_anonymous": False
            },
            {
                "title": "Hazardous 40cm Crater Pothole on Anna Salai near Thousand Lights",
                "description": "Deep sunken pothole with jagged asphalt edges causing sudden swerving on fast-moving lane. Immediate cold-mix or barricading required.",
                "category_slug": "roads-and-potholes",
                "damage_type": "POTHOLE",
                "priority": IssuePriority.URGENT,
                "severity": IssuePriority.URGENT,
                "status": IssueStatus.VERIFIED,
                "verification_status": VerificationStatus.VERIFIED,
                "address": "Anna Salai, Thousand Lights Mosque Approach",
                "locality": "Thousand Lights",
                "city": "Chennai",
                "latitude": 13.0601,
                "longitude": 80.2520,
                "location_type": "GPS",
                "location_accuracy": 3.2,
                "repair_progress": 15,
                "citizen": citizen,
                "is_anonymous": False
            },
            {
                "title": "Extensive Longitudinal Cracks & Ravelling on OMR IT Corridor",
                "description": "Structural fatigue cracks and continuous surface alligatoring across 150m stretch of outer carriageway.",
                "category_slug": "roads-and-potholes",
                "damage_type": "CRACKED_ROAD",
                "priority": IssuePriority.HIGH,
                "severity": IssuePriority.HIGH,
                "status": IssueStatus.IN_PROGRESS,
                "verification_status": VerificationStatus.VERIFIED,
                "address": "Rajiv Gandhi IT Expressway, Opp. RMZ Millenia",
                "locality": "Perungudi",
                "city": "Chennai",
                "latitude": 12.9698,
                "longitude": 80.2458,
                "location_type": "GPS",
                "location_accuracy": 5.0,
                "repair_progress": 40,
                "citizen": student,
                "is_anonymous": False
            },
            {
                "title": "Broken Bituminous Surface with Exposed Aggregate near Panagal Park",
                "description": "Top seal completely detached from underlying base course, creating loose gravel hazards for two-wheelers.",
                "category_slug": "roads-and-potholes",
                "damage_type": "BROKEN_SURFACE",
                "priority": IssuePriority.MEDIUM,
                "severity": IssuePriority.MEDIUM,
                "status": IssueStatus.SUBMITTED,
                "verification_status": VerificationStatus.PENDING,
                "address": "Venkatnarayana Road, Near Panagal Park East Gate",
                "locality": "T. Nagar",
                "city": "Chennai",
                "latitude": 13.0405,
                "longitude": 80.2337,
                "location_type": "MANUAL_MAP",
                "location_accuracy": None,
                "repair_progress": 0,
                "citizen": citizen,
                "is_anonymous": False
            },
            {
                "title": "Severe Roadway Waterlogging Blocking Traffic in Madipakkam",
                "description": "Submerged road surface with 30cm standing water after cloudburst, obscuring submerged open gutters.",
                "category_slug": "drainage-and-flooding",
                "damage_type": "WATERLOGGING",
                "priority": IssuePriority.HIGH,
                "severity": IssuePriority.HIGH,
                "status": IssueStatus.UNDER_REVIEW,
                "verification_status": VerificationStatus.PENDING,
                "address": "Balaiah Garden Main Road, Madipakkam",
                "locality": "Madipakkam",
                "city": "Chennai",
                "latitude": 12.9647,
                "longitude": 80.1961,
                "location_type": "GPS",
                "location_accuracy": 6.8,
                "repair_progress": 10,
                "citizen": student,
                "is_anonymous": False
            },
            {
                "title": "Completed Bituminous Patching of Hazardous Trench on Mount-Poonamallee Road",
                "description": "Excavation trench has been fully backfilled, compacted, and sealed with dense bituminous macadam.",
                "category_slug": "roads-and-potholes",
                "damage_type": "POTHOLE",
                "priority": IssuePriority.MEDIUM,
                "severity": IssuePriority.MEDIUM,
                "status": IssueStatus.RESOLVED,
                "verification_status": VerificationStatus.VERIFIED,
                "address": "Mount-Poonamallee Road, Kathipara Junction",
                "locality": "Guindy",
                "city": "Chennai",
                "latitude": 13.0067,
                "longitude": 80.2012,
                "location_type": "GPS",
                "location_accuracy": 4.1,
                "repair_progress": 100,
                "resolution_notes": "Permanent hot-mix bituminous macadam resurfacing completed by Highway sub-division.",
                "citizen": citizen,
                "is_anonymous": False
            },
            {
                "title": "Severe Pavement Edge Cavity & Curb Collapse near Ambattur Estate",
                "description": "Curbed shoulder collapsed into underground stormwater channel. Reported by resident based on prominent landmark.",
                "category_slug": "roads-and-potholes",
                "damage_type": "OTHER_ROAD_DAMAGE",
                "priority": IssuePriority.MEDIUM,
                "severity": IssuePriority.MEDIUM,
                "status": IssueStatus.SUBMITTED,
                "verification_status": VerificationStatus.PENDING,
                "address": "Ambattur Industrial Estate 3rd Main Road",
                "locality": "Ambattur",
                "city": "Chennai",
                "latitude": None,
                "longitude": None,
                "location_type": "APPROXIMATE_LANDMARK",
                "landmark": "Opposite Ambattur SIDCO Post Office & Bus Bay",
                "citizen": citizen,
                "is_anonymous": True
            },
            {
                "title": "Uncollected Commercial Waste Dump near Koyambedu Flower Market",
                "description": "Massive pile of organic floral waste and plastics accumulating for over four days, causing severe odour and attracting stray cattle.",
                "category_slug": "garbage-and-sanitation",
                "damage_type": "OTHER_ROAD_DAMAGE",
                "priority": IssuePriority.HIGH,
                "severity": IssuePriority.HIGH,
                "status": IssueStatus.VERIFIED,
                "verification_status": VerificationStatus.VERIFIED,
                "address": "Gate 3, Wholesale Flower Market, Koyambedu",
                "locality": "Koyambedu",
                "city": "Chennai",
                "latitude": 13.0694,
                "longitude": 80.1948,
                "location_type": "GPS",
                "citizen": student,
                "is_anonymous": False
            },
            {
                "title": "Five Darkened Streetlights along 4th Main Road, Anna Nagar",
                "description": "Over 200 metres of residential roadway is completely dark after sunset due to loose overhead cables and broken LED heads.",
                "category_slug": "broken-streetlights",
                "damage_type": "OTHER_ROAD_DAMAGE",
                "priority": IssuePriority.MEDIUM,
                "severity": IssuePriority.MEDIUM,
                "status": IssueStatus.PARTNER_MATCHING,
                "verification_status": VerificationStatus.VERIFIED,
                "address": "4th Main Road, Near Tower Park Entrance, Anna Nagar",
                "locality": "Anna Nagar",
                "city": "Chennai",
                "latitude": 13.0850,
                "longitude": 80.2101,
                "location_type": "GPS",
                "citizen": citizen,
                "is_anonymous": False
            },
            {
                "title": "Drinking Water Pipeline Rupture Flooding Walkway",
                "description": "Clean potable water has been gushing from an underground line valve since yesterday, submerging the pedestrian walkway and wasting thousands of litres.",
                "category_slug": "water-supply-and-leakage",
                "damage_type": "WATERLOGGING",
                "priority": IssuePriority.URGENT,
                "severity": IssuePriority.URGENT,
                "status": IssueStatus.UNDER_REVIEW,
                "verification_status": VerificationStatus.PENDING,
                "address": "12 Gandhinagar 2nd Cross Street, Adyar",
                "locality": "Adyar",
                "city": "Chennai",
                "latitude": 13.0067,
                "longitude": 80.2570,
                "location_type": "GPS",
                "citizen": student,
                "is_anonymous": False
            },
            {
                "title": "Broken Wheelchair Ramp at Central Metro Subway",
                "description": "The tactile paving is damaged and the wheelchair ramp angle is obstructed by concrete rubble, making access impossible for senior citizens and disabled commuters.",
                "category_slug": "accessibility-barriers",
                "damage_type": "OTHER_ROAD_DAMAGE",
                "priority": IssuePriority.MEDIUM,
                "severity": IssuePriority.MEDIUM,
                "status": IssueStatus.RESOLVED,
                "verification_status": VerificationStatus.VERIFIED,
                "address": "Subway Entry 2, Chennai Central Metro Junction",
                "locality": "Chennai Central",
                "city": "Chennai",
                "latitude": 13.0827,
                "longitude": 80.2755,
                "location_type": "GPS",
                "repair_progress": 100,
                "citizen": student,
                "is_anonymous": False
            }
        ]

        issues_map = {}
        for is_data in sample_issues_data:
            issue = db.query(Issue).filter(Issue.title == is_data["title"]).first()
            cat = categories_map[is_data["category_slug"]]
            if not issue:
                issue = Issue(
                    title=is_data["title"],
                    description=is_data["description"],
                    category_id=cat.id,
                    priority=is_data["priority"],
                    status=is_data["status"],
                    damage_type=is_data.get("damage_type", "POTHOLE" if "pothole" in is_data["category_slug"] else "OTHER_ROAD_DAMAGE"),
                    severity=is_data.get("severity", is_data["priority"]),
                    verification_status=is_data.get("verification_status", VerificationStatus.PENDING),
                    address=is_data["address"],
                    locality=is_data["locality"],
                    city=is_data["city"],
                    latitude=is_data.get("latitude"),
                    longitude=is_data.get("longitude"),
                    location_type=is_data.get("location_type", "GPS" if is_data.get("latitude") else "UNAVAILABLE"),
                    location_accuracy=is_data.get("location_accuracy"),
                    landmark=is_data.get("landmark"),
                    repair_progress=is_data.get("repair_progress", 0),
                    resolution_notes=is_data.get("resolution_notes"),
                    citizen_id=is_data["citizen"].id,
                    is_anonymous=is_data["is_anonymous"]
                )
                db.add(issue)
                db.flush()
                issue.reference_id = f"NV-RD-2026-{issue.id:04d}"

                # Status history initial
                hist = IssueStatusHistory(
                    issue_id=issue.id,
                    previous_status=None,
                    new_status=is_data["status"],
                    changed_by_id=is_data["citizen"].id,
                    comment="Initial civic report submission with verified road inspection details."
                )
                db.add(hist)
            else:
                # Update existing records with road damage fields if missing
                if not issue.reference_id:
                    issue.reference_id = f"NV-RD-2026-{issue.id:04d}"
                if not issue.damage_type:
                    issue.damage_type = is_data.get("damage_type", "POTHOLE" if "pothole" in is_data["category_slug"] else "OTHER_ROAD_DAMAGE")
                if not issue.severity:
                    issue.severity = is_data.get("severity", issue.priority)
                if not issue.verification_status:
                    issue.verification_status = is_data.get("verification_status", VerificationStatus.PENDING)
                if not issue.location_type:
                    issue.location_type = is_data.get("location_type", "GPS" if issue.latitude else "UNAVAILABLE")
                if is_data.get("repair_progress") is not None and not issue.repair_progress:
                    issue.repair_progress = is_data["repair_progress"]
            issues_map[issue.title] = issue

        # Backfill any remaining issues in DB that might have been created earlier
        for any_issue in db.query(Issue).all():
            if not any_issue.reference_id:
                any_issue.reference_id = f"NV-RD-2026-{any_issue.id:04d}"
            if not any_issue.damage_type:
                slug = any_issue.category.slug if any_issue.category else ""
                if "pothole" in slug:
                    any_issue.damage_type = "POTHOLE"
                elif "water" in slug or "flood" in slug:
                    any_issue.damage_type = "WATERLOGGING"
                else:
                    any_issue.damage_type = "OTHER_ROAD_DAMAGE"
            if not any_issue.severity:
                any_issue.severity = any_issue.priority
            if not any_issue.verification_status:
                any_issue.verification_status = VerificationStatus.VERIFIED if any_issue.status in [IssueStatus.VERIFIED, IssueStatus.PARTNER_MATCHING, IssueStatus.IN_PROGRESS, IssueStatus.RESOLVED] else VerificationStatus.PENDING
            if not any_issue.location_type:
                any_issue.location_type = "GPS" if any_issue.latitude is not None else "UNAVAILABLE"

        # 5. Seed Collaboration on Velachery Pothole Issue
        velachery_issue = issues_map["Severe Pothole Cluster on Velachery Main Road"]
        collab = db.query(Collaboration).filter(Collaboration.issue_id == velachery_issue.id).first()
        if not collab:
            collab = Collaboration(
                issue_id=velachery_issue.id,
                lead_org_id=lead_org.id,
                title="Velachery Transit Corridor Safety Action",
                objective="Temporary cold-asphalt patching, hazard bar lighting, and coordinated advocacy with ward engineers.",
                status=CollabStatus.ACTIVE,
                internal_notes="Ward Junior Engineer contacted. Permission granted for volunteer cold-patch safety initiative pending monsoon repaving."
            )
            db.add(collab)
            db.flush()

            db.add(CollaborationMember(collaboration_id=collab.id, organisation_id=lead_org.id, role="LEAD"))
            skills_org = orgs_map["Community Skills Network (Demo Volunteer Group)"]
            db.add(CollaborationMember(collaboration_id=collab.id, organisation_id=skills_org.id, role="PARTNER"))

            # Seed Tasks
            tasks_data = [
                {
                    "title": "On-site Road Hazard Signage Installation",
                    "description": "Place high-visibility retroreflective safety cones and warning caution tape around open trench.",
                    "priority": TaskPriority.HIGH,
                    "status": TaskStatus.COMPLETED,
                    "assigned_to_user_id": partner_user.id
                },
                {
                    "title": "Procure 15 Bags of Cold Asphalt Emulsion",
                    "description": "Coordinate pickup of all-weather bituminous premix from local partner supplier.",
                    "priority": TaskPriority.MEDIUM,
                    "status": TaskStatus.IN_PROGRESS,
                    "assigned_to_user_id": partner_user.id
                },
                {
                    "title": "Organise Volunteer Weekend Tamping Drive",
                    "description": "Brief 10 community volunteers on safety protocols, high-vis vests, and tamper operation.",
                    "priority": TaskPriority.HIGH,
                    "status": TaskStatus.TODO,
                    "assigned_to_user_id": partner_user.id
                }
            ]
            for t_data in tasks_data:
                db.add(Task(collaboration_id=collab.id, **t_data))

            # Seed Resource Contributions
            db.add(ResourceContribution(
                collaboration_id=collab.id,
                contributor_org_id=lead_org.id,
                contributor_user_id=partner_user.id,
                resource_type=ResourceType.EQUIPMENT,
                description="8 Heavy-Duty Traffic Barricades & High-Vis Vests",
                quantity_or_hours="8 Units",
                fulfilment_status=FulfilmentStatus.DELIVERED
            ))
            db.add(ResourceContribution(
                collaboration_id=collab.id,
                contributor_org_id=skills_org.id,
                contributor_user_id=None,
                resource_type=ResourceType.MATERIALS,
                description="Cold Asphalt Premix for immediate trench filling",
                quantity_or_hours="15 Bags (375 kg)",
                fulfilment_status=FulfilmentStatus.PLEDGED
            ))

            # Seed Volunteer Opportunity
            opp = VolunteerOpportunity(
                collaboration_id=collab.id,
                org_id=lead_org.id,
                title="Weekend Velachery Pothole Patching & Marshalling Team",
                description="Join fellow residents and civil engineers to place cold-asphalt patches and direct traffic safely.",
                skills_required="Basic physical agility, team coordination, safety consciousness",
                capacity=15,
                location="Opposite Velachery MRTS Station, Chennai",
                event_date=datetime.now(timezone.utc) + timedelta(days=3),
                status=VolunteerStatus.OPEN
            )
            db.add(opp)
            db.flush()

            # Apply student volunteer
            db.add(VolunteerApplication(
                opportunity_id=opp.id,
                user_id=student.id,
                status=VolunteerAppStatus.ACCEPTED,
                message="Engineering 3rd year student keen to assist with road safety and site marshalling."
            ))

        # 6. Seed Notifications
        admin_user = users_map["admin@nammavoice.org"]
        notif_exists = db.query(Notification).filter(Notification.user_id == citizen.id).first()
        if not notif_exists:
            db.add(Notification(
                user_id=citizen.id,
                title="Welcome to NAMMA VOICE",
                message="Speak Up. Team Up. Make Change. Explore issues in your locality or report a civic problem.",
                link="/issues",
                type="INFO"
            ))
            db.add(Notification(
                user_id=citizen.id,
                title="Status Update on Your Report",
                message="Your report 'Severe Pothole Cluster on Velachery Main Road' is now IN_PROGRESS with Green Neighbourhood Collective.",
                link=f"/issues/{velachery_issue.id}",
                type="STATUS_CHANGE"
            ))

        db.commit()
        print("Database seeded successfully with realistic Tamil Nadu demo data.")
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise e
    finally:
        if should_close:
            db.close()

if __name__ == "__main__":
    seed_database()

