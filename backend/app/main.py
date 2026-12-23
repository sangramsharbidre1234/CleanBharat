"""
CleanBharat backend — FastAPI application.

Run locally:
    cd backend
    pip install -r requirements.txt --break-system-packages
    uvicorn app.main:app --reload --port 8000

API docs auto-generated at http://localhost:8000/docs
"""
import json
import os
import shutil
import uuid
from datetime import datetime
from typing import Optional, List

import httpx
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlmodel import Session, select

from .database import init_db, get_session
from .models import (
    Report, ReportType, ReportStatus,
    InfraDemand, InfraKind, InfraStatus, InfraUpvote,
    VanBooking, VanStatus,
)
from .escalation import (
    sweep_escalations, compute_status, hours_remaining,
    generate_complaint_ref, generate_appeal_letter, SLA_HOURS,
)
from .assistant import get_assistant_reply

BASE_DIR = os.path.dirname(os.path.dirname(__file__))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
DATA_PATH = os.path.join(BASE_DIR, "data", "research_dataset.json")

os.makedirs(UPLOAD_DIR, exist_ok=True)

app = FastAPI(title="CleanBharat API", version="1.0.0")

# Dev-friendly CORS. Tighten origins before any real deployment.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

with open(DATA_PATH, "r") as f:
    RESEARCH_DATA = json.load(f)


@app.on_event("startup")
def on_startup():
    init_db()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def save_upload(file: Optional[UploadFile]) -> Optional[str]:
    if file is None:
        return None
    ext = os.path.splitext(file.filename or "")[1] or ".jpg"
    fname = f"{uuid.uuid4().hex}{ext}"
    dest = os.path.join(UPLOAD_DIR, fname)
    with open(dest, "wb") as out:
        shutil.copyfileobj(file.file, out)
    return f"/uploads/{fname}"


def report_out(r: Report) -> dict:
    """Serialize a report with live-computed escalation fields."""
    live_status = compute_status(r)
    return {
        "id": r.id,
        "type": r.type,
        "status": live_status,
        "city": r.city,
        "lat": r.lat,
        "lng": r.lng,
        "address": r.address,
        "description": r.description,
        "photo_path": r.photo_path,
        "animal_impact_photo_path": r.animal_impact_photo_path,
        "reporter_name": r.reporter_name,
        "reporter_phone": r.reporter_phone,
        "formal_complaint": r.formal_complaint,
        "complaint_ref": r.complaint_ref,
        "fine_issued": r.fine_issued,
        "fine_amount": r.fine_amount,
        "assigned_to": r.assigned_to,
        "created_at": r.created_at.isoformat(),
        "updated_at": r.updated_at.isoformat(),
        "resolved_at": r.resolved_at.isoformat() if r.resolved_at else None,
        "sla_hours": SLA_HOURS[r.type],
        "hours_remaining": hours_remaining(r),
        "can_file_formal_complaint": live_status == ReportStatus.escalated and not r.formal_complaint,
    }


# ---------------------------------------------------------------------------
# Reports (garbage pickup + littering evidence)
# ---------------------------------------------------------------------------

@app.post("/api/reports")
def create_report(
    type: ReportType = Form(...),
    city: str = Form(...),
    lat: float = Form(...),
    lng: float = Form(...),
    address: Optional[str] = Form(None),
    description: str = Form(...),
    reporter_name: str = Form(...),
    reporter_phone: Optional[str] = Form(None),
    photo: Optional[UploadFile] = File(None),
    animal_impact_photo: Optional[UploadFile] = File(None),
    session: Session = Depends(get_session),
):
    report = Report(
        type=type,
        city=city,
        lat=lat,
        lng=lng,
        address=address,
        description=description,
        reporter_name=reporter_name,
        reporter_phone=reporter_phone,
        photo_path=save_upload(photo),
        animal_impact_photo_path=save_upload(animal_impact_photo),
    )
    session.add(report)
    session.commit()
    session.refresh(report)
    return report_out(report)


@app.get("/api/reports")
def list_reports(
    city: Optional[str] = None,
    status: Optional[ReportStatus] = None,
    type: Optional[ReportType] = None,
    session: Session = Depends(get_session),
):
    sweep_escalations(session)
    query = select(Report)
    if city:
        query = query.where(Report.city == city)
    if type:
        query = query.where(Report.type == type)
    reports = session.exec(query.order_by(Report.created_at.desc())).all()
    out = [report_out(r) for r in reports]
    if status:
        out = [r for r in out if r["status"] == status]
    return out


@app.get("/api/reports/{report_id}")
def get_report(report_id: int, session: Session = Depends(get_session)):
    r = session.get(Report, report_id)
    if not r:
        raise HTTPException(404, "Report not found")
    return report_out(r)


