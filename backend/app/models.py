"""
Core data models for CleanBharat.

Design notes:
- ReportType splits "pickup" (garbage collection request) from "littering"
  (evidence report against a person/establishment) because they have
  different SLAs and different citizen-facing follow-up actions.
- Escalation is computed, not stored as a separate cron job: `is_escalated()`
  checks elapsed time against the type-specific SLA. A lightweight background
  sweep (see escalation.py) periodically persists the status change so it's
  visible in simple list queries too, but the source of truth is always time
  elapsed vs SLA, so the app never shows a stale status.
"""
from datetime import datetime
from enum import Enum
from typing import Optional
from sqlmodel import SQLModel, Field


class ReportType(str, Enum):
    pickup = "pickup"          # "please collect garbage here"
    littering = "littering"    # photo evidence of someone littering/dumping


class ReportStatus(str, Enum):
    new = "new"
    in_progress = "in_progress"
    escalated = "escalated"
    resolved = "resolved"


class InfraKind(str, Enum):
    bin = "bin"
    toilet = "toilet"
    other = "other"


class InfraStatus(str, Enum):
    requested = "requested"
    planned = "planned"
    approved = "approved"
    completed = "completed"


class VanStatus(str, Enum):
    requested = "requested"
    scheduled = "scheduled"
    completed = "completed"
    cancelled = "cancelled"


class Report(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    type: ReportType
    status: ReportStatus = Field(default=ReportStatus.new)

    # Location
    city: str = Field(index=True)
    lat: float
    lng: float
    address: Optional[str] = None

    # Content
    description: str
    photo_path: Optional[str] = None          # main evidence photo
    animal_impact_photo_path: Optional[str] = None  # optional "impact wall" photo

    # Reporter (kept minimal — no real auth for the hackathon build)
    reporter_name: str
    reporter_phone: Optional[str] = None

    # Legal/escalation
    formal_complaint: bool = Field(default=False)
    complaint_ref: Optional[str] = None
    fine_issued: bool = Field(default=False)
    fine_amount: Optional[float] = None
    assigned_to: Optional[str] = None

    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    resolved_at: Optional[datetime] = None


class InfraDemand(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    kind: InfraKind
    status: InfraStatus = Field(default=InfraStatus.requested)

    city: str = Field(index=True)
    lat: float
    lng: float
    address: Optional[str] = None
    description: Optional[str] = None

    upvotes: int = Field(default=1)  # creator counts as first upvote
    requester_name: str

    created_at: datetime = Field(default_factory=datetime.utcnow)


class InfraUpvote(SQLModel, table=True):
    """Tracks who upvoted what, so the same person/device can't spam upvotes."""
    id: Optional[int] = Field(default=None, primary_key=True)
    demand_id: int = Field(foreign_key="infrademand.id", index=True)
    voter_name: str
    created_at: datetime = Field(default_factory=datetime.utcnow)


class VanBooking(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    status: VanStatus = Field(default=VanStatus.requested)

    city: str = Field(index=True)
    lat: float
    lng: float
    address: Optional[str] = None

    waste_type: str  # e.g. "bulk household", "construction debris", "e-waste"
    preferred_date: str  # ISO date string, kept simple for the hackathon build
    notes: Optional[str] = None

    requester_name: str
    requester_phone: Optional[str] = None

    created_at: datetime = Field(default_factory=datetime.utcnow)
