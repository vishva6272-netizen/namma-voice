from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Enum as SAEnum, Text
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.enums import OrgType, VerificationStatus

class Organisation(Base):
    __tablename__ = "organisations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, index=True, nullable=False)
    org_type = Column(SAEnum(OrgType), default=OrgType.NGO, nullable=False)
    description = Column(Text, nullable=False)
    contact_email = Column(String(255), nullable=False)
    contact_phone = Column(String(50), nullable=True)
    website = Column(String(255), nullable=True)
    logo_url = Column(String(500), nullable=True)
    areas_served = Column(String(500), nullable=False)  # e.g. "Chennai,Tambaram,Guindy"
    expertise = Column(String(500), nullable=False)     # e.g. "Sanitation,Drainage,Environment"
    available_resources = Column(String(500), nullable=False) # e.g. "Volunteers,Cleaning Equipment,Trucks"
    volunteer_capacity = Column(Integer, default=50, nullable=False)
    verification_status = Column(SAEnum(VerificationStatus), default=VerificationStatus.PENDING, nullable=False, index=True)
    is_demo = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    members = relationship("OrganisationMember", back_populates="organisation", cascade="all, delete-orphan")
    verifications = relationship("OrganisationVerificationRequest", back_populates="organisation", cascade="all, delete-orphan")
    led_collaborations = relationship("Collaboration", back_populates="lead_org", foreign_keys="[Collaboration.lead_org_id]")
    collaborations = relationship("CollaborationMember", back_populates="organisation")
    volunteer_opportunities = relationship("VolunteerOpportunity", back_populates="organisation")
    contributions = relationship("ResourceContribution", back_populates="organisation")
    received_invitations = relationship("CollaborationInvitation", back_populates="recipient_org")

class OrganisationMember(Base):
    __tablename__ = "organisation_members"

    id = Column(Integer, primary_key=True, index=True)
    org_id = Column(Integer, ForeignKey("organisations.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    role = Column(String(50), default="MEMBER", nullable=False)  # ADMIN, MEMBER
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    organisation = relationship("Organisation", back_populates="members")
    user = relationship("User", back_populates="org_memberships")

class OrganisationVerificationRequest(Base):
    __tablename__ = "organisation_verification_requests"

    id = Column(Integer, primary_key=True, index=True)
    org_id = Column(Integer, ForeignKey("organisations.id", ondelete="CASCADE"), nullable=False)
    submitted_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    documentation_note = Column(Text, nullable=False)
    status = Column(SAEnum(VerificationStatus), default=VerificationStatus.PENDING, nullable=False)
    admin_feedback = Column(Text, nullable=True)
    reviewed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    organisation = relationship("Organisation", back_populates="verifications")

