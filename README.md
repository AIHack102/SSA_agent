# Solution Selection Agent — prototype (iteration 2a)

Full V9 look for the first three screens — **Scope → Requirement → Discovery** —
powered by your **local Ollama** (`llama3.1:8b`) instead of the Anthropic API.

Type a requirement → **Run discovery** → the backend makes two Ollama calls
(vendor shortlist + capability framework) and returns them in V9's data shapes;
the UI renders the **vendor table** and the **capability framework** (grouped by
Functional / Technical / Partnership / Cost, L1 → L2 → L3, with priorities).

Later tabs (Review/scorecard, What-if, Decision, Output) come in **iteration 2b**.

## Prerequisites
- **Python 3.11 or 3.12** (use the python.org Windows installer — see note at bottom)
- **Node 18+**
- **Ollama** with the model:
  ```
  ollama pull llama3.1:8b
  ollama run llama3.1:8b        # or: ollama serve  (leave running)
  ```

## 1. Backend
```
cd backend
python -m venv .venv
# Windows:      .venv\Scripts\activate
# macOS/Linux:  source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload --port 8000
```
Check http://localhost:8000/api/health → expect `"ollama":"ok"` and `"model_pulled":true`.
(No REPO_PATH needed in this build — vendors come from the model's knowledge.)

## 2. Frontend (new terminal)
```
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

## 3. Use it
Scope page → **Evaluate & select a solution** → type a requirement (e.g.
"Cloud ERP for a mid-market manufacturer"), set industry/region/deployment/
compliance, pick a mode → **Run discovery**.
- The vendor shortlist and capability framework appear in tables.
- A collapsible **Raw model replies (debug)** panel shows exactly what the model returned.

## Expect (honest note)
`llama3.1:8b` is a small local model. Compared with the Opus-powered artifact:
- Fewer, more generic capability rows; occasional odd JSON.
- The backend asks for a **smaller JSON** than the artifact does, extracts JSON
  robustly, and **retries once** on malformed framework output.
- If a run looks thin or weird, just **Run discovery** again, or open the raw panel.
- For better output later, a bigger Ollama model (e.g. `llama3.1:70b` if your
  machine can run it) is the real lever — edit `OLLAMA_MODEL` in `backend/app.py`.

## Ports & wiring
- Backend 8000, frontend 5173. Vite proxies `/api/*` → 8000 (`frontend/vite.config.js`),
  so no CORS issues in the browser.
- Search modes are shown and selectable, but in this prototype all modes use the
  model's own knowledge (no web, no repo files yet).

## Troubleshooting
- **"Could not reach the backend"** → uvicorn isn't running on 8000.
- **health `ollama: unreachable`** → start `ollama serve` / `ollama run llama3.1:8b`.
- **`model_pulled: false`** → `ollama pull llama3.1:8b`.
- **"model returned no vendors"** → re-run, or make the category clearer.
- **framework empty** → the retry also failed; open raw panel, re-run. 8B sometimes
  needs a second try.

## Python installer note
On python.org, the big homepage button may point at a 3.12.x security-only
release with no Windows installer. Use a **per-version release page** instead:
- 3.12.10: https://www.python.org/downloads/release/python-31210/
- 3.11.x:  https://www.python.org/downloads/release/python-31190/
Scroll to **Files** → **"Windows installer (64-bit)"** (`python-3.12.10-amd64.exe`).
Tick **"Add python.exe to PATH"** during install. Or if `python --version` already
prints 3.10/3.11/3.12, you're set.

Nothing here modifies the original V9 artifact.
