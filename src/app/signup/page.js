"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { behavioralQuestions, mockResumeData } from "../lib/mockData";
import { calculateHiringScore } from "../lib/scoring";

// ============================================================
// Step definitions
// ============================================================
const STEPS = [
  { key: "email", label: "Email" },
  { key: "name", label: "Name" },
  { key: "password", label: "Password" },
  { key: "phone", label: "Phone" },
  { key: "resume", label: "Resume" },
  { key: "experience", label: "Experience" },
  { key: "baInfo", label: "BA Info" },
  { key: "quiz", label: "Quiz" },
  { key: "interview", label: "Interview" },
  { key: "results", label: "Results" },
];

// ============================================================
// Main SignUp Page — multi-step wizard
// ============================================================
export default function SignUpPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({
    email: "",
    firstName: "",
    lastName: "",
    password: "",
    confirmPassword: "",
    phone: "",
    resumeFile: null,
    resumeParsed: false,
    // Experience fields
    experiences: [{ title: "", company: "", years: "", description: "" }],
    skills: "",
    education: "",
    certifications: "",
    // BA Info fields
    availability: "full-time",
    willingToTravel: true,
    preferredEventTypes: [],
    socialMediaLinks: "",
    languages: "",
    shirtSize: "",
    bio: "",
    // Quiz
    quizAnswers: Array(behavioralQuestions.length).fill(null),
    quizSkipped: false,
    // Interview
    interviewStarted: false,
    interviewCompleted: false,
    callSid: null,
    interviewTranscript: null,
    interviewAnalysis: null,
    // Results
    results: null,
  });

  const update = (fields) => setFormData((prev) => ({ ...prev, ...fields }));

  const nextStep = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const prevStep = () => setStep((s) => Math.max(s - 1, 0));

  // ── Render current step ──
  const renderStep = () => {
    switch (STEPS[step].key) {
      case "email": return <StepEmail data={formData} update={update} onNext={nextStep} />;
      case "name": return <StepName data={formData} update={update} onNext={nextStep} onBack={prevStep} />;
      case "password": return <StepPassword data={formData} update={update} onNext={nextStep} onBack={prevStep} />;
      case "phone": return <StepPhone data={formData} update={update} onNext={nextStep} onBack={prevStep} />;
      case "resume": return <StepResume data={formData} update={update} onNext={nextStep} onBack={prevStep} />;
      case "experience": return <StepExperience data={formData} update={update} onNext={nextStep} onBack={prevStep} />;
      case "baInfo": return <StepBAInfo data={formData} update={update} onNext={nextStep} onBack={prevStep} />;
      case "quiz": return <StepQuiz data={formData} update={update} onNext={nextStep} onBack={prevStep} />;
      case "interview": return <StepInterview data={formData} update={update} onNext={nextStep} onBack={prevStep} />;
      case "results": return <StepResults data={formData} router={router} />;
      default: return null;
    }
  };

  return (
    <div className="page-container" style={{ justifyContent: "flex-start", paddingTop: "2rem" }}>
      <div className="demo-banner">Concept Demo — Onboarding Flow</div>
      <div className="page-content" style={{ maxWidth: 600 }}>
        {/* Step indicator */}
        <div className="step-indicator">
          {STEPS.map((s, i) => (
            <div
              key={s.key}
              className={`step-dot ${i === step ? "active" : ""} ${i < step ? "completed" : ""}`}
              title={s.label}
            />
          ))}
        </div>
        <div className="step-label">
          Step {step + 1} of {STEPS.length} — {STEPS[step].label}
        </div>

        {/* Step content */}
        <div className="animate-fade-in" key={step}>
          {renderStep()}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Individual Step Components
// ============================================================

// ── Step 1: Email ──
function StepEmail({ data, update, onNext }) {
  return (
    <div className="glass-card">
      <h2 style={{ marginBottom: "0.5rem" }}>Let&apos;s get started</h2>
      <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
        Enter your email to create an account
      </p>
      <div className="input-group" style={{ marginBottom: "1.5rem" }}>
        <label htmlFor="signup-email">Email Address</label>
        <input
          id="signup-email"
          type="email"
          className="input-field"
          placeholder="you@example.com"
          value={data.email}
          onChange={(e) => update({ email: e.target.value })}
        />
      </div>
      <div style={{ display: "flex", gap: "0.75rem" }}>
        <button className="btn btn-primary btn-lg" onClick={onNext} style={{ flex: 1 }}>
          Continue
        </button>
      </div>
      <SkipHint onSkip={onNext} />
    </div>
  );
}

// ── Step 2: Name ──
function StepName({ data, update, onNext, onBack }) {
  return (
    <div className="glass-card">
      <h2 style={{ marginBottom: "0.5rem" }}>What&apos;s your name?</h2>
      <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
        This will appear on your ambassador profile
      </p>
      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem" }}>
        <div className="input-group" style={{ flex: 1 }}>
          <label htmlFor="first-name">First Name</label>
          <input
            id="first-name"
            type="text"
            className="input-field"
            placeholder="Jordan"
            value={data.firstName}
            onChange={(e) => update({ firstName: e.target.value })}
          />
        </div>
        <div className="input-group" style={{ flex: 1 }}>
          <label htmlFor="last-name">Last Name</label>
          <input
            id="last-name"
            type="text"
            className="input-field"
            placeholder="Mitchell"
            value={data.lastName}
            onChange={(e) => update({ lastName: e.target.value })}
          />
        </div>
      </div>
      <NavButtons onBack={onBack} onNext={onNext} />
      <SkipHint onSkip={onNext} />
    </div>
  );
}

// ── Step 3: Password ──
function StepPassword({ data, update, onNext, onBack }) {
  const mismatch = data.confirmPassword && data.password !== data.confirmPassword;
  return (
    <div className="glass-card">
      <h2 style={{ marginBottom: "0.5rem" }}>Create a password</h2>
      <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
        Secure your account
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", marginBottom: "1.5rem" }}>
        <div className="input-group">
          <label htmlFor="signup-password">Password</label>
          <input
            id="signup-password"
            type="password"
            className="input-field"
            placeholder="Min 8 characters"
            value={data.password}
            onChange={(e) => update({ password: e.target.value })}
          />
        </div>
        <div className="input-group">
          <label htmlFor="confirm-password">Confirm Password</label>
          <input
            id="confirm-password"
            type="password"
            className="input-field"
            placeholder="Re-enter password"
            value={data.confirmPassword}
            onChange={(e) => update({ confirmPassword: e.target.value })}
            style={mismatch ? { borderColor: "var(--error)" } : {}}
          />
          {mismatch && (
            <span style={{ color: "var(--error)", fontSize: "0.8rem" }}>Passwords don&apos;t match</span>
          )}
        </div>
      </div>
      <NavButtons onBack={onBack} onNext={onNext} />
      <SkipHint onSkip={onNext} />
    </div>
  );
}

// ── Step 4: Phone ──
function StepPhone({ data, update, onNext, onBack }) {
  return (
    <div className="glass-card">
      <h2 style={{ marginBottom: "0.5rem" }}>Phone Number</h2>
      <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
        We&apos;ll use this for the AI phone interview later  
        <span style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
          Must include country code (e.g. +1 for US)
        </span>
      </p>
      <div className="input-group" style={{ marginBottom: "1.5rem" }}>
        <label htmlFor="phone">Phone Number</label>
        <input
          id="phone"
          type="tel"
          className="input-field"
          placeholder="+1 (555) 123-4567"
          value={data.phone}
          onChange={(e) => update({ phone: e.target.value })}
        />
      </div>
      <NavButtons onBack={onBack} onNext={onNext} />
      <SkipHint onSkip={onNext} />
    </div>
  );
}

// ── Step 5: Resume Upload ──
function StepResume({ data, update, onNext, onBack }) {
  const [parsing, setParsing] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    update({ resumeFile: file });
    setParsing(true);

    // Simulate parsing delay, then fill with mock resume data
    setTimeout(() => {
      const r = mockResumeData;
      update({
        resumeParsed: true,
        firstName: data.firstName || r.name.split(" ")[0],
        lastName: data.lastName || r.name.split(" ")[1] || "",
        experiences: r.experience.map((e) => ({
          title: e.title,
          company: e.company,
          years: e.years,
          description: e.description,
        })),
        skills: r.skills,
        education: r.education,
        certifications: r.certifications,
      });
      setParsing(false);
    }, 2000);
  };

  return (
    <div className="glass-card">
      <h2 style={{ marginBottom: "0.5rem" }}>Upload Your Resume</h2>
      <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
        Optional — we&apos;ll parse it to pre-fill your experience.
        <span style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
          This also helps the AI tailor interview questions to your background.
        </span>
      </p>

      <label htmlFor="resume-upload" className={`file-upload ${data.resumeFile ? "has-file" : ""}`}>
        <div className="file-upload-icon">{data.resumeFile ? "✅" : "📄"}</div>
        {parsing ? (
          <div>
            <div className="spinner" style={{ margin: "0 auto 0.5rem" }} />
            <div className="file-upload-text">Parsing resume...</div>
          </div>
        ) : data.resumeFile ? (
          <div className="file-upload-text">
            <strong>{data.resumeFile.name}</strong> — parsed successfully!
          </div>
        ) : (
          <div className="file-upload-text">
            <strong>Click to upload</strong> or drag and drop<br />
            PDF, DOC, or DOCX (max 5MB)
          </div>
        )}
        <input
          id="resume-upload"
          type="file"
          accept=".pdf,.doc,.docx"
          style={{ display: "none" }}
          onChange={handleFile}
        />
      </label>

      <div style={{ marginTop: "1.5rem" }}>
        <NavButtons onBack={onBack} onNext={onNext} nextLabel={data.resumeFile ? "Continue" : "Skip"} />
      </div>
      <SkipHint onSkip={onNext} label="Skip — you can fill in details manually" />
    </div>
  );
}

