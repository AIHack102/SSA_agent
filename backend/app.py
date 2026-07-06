#!/usr/bin/env python3
"""
app.py - Ollama-backed backend for the Solution Selection Agent prototype.

POST /api/discover
  Input : { "requirement": {...} }  (category, industry, region, deployment, compliance[])
  Does  : two Ollama calls on llama3.1:8b -
            1) vendor shortlist  -> [{name, pos}]
            2) capability framework (func/tech/partner) -> [{lever,l1,l2,l3,prio,desc}]
          then appends the six fixed Cost Modeling leaves server-side.
  Output: { vendors:[...], caps:[...], raw:{...} }  in the exact shapes the V9 UI expects.

Prototype note: llama3.1:8b is small; prompts are deliberately simpler/smaller than
the Opus versions, JSON is extracted robustly, and one repair-retry is attempted.

Run:
    pip install -r requirements.txt
    uvicorn app:app --reload --port 8000
Prereq:
    ollama run llama3.1:8b        (or: ollama serve)
"""

import json
import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ---------------------------------------------------------------------------
# EDIT for your machine if needed.
OLLAMA_URL = "http://localhost:11434"
OLLAMA_MODEL = "llama3.1:8b"
# ---------------------------------------------------------------------------

# Fixed Cost Modeling leaves (mirror of the V9 constant). Appended server-side.
COST_LEAVES = [
    ("Licensing & pricing model", "Pricing model",
     "Perpetual, annual subscription or multi-year, and billing timing."),
    ("Licensing & pricing model", "Licensing metric",
     "Enterprise-wide (unlimited) versus per-user / per-seat licensing."),
    ("Licensing & pricing model", "Licensing cost",
     "Published license price or pricing tier where available."),
    ("Implementation & one-time costs", "Initial setup / capex",
     "One-time implementation / setup cost for non-SaaS deployments (N/A for SaaS)."),
    ("Ongoing & total cost", "Annual maintenance / support %",
     "Yearly maintenance or support as a percentage of licence (perpetual models)."),
    ("Ongoing & total cost", "Total cost of ownership",
     "Modelled total cost of ownership at the client's scale."),
]
PRIOS = {"Must", "Should", "Could", "Won't"}

app = FastAPI(title="SSA prototype backend")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"], allow_headers=["*"],
)


class Requirement(BaseModel):
    category: str = ""
    industry: str | None = ""
    region: str | None = ""
    deployment: str | None = ""
    compliance: list[str] | None = None


class DiscoverRequest(BaseModel):
    requirement: Requirement


def _extract_json(text: str):
    """Pull the first balanced JSON object/array out of an LLM reply."""
    t = text.replace("```json", "").replace("```", "").strip()
    a, b = t.find("{"), t.find("[")
    start = a if b == -1 else b if a == -1 else min(a, b)
    if start == -1:
        raise ValueError("no JSON in reply")
    depth, in_str, esc, opener = 0, False, False, t[start]
    closer = "}" if opener == "{" else "]"
    for i in range(start, len(t)):
        c = t[i]
        if esc:
            esc = False; continue
        if c == "\\":
            esc = True; continue
        if c == '"':
            in_str = not in_str
        if in_str:
            continue
        if c == opener:
            depth += 1
        elif c == closer:
            depth -= 1
            if depth == 0:
                return json.loads(t[start:i + 1])
    raise ValueError("unbalanced JSON")


async def _ask(system: str, user: str, num_predict: int = 1500) -> str:
    payload = {
        "model": OLLAMA_MODEL, "stream": False,
        "format": "json",  # ask Ollama to constrain output to JSON
        "options": {"temperature": 0, "num_predict": num_predict},
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    }
    async with httpx.AsyncClient(timeout=300) as client:
        r = await client.post(OLLAMA_URL + "/api/chat", json=payload)
        r.raise_for_status()
        return r.json().get("message", {}).get("content", "")


def _req_line(rq: Requirement) -> str:
    bits = ["Category: " + (rq.category or "").strip()]
    if rq.industry: bits.append("Industry: " + rq.industry)
    if rq.region: bits.append("Region: " + rq.region)
    if rq.deployment: bits.append("Deployment: " + rq.deployment)
    if rq.compliance: bits.append("Compliance: " + ", ".join(rq.compliance))
    return "\n".join(bits)


async def _get_vendors(rq: Requirement):
    system = (
        "You are a vendor-selection discovery agent. Given a technology requirement, "
        "list the leading commercial vendors/products for that category from your own "
        "knowledge. Respect any region/compliance constraints. Return 4 to 6 vendors. "
        'Return ONLY JSON in this exact shape: '
        '{"vendors":[{"name":"Vendor name","pos":"positioning under 14 words"}]}'
    )
    raw = await _ask(system, _req_line(rq), 900)
    try:
        data = _extract_json(raw)
        vendors = data.get("vendors", data if isinstance(data, list) else [])
    except Exception:
        vendors = []
    clean = []
    for v in vendors[:6]:
        if isinstance(v, dict) and v.get("name"):
            clean.append({"name": str(v["name"])[:60],
                          "pos": str(v.get("pos", ""))[:120]})
    return clean, raw


