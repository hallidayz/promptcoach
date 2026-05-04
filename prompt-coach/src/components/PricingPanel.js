"use client";

import { useState, useEffect, useCallback } from "react";

const B = {
  midBlue: "#233E76",
  lightBlue: "#3F6AB3",
  darkGray: "#777C77",
  offWhite: "#F5F5F5",
  lightGray: "#D0D0D0",
  green: "#52B947",
  red: "#C40000",
};

const PRESETS = [
  { label: "Short reply", in: 1500, out: 400 },
  { label: "Typical run", in: 3500, out: 1800 },
  { label: "Long structured", in: 6000, out: 2500 },
];

export function PricingPanel({ usage }) {
  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [basis, setBasis] = useState("hypothetical");
  const [hypIn, setHypIn] = useState(2000);
  const [hypOut, setHypOut] = useState(1500);
  const [banner, setBanner] = useState(null);

  const load = useCallback(async () => {
    setBusy(true);
    setBanner(null);
    try {
      const [cRes, pRes] = await Promise.all([
        fetch("/api/config"),
        fetch("/api/pricing"),
      ]);
      const c = await cRes.json();
      const p = await pRes.json();
      if (!cRes.ok) throw new Error(c.error || "Config failed");
      if (!pRes.ok) throw new Error(p.error || "Pricing failed");
      setConfig(c);
      setPricing(p);
      if (p.warning) setBanner(p.warning);
    } catch (e) {
      setBanner(e.message || "Could not load pricing.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = async () => {
    setBusy(true);
    setBanner(null);
    try {
      const pRes = await fetch("/api/pricing?refresh=1");
      const p = await pRes.json();
      if (!pRes.ok) throw new Error(p.error || "Refresh failed");
      setPricing(p);
      if (p.warning) setBanner(p.warning);
    } catch (e) {
      setBanner(e.message || "Refresh failed.");
    } finally {
      setBusy(false);
    }
  };

  const actualIn = usage?.input_tokens ?? 0;
  const actualOut = usage?.output_tokens ?? 0;
  const canActual = actualIn > 0 || actualOut > 0;

  const inT = basis === "actual" && canActual ? actualIn : hypIn;
  const outT = basis === "actual" && canActual ? actualOut : hypOut;

  const activeId = config?.modelId || "";
  const models = pricing?.models || [];

  const rows = models.map((m) => {
    const est =
      (inT / 1_000_000) * m.inPerMillionUSD +
      (outT / 1_000_000) * m.outPerMillionUSD;
    return { ...m, est };
  });

  const activeRow = rows.find((r) => r.modelId === activeId);
  const activeEst = activeRow?.est ?? 0;

  return (
    <div
      style={{
        border: `1px solid ${B.lightGray}`,
        borderRadius: 10,
        marginBottom: "1.1rem",
        background: "#fff",
        borderTop: `3px solid ${B.lightBlue}`,
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 14px",
          background: B.offWhite,
          border: "none",
          cursor: "pointer",
          fontFamily: "inherit",
          textAlign: "left",
          borderRadius: open ? "10px 10px 0 0" : 10,
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 500, color: B.midBlue }}>
          Pricing Comparison (read-only · no inference)
        </span>
        <span
          aria-hidden
          style={{
            fontSize: 10,
            color: B.darkGray,
            transition: "transform 0.2s",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
          }}
        >
          ▼
        </span>
      </button>

      {open && (
        <div style={{ padding: "0 14px 14px" }}>
          {banner && (
            <div
              style={{
                background: "#FFF8E1",
                border: "1px solid #FFE082",
                borderRadius: 6,
                padding: "8px 10px",
                fontSize: 12,
                color: "#5D4037",
                marginBottom: 10,
              }}
            >
              {banner}
            </div>
          )}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              alignItems: "center",
              marginBottom: 12,
              fontSize: 11,
              color: B.darkGray,
            }}
          >
            <span>
              <strong style={{ color: B.midBlue }}>Active model:</strong>{" "}
              <code style={{ fontSize: 10 }}>{activeId || "—"}</code>
            </span>
            <span>
              <strong style={{ color: B.midBlue }}>Pricing as-of:</strong>{" "}
              {pricing?.retrievedAt
                ? new Date(pricing.retrievedAt).toLocaleString()
                : "—"}
            </span>
            {pricing?.lastAwsProbeAt && (
              <span>
                <strong style={{ color: B.midBlue }}>AWS probe:</strong>{" "}
                {new Date(pricing.lastAwsProbeAt).toLocaleString()}
              </span>
            )}
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <span style={{ fontSize: 11, color: B.midBlue, fontWeight: 500 }}>
              Basis:
            </span>
            <button
              type="button"
              onClick={() => setBasis("hypothetical")}
              style={{
                padding: "4px 10px",
                borderRadius: 6,
                border: `1px solid ${B.lightGray}`,
                background: basis === "hypothetical" ? B.midBlue : "#fff",
                color: basis === "hypothetical" ? "#fff" : B.darkGray,
                cursor: "pointer",
                fontSize: 11,
                fontFamily: "inherit",
              }}
            >
              Hypothetical
            </button>
            <button
              type="button"
              disabled={!canActual}
              onClick={() => setBasis("actual")}
              style={{
                padding: "4px 10px",
                borderRadius: 6,
                border: `1px solid ${B.lightGray}`,
                background:
                  basis === "actual" && canActual ? B.midBlue : "#fff",
                color:
                  basis === "actual" && canActual ? "#fff" : B.darkGray,
                cursor: canActual ? "pointer" : "not-allowed",
                opacity: canActual ? 1 : 0.5,
                fontSize: 11,
                fontFamily: "inherit",
              }}
            >
              Actual (last run)
            </button>
          </div>

          {basis === "hypothetical" && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                marginBottom: 10,
                alignItems: "center",
              }}
            >
              <label style={{ fontSize: 11, color: B.darkGray }}>
                Input tokens{" "}
                <input
                  type="number"
                  min={0}
                  value={hypIn}
                  onChange={(e) => setHypIn(Number(e.target.value) || 0)}
                  style={{
                    width: 90,
                    marginLeft: 4,
                    padding: 4,
                    borderRadius: 4,
                    border: `1px solid ${B.lightGray}`,
                  }}
                />
              </label>
              <label style={{ fontSize: 11, color: B.darkGray }}>
                Output tokens{" "}
                <input
                  type="number"
                  min={0}
                  value={hypOut}
                  onChange={(e) => setHypOut(Number(e.target.value) || 0)}
                  style={{
                    width: 90,
                    marginLeft: 4,
                    padding: 4,
                    borderRadius: 4,
                    border: `1px solid ${B.lightGray}`,
                  }}
                />
              </label>
            </div>
          )}

          {basis === "hypothetical" && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setHypIn(p.in);
                    setHypOut(p.out);
                  }}
                  style={{
                    padding: "4px 10px",
                    borderRadius: 6,
                    border: `1px solid ${B.lightGray}`,
                    background: "#fff",
                    fontSize: 10,
                    cursor: "pointer",
                    fontFamily: "inherit",
                    color: B.darkGray,
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 11,
              }}
            >
              <thead>
                <tr style={{ textAlign: "left", color: B.midBlue }}>
                  <th style={{ padding: "6px 8px", borderBottom: `1px solid ${B.lightGray}` }}>
                    Tier
                  </th>
                  <th style={{ padding: "6px 8px", borderBottom: `1px solid ${B.lightGray}` }}>
                    Model
                  </th>
                  <th style={{ padding: "6px 8px", borderBottom: `1px solid ${B.lightGray}` }}>
                    Bedrock model ID
                  </th>
                  <th style={{ padding: "6px 8px", borderBottom: `1px solid ${B.lightGray}` }}>
                    $/1M in
                  </th>
                  <th style={{ padding: "6px 8px", borderBottom: `1px solid ${B.lightGray}` }}>
                    $/1M out
                  </th>
                  <th style={{ padding: "6px 8px", borderBottom: `1px solid ${B.lightGray}` }}>
                    Est. cost
                  </th>
                  <th style={{ padding: "6px 8px", borderBottom: `1px solid ${B.lightGray}` }}>
                    Δ vs active
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => {
                  const isActive = m.modelId === activeId;
                  const delta = m.est - activeEst;
                  const deltaPct =
                    activeEst > 0 ? (delta / activeEst) * 100 : null;
                  return (
                    <tr
                      key={m.modelId}
                      style={{
                        background: isActive ? "#E8EEF7" : "transparent",
                        borderLeft: isActive ? `3px solid ${B.midBlue}` : "3px solid transparent",
                      }}
                    >
                      <td style={{ padding: "6px 8px", borderBottom: `1px solid ${B.lightGray}` }}>
                        {m.tier}
                        {isActive && (
                          <span style={{ marginLeft: 6, fontSize: 9, color: B.green, fontWeight: 600 }}>
                            ACTIVE
                          </span>
                        )}
                      </td>
                      <td style={{ padding: "6px 8px", borderBottom: `1px solid ${B.lightGray}` }}>
                        {m.displayName}
                      </td>
                      <td
                        style={{
                          padding: "6px 8px",
                          borderBottom: `1px solid ${B.lightGray}`,
                          fontFamily: "monospace",
                          fontSize: 10,
                          wordBreak: "break-all",
                        }}
                      >
                        {m.modelId}
                      </td>
                      <td style={{ padding: "6px 8px", borderBottom: `1px solid ${B.lightGray}` }}>
                        ${m.inPerMillionUSD.toFixed(2)}
                      </td>
                      <td style={{ padding: "6px 8px", borderBottom: `1px solid ${B.lightGray}` }}>
                        ${m.outPerMillionUSD.toFixed(2)}
                      </td>
                      <td style={{ padding: "6px 8px", borderBottom: `1px solid ${B.lightGray}` }}>
                        ${m.est.toFixed(6)}
                      </td>
                      <td style={{ padding: "6px 8px", borderBottom: `1px solid ${B.lightGray}` }}>
                        {isActive
                          ? "—"
                          : `${delta >= 0 ? "+" : ""}$${delta.toFixed(6)}${
                              deltaPct != null
                                ? ` (${deltaPct >= 0 ? "+" : ""}${deltaPct.toFixed(1)}%)`
                                : ""
                            }`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 8,
              marginTop: 10,
            }}
          >
            <span style={{ fontSize: 10, color: B.darkGray }}>
              List prices · excludes caching, batch, and Flex discounts · tokens are estimates
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={refresh}
              style={{
                padding: "6px 12px",
                borderRadius: 6,
                border: `1px solid ${B.lightGray}`,
                background: busy ? B.lightGray : "#fff",
                cursor: busy ? "not-allowed" : "pointer",
                fontSize: 11,
                fontFamily: "inherit",
                color: B.midBlue,
              }}
            >
              {busy ? "Loading…" : "Refresh prices"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
