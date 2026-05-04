"use client";

import { useState, useCallback, useId } from "react";
import { PricingPanel } from "./PricingPanel";

// ── CheckAlt Brand Tokens ─────────────────────────────────────────────
const B = {
  midBlue:   "#233E76",
  lightBlue: "#3F6AB3",
  darkBlue:  "#161635",
  darkGray:  "#777C77",
  offWhite:  "#F5F5F5",
  lightGray: "#D0D0D0",
  green:     "#52B947",
  gradStart: "#0173E7",
  gradEnd:   "#00FDFA",
  red:       "#C40000",
};

function estimateTokens(text = "") {
  return Math.max(1, Math.ceil(text.length / 4));
}

const INPUT_COST_PER_M  = 0.8;
const OUTPUT_COST_PER_M = 4.0;
function calcCost(inp, out) {
  return (inp / 1_000_000) * INPUT_COST_PER_M + (out / 1_000_000) * OUTPUT_COST_PER_M;
}

const GOALS = [
  { value: "learning",     label: "Learning & Education" },
  { value: "writing",      label: "Writing & Creativity" },
  { value: "analysis",     label: "Analysis & Research" },
  { value: "coding",       label: "Coding & Tech" },
  { value: "productivity", label: "Productivity & Planning" },
  { value: "general",      label: "General Use" },
];

const LLMS = [
  { name: "Claude",     url: "https://claude.ai/new?q=",              color: "#CC785C" },
  { name: "ChatGPT",    url: "https://chatgpt.com/?q=",               color: "#10a37f" },
  { name: "Gemini",     url: "https://gemini.google.com/app?q=",      color: "#4285F4" },
  { name: "Perplexity", url: "https://www.perplexity.ai/search?q=",   color: "#20808D" },
];

const OPT_DIMS = [
  { key: "clarity",     label: "Clarity",         desc: "Unambiguous, well-scoped intent" },
  { key: "specificity", label: "Specificity",      desc: "Context, constraints, format hints" },
  { key: "efficiency",  label: "Token Efficiency", desc: "Information density vs. word count" },
  { key: "alignment",   label: "Goal Alignment",   desc: "Fit to the stated goal" },
];

// ── Sub-components ────────────────────────────────────────────────────

function GradLine() {
  return (
    <div style={{ height: 3, borderRadius: 2, background: `linear-gradient(90deg,${B.gradStart},${B.gradEnd})`, marginBottom: "1rem" }} />
  );
}

function Logo() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <rect width="32" height="32" rx="6" fill={B.midBlue} />
        <path d="M8 16 L13 21 L24 11" stroke={B.green} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div>
        <div style={{ fontSize: 16, fontWeight: 500, color: "#fff", letterSpacing: "-0.01em", lineHeight: 1 }}>
          Check<span style={{ color: B.green }}>Alt</span>
        </div>
        <div style={{ fontSize: 9, color: "#6B7DB3", letterSpacing: "0.08em", textTransform: "uppercase", lineHeight: 1.4 }}>
          Prompt Intelligence
        </div>
      </div>
    </div>
  );
}

function CopyBtn({ text, label = "⎘ Copy" }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      onClick={() => navigator.clipboard.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 2000); })}
      style={{ background: ok ? B.green : "transparent", border: `1px solid ${ok ? B.green : B.lightGray}`, borderRadius: 5, padding: "5px 12px", fontSize: 11, fontWeight: 500, color: ok ? "#fff" : B.darkGray, cursor: "pointer", display: "flex", alignItems: "center", gap: 5, transition: "all .2s", fontFamily: "inherit" }}
    >
      {ok ? "✓ Saved" : label}
    </button>
  );
}

