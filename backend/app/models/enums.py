import enum

class UserRole(str, enum.Enum):
    CITIZEN = "CITIZEN"
    PARTNER = "PARTNER"
    MODERATOR = "MODERATOR"
    ADMIN = "ADMIN"

class IssueStatus(str, enum.Enum):
    SUBMITTED = "SUBMITTED"
    UNDER_REVIEW = "UNDER_REVIEW"
    VERIFIED = "VERIFIED"
    PARTNER_MATCHING = "PARTNER_MATCHING"
    IN_PROGRESS = "IN_PROGRESS"
    ON_HOLD = "ON_HOLD"
    RESOLVED = "RESOLVED"
    REJECTED = "REJECTED"
    DUPLICATE = "DUPLICATE"

class IssuePriority(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    URGENT = "URGENT"

class DamageType(str, enum.Enum):
    POTHOLE = "POTHOLE"
    CRACKED_ROAD = "CRACKED_ROAD"
    BROKEN_SURFACE = "BROKEN_SURFACE"
    WATERLOGGING = "WATERLOGGING"
    OTHER_ROAD_DAMAGE = "OTHER_ROAD_DAMAGE"

class LocationPrecision(str, enum.Enum):
    GPS = "GPS"
    MANUAL_MAP = "MANUAL_MAP"
    APPROXIMATE_LANDMARK = "APPROXIMATE_LANDMARK"
    UNAVAILABLE = "UNAVAILABLE"

class OrgType(str, enum.Enum):
    NGO = "NGO"
    COLLEGE = "COLLEGE"
    VOLUNTEER_GROUP = "VOLUNTEER_GROUP"
    LOCAL_BUSINESS = "LOCAL_BUSINESS"
    COMMUNITY_GROUP = "COMMUNITY_GROUP"
    OTHER = "OTHER"

class VerificationStatus(str, enum.Enum):
    PENDING = "PENDING"
    VERIFIED = "VERIFIED"
    REJECTED = "REJECTED"

class CollabStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    ON_HOLD = "ON_HOLD"
    COMPLETED = "COMPLETED"

class InvitationStatus(str, enum.Enum):
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    DECLINED = "DECLINED"

class TaskStatus(str, enum.Enum):
    TODO = "TODO"
    IN_PROGRESS = "IN_PROGRESS"
    BLOCKED = "BLOCKED"
    COMPLETED = "COMPLETED"

class TaskPriority(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"

class ResourceType(str, enum.Enum):
    VOLUNTEER_TIME = "VOLUNTEER_TIME"
    EQUIPMENT = "EQUIPMENT"
    MATERIALS = "MATERIALS"
    EXPERTISE = "EXPERTISE"
    VENUE = "VENUE"
    FINANCIAL_PLEDGE = "FINANCIAL_PLEDGE"

class FulfilmentStatus(str, enum.Enum):
    PLEDGED = "PLEDGED"
    DELIVERED = "DELIVERED"
    VERIFIED = "VERIFIED"

class VolunteerStatus(str, enum.Enum):
    OPEN = "OPEN"
    CLOSED = "CLOSED"
    COMPLETED = "COMPLETED"

class VolunteerAppStatus(str, enum.Enum):
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    DECLINED = "DECLINED"
    WITHDRAWN = "WITHDRAWN"
    COMPLETED = "COMPLETED"

class FlagStatus(str, enum.Enum):
    PENDING = "PENDING"
    REVIEWED = "REVIEWED"
    DISMISSED = "DISMISSED"

