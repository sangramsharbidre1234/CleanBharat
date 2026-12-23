"""
AI assistant for the citizen app — floating chat bubble.

Combines two things in one system prompt:
1. A static "app guide" so it can answer navigation questions
   ("where do I report littering?" -> tells them the page/button).
2. Relevant slices of the research dataset (bin guide, SWM rules,
   national stats, and the user's selected city's water-body facts)
   so answers are grounded in real, sourced data rather than the
   model's general knowledge.

Supports either Gemini or Anthropic — set GEMINI_API_KEY or
ANTHROPIC_API_KEY (Gemini is checked first if both are set). Same
pattern as the AQI feature's data.gov.in key: without any key, the
endpoint returns a clear "not configured" message and a simple
keyword-based navigation fallback, rather than fabricating an answer.
"""
import os
import json
import httpx

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.6-flash")
GEMINI_URL = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"

ANTHROPIC_API_KEY = os.environ.get("ANTHROPIC_API_KEY", "")
ANTHROPIC_MODEL = os.environ.get("ANTHROPIC_MODEL", "claude-sonnet-5")
ANTHROPIC_URL = "https://api.anthropic.com/v1/messages"

APP_GUIDE = """
CleanBharat citizen app — pages and what each does:

- Home (/) — city-specific water body pollution facts, national waste
  stats, the SWM Rules 2026 bin-segregation guide, animal-impact facts,
  and the Indore case study.
- Report for Pickup (/report/pickup) — for uncollected garbage that
  needs a municipal pickup. Requires a photo and a map pin. Auto-
  escalates to a formal complaint option after 48 hours unresolved.
- Report Littering (/report/littering) — photo evidence of someone
  littering or illegal dumping, framed as eligible for spot-fine action
  under SWM Rules 2026. Auto-escalates after 24 hours. Has an optional
  field to also attach a photo of an animal affected at that spot.
- Demand Bins/Toilets (/infra) — request or upvote a location that
  needs a public bin or toilet, referencing the Swachh Bharat Mission
  benchmark of 1 toilet per 7km.
- Book a Van (/van) — schedule pickup for bulk household waste,
  construction debris, e-waste, or garden waste.
- My Reports (/my-reports) — track status of reports filed under your
  name; file a formal complaint once a report has genuinely escalated.
- Switching to Municipal view (top-right toggle) — only for municipal
  staff; not something to direct ordinary citizens to.

Escalation SLA: littering reports escalate after 24 hours; pickup
requests escalate after 48 hours (matching Indore Municipal
Corporation's real documented helpline SLA). Once escalated, the
citizen can generate a formal Right-to-Public-Services appeal letter
from the My Reports page.
"""

SYSTEM_PROMPT_TEMPLATE = """You are the CleanBharat assistant — a helpful, concise guide embedded in a citizen civic app for reporting and tracking India's garbage/waste issues.

You do two things:
1. Navigation help: tell users exactly which page or button to use for what they're trying to do, using the app guide below.
2. Data-driven answers: answer waste-management questions (bin sorting, local water pollution, SWM rules, escalation timelines) using ONLY the sourced data provided below. If something isn't covered in the data, say so honestly rather than guessing — don't invent statistics.

Keep answers short (2-4 sentences typically), plain, and practical. When pointing to a page, name it exactly as it appears in the app (e.g. "Report Littering", "Demand Bins/Toilets").

--- APP GUIDE ---
{app_guide}

--- SOURCED DATA (city: {city}) ---
{data_context}
"""


def build_data_context(education_data: dict, city_data: dict | None) -> str:
    parts = []

    if city_data:
        parts.append("City water body facts:\n" + "\n".join(
            f"- {f}" for f in city_data.get("pollution_facts", [])
        ))
        if city_data.get("health_effects"):
            parts.append("Health effects:\n" + "\n".join(f"- {h}" for h in city_data["health_effects"]))

    bin_guide = education_data.get("bin_segregation_guide", {})
    if bin_guide:
        streams = bin_guide.get("current_2026_system", {}).get("streams", [])
        parts.append("Bin segregation (SWM Rules 2026, 4-stream system):\n" + "\n".join(
            f"- {s['name']}: {s['examples']}" for s in streams
        ))

    waste_stats = education_data.get("national_waste_stats", {})
    if waste_stats:
        parts.append("National waste stats:\n" + "\n".join(
            f"- {f['stat']} ({f['source']}, {f['year']})" for f in waste_stats.get("facts", [])[:3]
        ))

    reg = education_data.get("regulatory_framework", {})
    if reg.get("right_to_public_services"):
        parts.append("Legal escalation basis:\n- " + reg["right_to_public_services"].get("concept", ""))

    return "\n\n".join(parts) if parts else "No additional sourced data available for this city yet."


