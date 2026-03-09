"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LandingPage() {
  const router = useRouter();
  const [viewMode, setViewMode] = useState(null); // null = choosing, "web", "app"

  useEffect(() => {
    const saved = sessionStorage.getItem("ba-hire-view");
    if (saved) setViewMode(saved);
  }, []);

  const selectView = (mode) => {
    setViewMode(mode);
    sessionStorage.setItem("ba-hire-view", mode);
  };

  // ── View Selector ──
  if (viewMode === null) {
    return (
      <div className="page-container">
        <div className="page-content" style={{ textAlign: "center" }}>
          <div className="animate-fade-in">
            <LogoPlaceholder />
            <h1 style={{ marginBottom: "0.5rem" }}>BA Hire</h1>
            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", maxWidth: 340, margin: "0 auto 0.5rem" }}>
              Technology Concept Demo
            </p>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", maxWidth: 380, margin: "0 auto 2.5rem" }}>
              A proof-of-concept for an automated brand ambassador onboarding &amp; screening platform.
            </p>
          </div>

          <div className="animate-slide-up" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <button
              className="glass-card"
              onClick={() => selectView("web")}
              style={{
                cursor: "pointer", textAlign: "left",
                display: "flex", alignItems: "center", gap: "1rem",
              }}
            >
              <div style={{
                width: 48, height: 48, borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-glass)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "1.25rem", flexShrink: 0,
              }}>🖥️</div>
              <div>
                <h3 style={{ fontSize: "1rem", marginBottom: "0.15rem" }}>Web View</h3>
                <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", margin: 0 }}>
                  Desktop browser experience
                </p>
              </div>
            </button>

            <button
              className="glass-card"
              onClick={() => selectView("app")}
              style={{
                cursor: "pointer", textAlign: "left",
                display: "flex", alignItems: "center", gap: "1rem",
              }}
            >
              <div style={{
                width: 48, height: 48, borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-glass)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "1.25rem", flexShrink: 0,
              }}>📱</div>
              <div>
                <h3 style={{ fontSize: "1rem", marginBottom: "0.15rem" }}>App View</h3>
                <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", margin: 0 }}>
                  Mobile app simulation — preview the app integration
                </p>
              </div>
            </button>
          </div>

          <p style={{ color: "var(--text-muted)", fontSize: "0.7rem", marginTop: "2rem" }}>
            This is a concept demo — all data is simulated except the phone interview
          </p>
        </div>
      </div>
    );
  }

  // ── Main Landing ──
  return (
    <div className="page-container">
      <div className="demo-banner">Concept Demo — Technology Preview</div>
      <div className="page-content" style={{ textAlign: "center" }}>
        <div className="animate-fade-in" style={{ marginBottom: "1rem" }}>
          <LogoPlaceholder />
          <h1 style={{ marginBottom: "0.4rem" }}>BA Hire</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem", maxWidth: 360, margin: "0 auto" }}>
            Automated brand ambassador onboarding &amp; screening
          </p>
        </div>

        <div className="glass-card animate-slide-up" style={{
          marginTop: "2rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.75rem",
        }}>
          <button
            id="login-btn"
            className="btn btn-primary btn-lg"
            onClick={() => router.push("/login")}
            style={{ width: "100%" }}
          >
            Log In
          </button>
          <button
            id="signup-btn"
            className="btn btn-secondary btn-lg"
            onClick={() => router.push("/signup")}
            style={{ width: "100%" }}
          >
            Sign Up
          </button>
        </div>

        {/* View toggle */}
        <div style={{ marginTop: "2rem", display: "flex", justifyContent: "center", gap: "0.5rem" }}>
          <button
            className={`btn btn-sm ${viewMode === "web" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => selectView("web")}
          >
            🖥️ Web
          </button>
          <button
            className={`btn btn-sm ${viewMode === "app" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => selectView("app")}
          >
            📱 App
          </button>
        </div>

        <p style={{ color: "var(--text-muted)", fontSize: "0.7rem", marginTop: "1.5rem" }}>
          All data is simulated for demonstration purposes
        </p>
      </div>
    </div>
  );
}

function LogoPlaceholder() {
  return (
    <div style={{
      width: 72, height: 72, margin: "0 auto 1.25rem",
      borderRadius: "var(--radius-md)",
      border: "1.5px dashed rgba(255,255,255,0.2)",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: "0.6rem", color: "var(--text-muted)", fontWeight: 500,
      textTransform: "uppercase", letterSpacing: "0.06em",
      flexDirection: "column", gap: "0.1rem",
    }}>
      <span>Your</span>
      <span>Logo</span>
      <span>Here</span>
    </div>
  );
}
