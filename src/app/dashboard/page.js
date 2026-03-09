"use client";

import { useRouter } from "next/navigation";
import { mockDashboardData, mockJobs } from "../lib/mockData";

export default function DashboardPage() {
  const router = useRouter();
  const { stats, upcomingEvents, recentActivity } = mockDashboardData;

  return (
    <div className="page-container" style={{ justifyContent: "flex-start", paddingTop: "2.5rem" }}>
      <div className="demo-banner">Concept Demo — Dashboard Preview</div>
      <div className="page-content-wide">
        {/* Header */}
        <div className="animate-fade-in" style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          marginBottom: "1.75rem", flexWrap: "wrap", gap: "0.75rem"
        }}>
          <div>
            <h1 style={{ fontSize: "1.5rem" }}>Dashboard</h1>
            <p style={{ color: "var(--text-muted)", marginTop: "0.15rem", fontSize: "0.85rem" }}>
              Mock data — this is what an ambassador would see
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => router.push("/")}>
            ← Back to Demo
          </button>
        </div>

        {/* Stats */}
        <div className="stats-grid animate-slide-up" style={{ marginBottom: "1.5rem" }}>
          <div className="stat-card">
            <div className="stat-value">{stats.applicationsSubmitted}</div>
            <div className="stat-label">Applications</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.hiringScore}%</div>
            <div className="stat-label">Hiring Score</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.upcomingEvents}</div>
            <div className="stat-label">Upcoming Events</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.profileViews}</div>
            <div className="stat-label">Profile Views</div>
          </div>
        </div>

        {/* Two Column */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <div className="glass-card animate-fade-in">
            <h3 style={{ marginBottom: "0.75rem", fontSize: "0.95rem" }}>Upcoming Events</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {upcomingEvents.map((event, i) => (
                <div key={i} style={{
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  padding: "0.6rem 0.75rem",
                  border: "1px solid var(--border-glass)",
                  borderRadius: "var(--radius-sm)",
                }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: "0.85rem" }}>{event.name}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{event.date}</div>
                  </div>
                  <span className={`badge ${event.status === "Confirmed" ? "badge-success" : "badge-warning"}`}>
                    {event.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card animate-fade-in">
            <h3 style={{ marginBottom: "0.75rem", fontSize: "0.95rem" }}>Recent Activity</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {recentActivity.map((item, i) => (
                <div key={i} style={{
                  padding: "0.6rem 0.75rem",
                  border: "1px solid var(--border-glass)",
                  borderRadius: "var(--radius-sm)",
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                }}>
                  <span style={{ fontSize: "0.85rem" }}>{item.text}</span>
                  <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", whiteSpace: "nowrap", marginLeft: "0.75rem" }}>
                    {item.time}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Jobs */}
        <div className="glass-card animate-fade-in" style={{ marginTop: "1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
            <h3 style={{ fontSize: "0.95rem" }}>Suggested Opportunities</h3>
            <span className="badge badge-info">Mock Data</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {mockJobs.slice(0, 3).map((job) => (
              <div key={job.id} className="job-card">
                <div className="job-info">
                  <h4>{job.title}</h4>
                  <div className="job-meta">
                    <span>{job.brand}</span>
                    <span>{job.location}</span>
                    <span>{job.pay}</span>
                  </div>
                </div>
                <div className="job-match">{job.match}%</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