@app.patch("/api/reports/{report_id}")
def update_report(
    report_id: int,
    status: Optional[ReportStatus] = Form(None),
    assigned_to: Optional[str] = Form(None),
    fine_issued: Optional[bool] = Form(None),
    fine_amount: Optional[float] = Form(None),
    session: Session = Depends(get_session),
):
    """Municipal-side update: change status, assign a worker, issue a fine."""
    r = session.get(Report, report_id)
    if not r:
        raise HTTPException(404, "Report not found")
    if status is not None:
        r.status = status
        if status == ReportStatus.resolved:
            r.resolved_at = datetime.utcnow()
    if assigned_to is not None:
        r.assigned_to = assigned_to
    if fine_issued is not None:
        r.fine_issued = fine_issued
    if fine_amount is not None:
        r.fine_amount = fine_amount
    r.updated_at = datetime.utcnow()
    session.add(r)
    session.commit()
    session.refresh(r)
    return report_out(r)


@app.post("/api/reports/{report_id}/formal-complaint")
def file_formal_complaint(report_id: int, session: Session = Depends(get_session)):
    """
    Citizen-triggered: only allowed once the report has genuinely breached
    its SLA (checked server-side, not just trusted from the frontend).
    Generates a real reference number and appeal-letter text grounded in
    the state Right to Public Services Act framework.
    """
    r = session.get(Report, report_id)
    if not r:
        raise HTTPException(404, "Report not found")
    if compute_status(r) != ReportStatus.escalated:
        raise HTTPException(400, "Report has not breached its SLA yet — formal complaint not available.")
    if not r.formal_complaint:
        r.formal_complaint = True
        r.complaint_ref = generate_complaint_ref(r.id)
        session.add(r)
        session.commit()
        session.refresh(r)
    letter = generate_appeal_letter(r)
    return {"complaint_ref": r.complaint_ref, "letter": letter}


# ---------------------------------------------------------------------------
# Infrastructure demand (bins / toilets)
# ---------------------------------------------------------------------------

SBM_TOILET_BENCHMARK_KM = 7  # Swachh Bharat Mission guideline: 1 toilet per 7km


@app.post("/api/infra-demands")
def create_infra_demand(
    kind: InfraKind = Form(...),
    city: str = Form(...),
    lat: float = Form(...),
    lng: float = Form(...),
    address: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    requester_name: str = Form(...),
    session: Session = Depends(get_session),
):
    demand = InfraDemand(
        kind=kind, city=city, lat=lat, lng=lng,
        address=address, description=description, requester_name=requester_name,
    )
    session.add(demand)
    session.commit()
    session.refresh(demand)
    return demand


@app.get("/api/infra-demands")
def list_infra_demands(city: Optional[str] = None, session: Session = Depends(get_session)):
    query = select(InfraDemand)
    if city:
        query = query.where(InfraDemand.city == city)
    return session.exec(query.order_by(InfraDemand.upvotes.desc())).all()


@app.post("/api/infra-demands/{demand_id}/upvote")
def upvote_infra_demand(demand_id: int, voter_name: str = Form(...), session: Session = Depends(get_session)):
    demand = session.get(InfraDemand, demand_id)
    if not demand:
        raise HTTPException(404, "Demand not found")
    already = session.exec(
        select(InfraUpvote).where(InfraUpvote.demand_id == demand_id, InfraUpvote.voter_name == voter_name)
    ).first()
    if already:
        raise HTTPException(400, "Already upvoted by this name — one vote per person for this demo.")
    session.add(InfraUpvote(demand_id=demand_id, voter_name=voter_name))
    demand.upvotes += 1
    session.add(demand)
    session.commit()
    session.refresh(demand)
    return demand


@app.patch("/api/infra-demands/{demand_id}")
def update_infra_demand(demand_id: int, status: InfraStatus = Form(...), session: Session = Depends(get_session)):
    demand = session.get(InfraDemand, demand_id)
    if not demand:
        raise HTTPException(404, "Demand not found")
    demand.status = status
    session.add(demand)
    session.commit()
    session.refresh(demand)
    return demand


# ---------------------------------------------------------------------------
# Van bookings
# ---------------------------------------------------------------------------

@app.post("/api/van-bookings")
def create_van_booking(
    city: str = Form(...),
    lat: float = Form(...),
    lng: float = Form(...),
    address: Optional[str] = Form(None),
    waste_type: str = Form(...),
    preferred_date: str = Form(...),
    notes: Optional[str] = Form(None),
    requester_name: str = Form(...),
    requester_phone: Optional[str] = Form(None),
    session: Session = Depends(get_session),
):
    booking = VanBooking(
        city=city, lat=lat, lng=lng, address=address,
        waste_type=waste_type, preferred_date=preferred_date, notes=notes,
        requester_name=requester_name, requester_phone=requester_phone,
    )
    session.add(booking)
    session.commit()
    session.refresh(booking)
    return booking


@app.get("/api/van-bookings")
def list_van_bookings(city: Optional[str] = None, session: Session = Depends(get_session)):
    query = select(VanBooking)
    if city:
        query = query.where(VanBooking.city == city)
    return session.exec(query.order_by(VanBooking.created_at.desc())).all()


