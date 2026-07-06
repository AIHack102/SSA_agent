import React, { useState } from "react";

/* ============================================================
   ACN · Solution Selection Agent — prototype (iteration 2a)
   Full V9 look for the first three screens:
     Scope  ->  Requirement (Add the requirement + fields + modes)  ->  Discover
   Run discovery calls the local FastAPI/Ollama backend, which returns
   V9-shaped { vendors, caps }. Vendors + the capability framework render
   in tables. Later tabs (Review/What-if/Decision/Output) come in 2b.
   ============================================================ */

const C = {
  bg: "#f3f0fa", panel: "#ffffff", line: "#e7dff4", panel2: "#faf7fe",
  purple: "#a100ff", violet: "#7c3aed", magenta: "#cf5fc6", lilac: "#7d20c9",
  purpleSoft: "#8b46e0",
  text: "#241a37", dim: "#5d5478", faint: "#8f88a3",
  good: "#0f9d58", warn: "#bf7400", bad: "#e11d48",
  glass: "rgba(255,255,255,0.62)", glassHi: "rgba(255,255,255,0.82)",
  glassBorder: "rgba(124,58,237,0.18)",
  grad: "linear-gradient(135deg,#a100ff 0%,#cf5fc6 55%,#7c3aed 100%)",
  gradSoft: "linear-gradient(135deg,rgba(161,0,255,0.10),rgba(207,95,198,0.07))",
  glow: "0 10px 30px rgba(90,40,150,0.10)",
};
const FD = '"Georgia","Times New Roman",serif';
const FB = '"Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif';
const FM = '"SF Mono","JetBrains Mono","Consolas",monospace';

const LEVERS = [
  { id: "func", name: "Functional Fit" },
  { id: "tech", name: "Technical Fit" },
  { id: "partner", name: "Vendor Partnership" },
  { id: "cost", name: "Cost Modeling" },
];
const INDUSTRIES = ["Healthcare", "Public Sector", "Financial Services",
  "Consumer Products & Goods", "Media", "Manufacturing", "Retail", "Technology", "Energy"];
const REGIONS = ["Global", "EU", "NA", "UK", "India", "ME", "SEA", "APAC", "LATAM"];
const COMPLIANCES = ["GDPR", "DPDPA", "ISO", "SOC 2", "HIPAA", "PCI DSS", "FedRAMP"];
const MODES = [
  ["Local", "User documents only."],
  ["Global", "Public sources (model knowledge in this prototype)."],
  ["Hybrid", "Documents first, then public."],
];

const blankReq = { category: "", industry: "", region: "", deployment: "SaaS",
  compliance: [], mode: "Global" };

/* ---------- shared bits ---------- */
const Eyebrow = ({ children }) => (
  <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: ".14em",
    textTransform: "uppercase", color: C.lilac }}>{children}</div>
);
const Label = ({ children }) => (
  <label style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".1em",
    textTransform: "uppercase", color: C.faint }}>{children}</label>
);
const inp = {
  width: "100%", marginTop: 7, background: "rgba(255,255,255,0.78)", color: C.text,
  border: "1px solid " + C.glassBorder, borderRadius: 10, padding: "11px 13px",
  fontSize: 14, fontFamily: FB,
};
const ghostBtn = {
  background: "transparent", color: C.dim, border: "1px solid " + C.line,
  borderRadius: 9, padding: "8px 14px", fontSize: 13, fontWeight: 600,
};
const primaryBtn = {
  background: C.grad, color: "#fff", border: "none", padding: "14px 28px",
  borderRadius: 12, fontSize: 15, fontWeight: 700,
  boxShadow: "0 6px 22px rgba(161,0,255,0.32)",
};
const LEVER_COLOR = { func: C.purple, tech: C.violet, partner: C.magenta, cost: C.lilac };

