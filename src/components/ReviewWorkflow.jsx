import { useState } from "react";
import "./ReviewWorkflow.css";

/* ─── OpenRouter config ─────────────────────────────────────── */
const OR_BASE    = import.meta.env.VITE_OR_BASE    || "https://openrouter.ai/api/v1";
const OR_API_KEY = import.meta.env.VITE_OR_API_KEY;
const OR_MODEL   = import.meta.env.VITE_OR_MODEL   || "openrouter/free";

/* ─── colour tokens — matches DiagnosisSchema exactly ──────── */
const ISSUE_COLOR = {
  // app-level issues
  UX:                 { bg: "rgba(168,255,120,0.12)", text: "#A8FF78",  border: "rgba(168,255,120,0.35)" },
  UI:                 { bg: "rgba(180,140,255,0.15)", text: "#B48CFF",  border: "rgba(180,140,255,0.35)" },
  Performance:        { bg: "rgba(43,134,197,0.15)",  text: "#5BC8FF",  border: "rgba(91,200,255,0.35)"  },
  Bug:                { bg: "rgba(255,60,172,0.15)",  text: "#FF3CAC",  border: "rgba(255,60,172,0.35)"  },
  Crash:              { bg: "rgba(220,30,30,0.15)",   text: "#FF5555",  border: "rgba(220,30,30,0.35)"   },
  Network:            { bg: "rgba(0,180,220,0.15)",   text: "#00B4DC",  border: "rgba(0,180,220,0.35)"   },
  // user-service issues
  Support:            { bg: "rgba(255,214,10,0.12)",  text: "#FFD60A",  border: "rgba(255,214,10,0.30)"  },
  Account:            { bg: "rgba(255,165,0,0.15)",   text: "#FFA500",  border: "rgba(255,165,0,0.35)"   },
  Payment:            { bg: "rgba(50,205,50,0.15)",   text: "#32CD32",  border: "rgba(50,205,50,0.35)"   },
  Security:           { bg: "rgba(255,69,0,0.15)",    text: "#FF4500",  border: "rgba(255,69,0,0.35)"    },
  // content categories
  "Movie Review":     { bg: "rgba(255,140,0,0.15)",   text: "#FF8C00",  border: "rgba(255,140,0,0.35)"   },
  "Twitter Feedback": { bg: "rgba(29,161,242,0.15)",  text: "#1DA1F2",  border: "rgba(29,161,242,0.35)"  },
  "Political Opinion":{ bg: "rgba(128,0,128,0.15)",   text: "#C77DFF",  border: "rgba(128,0,128,0.35)"   },
  "Feature Request":  { bg: "rgba(100,255,200,0.12)", text: "#64FFC8",  border: "rgba(100,255,200,0.3)"  },
  "Content Issue":    { bg: "rgba(200,200,200,0.10)", text: "#CCCCCC",  border: "rgba(200,200,200,0.3)"  },
  Other:              { bg: "rgba(255,255,255,0.07)", text: "#A8A6C8",  border: "rgba(255,255,255,0.18)" },
};

const TONE_COLOR = {
  angry:        { bg: "rgba(255,60,172,0.15)",  text: "#FF3CAC", border: "rgba(255,60,172,0.3)"  },
  frustrated:   { bg: "rgba(255,107,53,0.15)",  text: "#FF6B35", border: "rgba(255,107,53,0.3)"  },
  disappointed: { bg: "rgba(43,134,197,0.15)",  text: "#5BC8FF", border: "rgba(91,200,255,0.3)"  },
  calm:         { bg: "rgba(168,255,120,0.12)", text: "#A8FF78", border: "rgba(168,255,120,0.3)" },
  neutral:      { bg: "rgba(200,200,200,0.10)", text: "#999999", border: "rgba(200,200,200,0.3)" },
  happy:        { bg: "rgba(0,200,150,0.15)",   text: "#00C896", border: "rgba(0,200,150,0.3)"   },
};

const URGENCY_COLOR = {
  low:      { bg: "rgba(168,255,120,0.12)", text: "#A8FF78", border: "rgba(168,255,120,0.3)" },
  medium:   { bg: "rgba(255,214,10,0.12)",  text: "#FFD60A", border: "rgba(255,214,10,0.28)" },
  high:     { bg: "rgba(255,60,172,0.15)",  text: "#FF3CAC", border: "rgba(255,60,172,0.3)"  },
  critical: { bg: "rgba(255,0,0,0.15)",     text: "#FF4444", border: "rgba(255,0,0,0.3)"     },
};

const FALLBACK = { bg: "rgba(255,255,255,0.07)", text: "#A8A6C8", border: "rgba(255,255,255,0.18)" };