function ScoreBar({ label, desc, orig, impr }) {
  const gain = impr - orig;
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 5, flexWrap: "wrap", gap: 4 }}>
        <div>
          <span style={{ fontSize: 12, fontWeight: 500, color: B.midBlue }}>{label}</span>
          <span style={{ fontSize: 10, color: B.darkGray, marginLeft: 6 }}>{desc}</span>
        </div>
        <div style={{ display: "flex", gap: 7, alignItems: "center" }}>
          <span style={{ fontSize: 11, color: B.darkGray }}>{orig}/100</span>
          <span style={{ fontSize: 11, color: B.lightBlue }}>→</span>
          <span style={{ fontSize: 12, fontWeight: 500, color: B.midBlue }}>{impr}/100</span>
          <span style={{ fontSize: 10, fontWeight: 500, padding: "1px 6px", borderRadius: 10, background: gain > 0 ? "#E8F5E9" : "#FFF3E0", color: gain > 0 ? "#2E7D32" : "#E65100" }}>
            {gain >= 0 ? "+" : ""}{gain}
          </span>
        </div>
      </div>
      <div style={{ position: "relative", height: 7, borderRadius: 4, background: B.lightGray, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: 0, height: "100%", width: `${orig}%`, background: "#B0BEC5", borderRadius: 4 }} />
        <div style={{ position: "absolute", left: 0, top: 0, height: "100%", width: `${impr}%`, background: `linear-gradient(90deg,${B.lightBlue},${B.gradEnd})`, borderRadius: 4, transition: "width .6s ease" }} />
        <div style={{ position: "absolute", left: `${orig}%`, top: 0, height: "100%", width: 2, background: B.midBlue, borderRadius: 1 }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 2 }}>
        <span style={{ fontSize: 9, color: B.darkGray }}>Original baseline</span>
        <span style={{ fontSize: 9, color: B.lightBlue }}>Optimized</span>
      </div>
    </div>
  );
}