/* ============================================================ */
export default function App() {
  const [screen, setScreen] = useState("scope");
  const [req, setReq] = useState(blankReq);
  const [vendors, setVendors] = useState(null);
  const [caps, setCaps] = useState(null);

  const tabs = [
    ["setup", "Requirement", true],
    ["discover", "Discovery", !!vendors],
  ];

  function newRequirement() {
    setReq(blankReq); setVendors(null); setCaps(null); setScreen("scope");
  }

  return (
    <div style={{ fontFamily: FB, color: C.text, minHeight: "100vh", background: C.bg,
      backgroundImage:
        "radial-gradient(900px 500px at 12% -8%, rgba(161,0,255,0.10), transparent 60%)," +
        "radial-gradient(800px 460px at 92% 4%, rgba(207,95,198,0.08), transparent 58%)," +
        "radial-gradient(700px 600px at 70% 100%, rgba(124,58,237,0.08), transparent 60%)" }}>
      <style>{`
        *{box-sizing:border-box}
        button{font-family:inherit;cursor:pointer}
        textarea,input,select{font-family:inherit}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
        .fade{animation:fadeUp .3s ease}
        @media (prefers-reduced-motion:reduce){.fade{animation:none}}
      `}</style>

      {/* header */}
      <div style={{ background: C.glassHi, backdropFilter: "blur(18px)",
        borderBottom: "1px solid " + C.glassBorder, position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ maxWidth: 1120, margin: "0 auto", padding: "16px 24px",
          display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
              <div style={{ width: 7, height: 24, background: C.grad, transform: "skewX(-12deg)", borderRadius: 2 }} />
              <div style={{ width: 7, height: 24, background: C.magenta, opacity: .55, transform: "skewX(-12deg)", borderRadius: 2 }} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.05 }}>
              <span style={{ fontWeight: 800, fontSize: 15, background: C.grad,
                WebkitBackgroundClip: "text", backgroundClip: "text", WebkitTextFillColor: "transparent" }}>ACN</span>
              <span style={{ fontWeight: 600, fontSize: 12, color: C.dim }}>Solution Selection Agent</span>
            </div>
            <span style={{ fontSize: 10, fontWeight: 700, color: C.good, marginLeft: 4,
              border: "1px solid " + C.good, padding: "1px 7px", borderRadius: 20 }}>PROTOTYPE · llama3.1:8b</span>
          </div>
          <nav style={{ display: "flex", gap: 4, marginLeft: "auto", flexWrap: "wrap", alignItems: "center" }}>
            {screen !== "scope" && tabs.map((t) => {
              const id = t[0], label = t[1], enabled = t[2], active = screen === id;
              return (
                <button key={id} disabled={!enabled} onClick={() => enabled && setScreen(id)}
                  style={{ background: active ? C.grad : "transparent",
                    color: active ? "#fff" : enabled ? C.dim : C.faint,
                    border: "1px solid transparent", padding: "7px 14px", borderRadius: 9,
                    fontSize: 13, fontWeight: 600, opacity: enabled ? 1 : 0.4,
                    boxShadow: active ? "0 4px 16px rgba(161,0,255,0.35)" : "none" }}>
                  {label}
                </button>
              );
            })}
            {screen !== "scope" && (
              <button onClick={newRequirement} style={{ marginLeft: 8, color: C.lilac,
                background: "rgba(124,58,237,0.07)", border: "1px solid " + C.glassBorder,
                padding: "7px 14px", borderRadius: 9, fontSize: 12.5, fontWeight: 700 }}>+ New requirement</button>
            )}
          </nav>
        </div>
      </div>

      <div style={{ maxWidth: 1120, margin: "0 auto", padding: "32px 24px 64px" }}>
        {screen === "scope" && <Scope onNewEval={() => setScreen("setup")} />}
        {screen === "setup" && (
          <Setup req={req} setReq={setReq} onBack={() => setScreen("scope")}
            onRun={() => { setVendors(null); setCaps(null); setScreen("discover"); }} />
        )}
        {screen === "discover" && (
          <Discover req={req} vendors={vendors} caps={caps}
            setVendors={setVendors} setCaps={setCaps} onBack={() => setScreen("setup")} />
        )}
      </div>
    </div>
  );
}

