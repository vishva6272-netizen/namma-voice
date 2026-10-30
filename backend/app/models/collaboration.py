from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum as SAEnum, Text
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.enums import CollabStatus, InvitationStatus, TaskStatus, TaskPriority, ResourceType, FulfilmentStatus

class Collaboration(Base):
    __tablename__ = "collaborations"

    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("issues.id", ondelete="CASCADE"), unique=True, nullable=False)
    lead_org_id = Column(Integer, ForeignKey("organisations.id"), nullable=False)
    title = Column(String(255), nullable=False)
    objective = Column(Text, nullable=False)
    status = Column(SAEnum(CollabStatus), default=CollabStatus.ACTIVE, nullable=False)
    internal_notes = Column(Text, nullable=True) # Visible only to participants
    completion_evidence = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    issue = relationship("Issue", back_populates="collaboration")
    lead_org = relationship("Organisation", back_populates="led_collaborations", foreign_keys=[lead_org_id])
    members = relationship("CollaborationMember", back_populates="collaboration", cascade="all, delete-orphan")
    invitations = relationship("CollaborationInvitation", back_populates="collaboration", cascade="all, delete-orphan")
    tasks = relationship("Task", back_populates="collaboration", cascade="all, delete-orphan")
    contributions = relationship("ResourceContribution", back_populates="collaboration", cascade="all, delete-orphan")
    volunteer_opportunities = relationship("VolunteerOpportunity", back_populates="collaboration", cascade="all, delete-orphan")

class CollaborationMember(Base):
    __tablename__ = "collaboration_members"

    id = Column(Integer, primary_key=True, index=True)
    collaboration_id = Column(Integer, ForeignKey("collaborations.id", ondelete="CASCADE"), nullable=False)
    organisation_id = Column(Integer, ForeignKey("organisations.id", ondelete="CASCADE"), nullable=False)
    role = Column(String(50), default="PARTNER", nullable=False) # LEAD, PARTNER
    joined_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    collaboration = relationship("Collaboration", back_populates="members")
    organisation = relationship("Organisation", back_populates="collaborations")

class CollaborationInvitation(Base):
    __tablename__ = "collaboration_invitations"

    id = Column(Integer, primary_key=True, index=True)
    collaboration_id = Column(Integer, ForeignKey("collaborations.id", ondelete="CASCADE"), nullable=True)
    issue_id = Column(Integer, ForeignKey("issues.id", ondelete="CASCADE"), nullable=False)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    recipient_org_id = Column(Integer, ForeignKey("organisations.id", ondelete="CASCADE"), nullable=False)
    status = Column(SAEnum(InvitationStatus), default=InvitationStatus.PENDING, nullable=False)
    message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    collaboration = relationship("Collaboration", back_populates="invitations")
    recipient_org = relationship("Organisation", back_populates="received_invitations")
    sender = relationship("User")

class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    collaboration_id = Column(Integer, ForeignKey("collaborations.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    priority = Column(SAEnum(TaskPriority), default=TaskPriority.MEDIUM, nullable=False)
    status = Column(SAEnum(TaskStatus), default=TaskStatus.TODO, nullable=False)
    due_date = Column(DateTime, nullable=True)
    assigned_to_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    collaboration = relationship("Collaboration", back_populates="tasks")
    assigned_to = relationship("User")

class ResourceContribution(Base):
    __tablename__ = "resource_contributions"

    id = Column(Integer, primary_key=True, index=True)
    collaboration_id = Column(Integer, ForeignKey("collaborations.id", ondelete="CASCADE"), nullable=False)
    contributor_org_id = Column(Integer, ForeignKey("organisations.id", ondelete="SET NULL"), nullable=True)
    contributor_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    resource_type = Column(SAEnum(ResourceType), default=ResourceType.VOLUNTEER_TIME, nullable=False)
    description = Column(String(500), nullable=False)
    quantity_or_hours = Column(String(100), nullable=True) # e.g. "20 Hours", "50 Cement Bags", "1 JCB Truck"
    fulfilment_status = Column(SAEnum(FulfilmentStatus), default=FulfilmentStatus.PLEDGED, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    collaboration = relationship("Collaboration", back_populates="contributions")
    organisation = relationship("Organisation", back_populates="contributions")
    contributor = relationship("User")