function MetricTile({ label, value, sub, dark, accent }) {
  return (
    <div style={{ flex: 1, minWidth: 95, background: dark ? B.midBlue : B.offWhite, border: `1px solid ${dark ? B.midBlue : B.lightGray}`, borderRadius: 8, padding: "10px 12px", textAlign: "center" }}>
      <div style={{ fontSize: 10, color: dark ? "#9FB3D8" : B.darkGray, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 3 }}>{label}</div>
      <div style={{ fontSize: 19, fontWeight: 500, color: dark ? "#fff" : accent || B.midBlue }}>{value}</div>
      {sub && <div style={{ fontSize: 10, color: dark ? "#9FB3D8" : B.darkGray, marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function Card({ accent, icon, title, action, children, rowExpanded, onHeaderClick, summary, noMargin }) {
  const uid = useId();
  const headerId = `dash-h-${uid}`;
  const contentId = `dash-c-${uid}`;
  const collapsed = !rowExpanded;
  return (
    <div style={{ background: "#fff", border: `1px solid ${B.lightGray}`, borderRadius: 10, padding: "1.2rem", marginBottom: noMargin ? 0 : "1rem", borderLeft: `4px solid ${accent || B.lightBlue}` }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={onHeaderClick}
          aria-expanded={rowExpanded}
          aria-controls={contentId}
          id={headerId}
          style={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            alignItems: "flex-start",
            gap: 8,
            background: "transparent",
            border: "none",
            cursor: "pointer",
            textAlign: "left",
            padding: 0,
            fontFamily: "inherit",
          }}
        >
          <span
            aria-hidden
            style={{
              fontSize: 9,
              color: B.darkGray,
              marginTop: 4,
              transition: "transform 0.2s",
              transform: rowExpanded ? "rotate(180deg)" : "rotate(0deg)",
            }}
          >
            ▼
          </span>
          <div style={{ width: 24, height: 24, borderRadius: 6, background: accent || B.lightBlue, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{icon}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: B.midBlue }}>{title}</div>
            {collapsed && summary && (
              <div style={{ fontSize: 11, color: B.darkGray, marginTop: 4, lineHeight: 1.4 }}>{summary}</div>
            )}
          </div>
        </button>
        {!collapsed && action ? <div style={{ flexShrink: 0 }}>{action}</div> : null}
      </div>
      {rowExpanded && (
        <div id={contentId} role="region" aria-labelledby={headerId} style={{ marginTop: "0.9rem" }}>
          {children}
        </div>
      )}
    </div>
  );
}

// ── Password gate ─────────────────────────────────────────────────────
function PasswordGate({ onSuccess }) {
  const [pw, setPw]     = useState("");
  const [err, setErr]   = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const res  = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
    const data = await res.json();
    if (data.ok) { onSuccess(); }
    else         { setErr("Incorrect password. Please try again."); setBusy(false); }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: B.offWhite, fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
      <div style={{ background: "#fff", border: `1px solid ${B.lightGray}`, borderRadius: 12, padding: "2rem 2.5rem", width: "100%", maxWidth: 360, borderTop: `4px solid ${B.midBlue}` }}>
        <div style={{ marginBottom: "1.5rem" }}>
          <Logo2 />
        </div>
        <GradLine />
        <p style={{ fontSize: 13, color: B.darkGray, marginBottom: "1.2rem", lineHeight: 1.6 }}>
          This tool is for internal CheckAlt use only.<br />Enter the access password to continue.
        </p>
        <form onSubmit={submit}>
          <input
            type="password"
            value={pw}
            onChange={e => setPw(e.target.value)}
            placeholder="Access password"
            style={{ width: "100%", border: `1.5px solid ${B.lightGray}`, borderRadius: 6, padding: "10px 12px", fontSize: 14, fontFamily: "inherit", fontWeight: 300, color: "#1a1a18", background: B.offWhite, outline: "none", marginBottom: 10 }}
          />
          {err && <p style={{ fontSize: 12, color: B.red, marginBottom: 8 }}>{err}</p>}
          <button type="submit" disabled={busy || !pw}
            style={{ width: "100%", background: busy || !pw ? B.lightGray : B.green, color: busy || !pw ? B.darkGray : "#fff", border: "none", borderRadius: 6, padding: "10px", fontFamily: "inherit", fontWeight: 500, fontSize: 14, cursor: busy || !pw ? "not-allowed" : "pointer" }}>
            {busy ? "Verifying..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}

// Inline logo for password gate (dark background not available)
function Logo2() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
        <rect width="32" height="32" rx="6" fill={B.midBlue} />
        <path d="M8 16 L13 21 L24 11" stroke={B.green} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div>
        <div style={{ fontSize: 15, fontWeight: 500, color: B.midBlue, lineHeight: 1 }}>
          Check<span style={{ color: B.green }}>Alt</span>
        </div>
        <div style={{ fontSize: 9, color: B.darkGray, letterSpacing: "0.08em", textTransform: "uppercase", lineHeight: 1.4 }}>
          Prompt Intelligence
        </div>
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────
export default function PromptCoach({ passwordGateEnabled = false }) {
  // When server requires ACCESS_PASSWORD, show the gate first; otherwise skip straight to the tool.
  const [authed, setAuthed] = useState(!passwordGateEnabled);
  const [prompt, setPrompt]   = useState("");
  const [goal, setGoal]       = useState("learning");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const [result, setResult]   = useState(null);
  const [usage, setUsage]     = useState(null);
  const [expandedRows, setExpandedRows] = useState({ row1: false, row2: false, row3: false });
  const toggleRow = (key) => setExpandedRows((r) => ({ ...r, [key]: !r[key] }));

  const improve = useCallback(async () => {
    if (!prompt.trim()) { alert("Please enter a prompt first."); return; }
    setLoading(true); setError(""); setResult(null); setUsage(null);

    try {
      // ── Call our internal API route — no API key in browser ──────
      const res = await fetch("/api/improve", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ prompt: prompt.trim(), goal }),
      });

      if (res.status === 401) {
        if (passwordGateEnabled) setAuthed(false);
        else setError("Unauthorized.");
        setLoading(false);
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        const base = data.error || `Request failed (${res.status})`;
        throw new Error(data.details ? `${base} — ${data.details}` : base);
      }

      setResult(data.result);
      setUsage(data.usage);
    } catch (e) {
      setError(e.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [prompt, goal, passwordGateEnabled]);

  // Password first when ACCESS_PASSWORD is set on the server; then prompt entry.
  if (passwordGateEnabled && !authed) {
    return <PasswordGate onSuccess={() => setAuthed(true)} />;
  }

  // ── Derived metrics ───────────────────────────────────────────────
  const origTok    = estimateTokens(prompt);
  const imprTok    = result ? estimateTokens(result.improvedPrompt) : 0;
  const tokDelta   = imprTok - origTok;
  const tokSavePct = origTok > 0 ? Math.round(Math.abs(tokDelta / origTok) * 100) : 0;
  const apiIn      = usage?.input_tokens  || 0;
  const apiOut     = usage?.output_tokens || 0;
  const apiTotal   = apiIn + apiOut;
  const apiCost    = calcCost(apiIn, apiOut);
  const overallGain = result ? Math.round(result.improvedScore || 0) - Math.round(result.originalScore || 0) : 0;
  const avgDimGain  = result?.dimensions
    ? Math.round(OPT_DIMS.reduce((a, d) => { const dim = result.dimensions[d.key] || { original: 0, improved: 0 }; return a + (dim.improved - dim.original); }, 0) / OPT_DIMS.length)
    : 0;

  const altCount    = result ? (result.alternatives || []).length : 0;
  const changeCount = result ? (result.changes || []).length : 0;
  const tipCount    = result ? (result.tips || []).length : 0;
  const sumRow1Edu  = `${overallGain >= 0 ? "+" : ""}${overallGain} score gain · ${tokDelta >= 0 ? "+" : ""}${tokDelta} token Δ`;
  const sumRow1Opt  = `~${imprTok.toLocaleString()} tokens · ${(result?.improvedPrompt || "").length} chars`;
  const sumRow1Alt  = `${altCount} alternative${altCount === 1 ? "" : "s"}`;
  const sumRow2Chg  = `${changeCount} change${changeCount === 1 ? "" : "s"}`;
  const sumRow2Tips = `${tipCount} tip${tipCount === 1 ? "" : "s"}`;
  const sumRow3Opt  = `+${overallGain} overall · +${avgDimGain} avg dim`;
  const sumRow3Tok  = `${tokDelta >= 0 ? "+" : ""}${tokDelta} token Δ · $${apiCost.toFixed(4)} est.`;

  return (
    <div style={{ fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif", fontWeight: 300, background: B.offWhite, minHeight: "100vh", padding: "0 0 3rem", color: "#1a1a18" }}>

      {/* Header */}
      <div style={{ background: B.darkBlue, padding: "1.1rem 1.8rem", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <Logo />
        <div style={{ fontSize: 11, color: "#6B7DB3", letterSpacing: "0.04em" }}>
          Internal Tool — CheckAlt Employees Only
        </div>
      </div>
      <div style={{ height: 3, background: `linear-gradient(90deg,${B.gradStart},${B.gradEnd})` }} />

      <div style={{ maxWidth: 1320, margin: "0 auto", padding: "1.8rem 1.4rem 0" }}>

        <div style={{ marginBottom: "1.5rem" }}>
          <h1 style={{ fontSize: "1.65rem", fontWeight: 500, color: B.midBlue, marginBottom: 4, lineHeight: 1.2 }}>Prompt Intelligence</h1>
          <p style={{ fontSize: 13, color: B.darkGray, lineHeight: 1.6, maxWidth: 500 }}>
            Submit any prompt to receive an optimized version with quality scoring, token analysis, and actionable improvement insights.
          </p>
        </div>

        {/* Input card */}
        <div style={{ background: "#fff", border: `1px solid ${B.lightGray}`, borderRadius: 10, padding: "1.3rem", marginBottom: "1.1rem", borderTop: `3px solid ${B.midBlue}` }}>
          <GradLine />
          <label style={{ fontSize: 11, fontWeight: 500, letterSpacing: "0.07em", textTransform: "uppercase", color: B.midBlue, marginBottom: "0.5rem", display: "block" }}>Your Prompt</label>
          <textarea
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                improve();
              }
            }}
            placeholder='e.g. "Explain machine learning to me" or "Help me write a project proposal"'
            rows={5}
            style={{ width: "100%", border: `1.5px solid ${B.lightGray}`, borderRadius: 6, padding: 12, fontFamily: "inherit", fontWeight: 300, fontSize: 14, color: "#1a1a18", background: B.offWhite, resize: "vertical", lineHeight: 1.6, outline: "none", transition: "border-color .2s" }}
          />
          {prompt.length > 0 && (
            <div style={{ fontSize: 10, color: B.darkGray, marginTop: 4, textAlign: "right" }}>
              ~{estimateTokens(prompt).toLocaleString()} tokens · {prompt.length} characters
            </div>
          )}
          <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: "0.9rem", flexWrap: "wrap" }}>
            <select value={goal} onChange={e => setGoal(e.target.value)}
              style={{ flex: 1, minWidth: 150, border: `1.5px solid ${B.lightGray}`, borderRadius: 6, padding: "8px 12px", fontFamily: "inherit", fontWeight: 300, fontSize: 13, color: "#1a1a18", background: B.offWhite, outline: "none", cursor: "pointer" }}>
              {GOALS.map(g => <option key={g.value} value={g.value}>Goal: {g.label}</option>)}
            </select>
            <button onClick={improve} disabled={loading}
              style={{ background: loading ? B.lightGray : B.green, color: loading ? B.darkGray : "#fff", border: "none", borderRadius: 6, padding: "10px 22px", fontFamily: "inherit", fontWeight: 500, fontSize: 13, cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 7, whiteSpace: "nowrap", transition: "background .2s" }}>
              {loading ? (
                <><span style={{ width: 12, height: 12, border: "2px solid rgba(255,255,255,.4)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "spin .6s linear infinite" }} />Optimizing...</>
              ) : "▶ Optimize Prompt"}
            </button>
          </div>
          <div style={{ fontSize: 10, color: B.lightGray, marginTop: 6 }}>Enter to submit · Shift + Enter for new line</div>
        </div>

        <PricingPanel usage={usage} />

        {error && (
          <div style={{ background: "#FFF0F0", border: `1px solid ${B.red}`, borderRadius: 8, padding: "0.9rem 1.1rem", color: B.red, fontSize: 13, marginBottom: "1rem", lineHeight: 1.5 }}>
            <strong>Error:</strong> {error}
          </div>
        )}

        {result && (
          <div>
            {/* Row 1: Initial, Optimized, Alternatives */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12, marginBottom: 12 }}>
              <Card accent={B.darkGray} icon="◌" title="Why Optimization Saves Time & Money" rowExpanded={expandedRows.row1} onHeaderClick={() => toggleRow("row1")} summary={sumRow1Edu} noMargin>
                <div style={{ background: B.offWhite, border: `1px solid ${B.lightGray}`, borderRadius: 8, padding: "1rem 1.1rem", fontSize: 13.5, lineHeight: 1.65, color: "#1a1a18" }}>
                  Better prompts reduce retries, reduce token waste, and produce higher quality outputs in fewer turns.
                </div>
                <div style={{ marginTop: 8, display: "grid", gap: 6 }}>
                  <div style={{ fontSize: 12, color: B.midBlue }}><strong>Time:</strong> clearer intent means fewer follow-up corrections.</div>
                  <div style={{ fontSize: 12, color: B.midBlue }}><strong>Cost:</strong> optimized prompts control output size and lower avoidable token spend.</div>
                  <div style={{ fontSize: 12, color: B.midBlue }}><strong>Determined:</strong> changes are measured with score gains and token deltas.</div>
                </div>
                <div style={{ fontSize: 10, color: B.darkGray, marginTop: 8, textAlign: "right" }}>
                  {`${overallGain >= 0 ? "+" : ""}${overallGain}`} score gain · {`${tokDelta >= 0 ? "+" : ""}${tokDelta}`} token delta
                </div>
              </Card>

              {/* Optimized Prompt */}
              <Card accent={B.green} icon="✦" title="Optimized Prompt" action={<CopyBtn text={result.improvedPrompt || ""} />} rowExpanded={expandedRows.row1} onHeaderClick={() => toggleRow("row1")} summary={sumRow1Opt} noMargin>
                <div style={{ background: "#F0FBF6", border: "1px solid #A5D6A7", borderRadius: 8, padding: "1rem 1.1rem", fontSize: 14.5, lineHeight: 1.75, color: "#1a1a18", whiteSpace: "pre-wrap", wordBreak: "break-word", fontStyle: "italic" }}>
                  {result.improvedPrompt}
                </div>
                <div style={{ fontSize: 10, color: B.darkGray, marginTop: 5, textAlign: "right" }}>
                  ~{estimateTokens(result.improvedPrompt || "").toLocaleString()} tokens · {(result.improvedPrompt || "").length} characters
                </div>
                <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginTop: "0.7rem", alignItems: "center" }}>
                  <span style={{ fontSize: 11, color: B.darkGray }}>Open in:</span>
                  {LLMS.map(l => (
                    <a key={l.name} href={l.url + encodeURIComponent(result.improvedPrompt || "")} target="_blank" rel="noopener noreferrer"
                      style={{ border: `1px solid ${B.lightGray}`, borderRadius: 5, padding: "5px 11px", fontSize: 11, fontWeight: 500, color: B.darkGray, display: "flex", alignItems: "center", gap: 5, textDecoration: "none", background: "#fff" }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: l.color, display: "inline-block" }} />
                      {l.name}
                    </a>
                  ))}
                </div>
              </Card>

              {/* Alternatives */}
              <Card accent={B.midBlue} icon="≡" title={`Additional Versions (${(result.alternatives || []).length})`}
                action={<CopyBtn text={(result.alternatives || []).map(a => `[${a.label}]\n${a.prompt}`).join("\n\n")} label="⎘ Copy All" />}
                rowExpanded={expandedRows.row1} onHeaderClick={() => toggleRow("row1")} summary={sumRow1Alt} noMargin>
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  {(result.alternatives || []).map((a, i) => (
                    <div key={i} style={{ background: B.offWhite, borderRadius: 7, padding: 11, border: `1px solid ${B.lightGray}` }}>
                      <div style={{ fontSize: 9, fontWeight: 500, letterSpacing: "0.07em", textTransform: "uppercase", color: B.lightBlue, marginBottom: 5 }}>{a.label}</div>
                      <div style={{ fontSize: 13.5, lineHeight: 1.65, color: "#1a1a18" }}>{a.prompt}</div>
                      <div style={{ fontSize: 10, color: B.darkGray, marginTop: 4 }}>~{estimateTokens(a.prompt).toLocaleString()} tokens</div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Row 2: What Changed, Tips */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12, marginBottom: 12 }}>
              {/* What Changed */}
              <Card accent={B.lightBlue} icon="?" title="What Changed" rowExpanded={expandedRows.row2} onHeaderClick={() => toggleRow("row2")} summary={sumRow2Chg} noMargin>
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  {(result.changes || []).map((c, i) => (
                    <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "9px 12px", background: B.offWhite, borderRadius: 7, borderLeft: `3px solid ${B.lightBlue}` }}>
                      <div style={{ fontSize: 10, fontWeight: 500, color: "#fff", background: B.lightBlue, width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>{i + 1}</div>
                      <div style={{ fontSize: 13, lineHeight: 1.55, color: "#1a1a18" }}>
                        <span style={{ fontWeight: 500, color: B.midBlue }}>{c.title}: </span>{c.explanation}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Tips */}
              <Card accent={B.darkGray} icon="+" title={`Additional Optimization Tips (${(result.tips || []).length})`} rowExpanded={expandedRows.row2} onHeaderClick={() => toggleRow("row2")} summary={sumRow2Tips} noMargin>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 9 }}>
                  {(result.tips || []).map((t, i) => (
                    <div key={i} style={{ background: B.offWhite, borderRadius: 7, padding: 11, fontSize: 12.5, lineHeight: 1.55, color: "#1a1a18", border: `1px solid ${B.lightGray}` }}>
                      <span style={{ fontSize: 9, fontWeight: 500, letterSpacing: "0.07em", textTransform: "uppercase", color: "#fff", background: B.midBlue, padding: "2px 7px", borderRadius: 4, display: "inline-block", marginBottom: 6 }}>{t.tag}</span>
                      <br />{t.tip}
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Row 3: Optimization Analysis, Token Analysis */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
              {/* Optimization Analysis */}
              <Card accent={B.midBlue} icon="◎" title="Optimization Analysis" rowExpanded={expandedRows.row3} onHeaderClick={() => toggleRow("row3")} summary={sumRow3Opt} noMargin>
              <div style={{ display: "flex", gap: 10, marginBottom: "1.2rem", flexWrap: "wrap" }}>
                <MetricTile label="Original Score"  value={Math.round(result.originalScore || 0) + "/100"} />
                <MetricTile label="Optimized Score" value={Math.round(result.improvedScore  || 0) + "/100"} dark />
                <MetricTile label="Overall Gain"    value={(overallGain >= 0 ? "+" : "") + overallGain + " pts"} accent={overallGain >= 0 ? "#2E7D32" : B.red} />
                <MetricTile label="Avg Dim. Gain"   value={(avgDimGain  >= 0 ? "+" : "") + avgDimGain  + " pts"} accent={avgDimGain  >= 0 ? "#2E7D32" : B.red} />
              </div>
              <div style={{ borderTop: `1px solid ${B.lightGray}`, paddingTop: "1rem" }}>
                <div style={{ fontSize: 11, fontWeight: 500, color: B.midBlue, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "0.8rem" }}>Dimension Breakdown</div>
                {OPT_DIMS.map(d => {
                  const dim = result.dimensions?.[d.key] || { original: 50, improved: 70 };
                  return <ScoreBar key={d.key} label={d.label} desc={d.desc} orig={Math.round(dim.original)} impr={Math.round(dim.improved)} />;
                })}
              </div>
              </Card>

              {/* Token Analysis */}
              <Card accent={B.lightBlue} icon="⟨⟩" title={`Token Analysis (${apiTotal > 0 ? 2 : 1})`} rowExpanded={expandedRows.row3} onHeaderClick={() => toggleRow("row3")} summary={sumRow3Tok} noMargin>
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ fontSize: 11, fontWeight: 500, color: B.midBlue, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "0.7rem" }}>Prompt Token Comparison</div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                  <MetricTile label="Original Tokens"  value={origTok.toLocaleString()} sub={`${prompt.length} chars`} />
                  <MetricTile label="Optimized Tokens" value={imprTok.toLocaleString()} sub={`${(result.improvedPrompt || "").length} chars`} />
                  <div style={{ flex: 1, minWidth: 95, background: tokDelta <= 0 ? "#E8F5E9" : "#FFF8E1", border: `1px solid ${tokDelta <= 0 ? "#A5D6A7" : "#FFE082"}`, borderRadius: 8, padding: "10px 12px", textAlign: "center" }}>
                    <div style={{ fontSize: 10, color: B.darkGray, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 3 }}>Token Delta</div>
                    <div style={{ fontSize: 19, fontWeight: 500, color: tokDelta <= 0 ? "#2E7D32" : "#E65100" }}>{tokDelta >= 0 ? "+" : ""}{tokDelta}</div>
                    <div style={{ fontSize: 10, color: B.darkGray, marginTop: 2 }}>{tokDelta < 0 ? `${tokSavePct}% more efficient` : tokDelta === 0 ? "Same length" : `${tokSavePct}% longer`}</div>
                  </div>
                </div>
                <div style={{ background: B.offWhite, borderRadius: 6, padding: "10px 12px", border: `1px solid ${B.lightGray}` }}>
                  {[{ label: "Original", tokens: origTok, color: B.darkGray }, { label: "Optimized", tokens: imprTok, color: B.lightBlue }].map((r, i) => (
                    <div key={r.label} style={{ marginBottom: i === 0 ? 8 : 0 }}>
                      <div style={{ fontSize: 10, color: r.color, marginBottom: 4 }}>{r.label} — {r.tokens.toLocaleString()} tokens</div>
                      <div style={{ height: 6, background: B.lightGray, borderRadius: 3, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${Math.min(100, (r.tokens / Math.max(origTok, imprTok)) * 100)}%`, background: i === 1 ? `linear-gradient(90deg,${B.lightBlue},${B.gradEnd})` : B.darkGray, borderRadius: 3, transition: "width .5s ease" }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {apiTotal > 0 && (
                <div style={{ borderTop: `1px solid ${B.lightGray}`, paddingTop: "1rem" }}>
                  <div style={{ fontSize: 11, fontWeight: 500, color: B.midBlue, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "0.7rem" }}>API Usage — This Request</div>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                    <MetricTile label="Input Tokens"  value={apiIn.toLocaleString()}    sub="sent to model" />
                    <MetricTile label="Output Tokens" value={apiOut.toLocaleString()}   sub="model response" />
                    <MetricTile label="Total Tokens"  value={apiTotal.toLocaleString()} sub="combined" dark />
                  </div>
                  <div style={{ background: B.offWhite, borderRadius: 6, padding: "10px 14px", border: `1px solid ${B.lightGray}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 10, color: B.darkGray, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 2 }}>Estimated API Cost</div>
                      <div style={{ fontSize: 20, fontWeight: 500, color: B.midBlue }}>${apiCost.toFixed(6)}</div>
                      <div style={{ fontSize: 10, color: B.darkGray }}>claude-3-5-haiku (Bedrock) · $0.80/1M input · $4/1M output</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 10, color: B.darkGray, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 2 }}>Cost Per 1,000 Runs</div>
                      <div style={{ fontSize: 20, fontWeight: 500, color: B.lightBlue }}>${(apiCost * 1000).toFixed(2)}</div>
                    </div>
                  </div>
                </div>
              )}
              </Card>
            </div>
          </div>
        )}

        <div style={{ textAlign: "center", fontSize: 10, color: B.lightGray, marginTop: "2rem", paddingTop: "1rem", borderTop: `1px solid ${B.lightGray}` }}>
          <div style={{ marginBottom: 4 }}>
            <span style={{ color: B.midBlue, fontWeight: 500 }}>Check</span><span style={{ color: B.green, fontWeight: 500 }}>Alt</span>
            <span style={{ color: B.darkGray }}> Prompt Intelligence</span>
          </div>
          Internal tool · Not for external distribution · {new Date().getFullYear()} CheckAlt
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