/* ─── DiagnosisSchema literal values (mirrors Pydantic model) ── */
const ISSUE_TYPES = [
  "UX", "UI", "Performance", "Bug", "Crash", "Network",
  "Support", "Account", "Payment", "Security",
  "Movie Review", "Twitter Feedback", "Political Opinion",
  "Feature Request", "Content Issue", "Other",
].join(" | ");

const TONES    = "angry | frustrated | disappointed | calm | neutral | happy";
const URGENCIES = "low | medium | high | critical";

const SAMPLES = [
  "The app is absolutely amazing! It's transformed how I manage my day. Super intuitive and the new update is chef's kiss. Will definitely recommend to all my friends!",
  "I've been trying to log in for over an hour now, and the app keeps freezing on the authentication screen. Even reinstalling didn't help. This kind of bug is unacceptable.",
  "The dashboard is really confusing to navigate. It took me 20 minutes to find the export button. The UX needs serious improvement.",
  "My payment failed three times but money was deducted every time. This is a serious issue and I need a refund immediately!",
  "The app crashed right when I was finishing a 2-hour project. I lost everything. This is completely unacceptable.",
];

/* ─── helpers ───────────────────────────────────────────────── */
function safeParse(text) {
  try {
    return JSON.parse(text.replace(/```json|```/g, "").trim());
  } catch {
    return null;
  }
}

function Badge({ c, children }) {
  const col = c || FALLBACK;
  return (
    <span className="badge" style={{ background: col.bg, color: col.text, border: `1px solid ${col.border}` }}>
      {children}
    </span>
  );
}

/* ─── step bar ──────────────────────────────────────────────── */
const STEP_META = [
  { key: "analyzing",  label: "Analyse sentiment", icon: "◈" },
  { key: "diagnosing", label: "Diagnose issue",     icon: "◉" },
  { key: "responding", label: "Generate reply",     icon: "◎" },
];
const ORDER = ["analyzing", "diagnosing", "responding", "done"];

function StepBar({ phase }) {
  return (
    <div className="stepbar">
      {STEP_META.map(({ key, label, icon }) => {
        const done   = ORDER.indexOf(phase) > ORDER.indexOf(key);
        const active = phase === key;
        return (
          <div key={key} className={`step ${active ? "step--active" : done ? "step--done" : "step--idle"}`}>
            <span className="step-icon">{done ? "✓" : active ? "●" : icon}</span>
            <span className="step-label">{label}</span>
            {active && <span className="step-pulse" />}
          </div>
        );
      })}
    </div>
  );
}

