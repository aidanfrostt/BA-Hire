"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      router.push("/dashboard");
    }, 600);
  };

  return (
    <div className="page-container">
      <div className="demo-banner">Concept Demo — Technology Preview</div>
      <div className="page-content">
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => router.push("/")}
          style={{ marginBottom: "1.5rem" }}
        >
          ← Back
        </button>

        <div className="glass-card animate-fade-in">
          <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
            <h2>Log In</h2>
            <p style={{ color: "var(--text-muted)", marginTop: "0.3rem", fontSize: "0.85rem" }}>
              Enter any email and password to view the demo dashboard
            </p>
          </div>

          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div className="input-group">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                className="input-field"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                className="input-field"
                placeholder="Any password works"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              id="login-submit"
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={loading}
              style={{ width: "100%", marginTop: "0.5rem" }}
            >
              {loading ? (
                <span style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <span className="spinner" style={{ borderTopColor: "#000" }} /> Signing in...
                </span>
              ) : (
                "Log In"
              )}
            </button>
          </form>

          <p style={{ textAlign: "center", marginTop: "1.25rem", color: "var(--text-muted)", fontSize: "0.8rem" }}>
            New here?{" "}
            <a href="/signup" style={{ color: "var(--text-secondary)" }}>Try the sign-up flow →</a>
          </p>
        </div>
      </div>
    </div>
  );
}