/* ---------- Scope ---------- */
function Scope({ onNewEval }) {
  const cards = [
    { key: "eval", active: true, onClick: onNewEval,
      title: "Evaluate & select a solution",
      lede: "Start from a requirement. Discover vendors, score them on evidence, get a ranked recommendation.",
      cta: "Start evaluation \u2192",
      icon: (<>
        <rect x="6" y="20" width="9" height="8" rx="1.5" fill={C.purple} />
        <rect x="19.5" y="14" width="9" height="14" rx="1.5" fill={C.violet} />
        <rect x="33" y="6" width="9" height="22" rx="1.5" fill={C.magenta} />
        <path d="M10 17 L24 11 L37 4" stroke={C.purple} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </>) },
    { key: "compare", active: false, onClick: () => {},
      title: "Compare vendor proposals",
      lede: "Have an RFP and responses? Compare the proposals against your requirements, side by side.",
      cta: "Coming soon",
      icon: (<>
        <rect x="7" y="6" width="15" height="22" rx="2" fill="none" stroke={C.violet} strokeWidth="1.8" />
        <rect x="26" y="6" width="15" height="22" rx="2" fill="none" stroke={C.magenta} strokeWidth="1.8" />
        <line x1="10.5" y1="12" x2="18.5" y2="12" stroke={C.violet} strokeWidth="1.6" strokeLinecap="round" />
        <line x1="29.5" y1="12" x2="37.5" y2="12" stroke={C.magenta} strokeWidth="1.6" strokeLinecap="round" />
      </>) },
  ];
  return (
    <div className="fade" style={{ minHeight: "calc(100vh - 200px)", display: "flex",
      flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <Eyebrow>Solution Selection Agent</Eyebrow>
      <h1 style={{ fontFamily: FD, fontSize: 40, fontWeight: 400, lineHeight: 1.1, margin: "10px 0 8px" }}>
        Where do you want to start?</h1>
      <p style={{ color: C.dim, maxWidth: 500, fontSize: 15, lineHeight: 1.55 }}>
        Choose how you'd like to begin.</p>
      <div style={{ marginTop: 34, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22,
        maxWidth: 720, width: "100%" }}>
        {cards.map((c) => (
          <button key={c.key} onClick={c.onClick} disabled={!c.active}
            style={{ textAlign: "left", padding: "26px 24px", borderRadius: 18, color: C.text,
              cursor: c.active ? "pointer" : "default",
              background: c.active ? C.glassHi : C.glass, backdropFilter: "blur(18px)",
              border: c.active ? "1.5px solid rgba(161,0,255,0.45)" : "1px solid " + C.glassBorder,
              opacity: c.active ? 1 : 0.66, boxShadow: C.glow, minHeight: 176 }}>
            <div style={{ width: 46, height: 46, borderRadius: 12, display: "grid", placeItems: "center",
              background: "rgba(161,0,255,0.08)", border: "1px solid " + C.glassBorder }}>
              <svg width="30" height="30" viewBox="0 0 48 34">{c.icon}</svg>
            </div>
            <div style={{ fontFamily: FD, fontSize: 21, marginTop: 16, lineHeight: 1.2 }}>{c.title}</div>
            <p style={{ color: C.dim, fontSize: 12.5, lineHeight: 1.5, marginTop: 8 }}>{c.lede}</p>
            <div style={{ marginTop: 16, fontSize: 13, fontWeight: 700,
              color: c.active ? C.lilac : C.faint }}>{c.cta}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Requirement (Setup) ---------- */
function Setup({ req, setReq, onRun, onBack }) {
  const set = (k) => (v) => setReq((r) => Object.assign({}, r, { [k]: v }));
  const toggleComp = (c) => {
    const has = req.compliance.indexOf(c) >= 0;
    set("compliance")(has ? req.compliance.filter((x) => x !== c) : req.compliance.concat([c]));
  };
  const allComp = COMPLIANCES.every((c) => req.compliance.indexOf(c) >= 0);
  const toggleAllComp = () => set("compliance")(allComp ? [] : COMPLIANCES.slice());
  const valid = req.category.trim().length > 2;

  return (
    <div className="fade">
      <button onClick={onBack} style={Object.assign({}, ghostBtn, { padding: "6px 12px", marginBottom: 14 })}>
        {"\u2190"} Back to start</button>
      <Eyebrow>New engagement</Eyebrow>
      <h1 style={{ fontFamily: FD, fontSize: 34, fontWeight: 400, lineHeight: 1.12, margin: "8px 0 6px" }}>
        Describe the requirement.<br />Review the framework. Then score.</h1>
      <p style={{ color: C.dim, maxWidth: 560, fontSize: 14.5, lineHeight: 1.6 }}>
        Discovery proposes vendors and a capability framework. A requirement is required to begin.</p>

      <div style={{ marginTop: 28 }}>
        <Field label="Add the requirement *"
          hint="e.g. Cloud ERP for a mid-market manufacturer; must handle multi-entity finance and shop-floor integration">
          <textarea value={req.category} onChange={(e) => set("category")(e.target.value)}
            placeholder="What are you selecting? Add the technology category and any defining context."
            style={{ width: "100%", marginTop: 7, minHeight: 74, background: "rgba(255,255,255,0.78)",
              color: C.text, border: "1px solid " + C.glassBorder, borderRadius: 10, padding: "11px 13px",
              fontSize: 14, resize: "vertical", lineHeight: 1.5 }} />
        </Field>
      </div>

      <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 18 }}>
        <Field label="Industry">
          <input list="industries" value={req.industry} onChange={(e) => set("industry")(e.target.value)}
            placeholder="Industry" style={inp} />
          <datalist id="industries">{INDUSTRIES.map((x) => <option key={x} value={x} />)}</datalist>
        </Field>
        <Field label="Region">
          <input list="regions" value={req.region} onChange={(e) => set("region")(e.target.value)}
            placeholder="Region" style={inp} />
          <datalist id="regions">{REGIONS.map((x) => <option key={x} value={x} />)}</datalist>
        </Field>
        <Field label="Deployment">
          <select value={req.deployment} onChange={(e) => set("deployment")(e.target.value)} style={inp}>
            <option>SaaS</option><option>Private cloud</option><option>On-premise</option><option>Hybrid</option>
          </select>
        </Field>
      </div>

      <div style={{ marginTop: 18 }}>
        <Label>Compliance (select any)</Label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 9 }}>
          {COMPLIANCES.map((c) => {
            const on = req.compliance.indexOf(c) >= 0;
            return (
              <button key={c} onClick={() => toggleComp(c)} style={{
                background: on ? C.purple : C.panel, color: on ? "#fff" : C.dim,
                border: "1px solid " + (on ? C.purple : C.line), padding: "7px 14px",
                borderRadius: 20, fontSize: 12.5, fontWeight: 600 }}>{c}</button>
            );
          })}
          <button onClick={toggleAllComp} style={{
            background: allComp ? C.gradSoft : "rgba(124,58,237,0.07)", color: C.lilac,
            border: "1px dashed " + (allComp ? "rgba(161,0,255,0.55)" : C.glassBorder),
            padding: "7px 14px", borderRadius: 20, fontSize: 12.5, fontWeight: 700 }}>
            {allComp ? "Clear all" : "Select all"}</button>
        </div>
      </div>

      <div style={{ marginTop: 22 }}>
        <Label>Search mode</Label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginTop: 10 }}>
          {MODES.map(([m, desc]) => {
            const on = req.mode === m;
            return (
              <button key={m} onClick={() => set("mode")(m)}
                style={{ textAlign: "left", padding: 16, borderRadius: 13, color: C.text,
                  background: on ? C.gradSoft : C.glass,
                  border: "1.5px solid " + (on ? "rgba(161,0,255,0.55)" : C.glassBorder),
                  boxShadow: on ? "0 6px 20px rgba(161,0,255,0.22)" : C.glow }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: on ? C.lilac : C.text }}>{m}</div>
                <div style={{ color: C.dim, fontSize: 12, marginTop: 5, lineHeight: 1.45 }}>{desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      <button disabled={!valid} onClick={onRun}
        style={Object.assign({}, primaryBtn, { marginTop: 26,
          background: valid ? C.grad : C.line, color: valid ? "#fff" : C.faint,
          boxShadow: valid ? primaryBtn.boxShadow : "none" })}>
        Run discovery</button>
      {!valid && <div style={{ color: C.faint, fontSize: 12, marginTop: 10 }}>
        Add the requirement to begin - it is required.</div>}
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
      {hint && <div style={{ color: C.faint, fontSize: 11, marginTop: 5 }}>{hint}</div>}
    </div>
  );
}

/* ---------- Discover ---------- */
function Discover({ req, vendors, caps, setVendors, setCaps, onBack }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [raw, setRaw] = useState(null);
  const [counts, setCounts] = useState(null);
  const done = !!vendors;

  async function run() {
    setBusy(true); setError(""); setRaw(null);
    try {
      const res = await fetch("/api/discover", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requirement: req }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error + (data.hint ? " - " + data.hint : "")); setRaw(data.raw || null); }
      else { setVendors(data.vendors); setCaps(data.caps); setCounts(data.counts); setRaw(data.raw || null); }
    } catch (e) {
      setError("Could not reach the backend on port 8000. Is uvicorn running? (" + e.message + ")");
    }
    setBusy(false);
  }

  // group caps like V9: lever -> L1 -> [rows]
  const grouped = LEVERS.map((lev) => {
    const rows = (caps || []).filter((c) => c.lever === lev.id);
    const byL1 = {};
    rows.forEach((r) => { (byL1[r.l1] = byL1[r.l1] || []).push(r); });
    return { lever: lev, byL1, count: rows.length };
  });

  return (
    <div className="fade">
      <button onClick={onBack} style={Object.assign({}, ghostBtn, { padding: "6px 12px", marginBottom: 14 })}>
        {"\u2190"} Back to requirement</button>
      <Eyebrow>Discovery</Eyebrow>
      <h1 style={{ fontFamily: FD, fontSize: 30, fontWeight: 400, margin: "8px 0 6px" }}>
        Vendor shortlist & capability framework</h1>
      <p style={{ color: C.dim, fontSize: 14, maxWidth: 640, lineHeight: 1.6 }}>
        Generated by the local model for <b style={{ color: C.text }}>{req.category || "your requirement"}</b>
        {req.region ? " · " + req.region : ""}{req.deployment ? " · " + req.deployment : ""}.
      </p>

      {!done && (
        <button disabled={busy} onClick={run}
          style={Object.assign({}, primaryBtn, { marginTop: 20, opacity: busy ? 0.7 : 1,
            display: "inline-flex", alignItems: "center", gap: 10 })}>
          {busy && <span style={{ width: 15, height: 15, borderRadius: "50%", border: "2px solid #fff",
            borderTopColor: "transparent", animation: "spin .7s linear infinite", display: "inline-block" }} />}
          {busy ? "Running discovery..." : "Run discovery"}
        </button>
      )}
      {busy && <div style={{ color: C.dim, fontSize: 12.5, marginTop: 10 }}>
        Calling llama3.1:8b - the framework step can take a while on a local model.</div>}

      {error && (
        <div style={{ marginTop: 22, background: "rgba(251,113,133,.10)",
          border: "1px solid " + C.bad, borderRadius: 12, padding: 16 }}>
          <div style={{ fontWeight: 700, color: C.bad }}>Discovery stopped</div>
          <div style={{ color: C.dim, fontSize: 13, marginTop: 6 }}>{error}</div>
          <button onClick={run} style={Object.assign({}, ghostBtn, { marginTop: 12, color: C.lilac })}>Try again</button>
        </div>
      )}

      {done && (
        <div style={{ marginTop: 24 }}>
          {counts && <div style={{ fontSize: 12.5, color: C.faint, marginBottom: 14 }}>
            {counts.vendors} vendors · {counts.framework_rows} framework rows · {counts.cost_rows} cost rows</div>}

          {/* vendor shortlist table */}
          <div style={{ fontFamily: FD, fontSize: 20, marginBottom: 10 }}>Vendor shortlist</div>
          <div style={{ overflowX: "auto", border: "1px solid " + C.glassBorder, borderRadius: 12,
            background: C.glass, boxShadow: C.glow }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: C.gradSoft }}>
                  <th style={th("left", 40)}>#</th>
                  <th style={th("left", 160)}>Vendor</th>
                  <th style={th("left", 0)}>Positioning</th>
                </tr>
              </thead>
              <tbody>
                {(vendors || []).map((v, i) => (
                  <tr key={i} style={{ borderTop: "1px solid " + C.line }}>
                    <td style={td(C.faint)}>{i + 1}</td>
                    <td style={Object.assign({}, td(C.text), { fontWeight: 700 })}>{v.name}</td>
                    <td style={td(C.dim)}>{v.pos}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* capability framework, grouped by lever -> L1 */}
          <div style={{ fontFamily: FD, fontSize: 20, margin: "28px 0 10px" }}>Capability framework</div>
          {grouped.filter((G) => G.count > 0).map((G) => (
            <div key={G.lever.id} style={{ marginBottom: 18 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 8 }}>
                <span style={{ width: 11, height: 11, borderRadius: 3, background: LEVER_COLOR[G.lever.id] }} />
                <span style={{ fontWeight: 700, fontSize: 14.5 }}>{G.lever.name}</span>
                <span style={{ fontSize: 11.5, color: C.faint }}>{G.count} rows</span>
              </div>
              <div style={{ overflowX: "auto", border: "1px solid " + C.glassBorder, borderRadius: 12,
                background: C.glass }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: C.panel2 }}>
                      <th style={th("left", 180)}>Capability area (L1)</th>
                      <th style={th("left", 180)}>Capability (L2)</th>
                      <th style={th("left", 0)}>Sub-capability (L3)</th>
                      <th style={th("left", 90)}>Priority</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(G.byL1).map((l1) =>
                      G.byL1[l1].map((r, ri) => (
                        <tr key={r.id} style={{ borderTop: "1px solid " + C.line }}>
                          <td style={Object.assign({}, td(C.text), { fontWeight: ri === 0 ? 700 : 400 })}>
                            {ri === 0 ? l1 : ""}</td>
                          <td style={td(C.dim)}>{r.l2}</td>
                          <td style={td(C.text)}>
                            <div>{r.l3}</div>
                            {r.desc && <div style={{ color: C.faint, fontSize: 11.5, marginTop: 2 }}>{r.desc}</div>}
                          </td>
                          <td style={td(C.dim)}>
                            {r.prio
                              ? <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 20,
                                  color: prioColor(r.prio), border: "1px solid " + prioColor(r.prio) }}>{r.prio}</span>
                              : <span style={{ fontSize: 11, color: C.faint }}>—</span>}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          <div style={{ marginTop: 20, fontSize: 12.5, color: C.faint }}>
            Scoring, what-if and recommendation come next (not yet wired in this prototype build).
          </div>

          {raw && (
            <details style={{ marginTop: 18 }}>
              <summary style={{ fontSize: 12, color: C.faint, cursor: "pointer" }}>Raw model replies (debug)</summary>
              <pre style={{ marginTop: 8, background: "rgba(36,26,54,0.05)", padding: 12, borderRadius: 8,
                fontSize: 11, fontFamily: FM, whiteSpace: "pre-wrap", color: C.dim, overflowX: "auto",
                maxHeight: 360 }}>{JSON.stringify(raw, null, 2)}</pre>
            </details>
          )}
        </div>
      )}
    </div>
  );
}

function th(align, w) {
  return { textAlign: align, padding: "11px 14px", fontSize: 11, fontWeight: 700,
    letterSpacing: ".04em", color: C.dim, minWidth: w || "auto", textTransform: "uppercase" };
}
function td(color) {
  return { padding: "10px 14px", color, verticalAlign: "top", lineHeight: 1.45 };
}
function prioColor(p) {
  return p === "Must" ? C.bad : p === "Should" ? C.warn : p === "Could" ? C.good : C.faint;
}