/* ─── main component ────────────────────────────────────────── */
export default function ReviewWorkflow() {
  const [review, setReview] = useState("");
  const [phase,  setPhase]  = useState("idle");
  const [result, setResult] = useState(null);
  const [error,  setError]  = useState(null);
  const [copied, setCopied] = useState(false);

  async function callModel(system, user, json = false) {
    const resp = await fetch(`${OR_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${OR_API_KEY}`,
        "HTTP-Referer": window.location.href,
        "X-Title": "Review Reply AI",
      },
      body: JSON.stringify({
        model: OR_MODEL,
        max_tokens: 1000,
        messages: [
          { role: "system", content: system },
          { role: "user",   content: user   },
        ],
      }),
    });

    const data = await resp.json();
    if (data.error) throw new Error(data.error.message);

    const text = data.choices?.[0]?.message?.content || "";
    if (json) {
      const parsed = safeParse(text);
      if (!parsed) throw new Error(`Model returned non-JSON: ${text.slice(0, 120)}`);
      return parsed;
    }
    return text;
  }

  async function run() {
    if (!review.trim()) return;
    setPhase("analyzing"); setResult(null); setError(null);

    try {
      /* step 1 — sentiment */
      const { sentiment } = await callModel(
        `You are a sentiment classifier. Respond ONLY with valid JSON: {"sentiment":"positive"} or {"sentiment":"negative"}. No markdown, no explanation.`,
        `Classify this review: "${review}"`,
        true
      );

      if (sentiment === "positive") {
        setPhase("responding");
        const response = await callModel(
          "You are a warm, enthusiastic customer success assistant.",
          `Write a warm thank-you reply for this review:\n\n"${review}"\n\nAlso kindly ask the user to leave feedback on our website.`
        );
        setResult({ sentiment: "positive", response });

      } else {
        /* step 2 — diagnosis (matches DiagnosisSchema) */
        setPhase("diagnosing");
        const diagnosis = await callModel(
          `You are a support analyst. Respond ONLY with valid JSON matching this exact schema (no markdown, no extra keys):
{
  "issue_type": "${ISSUE_TYPES}",
  "tone": "${TONES}",
  "urgency": "${URGENCIES}"
}
Pick exactly one value per field from the options listed above.`,
          `Diagnose this review: "${review}"`,
          true
        );

        /* step 3 — reply */
        setPhase("responding");
        const response = await callModel(
          "You are an empathetic support assistant. Write helpful, human, and concise messages.",
          `The user had a '${diagnosis.issue_type}' issue, sounded '${diagnosis.tone}', urgency is '${diagnosis.urgency}'.\nWrite an empathetic resolution message for:\n\n"${review}"`
        );

        setResult({ sentiment: "negative", diagnosis, response });
      }

      setPhase("done");
    } catch (e) {
      setError(`Error: ${e.message || "Check your network connection and try again."}`);
      setPhase("idle");
    }
  }

  function copyReply() {
    navigator.clipboard?.writeText(result?.response || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const running  = ["analyzing", "diagnosing", "responding"].includes(phase);
  const btnLabel = phase === "analyzing"  ? "Analysing sentiment…"
                 : phase === "diagnosing" ? "Diagnosing issue…"
                 : phase === "responding" ? "Generating reply…"
                 : "Generate Reply";

  return (
    <div className="rw-root">
      {/* header */}
      <header className="rw-header">
        <div className="rw-logo">
          <div className={`rw-orb ${running ? "rw-orb--live" : ""}`} />
          <div>
            <h1 className="rw-title">Review Reply<span className="rw-title-ai"> AI</span></h1>
            <p className="rw-subtitle">Sentiment · Diagnosis · Auto-response</p>
          </div>
        </div>
        <div className="rw-pills">
          <span className="pill pill--pink">OpenRouter</span>
          <span className="pill pill--cyan">3-stage pipeline</span>
        </div>
      </header>

      {/* step bar */}
      {running && <StepBar phase={phase} />}

      {/* textarea */}
      <div className="rw-field">
        <label className="rw-label">Customer Review</label>
        <div className="rw-ta-wrap">
          <textarea
            className="rw-ta"
            value={review}
            onChange={e => setReview(e.target.value)}
            placeholder="Paste a customer review here…"
            disabled={running}
            rows={5}
          />
          <div className="rw-ta-glow" />
        </div>
      </div>

      {/* sample buttons */}
      <div className="rw-samples">
        {SAMPLES.map((s, i) => (
          <button key={i} className="sample-btn" disabled={running} onClick={() => setReview(s)}>
            Sample {i + 1}
          </button>
        ))}
      </div>

      {/* run button */}
      <button
        className={`rw-run ${running ? "rw-run--busy" : ""}`}
        onClick={run}
        disabled={running || !review.trim()}
      >
        {running
          ? <><span className="spinner" />{btnLabel}</>
          : <><span className="run-icon">◆</span> {btnLabel}</>}
      </button>

      {/* error */}
      {error && <div className="rw-error">{error}</div>}

      {/* result */}
      {result && phase === "done" && (
        <div className="rw-result">
          {/* sentiment banner */}
          <div className={`sentiment-banner ${result.sentiment === "positive" ? "sentiment-banner--pos" : "sentiment-banner--neg"}`}>
            <span className="sentiment-icon">{result.sentiment === "positive" ? "★" : "!"}</span>
            <div>
              <div className="sentiment-title">
                {result.sentiment === "positive" ? "Positive review detected" : "Negative review detected"}
              </div>
              <div className="sentiment-route">
                {result.sentiment === "positive" ? "Routed → thank-you response" : "Routed → diagnosis + resolution"}
              </div>
            </div>
          </div>

          {/* diagnosis badges */}
          {result.diagnosis && (
            <div className="diag-box">
              <div className="diag-header">Issue Diagnosis</div>
              <div className="diag-badges">
                <Badge c={ISSUE_COLOR[result.diagnosis.issue_type]  || FALLBACK}>{result.diagnosis.issue_type}</Badge>
                <Badge c={TONE_COLOR[result.diagnosis.tone]         || FALLBACK}>{result.diagnosis.tone}</Badge>
                <Badge c={URGENCY_COLOR[result.diagnosis.urgency]   || FALLBACK}>{result.diagnosis.urgency} urgency</Badge>
              </div>
            </div>
          )}

          {/* generated reply */}
          <div className="reply-box">
            <div className="reply-header">Generated Reply</div>
            <div className="reply-text">{result.response}</div>
            <button className="copy-btn" onClick={copyReply}>
              {copied ? "✓ Copied!" : "Copy reply"}
            </button>
          </div>

          <button className="reset-btn" onClick={() => { setPhase("idle"); setResult(null); setReview(""); }}>
            ↩ Try another review
          </button>
        </div>
      )}
    </div>
  );
}