// ── Step 6: Work Experience ──
function StepExperience({ data, update, onNext, onBack }) {
  const addExperience = () => {
    update({ experiences: [...data.experiences, { title: "", company: "", years: "", description: "" }] });
  };

  const updateExp = (i, field, value) => {
    const exps = [...data.experiences];
    exps[i] = { ...exps[i], [field]: value };
    update({ experiences: exps });
  };

  const removeExp = (i) => {
    const exps = data.experiences.filter((_, idx) => idx !== i);
    update({ experiences: exps.length ? exps : [{ title: "", company: "", years: "", description: "" }] });
  };

  return (
    <div className="glass-card">
      <h2 style={{ marginBottom: "0.5rem" }}>Work Experience</h2>
      <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
        {data.resumeParsed
          ? "We pre-filled this from your resume — feel free to edit."
          : "Tell us about your relevant experience. All fields are optional."}
      </p>

      {data.experiences.map((exp, i) => (
        <div key={i} style={{
          padding: "1.25rem",
          background: "rgba(255,255,255,0.02)",
          borderRadius: "var(--radius-md)",
          marginBottom: "1rem",
          border: "1px solid var(--border-glass)",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", fontWeight: 600 }}>Position {i + 1}</span>
            {data.experiences.length > 1 && (
              <button className="btn btn-ghost btn-sm" onClick={() => removeExp(i)} style={{ color: "var(--error)", fontSize: "0.8rem" }}>
                Remove
              </button>
            )}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            <div className="input-group">
              <label>Job Title</label>
              <input className="input-field" placeholder="Brand Ambassador" value={exp.title} onChange={(e) => updateExp(i, "title", e.target.value)} />
            </div>
            <div className="input-group">
              <label>Company</label>
              <input className="input-field" placeholder="Acme Marketing" value={exp.company} onChange={(e) => updateExp(i, "company", e.target.value)} />
            </div>
            <div className="input-group">
              <label>Years</label>
              <input className="input-field" placeholder="2" type="number" value={exp.years} onChange={(e) => updateExp(i, "years", e.target.value)} />
            </div>
            <div className="input-group" style={{ gridColumn: "1 / -1" }}>
              <label>Description</label>
              <textarea className="input-field" placeholder="Brief description of your role..." value={exp.description} onChange={(e) => updateExp(i, "description", e.target.value)} style={{ minHeight: "60px" }} />
            </div>
          </div>
        </div>
      ))}

      <button className="btn btn-secondary btn-sm" onClick={addExperience} style={{ marginBottom: "1rem" }}>
        + Add Another Position
      </button>

      {/* Skills, Education, Certs */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "1.5rem", marginTop: "0.5rem" }}>
        <div className="input-group">
          <label>Skills</label>
          <input className="input-field" placeholder="Public speaking, social media, event planning..." value={data.skills} onChange={(e) => update({ skills: e.target.value })} />
        </div>
        <div className="input-group">
          <label>Education</label>
          <input className="input-field" placeholder="B.A. Communications — NYU, 2023" value={data.education} onChange={(e) => update({ education: e.target.value })} />
        </div>
        <div className="input-group">
          <label>Certifications</label>
          <input className="input-field" placeholder="Google Digital Marketing, ServSafe..." value={data.certifications} onChange={(e) => update({ certifications: e.target.value })} />
        </div>
      </div>

      <NavButtons onBack={onBack} onNext={onNext} />
      <SkipHint onSkip={onNext} />
    </div>
  );
}

// ── Step 7: BA Info ──
function StepBAInfo({ data, update, onNext, onBack }) {
  const eventTypes = ["Trade Shows", "Pop-Up Events", "Festivals", "In-Store Demos", "Street Team", "Corporate Events", "Sports Events", "Nightlife"];

  const toggleEventType = (type) => {
    const current = data.preferredEventTypes;
    update({
      preferredEventTypes: current.includes(type) ? current.filter((t) => t !== type) : [...current, type],
    });
  };

  return (
    <div className="glass-card">
      <h2 style={{ marginBottom: "0.5rem" }}>Brand Ambassador Details</h2>
      <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
        Help us match you with the right opportunities. All fields optional.
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", marginBottom: "1.5rem" }}>
        {/* Availability */}
        <div className="input-group">
          <label>Availability</label>
          <select className="input-field" value={data.availability} onChange={(e) => update({ availability: e.target.value })}>
            <option value="full-time">Full-Time</option>
            <option value="part-time">Part-Time</option>
            <option value="weekends">Weekends Only</option>
            <option value="flexible">Flexible / On-Call</option>
          </select>
        </div>

        {/* Travel */}
        <div className="input-group">
          <label>Willing to Travel?</label>
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <button
              className={`btn btn-sm ${data.willingToTravel ? "btn-primary" : "btn-secondary"}`}
              onClick={() => update({ willingToTravel: true })}
              type="button"
            >
              Yes
            </button>
            <button
              className={`btn btn-sm ${!data.willingToTravel ? "btn-primary" : "btn-secondary"}`}
              onClick={() => update({ willingToTravel: false })}
              type="button"
            >
              No
            </button>
          </div>
        </div>

        {/* Event Types */}
        <div className="input-group">
          <label>Preferred Event Types</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            {eventTypes.map((type) => (
              <button
                key={type}
                type="button"
                className={`btn btn-sm ${data.preferredEventTypes.includes(type) ? "btn-primary" : "btn-secondary"}`}
                onClick={() => toggleEventType(type)}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Languages */}
        <div className="input-group">
          <label>Languages Spoken</label>
          <input className="input-field" placeholder="English, Spanish, French..." value={data.languages} onChange={(e) => update({ languages: e.target.value })} />
        </div>

        {/* Social Media */}
        <div className="input-group">
          <label>Social Media Links</label>
          <textarea
            className="input-field"
            placeholder="Instagram: @handle&#10;TikTok: @handle&#10;LinkedIn: linkedin.com/in/..."
            value={data.socialMediaLinks}
            onChange={(e) => update({ socialMediaLinks: e.target.value })}
            style={{ minHeight: "80px" }}
          />
        </div>

        {/* Shirt Size */}
        <div className="input-group">
          <label>Shirt Size (for branded gear)</label>
          <select className="input-field" value={data.shirtSize} onChange={(e) => update({ shirtSize: e.target.value })}>
            <option value="">Select...</option>
            <option value="XS">XS</option>
            <option value="S">S</option>
            <option value="M">M</option>
            <option value="L">L</option>
            <option value="XL">XL</option>
            <option value="XXL">XXL</option>
          </select>
        </div>

        {/* Bio */}
        <div className="input-group">
          <label>Short Bio</label>
          <textarea
            className="input-field"
            placeholder="Tell brands why you'd be a great ambassador..."
            value={data.bio}
            onChange={(e) => update({ bio: e.target.value })}
            style={{ minHeight: "80px" }}
          />
        </div>
      </div>

      <NavButtons onBack={onBack} onNext={onNext} />
      <SkipHint onSkip={onNext} />
    </div>
  );
}

// ── Step 8: Behavioral Quiz ──
function StepQuiz({ data, update, onNext, onBack }) {
  const [currentQ, setCurrentQ] = useState(0);
  const q = behavioralQuestions[currentQ];
  const answered = data.quizAnswers[currentQ] !== null;
  const allDone = currentQ === behavioralQuestions.length - 1 && answered;
  const answeredCount = data.quizAnswers.filter((a) => a !== null).length;

  const selectOption = (weight) => {
    const answers = [...data.quizAnswers];
    answers[currentQ] = weight;
    update({ quizAnswers: answers });
  };

  const skipAll = () => {
    update({ quizSkipped: true });
    onNext();
  };

  return (
    <div className="glass-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
        <h2>Behavioral Assessment</h2>
        <span className="badge badge-info">
          {answeredCount}/{behavioralQuestions.length}
        </span>
      </div>
      <p style={{ color: "var(--text-secondary)", marginBottom: "0.5rem", fontSize: "0.9rem" }}>
        These questions help us understand your working style.
      </p>
      <p style={{ color: "var(--warning)", fontSize: "0.8rem", marginBottom: "1.5rem" }}>
        ⚠️ Skipping will result in more generic AI interview questions
      </p>

      {/* Progress */}
      <div className="progress-bar" style={{ marginBottom: "1.5rem" }}>
        <div className="progress-fill" style={{ width: `${((currentQ + (answered ? 1 : 0)) / behavioralQuestions.length) * 100}%` }} />
      </div>

      {/* Question */}
      <div style={{ marginBottom: "1.25rem" }}>
        <h3 style={{ fontSize: "1rem", marginBottom: "1rem" }}>
          <span style={{ color: "var(--text-muted)" }}>Q{currentQ + 1}.</span> {q.question}
        </h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {q.options.map((opt, i) => (
            <button
              key={i}
              className={`quiz-option ${data.quizAnswers[currentQ] === opt.weight ? "selected" : ""}`}
              onClick={() => selectOption(opt.weight)}
            >
              {opt.text}
            </button>
          ))}
        </div>
      </div>

      {/* Navigation within quiz */}
      <div style={{ display: "flex", gap: "0.75rem", marginTop: "1.5rem" }}>
        <button
          className="btn btn-secondary"
          onClick={() => setCurrentQ((q) => Math.max(q - 1, 0))}
          disabled={currentQ === 0}
        >
          ← Prev
        </button>
        {!allDone ? (
          <button
            className="btn btn-primary"
            onClick={() => setCurrentQ((q) => Math.min(q + 1, behavioralQuestions.length - 1))}
            style={{ flex: 1 }}
          >
            Next Question →
          </button>
        ) : (
          <button className="btn btn-primary" onClick={onNext} style={{ flex: 1 }}>
            Continue to Interview →
          </button>
        )}
      </div>

      {/* Skip quiz */}
      <div style={{ textAlign: "center", marginTop: "1rem" }}>
        <button className="btn btn-ghost btn-sm" onClick={skipAll} style={{ color: "var(--text-muted)" }}>
          Skip quiz entirely →
        </button>
      </div>
    </div>
  );
}

// ── Step 9: AI Phone Interview ──
function StepInterview({ data, update, onNext, onBack }) {
  // idle → generating → calling → in-progress → computing → completed → (auto-advance)
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [elapsedTime, setElapsedTime] = useState(0);
  const [backendStatus, setBackendStatus] = useState("checking"); // checking → online → offline

  // Check backend status on mount
  useEffect(() => {
    fetch("/api/backend-status")
      .then((res) => res.json())
      .then((data) => setBackendStatus(data.running ? "online" : "offline"))
      .catch(() => setBackendStatus("offline"));
  }, []);

  // Timer for call duration
  useEffect(() => {
    let timer;
    if (status === "in-progress") {
      timer = setInterval(() => setElapsedTime((t) => t + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [status]);

  const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  const startInterview = async () => {
    try {
      setStatus("generating");
      setError(null);
      setElapsedTime(0);

      // 1. Generate AI questions
      const genRes = await fetch("/api/interview/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume: {
            experiences: data.experiences,
            skills: data.skills,
            education: data.education,
          },
          quizAnswers: data.quizAnswers,
          quizSkipped: data.quizSkipped,
          name: `${data.firstName} ${data.lastName}`.trim() || "Candidate",
        }),
      });
      const genData = await genRes.json();
      if (!genRes.ok) throw new Error(genData.error || "Failed to generate questions");
      setQuestions(genData.questions);
      setStatus("calling");

      // 2. Initiate Twilio call via Go voice server
      const callRes = await fetch("/api/call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: data.phone,
          questions: genData.questions,
          candidateName: `${data.firstName} ${data.lastName}`.trim() || "Candidate",
        }),
      });
      const callData = await callRes.json();
      if (!callRes.ok) throw new Error(callData.error || "Failed to initiate call");

      const sessionId = callData.sessionId;
      update({ callSid: callData.callSid, interviewStarted: true });
      setStatus("in-progress");

      // 3. Poll for completion via sessionId
      const interval = setInterval(async () => {
        try {
          const statusRes = await fetch(`/api/call/status?sessionId=${sessionId}`);
          const statusData = await statusRes.json();

          // Update progress counter
          if (statusData.questionsAnswered !== undefined) {
            setProgress({ done: statusData.questionsAnswered, total: statusData.totalQuestions || genData.questions.length });
          }

          if (statusData.status === "completed") {
            clearInterval(interval);
            // Transition to "computing" loading screen
            setStatus("computing");
            update({
              interviewCompleted: true,
              interviewTranscript: statusData.transcript || null,
              interviewAnalysis: statusData.analysis || null,
            });
            // Auto-advance to results after computing animation
            setTimeout(() => {
              setStatus("done");
              onNext();
            }, 3000);
          } else if (statusData.status === "failed" || statusData.status === "no-answer") {
            clearInterval(interval);
            setStatus("error");
            setError("Call was not answered or failed. You can try again.");
          }
        } catch (_err) {
          // Keep polling
        }
      }, 3000);
    } catch (err) {
      setStatus("error");
      setError(err.message);
    }
  };

  const skipInterview = () => {
    update({ interviewCompleted: false });
    onNext();
  };

  // ── Computing scores loading screen ──
  if (status === "computing" || status === "done") {
    return (
      <div className="glass-card" style={{ textAlign: "center", padding: "3rem 2rem" }}>
        <div className="animate-fade-in">
          <div className="spinner" style={{ margin: "0 auto 1.5rem", width: 48, height: 48 }} />
          <h2 style={{ marginBottom: "0.75rem", fontSize: "1.25rem" }}>Processing Interview</h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBottom: "1.5rem" }}>
            Analyzing your responses and computing scores...
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", maxWidth: 300, margin: "0 auto" }}>
            <LoadingStep label="Transcribing audio" done={true} />
            <LoadingStep label="Analyzing clarity & language" done={true} />
            <LoadingStep label="Evaluating authenticity" done={status === "done"} />
            <LoadingStep label="Computing hiring score" done={false} active={status === "computing"} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card">
      <h2 style={{ marginBottom: "0.5rem" }}>AI Phone Interview</h2>

      {/* Status text */}
      <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem", fontSize: "0.9rem" }}>
        {status === "idle" && "Press Start to receive a phone call with AI-generated questions tailored to your profile."}
        {status === "generating" && "Generating personalized interview questions..."}
        {status === "calling" && "Connecting — your phone should ring momentarily..."}
        {status === "in-progress" && "Interview in progress"}
        {status === "completed" && "Interview complete!"}
        {status === "error" && "Something went wrong."}
      </p>

      {/* ── Idle state ── */}
      {status === "idle" && backendStatus === "checking" && (
        <div style={{ textAlign: "center", margin: "2rem 0" }}>
          <div className="spinner" style={{ margin: "0 auto 1rem", width: 24, height: 24 }} />
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Checking AI Server Status...</p>
        </div>
      )}

      {status === "idle" && backendStatus === "offline" && (
        <div className="animate-fade-in" style={{ padding: "1.25rem", background: "rgba(255,255,255,0.02)", border: "1px dashed var(--border-glass)", borderRadius: "var(--radius-md)", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
            <span style={{ fontSize: "1.2rem" }}>🎙️</span>
            <h3 style={{ margin: 0, fontSize: "1rem" }}>AI Interviewer (Live Demo Feature)</h3>
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", lineHeight: 1.5, marginBottom: "1rem" }}>
            The ultra-low latency voice server is currently offline. In a live environment, this step uses Twilio Media Streams, a Go WebSocket server, and streaming STT/LLM/TTS to execute a <strong>real-time, conversational phone interview</strong> directly to your device.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1.5rem" }}>
            <div style={{ padding: "0.5rem 0.75rem", background: "rgba(255,255,255,0.03)", borderRadius: "var(--radius-sm)", fontSize: "0.8rem", color: "var(--text-muted)" }}>
              ✓ Evaluates tone, clarity, and authenticity
            </div>
            <div style={{ padding: "0.5rem 0.75rem", background: "rgba(255,255,255,0.03)", borderRadius: "var(--radius-sm)", fontSize: "0.8rem", color: "var(--text-muted)" }}>
              ✓ Generates dynamic, contextual follow-up questions
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <button className="btn btn-secondary" onClick={onBack}>← Back</button>
            <button className="btn btn-primary" onClick={skipInterview} style={{ flex: 1 }}>
              Skip to Results →
            </button>
          </div>
        </div>
      )}

      {status === "idle" && backendStatus === "online" && (
        <div className="animate-fade-in">
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1.5rem" }}>
            <div style={{ padding: "0.65rem 0.85rem", border: "1px solid var(--border-glass)", borderRadius: "var(--radius-sm)", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
              📞 Will call <strong style={{ color: "var(--text-primary)" }}>{data.phone || "(no phone entered)"}</strong>
            </div>
            <div style={{ padding: "0.65rem 0.85rem", border: "1px solid var(--border-glass)", borderRadius: "var(--radius-sm)", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
              Questions from {data.quizSkipped ? "your profile" : "quiz answers + resume"}
            </div>
            <div style={{ padding: "0.65rem 0.85rem", border: "1px solid var(--border-glass)", borderRadius: "var(--radius-sm)", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
              Analyzing: clarity · language · conversation · authenticity
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <button className="btn btn-secondary" onClick={onBack}>← Back</button>
            <button
              className="btn btn-primary btn-lg"
              onClick={startInterview}
              disabled={!data.phone}
              style={{ flex: 1 }}
            >
              Start Interview
            </button>
          </div>
          <div style={{ textAlign: "center", marginTop: "1rem" }}>
            <button className="btn btn-ghost btn-sm" onClick={skipInterview} style={{ color: "var(--text-muted)" }}>
              Skip — view results without call →
            </button>
          </div>
        </div>
      )}

      {/* ── Generating questions ── */}
      {status === "generating" && (
        <div style={{ textAlign: "center", margin: "2rem 0" }}>
          <div className="spinner" style={{ margin: "0 auto 1rem", width: 40, height: 40 }} />
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Crafting questions from your profile...</p>
        </div>
      )}

      {/* ── Calling / In-progress ── */}
      {(status === "calling" || status === "in-progress") && (
        <div style={{ textAlign: "center" }}>
          <div className="call-pulse">📞</div>

          {status === "in-progress" && (
            <div className="animate-fade-in" style={{ marginTop: "1rem" }}>
              <div style={{ fontSize: "2rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                {formatTime(elapsedTime)}
              </div>
              <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", marginTop: "0.25rem" }}>
                Call in progress
              </p>
              {progress.total > 0 && (
                <div style={{ marginTop: "1rem" }}>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                    Question {progress.done} of {progress.total}
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
                  </div>
                </div>
              )}
            </div>
          )}

          {status === "calling" && (
            <p className="animate-fade-in" style={{ color: "var(--text-muted)", fontSize: "0.8rem", marginTop: "0.5rem" }}>
              Ringing...
            </p>
          )}
        </div>
      )}

      {/* ── Questions preview (shown during/after call) ── */}
      {questions.length > 0 && (status === "in-progress" || status === "completed") && (
        <div style={{ marginTop: "1.5rem" }}>
          <h4 style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "0.4rem" }}>Questions:</h4>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
            {questions.map((q, i) => (
              <div key={i} style={{ padding: "0.4rem 0.65rem", background: "rgba(255,255,255,0.03)", borderRadius: "var(--radius-sm)", fontSize: "0.8rem", color: i < progress.done ? "var(--text-primary)" : "var(--text-muted)" }}>
                {i < progress.done ? "✓" : `${i + 1}.`} {q}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Error ── */}
      {error && (
        <div style={{ padding: "0.75rem 1rem", border: "1px solid rgba(248,113,113,0.3)", borderRadius: "var(--radius-sm)", color: "var(--error)", fontSize: "0.85rem", marginBottom: "1rem", marginTop: "1rem" }}>
          {error}
        </div>
      )}

      {status === "error" && (
        <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.5rem" }}>
          <button className="btn btn-secondary" onClick={() => { setStatus("idle"); setError(null); }}>Try Again</button>
          <button className="btn btn-primary" onClick={onNext} style={{ flex: 1 }}>
            Skip → View Results
          </button>
        </div>
      )}

      {status === "completed" && (
        <div style={{ marginTop: "1.5rem" }}>
          <button className="btn btn-primary btn-lg" onClick={onNext} style={{ width: "100%" }}>
            View Results →
          </button>
        </div>
      )}
    </div>
  );
}

// Small loading step indicator
function LoadingStep({ label, done, active }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "0.85rem" }}>
      {done ? (
        <span style={{ color: "var(--success)" }}>✓</span>
      ) : active ? (
        <div className="spinner" style={{ width: 14, height: 14, flexShrink: 0 }} />
      ) : (
        <span style={{ color: "var(--text-muted)", width: 14, textAlign: "center" }}>○</span>
      )}
      <span style={{ color: done ? "var(--text-secondary)" : active ? "var(--text-primary)" : "var(--text-muted)" }}>
        {label}
      </span>
    </div>
  );
}

// ── Step 10: Results ──
function StepResults({ data, router }) {
  const [phase, setPhase] = useState("loading"); // loading → reveal
  const [results, setResults] = useState(null);

  // Calculate results on mount, show loading first
  useEffect(() => {
    const r = calculateHiringScore({
      quizAnswers: data.quizAnswers.map((w) => w ?? 0),
      experience: data.experiences,
      interviewCompleted: data.interviewCompleted,
      hasResume: !!data.resumeFile,
    });

    // Simulate computation time for dramatic effect
    const timer = setTimeout(() => {
      setResults(r);
      setPhase("reveal");
    }, 2000);
    return () => clearTimeout(timer);
  }, [data]);

  if (phase === "loading") {
    return (
      <div className="glass-card" style={{ textAlign: "center", padding: "3rem 2rem" }}>
        <div className="animate-fade-in">
          <div className="spinner" style={{ margin: "0 auto 1.5rem", width: 48, height: 48 }} />
          <h2 style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>Calculating Results</h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
            Compiling all scores and matching opportunities...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {/* Likelihood Circle */}
      <div className="glass-card animate-fade-in" style={{ textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
          <h2 style={{ fontSize: "1.25rem", margin: 0 }}>Hiring Likelihood</h2>
          <span className="badge badge-info">{results.regional.region} Region</span>
        </div>

        <div className="score-circle" style={{ "--score": results.regional.percentile }}>
          <div className="score-circle-inner">
            <div className="score-value">{results.regional.percentile}%</div>
            <div className="score-label">Match Rate</div>
          </div>
        </div>
        <p style={{ color: "var(--text-secondary)", marginBottom: "1rem", fontSize: "0.9rem" }}>
          Based on your profile and interview, you have a higher hiring likelihood than <strong>{results.regional.percentile}%</strong> of candidates in the {results.regional.region} region.
        </p>

        <div style={{
          padding: "0.75rem 1rem",
          border: "1px solid var(--border-glass)",
          borderRadius: "var(--radius-sm)",
          fontSize: "0.85rem",
        }}>
          <strong>Ranked 1 out of 1</strong> based on your profile
          <span style={{ display: "block", fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>
            First candidate — AI scoring is simulating rankings against a database of {results.regional.totalBAs.toLocaleString()} regional BAs.
          </span>
        </div>
      </div>

      {/* Interview Analysis */}
      {data.interviewAnalysis && (
        <div className="glass-card animate-slide-up">
          <h3 style={{ marginBottom: "0.75rem", fontSize: "1rem" }}>Interview Analysis</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.5rem" }}>
            {Object.entries(data.interviewAnalysis).map(([key, val]) => (
              <div key={key} className="stat-card" style={{ padding: "0.85rem 0.5rem" }}>
                <div className="stat-value" style={{ fontSize: "1.25rem" }}>
                  {typeof val === "number" ? `${val}%` : val}
                </div>
                <div className="stat-label" style={{ textTransform: "capitalize", fontSize: "0.65rem" }}>
                  {key.replace(/([A-Z])/g, " $1")}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transcript */}
      {data.interviewTranscript && (
        <div className="glass-card animate-slide-up">
          <h3 style={{ marginBottom: "0.75rem", fontSize: "1rem" }}>Interview Transcript</h3>
          <div style={{
            padding: "0.85rem",
            background: "rgba(255,255,255,0.03)",
            borderRadius: "var(--radius-sm)",
            fontSize: "0.8rem",
            color: "var(--text-secondary)",
            maxHeight: 200, overflowY: "auto",
            whiteSpace: "pre-wrap",
            fontFamily: "'Inter', sans-serif",
            lineHeight: 1.5,
          }}>
            {data.interviewTranscript}
          </div>
        </div>
      )}

      {/* Suggested Jobs */}
      <div className="glass-card animate-slide-up">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
          <h3 style={{ fontSize: "1rem" }}>Suggested Opportunities</h3>
          <span className="badge badge-info">Mock Data</span>
        </div>
        <p style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginBottom: "0.75rem" }}>
          Sample listings for demonstration purposes.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {results.suggestedJobs.map((job) => (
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

      {/* CTA */}
      <div className="glass-card" style={{ textAlign: "center" }}>
        <button className="btn btn-primary btn-lg" onClick={() => router.push("/dashboard")} style={{ width: "100%" }}>
          Go to Dashboard →
        </button>
      </div>
    </div>
  );
}

// ============================================================
// Shared UI pieces
// ============================================================

function NavButtons({ onBack, onNext, nextLabel = "Continue" }) {
  return (
    <div style={{ display: "flex", gap: "0.75rem" }}>
      {onBack && (
        <button className="btn btn-secondary" onClick={onBack}>
          ← Back
        </button>
      )}
      <button className="btn btn-primary btn-lg" onClick={onNext} style={{ flex: 1 }}>
        {nextLabel}
      </button>
    </div>
  );
}

function SkipHint({ onSkip, label = "All fields are optional — skip anytime" }) {
  return (
    <div style={{ textAlign: "center", marginTop: "1rem" }}>
      <button className="btn btn-ghost btn-sm" onClick={onSkip} style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>
        {label}
      </button>
    </div>
  );
}
