from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum as SAEnum, Text
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.enums import VolunteerStatus, VolunteerAppStatus

class VolunteerOpportunity(Base):
    __tablename__ = "volunteer_opportunities"

    id = Column(Integer, primary_key=True, index=True)
    collaboration_id = Column(Integer, ForeignKey("collaborations.id", ondelete="CASCADE"), nullable=False)
    org_id = Column(Integer, ForeignKey("organisations.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    skills_required = Column(String(300), nullable=True) # e.g. "Physical work, Surveying, First Aid"
    capacity = Column(Integer, default=10, nullable=False)
    location = Column(String(255), nullable=False)
    event_date = Column(DateTime, nullable=True)
    status = Column(SAEnum(VolunteerStatus), default=VolunteerStatus.OPEN, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    collaboration = relationship("Collaboration", back_populates="volunteer_opportunities")
    organisation = relationship("Organisation", back_populates="volunteer_opportunities")
    applications = relationship("VolunteerApplication", back_populates="opportunity", cascade="all, delete-orphan")

class VolunteerApplication(Base):
    __tablename__ = "volunteer_applications"

    id = Column(Integer, primary_key=True, index=True)
    opportunity_id = Column(Integer, ForeignKey("volunteer_opportunities.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    status = Column(SAEnum(VolunteerAppStatus), default=VolunteerAppStatus.PENDING, nullable=False)
    message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    opportunity = relationship("VolunteerOpportunity", back_populates="applications")
    user = relationship("User", back_populates="volunteer_applications")