async def _get_caps(rq: Requirement):
    system = (
        "You are a capability-framework agent for vendor selection. Build a framework of "
        "capabilities to evaluate products in the stated category. Use exactly three "
        "categories via the 'lever' field: 'func' (functional fit - what the product does), "
        "'tech' (technical fit - architecture, integration, security, scalability), "
        "'partner' (vendor partnership - viability, domain depth, regional presence, support). "
        "Do NOT produce any cost rows. Each row has: lever, l1 (capability area), l2 (capability), "
        "l3 (sub-capability - the scored leaf), prio (one of Must/Should/Could/Won't), and desc "
        "(one short sentence). Produce 18 to 30 rows total, specific to the category, no invented "
        "fluff. "
        'Return ONLY JSON in this exact shape: '
        '{"caps":[{"lever":"func","l1":"area","l2":"capability","l3":"sub-capability",'
        '"prio":"Must","desc":"one short sentence"}]}'
    )
    user = _req_line(rq)
    raw = await _ask(system, user, 2500)
    caps = _parse_caps(raw)
    # one repair-retry if the model returned nothing usable
    if not caps:
        raw2 = await _ask(system + " Return valid minified JSON only.", user, 2500)
        caps = _parse_caps(raw2)
        raw = raw + "\n\n---retry---\n\n" + raw2
    return caps, raw


def _parse_caps(raw: str):
    try:
        data = _extract_json(raw)
        rows = data.get("caps", data if isinstance(data, list) else [])
    except Exception:
        return []
    out = []
    for c in rows:
        if not isinstance(c, dict):
            continue
        lever = c.get("lever")
        if lever not in ("func", "tech", "partner"):
            continue
        l3 = c.get("l3") or c.get("l2")
        if not l3:
            continue
        prio = c.get("prio")
        if prio not in PRIOS:
            prio = "Should"
        out.append({
            "lever": lever,
            "l1": (c.get("l1") or "General"),
            "l2": (c.get("l2") or l3),
            "l3": l3,
            "prio": prio,
            "desc": (c.get("desc") or ""),
        })
    return out


def _assemble(vendors, caps):
    """Attach ids and the null score/evidence arrays the UI expects, then append cost rows."""
    n = len(vendors)
    full = []
    for i, c in enumerate(caps):
        full.append({
            "id": "c" + str(i),
            "lever": c["lever"], "l1": c["l1"], "l2": c["l2"], "l3": c["l3"],
            "prio": c["prio"], "desc": c["desc"],
            "source": "", "article": "", "citeContext": "",
            "s": None, "ev": None, "deferred": False, "userScore": False,
        })
    base = len(full)
    for j, (l1, l3, desc) in enumerate(COST_LEAVES):
        full.append({
            "id": "cost" + str(j),
            "lever": "cost", "l1": l1, "l2": l3, "l3": l3,
            "prio": None, "desc": desc,
            "source": "[Vendor site]", "article": "Vendor pricing pages",
            "citeContext": "Confirm commercial terms from the vendor's pricing page.",
            "s": None, "ev": None, "deferred": False, "userScore": True,
            "setup": (l3 == "Initial setup / capex"),
        })
    return full


@app.get("/api/health")
async def health():
    info = {"backend": "ok", "model": OLLAMA_MODEL}
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.get(OLLAMA_URL + "/api/tags")
            r.raise_for_status()
            names = [m.get("name") for m in r.json().get("models", [])]
        info["ollama"] = "ok"
        info["models_available"] = names
        info["model_pulled"] = OLLAMA_MODEL in names
    except Exception as e:
        info["ollama"] = "unreachable: " + str(e)
    return info


@app.post("/api/discover")
async def discover(req: DiscoverRequest):
    rq = req.requirement
    if not (rq.category or "").strip():
        return {"error": "empty requirement"}

    try:
        vendors, vraw = await _get_vendors(rq)
    except Exception as e:
        return {"error": "vendor lookup failed: " + str(e),
                "hint": "Is Ollama running? Try `ollama run " + OLLAMA_MODEL + "`."}

    if not vendors:
        return {"error": "The model returned no vendors. Try a clearer category, or re-run.",
                "raw": {"vendors": vraw}}

    try:
        caps, craw = await _get_caps(rq)
    except Exception as e:
        return {"error": "framework generation failed: " + str(e),
                "vendors": vendors, "raw": {"vendors": vraw}}

    full_caps = _assemble(vendors, caps)
    return {
        "vendors": vendors,
        "caps": full_caps,
        "counts": {"vendors": len(vendors),
                   "framework_rows": len([c for c in full_caps if c["lever"] != "cost"]),
                   "cost_rows": len([c for c in full_caps if c["lever"] == "cost"])},
        "raw": {"vendors": vraw, "caps": craw},
    }