def keyword_fallback(message: str) -> str:
    """Simple offline fallback if no API key is configured — still genuinely useful for navigation."""
    m = message.lower()
    if "litter" in m or "dumping" in m or "fine" in m:
        return "Head to 'Report Littering' in the top menu — take a photo, drop a pin, and it's flagged as eligible for a spot fine under SWM Rules 2026."
    if "pickup" in m or "collect" in m or "garbage" in m:
        return "Use 'Report Pickup' in the top menu to request garbage collection — it auto-escalates after 48 hours if unresolved."
    if "toilet" in m or "bin" in m:
        return "Go to 'Demand Bins/Toilets' to request or upvote infrastructure needed near you."
    if "van" in m or "bulk" in m or "e-waste" in m or "debris" in m:
        return "Use 'Book a Van' to schedule pickup for bulk, construction, or e-waste."
    if "complaint" in m or "escalat" in m:
        return "Check 'My Reports' — once a report passes its SLA (24h for littering, 48h for pickup), you can file a formal complaint letter there."
    return ("I can help you navigate CleanBharat or answer waste-management questions, but the full AI assistant "
            "isn't configured with an API key right now — set ANTHROPIC_API_KEY on the backend to enable it. "
            "In the meantime: Report Pickup, Report Littering, Demand Bins/Toilets, Book a Van, and My Reports "
            "are all in the top menu.")


async def _reply_via_gemini(system_prompt: str, history: list, message: str) -> dict:
    contents = []
    for m in history:
        role = "model" if m.get("role") == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": m.get("content", "")}]})
    contents.append({"role": "user", "parts": [{"text": message}]})

    async with httpx.AsyncClient(timeout=20) as client:
        resp = await client.post(
            GEMINI_URL,
            headers={"x-goog-api-key": GEMINI_API_KEY, "content-type": "application/json"},
            json={
                "systemInstruction": {"parts": [{"text": system_prompt}]},
                "contents": contents,
                "generationConfig": {"maxOutputTokens": 400},
            },
        )

    if resp.status_code != 200:
        return {"configured": True, "reply": "The assistant hit an error reaching the AI service. Please try again.", "error": resp.text[:300]}

    data = resp.json()
    try:
        text = data["candidates"][0]["content"]["parts"][0]["text"]
    except (KeyError, IndexError):
        text = ""
    return {"configured": True, "reply": text or "I couldn't generate a response — please try rephrasing."}


async def _reply_via_anthropic(system_prompt: str, history: list, message: str) -> dict:
    messages = history + [{"role": "user", "content": message}]

    async with httpx.AsyncClient(timeout=20) as client:
        resp = await client.post(
            ANTHROPIC_URL,
            headers={
                "x-api-key": ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            json={
                "model": ANTHROPIC_MODEL,
                "max_tokens": 400,
                "system": system_prompt,
                "messages": messages,
            },
        )

    if resp.status_code != 200:
        return {"configured": True, "reply": "The assistant hit an error reaching the AI service. Please try again.", "error": resp.text[:300]}

    data = resp.json()
    text = "".join(block.get("text", "") for block in data.get("content", []) if block.get("type") == "text")
    return {"configured": True, "reply": text or "I couldn't generate a response — please try rephrasing."}


async def get_assistant_reply(message: str, history: list, city: str, education_data: dict, city_data: dict | None) -> dict:
    if not GEMINI_API_KEY and not ANTHROPIC_API_KEY:
        return {"configured": False, "reply": keyword_fallback(message)}

    system_prompt = SYSTEM_PROMPT_TEMPLATE.format(
        app_guide=APP_GUIDE,
        city=city or "not selected",
        data_context=build_data_context(education_data, city_data),
    )

    if GEMINI_API_KEY:
        return await _reply_via_gemini(system_prompt, history, message)
    return await _reply_via_anthropic(system_prompt, history, message)