@app.patch("/api/van-bookings/{booking_id}")
def update_van_booking(booking_id: int, status: VanStatus = Form(...), session: Session = Depends(get_session)):
    booking = session.get(VanBooking, booking_id)
    if not booking:
        raise HTTPException(404, "Booking not found")
    booking.status = status
    session.add(booking)
    session.commit()
    session.refresh(booking)
    return booking


# ---------------------------------------------------------------------------
# Education content / research dataset (city-aware)
# ---------------------------------------------------------------------------

@app.get("/api/cities")
def list_cities():
    """List of researched cities available for the city picker."""
    cities = RESEARCH_DATA.get("cities", {})
    return sorted([k for k in cities.keys() if not k.startswith("_") and k != "scope_covered" and k != "tier_note"])


@app.get("/api/cities/{city}")
def get_city_data(city: str):
    cities = RESEARCH_DATA.get("cities", {})
    if city not in cities:
        raise HTTPException(404, f"No researched data for '{city}' yet.")
    return cities[city]


@app.get("/api/education")
def get_education_content():
    """National-level content: not city-specific — waste stats, regulations,
    bin guide, animal impact framing, Indore case study, recycling info."""
    keys = [
        "national_waste_stats", "regulatory_framework", "bin_segregation_guide",
        "animal_impact", "infrastructure_demand_bins_toilets",
        "proof_of_concept_indore", "recycling_circular_economy",
        "water_body_pollution_by_city",
    ]
    return {k: RESEARCH_DATA.get(k) for k in keys}


# ---------------------------------------------------------------------------
# Dashboard stats (municipal view)
# ---------------------------------------------------------------------------

@app.get("/api/stats")
def get_stats(city: Optional[str] = None, session: Session = Depends(get_session)):
    sweep_escalations(session)
    query = select(Report)
    if city:
        query = query.where(Report.city == city)
    reports = session.exec(query).all()

    by_status = {s.value: 0 for s in ReportStatus}
    by_type = {t.value: 0 for t in ReportType}
    for r in reports:
        by_status[compute_status(r).value] += 1
        by_type[r.type.value] += 1

    infra_query = select(InfraDemand)
    if city:
        infra_query = infra_query.where(InfraDemand.city == city)
    infra = session.exec(infra_query).all()

    return {
        "total_reports": len(reports),
        "by_status": by_status,
        "by_type": by_type,
        "fines_issued": sum(1 for r in reports if r.fine_issued),
        "formal_complaints_filed": sum(1 for r in reports if r.formal_complaint),
        "infra_demands_total": len(infra),
        "infra_demands_open": sum(1 for d in infra if d.status == InfraStatus.requested),
    }


# ---------------------------------------------------------------------------
# Live AQI (the one genuinely real-time data source — see research notes)
# ---------------------------------------------------------------------------

DATA_GOV_IN_API_KEY = os.environ.get("DATA_GOV_IN_API_KEY", "")
AQI_RESOURCE_URL = "https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69"


@app.get("/api/aqi")
async def get_aqi(city: str = Query(...)):
    """
    Proxies CPCB's real-time AQI feed via data.gov.in.
    Requires a free API key from data.gov.in — set DATA_GOV_IN_API_KEY.
    Without a key, returns a clear "not configured" response rather than
    fabricating a number — the app should never show a fake live value.
    """
    if not DATA_GOV_IN_API_KEY:
        return {
            "configured": False,
            "message": "Live AQI requires a free data.gov.in API key. "
                       "Get one at https://data.gov.in and set DATA_GOV_IN_API_KEY.",
        }
    params = {
        "api-key": DATA_GOV_IN_API_KEY,
        "format": "json",
        "filters[city]": city,
        "limit": 5,
    }
    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.get(AQI_RESOURCE_URL, params=params)
    if resp.status_code != 200:
        raise HTTPException(502, "AQI upstream service unavailable")
    return {"configured": True, "data": resp.json().get("records", [])}


@app.get("/")
def root():
    return {"service": "CleanBharat API", "status": "ok", "docs": "/docs"}


# ---------------------------------------------------------------------------
# AI Assistant (citizen-side floating chat bubble)
# ---------------------------------------------------------------------------

class ChatMessage(BaseModel):
    role: str  # "user" | "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str
    history: List[ChatMessage] = []
    city: Optional[str] = None


@app.post("/api/assistant/chat")
async def assistant_chat(req: ChatRequest):
    """
    Citizen-side AI assistant: navigation help + data-grounded Q&A.
    Requires ANTHROPIC_API_KEY to be set for full AI responses — see
    app/assistant.py. Without a key, returns a genuinely useful
    keyword-based navigation fallback rather than failing outright.
    """
    education_data = {
        k: RESEARCH_DATA.get(k) for k in
        ["national_waste_stats", "regulatory_framework", "bin_segregation_guide", "animal_impact"]
    }
    city_data = RESEARCH_DATA.get("cities", {}).get(req.city) if req.city else None

    result = await get_assistant_reply(
        message=req.message,
        history=[m.dict() for m in req.history],
        city=req.city,
        education_data=education_data,
        city_data=city_data,
    )
    return result
