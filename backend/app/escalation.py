"""
Escalation logic.

SLA windows (see project research notes):
- Littering evidence: 24h. Evidence/context is time-sensitive, and SWM Rules
  2026 spot-fine eligibility is strongest when acted on quickly.
- Pickup requests: 48h. Matches Indore Municipal Corporation's real,
  publicly-documented citizen helpline resolution SLA — not an arbitrary
  number.

When a report crosses its SLA without reaching `resolved`, it is considered
escalated. This is computed live (see `compute_status`) so status is never
stale even if the sweep hasn't run yet, and persisted by `sweep_escalations`
so simple DB list/filter queries also reflect it.
"""
from datetime import datetime, timedelta
from typing import Optional
from sqlmodel import Session, select

from .models import Report, ReportType, ReportStatus

SLA_HOURS = {
    ReportType.littering: 24,
    ReportType.pickup: 48,
}


def sla_deadline(report: Report) -> datetime:
    hours = SLA_HOURS[report.type]
    return report.created_at + timedelta(hours=hours)


def hours_remaining(report: Report) -> float:
    """Positive = time left. Negative = hours overdue."""
    delta = sla_deadline(report) - datetime.utcnow()
    return round(delta.total_seconds() / 3600, 1)


def compute_status(report: Report) -> ReportStatus:
    """Live-computed status — never trust a stale stored value for escalation."""
    if report.status == ReportStatus.resolved:
        return ReportStatus.resolved
    if datetime.utcnow() > sla_deadline(report):
        return ReportStatus.escalated
    return report.status


def sweep_escalations(session: Session) -> int:
    """
    Persist computed escalations for any report that has crossed its SLA
    but isn't marked escalated/resolved yet. Returns count of reports updated.
    Call this at the top of any list/read endpoint so data is always fresh.
    """
    reports = session.exec(
        select(Report).where(Report.status.in_([ReportStatus.new, ReportStatus.in_progress]))
    ).all()

    updated = 0
    for r in reports:
        if compute_status(r) == ReportStatus.escalated:
            r.status = ReportStatus.escalated
            r.updated_at = datetime.utcnow()
            session.add(r)
            updated += 1
    if updated:
        session.commit()
    return updated


def generate_complaint_ref(report_id: int) -> str:
    """
    Human-readable formal complaint reference number.
    Format: CB-<city initials free>-<report id>-<date> — deliberately looks
    like an official filed-document number, matching the app's civic-signage
    visual identity (see design notes).
    """
    date_part = datetime.utcnow().strftime("%Y%m%d")
    return f"CB-{report_id:05d}-{date_part}"


def generate_appeal_letter(report: Report) -> str:
    """
    Auto-generated formal escalation/appeal letter text.

    Legal grounding: most Indian states have a Right to Public Services Act
    / Citizen's Charter framework that sets binding service-delivery
    deadlines and allows per-day penalties on the responsible officer for
    delay. This letter cites that framework generically — it does NOT claim
    the citizen can personally fine an official; it requests formal
    escalation citing the missed SLA, which is the legally accurate ask.
    """
    overdue_hours = abs(hours_remaining(report))
    kind_label = "garbage collection" if report.type == ReportType.pickup else "littering/dumping evidence"

    return f"""FORMAL SERVICE ESCALATION REQUEST
Reference: {report.complaint_ref}
Date filed: {datetime.utcnow().strftime('%d %B %Y')}

To: Grievance Cell / Sanitation Department
Subject: Escalation of unresolved {kind_label} report — SLA breach

This is a formal escalation of report {report.complaint_ref}, submitted on
{report.created_at.strftime('%d %B %Y, %I:%M %p')} at the following location:

  {report.address or f'{report.lat:.5f}, {report.lng:.5f}'}
  City: {report.city}

Description of issue:
  {report.description}

This report has remained unresolved for approximately {overdue_hours:.0f} hours
beyond the applicable service-level timeframe. Under the state's Right to
Public Services Act / Citizen's Charter framework, unresolved service
requests beyond the notified timeframe are eligible for formal escalation
and may attract a per-day penalty on the responsible officer for continued
delay, as provided under the applicable state Act.

I request that this matter be escalated to the appropriate Grievance
Redressal / Appellate Authority for time-bound resolution.

Filed via CleanBharat
Reporter: {report.reporter_name}
Contact: {report.reporter_phone or 'Not provided'}
"""
