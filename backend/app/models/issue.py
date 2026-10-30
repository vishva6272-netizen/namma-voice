from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Enum as SAEnum, Text, Float
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.enums import IssueStatus, IssuePriority, FlagStatus, VerificationStatus

class IssueCategory(Base):
    __tablename__ = "issue_categories"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(100), unique=True, index=True, nullable=False)
    name = Column(String(150), nullable=False)
    name_ta = Column(String(150), nullable=False)
    description = Column(String(500), nullable=True)
    icon = Column(String(50), default="AlertCircle", nullable=False)

    issues = relationship("Issue", back_populates="category")

class Issue(Base):
    __tablename__ = "issues"

    id = Column(Integer, primary_key=True, index=True)
    reference_id = Column(String(50), unique=True, index=True, nullable=True)
    title = Column(String(255), index=True, nullable=False)
    description = Column(Text, nullable=False)
    category_id = Column(Integer, ForeignKey("issue_categories.id"), nullable=False, index=True)
    priority = Column(SAEnum(IssuePriority), default=IssuePriority.MEDIUM, nullable=False)
    status = Column(SAEnum(IssueStatus), default=IssueStatus.SUBMITTED, nullable=False, index=True)
    
    # Specific road damage detection & categorization
    damage_type = Column(String(50), nullable=True, index=True) # e.g. POTHOLE, CRACKED_ROAD, BROKEN_SURFACE, WATERLOGGING, OTHER_ROAD_DAMAGE
    severity = Column(SAEnum(IssuePriority), default=IssuePriority.MEDIUM, nullable=False)
    ai_detected_category = Column(String(100), nullable=True)
    ai_confidence = Column(Float, nullable=True)
    user_confirmed_category = Column(String(100), nullable=True)

    # Geographic & precision data
    address = Column(String(300), nullable=False)
    locality = Column(String(150), nullable=False, index=True)
    city = Column(String(100), default="Chennai", nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    location_type = Column(String(50), default="MANUAL_MAP", nullable=False) # GPS, MANUAL_MAP, APPROXIMATE_LANDMARK, UNAVAILABLE
    location_accuracy = Column(Float, nullable=True) # in meters when GPS available
    landmark = Column(String(300), nullable=True)
    
    is_anonymous = Column(Boolean, default=False, nullable=False)
    citizen_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    duplicate_of_id = Column(Integer, ForeignKey("issues.id", ondelete="SET NULL"), nullable=True)

    # Verification, Assignment & Resolution workflow
    verification_status = Column(SAEnum(VerificationStatus), default=VerificationStatus.PENDING, nullable=False, index=True)
    verified_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    verified_at = Column(DateTime, nullable=True)
    assigned_department = Column(String(150), nullable=True)
    assigned_team = Column(String(150), nullable=True)
    repair_progress = Column(Integer, default=0, nullable=False) # 0 to 100 percentage
    resolution_notes = Column(Text, nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    resolved_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    citizen = relationship("User", back_populates="reported_issues", foreign_keys=[citizen_id])
    category = relationship("IssueCategory", back_populates="issues")
    attachments = relationship("IssueAttachment", back_populates="issue", cascade="all, delete-orphan")
    status_history = relationship("IssueStatusHistory", back_populates="issue", cascade="all, delete-orphan", order_by="desc(IssueStatusHistory.created_at)")
    follows = relationship("IssueFollow", back_populates="issue", cascade="all, delete-orphan")
    comments = relationship("IssueComment", back_populates="issue", cascade="all, delete-orphan", order_by="asc(IssueComment.created_at)")
    collaboration = relationship("Collaboration", back_populates="issue", uselist=False)
    feedbacks = relationship("Feedback", back_populates="issue", cascade="all, delete-orphan")
    verified_by = relationship("User", foreign_keys=[verified_by_id])
    resolved_by = relationship("User", foreign_keys=[resolved_by_id])

class IssueAttachment(Base):
    __tablename__ = "issue_attachments"

    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("issues.id", ondelete="CASCADE"), nullable=False)
    file_url = Column(String(500), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_type = Column(String(100), nullable=False)
    file_size = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    issue = relationship("Issue", back_populates="attachments")

class IssueStatusHistory(Base):
    __tablename__ = "issue_status_history"

    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("issues.id", ondelete="CASCADE"), nullable=False)
    previous_status = Column(SAEnum(IssueStatus), nullable=True)
    new_status = Column(SAEnum(IssueStatus), nullable=False)
    changed_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    issue = relationship("Issue", back_populates="status_history")
    changed_by = relationship("User")

class IssueFollow(Base):
    __tablename__ = "issue_follows"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    issue_id = Column(Integer, ForeignKey("issues.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    user = relationship("User", back_populates="issue_follows")
    issue = relationship("Issue", back_populates="follows")

class IssueComment(Base):
    __tablename__ = "issue_comments"

    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("issues.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    content = Column(Text, nullable=False)
    is_official = Column(Boolean, default=False, nullable=False)
    is_flagged = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    issue = relationship("Issue", back_populates="comments")
    user = relationship("User", back_populates="issue_comments")

class ContentFlag(Base):
    __tablename__ = "content_flags"

    id = Column(Integer, primary_key=True, index=True)
    target_type = Column(String(50), nullable=False) # "ISSUE" or "COMMENT"
    target_id = Column(Integer, nullable=False)
    flagged_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    reason = Column(String(500), nullable=False)
    status = Column(SAEnum(FlagStatus), default=FlagStatus.PENDING, nullable=False)
    reviewed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    flagged_by = relationship("User", foreign_keys=[flagged_by_id])
    reviewed_by = relationship("User", foreign_keys=[reviewed_by_id])

class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("issues.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    rating = Column(Integer, nullable=False) # 1 to 5
    comments = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    issue = relationship("Issue", back_populates="feedbacks")
    user = relationship("User")

