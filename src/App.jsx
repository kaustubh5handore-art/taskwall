import { useState, useEffect, useRef, useCallback } from "react";

// ── Wallpaper themes per task mood ───────────────────────────────────────────
const MOODS = [
  { id: "focus",   emoji: "🎯", label: "Focus",   colors: ["#0a0a1a","#1a1060","#3b1fa8"], text: "#c4b5fd" },
  { id: "home",    emoji: "🏠", label: "Home",    colors: ["#0a1a0f","#0d3320","#145232"], text: "#6ee7b7" },
  { id: "fitness", emoji: "💪", label: "Fitness", colors: ["#1a0a00","#3d1500","#7c2d00"], text: "#fdba74" },
  { id: "social",  emoji: "👥", label: "Social",  colors: ["#0f0a1a","#2d1050","#5b21b6"], text: "#e9d5ff" },
  { id: "relax",   emoji: "☕", label: "Relax",   colors: ["#0a0f1a","#0c2340","#1d4ed8"], text: "#93c5fd" },
  { id: "create",  emoji: "✨", label: "Create",  colors: ["#1a0a12","#3d1020","#881337"], text: "#fda4af" },
  { id: "sleep",   emoji: "🌙", label: "Sleep",   colors: ["#030712","#0f172a","#1e1b4b"], text: "#818cf8" },
  { id: "meal",    emoji: "🍽",  label: "Meal",    colors: ["#1a1200","#3d2c00","#92400e"], text: "#fcd34d" },
];

function getMoodById(id) { return MOODS.find(m => m.id === id) || MOODS[0]; }

// ── Draw wallpaper on canvas ─────────────────────────────────────────────────
function drawWallpaper(canvas, task, isNow, currentTime) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const mood = getMoodById(task.mood);

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, W * 0.6, H);
  grad.addColorStop(0, mood.colors[0]);
  grad.addColorStop(0.5, mood.colors[1]);
  grad.addColorStop(1, mood.colors[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Noise dots for texture
  for (let i = 0; i < 600; i++) {
    ctx.beginPath();
    ctx.arc(Math.random() * W, Math.random() * H, Math.random() * 1.2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`;
    ctx.fill();
  }

  // Soft glow circle
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.42, 0, W * 0.5, H * 0.42, W * 0.7);
  glow.addColorStop(0, mood.text + "18");
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Top: current real clock
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.font = `300 ${W * 0.065}px 'Helvetica Neue', sans-serif`;
  ctx.fillText(currentTime, W / 2, H * 0.10);

  // Status pill
  const pillW = isNow ? 160 : 140;
  const pillX = W / 2 - pillW / 2;
  const pillY = H * 0.155;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, 34, 17);
  ctx.fillStyle = isNow ? mood.text + "33" : "rgba(255,255,255,0.1)";
  ctx.fill();
  ctx.strokeStyle = isNow ? mood.text + "88" : "rgba(255,255,255,0.15)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = isNow ? mood.text : "rgba(255,255,255,0.5)";
  ctx.font = `600 ${W * 0.038}px 'Helvetica Neue', sans-serif`;
  ctx.fillText(isNow ? "● FOCUS NOW" : `${task.startTime} – ${task.endTime}`, W / 2, pillY + 22);

  // Task emoji  
  ctx.font = `${W * 0.2}px serif`;
  ctx.textAlign = "center";
  ctx.fillText(task.emoji || mood.emoji, W / 2, H * 0.45);

  // Task title
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${W * 0.1}px 'Helvetica Neue', sans-serif`;
  ctx.letterSpacing = "-1px";
  const words = task.title.split(" ");
  let lines = [];
  let current = "";
  words.forEach(w => {
    const test = current ? current + " " + w : w;
    ctx.font = `700 ${W * 0.095}px 'Helvetica Neue', sans-serif`;
    if (ctx.measureText(test).width > W * 0.82) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  });
  lines.push(current);
  const lineH = W * 0.11;
  const startY = H * 0.57 - ((lines.length - 1) * lineH) / 2;
  lines.forEach((line, i) => {
    ctx.font = `700 ${W * 0.092}px 'Helvetica Neue', sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(line, W / 2, startY + i * lineH);
  });

  // Time range below title
  ctx.font = `400 ${W * 0.055}px 'Helvetica Neue', sans-serif`;
  ctx.fillStyle = mood.text;
  ctx.fillText(`${task.startTime} – ${task.endTime}`, W / 2, startY + lines.length * lineH + W * 0.04);

  // Note / sub-text
  if (task.note) {
    ctx.font = `300 ${W * 0.042}px 'Helvetica Neue', sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillText(task.note, W / 2, startY + lines.length * lineH + W * 0.115);
  }

  // Bottom bar
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.fillRect(0, H * 0.90, W, H * 0.10);
  ctx.font = `500 ${W * 0.038}px 'Helvetica Neue', sans-serif`;
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  ctx.fillText("TaskWall • Your focus, always visible", W / 2, H * 0.96);
}

// ── Phone Mockup Preview ─────────────────────────────────────────────────────
function PhoneMockup({ task, isNow, currentTime }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !task) return;
    drawWallpaper(canvas, task, isNow, currentTime);
  }, [task, isNow, currentTime]);

  if (!task) return (
    <div style={{ width: 180, height: 360, borderRadius: 32, background: "#1e293b", border: "3px solid #334155", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span style={{ color: "#475569", fontSize: 13 }}>No task</span>
    </div>
  );

  return (
    <div style={{ position: "relative", width: 180, height: 370 }}>
      {/* Phone shell */}
      <div style={{
        position: "absolute", inset: 0,
        borderRadius: 34, border: "3px solid #334155",
        background: "#0f172a",
        boxShadow: isNow ? "0 0 40px #a78bfa44, 0 8px 32px #00000088" : "0 8px 32px #00000066",
        overflow: "hidden",
        zIndex: 2,
        pointerEvents: "none",
      }}>
        {/* Notch */}
        <div style={{ position: "absolute", top: 10, left: "50%", transform: "translateX(-50%)", width: 60, height: 10, background: "#0f172a", borderRadius: 5, zIndex: 10 }} />
      </div>

      {/* Canvas inside */}
      <div style={{ position: "absolute", inset: 3, borderRadius: 32, overflow: "hidden", zIndex: 1 }}>
        <canvas ref={canvasRef} width={390} height={800} style={{ width: "100%", height: "100%" }} />
      </div>

      {isNow && (
        <div style={{
          position: "absolute", top: -10, right: -10, zIndex: 10,
          background: "#22c55e", borderRadius: "50%", width: 26, height: 26,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 12, boxShadow: "0 0 12px #22c55e",
          animation: "pulse 2s ease-in-out infinite",
        }}>✓</div>
      )}
    </div>
  );
}

// ── Download wallpaper ────────────────────────────────────────────────────────
function downloadWallpaper(task, currentTime) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 2340;
  drawWallpaper(canvas, task, true, currentTime);
  const link = document.createElement("a");
  link.download = `taskwall-${task.title.replace(/\s+/g, "-").toLowerCase()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

// ── Time helpers ──────────────────────────────────────────────────────────────
function toMins(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}
function nowMins() {
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes();
}
function clockStr() {
  const n = new Date();
  return n.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function isTaskNow(task) {
  const now = nowMins();
  return now >= toMins(task.startTime) && now < toMins(task.endTime);
}

// ── AI Wallpaper generation via Anthropic ─────────────────────────────────────
async function generateAIQuote(task) {
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 80,
        messages: [{
          role: "user",
          content: `Give ONE ultra-short motivational phrase (5-8 words max) for someone doing: "${task.title}" at ${task.startTime}. No quotes, no punctuation at end, just the phrase. Make it punchy and direct.`
        }]
      })
    });
    const data = await res.json();
    return data.content?.[0]?.text?.trim() || "";
  } catch { return ""; }
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function TaskWall() {
  const [tasks, setTasks] = useState([
    { id: 1, title: "Morning Walk", startTime: "07:00", endTime: "08:00", mood: "fitness", emoji: "🚶", note: "Fresh air & clear mind" },
    { id: 2, title: "Deep Study", startTime: "10:00", endTime: "12:00", mood: "focus", emoji: "📚", note: "No phone, no breaks" },
    { id: 3, title: "Lunch & Home", startTime: "12:00", endTime: "13:00", mood: "home", emoji: "🏠", note: "Rest and recharge" },
    { id: 4, title: "Side Project", startTime: "15:00", endTime: "17:00", mood: "create", emoji: "💻", note: "Build something great" },
  ]);
  const [previewTask, setPreviewTask] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ title: "", startTime: "09:00", endTime: "10:00", mood: "focus", emoji: "", note: "" });
  const [clock, setClock] = useState(clockStr());
  const [generating, setGenerating] = useState(null);
  const [tab, setTab] = useState("today"); // today | all

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setClock(clockStr()), 10000);
    return () => clearInterval(t);
  }, []);

  // Auto-preview active task
  useEffect(() => {
    const active = tasks.find(isTaskNow);
    if (active) setPreviewTask(active);
    else if (!previewTask && tasks.length) setPreviewTask(tasks[0]);
  }, [tasks, clock]);

  const addTask = async () => {
    if (!form.title.trim()) return;
    const mood = getMoodById(form.mood);
    const newTask = {
      ...form,
      id: Date.now(),
      emoji: form.emoji || mood.emoji,
      note: form.note,
    };
    setTasks(t => [...t, newTask].sort((a, b) => toMins(a.startTime) - toMins(b.startTime)));
    setPreviewTask(newTask);
    setAddOpen(false);
    setForm({ title: "", startTime: "09:00", endTime: "10:00", mood: "focus", emoji: "", note: "" });

    // AI quote generation
    setGenerating(newTask.id);
    const quote = await generateAIQuote(newTask);
    if (quote) {
      setTasks(ts => ts.map(t => t.id === newTask.id ? { ...t, note: quote } : t));
      setPreviewTask(prev => prev?.id === newTask.id ? { ...prev, note: quote } : prev);
    }
    setGenerating(null);
  };

  const activeTask = tasks.find(isTaskNow);
  const sortedTasks = [...tasks].sort((a, b) => toMins(a.startTime) - toMins(b.startTime));

  return (
    <div style={{ minHeight: "100vh", background: "#060811", color: "#e2e8f0", fontFamily: "'SF Pro Display', -apple-system, 'Segoe UI', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Figtree:wght@300;400;500;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 3px; } ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 3px; }
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.7;transform:scale(0.95)} }
        @keyframes slideUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        @keyframes shimmer { from{background-position:200% 0} to{background-position:-200% 0} }
        .slide-up { animation: slideUp 0.35s cubic-bezier(.4,0,.2,1) forwards; }
        input, select, textarea { font-family: 'Figtree', sans-serif; }
      `}</style>

      <div style={{ maxWidth: 500, margin: "0 auto", padding: "0 0 60px" }}>

        {/* ─── Header ─── */}
        <div style={{ padding: "28px 20px 0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontFamily: "'Figtree', sans-serif", fontWeight: 800, fontSize: 28, letterSpacing: "-0.8px", color: "#f8fafc" }}>
              Task<span style={{ color: "#818cf8" }}>Wall</span>
            </div>
            <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>Your goals, always in sight</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#f1f5f9", fontVariantNumeric: "tabular-nums" }}>{clock}</div>
            {activeTask
              ? <div style={{ fontSize: 11, color: "#4ade80", fontWeight: 600, marginTop: 1 }}>● Focus time active</div>
              : <div style={{ fontSize: 11, color: "#475569", marginTop: 1 }}>No task right now</div>}
          </div>
        </div>

        {/* ─── Live Wallpaper Preview ─── */}
        <div style={{ padding: "28px 20px 0", display: "flex", gap: 20, alignItems: "flex-start" }}>
          <PhoneMockup task={previewTask} isNow={previewTask && isTaskNow(previewTask)} currentTime={clock} />

          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ fontSize: 11, color: "#475569", fontWeight: 600, letterSpacing: "0.08em" }}>PREVIEW</div>
            {previewTask ? (
              <>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#f1f5f9", lineHeight: 1.2 }}>{previewTask.title}</div>
                <div style={{ fontSize: 13, color: "#64748b" }}>{previewTask.startTime} – {previewTask.endTime}</div>
                {generating === previewTask.id ? (
                  <div style={{ fontSize: 12, color: "#818cf8", background: "#818cf822", padding: "6px 10px", borderRadius: 8 }}>
                    ✦ Writing your quote...
                  </div>
                ) : previewTask.note ? (
                  <div style={{ fontSize: 12, color: "#94a3b8", fontStyle: "italic", lineHeight: 1.5 }}>"{previewTask.note}"</div>
                ) : null}

                <button
                  onClick={() => downloadWallpaper(previewTask, clock)}
                  style={{
                    marginTop: 6, padding: "10px 0", background: "#818cf8",
                    border: "none", borderRadius: 12, color: "#fff",
                    fontWeight: 700, fontSize: 13, cursor: "pointer",
                    boxShadow: "0 2px 16px #818cf855",
                    fontFamily: "'Figtree', sans-serif",
                  }}
                >
                  ↓ Download Wallpaper
                </button>

                <div style={{ fontSize: 10, color: "#334155", textAlign: "center", lineHeight: 1.4 }}>
                  Set as phone lockscreen<br/>to activate passive reminders
                </div>
              </>
            ) : (
              <div style={{ color: "#475569", fontSize: 13 }}>Add a task to preview your wallpaper</div>
            )}
          </div>
        </div>

        {/* ─── How it works banner ─── */}
        <div style={{ margin: "24px 20px 0", background: "#0f172a", border: "1px solid #1e293b", borderRadius: 16, padding: "14px 16px", display: "flex", gap: 12, alignItems: "center" }}>
          <div style={{ fontSize: 28 }}>💡</div>
          <div style={{ fontSize: 12, color: "#64748b", lineHeight: 1.6 }}>
            Every task becomes a <span style={{ color: "#a5b4fc", fontWeight: 600 }}>phone wallpaper</span>. When you pick up your phone, you instantly see what you should be doing — no notification needed.
          </div>
        </div>

        {/* ─── Timeline tabs + Add ─── */}
        <div style={{ padding: "24px 20px 0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", background: "#0f172a", borderRadius: 10, padding: 3, gap: 2 }}>
            {[["today","Today"], ["all","All Tasks"]].map(([id, label]) => (
              <button key={id} onClick={() => setTab(id)} style={{
                padding: "7px 16px", borderRadius: 8, border: "none", cursor: "pointer",
                background: tab === id ? "#818cf8" : "transparent",
                color: tab === id ? "#fff" : "#475569",
                fontSize: 12, fontWeight: 600,
                fontFamily: "'Figtree', sans-serif",
                transition: "all 0.2s",
              }}>{label}</button>
            ))}
          </div>
          <button onClick={() => setAddOpen(v => !v)} style={{
            padding: "9px 18px", background: addOpen ? "#ef4444" : "#818cf8",
            border: "none", borderRadius: 10, color: "#fff",
            fontWeight: 700, fontSize: 13, cursor: "pointer",
            fontFamily: "'Figtree', sans-serif",
            boxShadow: addOpen ? "0 2px 12px #ef444455" : "0 2px 12px #818cf855",
            transition: "all 0.2s",
          }}>{addOpen ? "✕ Cancel" : "+ Add Task"}</button>
        </div>

        {/* ─── Add Task Form ─── */}
        {addOpen && (
          <div className="slide-up" style={{ margin: "16px 20px 0", background: "#0d1117", border: "1px solid #818cf833", borderRadius: 20, padding: 20 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#e2e8f0", marginBottom: 16 }}>New Task Wallpaper</div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 11, color: "#475569", fontWeight: 600, letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>TASK NAME</label>
              <input
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Deep Study, Go Gym, Rest..."
                style={{
                  width: "100%", padding: "11px 14px", background: "#0f172a",
                  border: "1px solid #1e293b", color: "#f1f5f9", borderRadius: 10,
                  fontSize: 14, fontWeight: 500,
                }}
              />
            </div>

            <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
              {["startTime","endTime"].map(k => (
                <div key={k} style={{ flex: 1 }}>
                  <label style={{ fontSize: 11, color: "#475569", fontWeight: 600, letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>{k === "startTime" ? "FROM" : "TO"}</label>
                  <input
                    type="time"
                    value={form[k]}
                    onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}
                    style={{
                      width: "100%", padding: "11px 12px", background: "#0f172a",
                      border: "1px solid #1e293b", color: "#f1f5f9", borderRadius: 10,
                      fontSize: 14, colorScheme: "dark",
                    }}
                  />
                </div>
              ))}
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 11, color: "#475569", fontWeight: 600, letterSpacing: "0.06em", display: "block", marginBottom: 8 }}>MOOD / THEME</label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
                {MOODS.map(m => (
                  <button key={m.id} onClick={() => setForm(f => ({ ...f, mood: m.id }))} style={{
                    padding: "8px 4px", borderRadius: 10, border: "none", cursor: "pointer",
                    background: form.mood === m.id ? "#818cf822" : "#0f172a",
                    border: form.mood === m.id ? "1.5px solid #818cf8" : "1.5px solid transparent",
                    color: form.mood === m.id ? "#a5b4fc" : "#64748b",
                    fontSize: 11, fontWeight: 600, transition: "all 0.15s",
                    fontFamily: "'Figtree', sans-serif",
                  }}>
                    <div style={{ fontSize: 18 }}>{m.emoji}</div>
                    <div style={{ marginTop: 2 }}>{m.label}</div>
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
              <div style={{ width: 80 }}>
                <label style={{ fontSize: 11, color: "#475569", fontWeight: 600, letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>EMOJI</label>
                <input
                  value={form.emoji}
                  onChange={e => setForm(f => ({ ...f, emoji: e.target.value }))}
                  placeholder="🎯"
                  style={{
                    width: "100%", padding: "11px 10px", background: "#0f172a",
                    border: "1px solid #1e293b", color: "#f1f5f9", borderRadius: 10,
                    fontSize: 20, textAlign: "center",
                  }}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 11, color: "#475569", fontWeight: 600, letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>NOTE (AI will suggest if empty)</label>
                <input
                  value={form.note}
                  onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
                  placeholder="Optional reminder text..."
                  style={{
                    width: "100%", padding: "11px 14px", background: "#0f172a",
                    border: "1px solid #1e293b", color: "#f1f5f9", borderRadius: 10, fontSize: 13,
                  }}
                />
              </div>
            </div>

            <button onClick={addTask} style={{
              width: "100%", padding: "14px", background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
              border: "none", borderRadius: 12, color: "#fff",
              fontWeight: 800, fontSize: 15, cursor: "pointer",
              fontFamily: "'Figtree', sans-serif",
              boxShadow: "0 4px 20px #6366f155",
              letterSpacing: "-0.2px",
            }}>
              ✦ Create Wallpaper
            </button>
          </div>
        )}

        {/* ─── Task Timeline ─── */}
        <div style={{ padding: "16px 20px 0" }}>
          {sortedTasks.length === 0 && (
            <div style={{ textAlign: "center", padding: "40px 0", color: "#334155" }}>
              <div style={{ fontSize: 40, marginBottom: 10 }}>🖼</div>
              <div style={{ fontSize: 14 }}>Add your first task to generate a wallpaper</div>
            </div>
          )}

          <div style={{ position: "relative" }}>
            {/* Timeline line */}
            {sortedTasks.length > 1 && (
              <div style={{ position: "absolute", left: 25, top: 30, bottom: 30, width: 2, background: "#1e293b", zIndex: 0 }} />
            )}

            {sortedTasks.map((task, idx) => {
              const now = isTaskNow(task);
              const past = toMins(task.endTime) < nowMins();
              const mood = getMoodById(task.mood);

              return (
                <div
                  key={task.id}
                  onClick={() => setPreviewTask(task)}
                  style={{
                    display: "flex", gap: 14, marginBottom: 10,
                    position: "relative", zIndex: 1, cursor: "pointer",
                  }}
                >
                  {/* Time dot */}
                  <div style={{ flexShrink: 0, width: 50, display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 14 }}>
                    <div style={{
                      width: 18, height: 18, borderRadius: "50%",
                      background: now ? mood.text : past ? "#1e293b" : "#334155",
                      border: now ? `3px solid ${mood.text}` : "3px solid #1e293b",
                      boxShadow: now ? `0 0 12px ${mood.text}` : "none",
                      transition: "all 0.3s",
                    }} />
                    <div style={{ fontSize: 10, color: "#334155", marginTop: 4, fontVariantNumeric: "tabular-nums" }}>{task.startTime}</div>
                  </div>

                  {/* Card */}
                  <div style={{
                    flex: 1,
                    background: previewTask?.id === task.id
                      ? "#ffffff0d"
                      : now ? "#ffffff0a" : "#0a0e1a",
                    border: previewTask?.id === task.id
                      ? `1.5px solid ${mood.text}55`
                      : now ? `1.5px solid ${mood.text}33` : "1.5px solid #111827",
                    borderRadius: 16, padding: "14px 16px",
                    opacity: past ? 0.45 : 1,
                    transition: "all 0.2s",
                    boxShadow: now ? `0 0 20px ${mood.text}15` : "none",
                  }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontSize: 22 }}>{task.emoji || mood.emoji}</span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 15, color: past ? "#475569" : "#f1f5f9" }}>{task.title}</div>
                          <div style={{ fontSize: 12, color: "#475569", marginTop: 1 }}>{task.startTime} – {task.endTime}</div>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        {now && <span style={{ fontSize: 10, background: mood.text + "22", color: mood.text, padding: "3px 8px", borderRadius: 6, fontWeight: 700 }}>NOW</span>}
                        <button
                          onClick={e => { e.stopPropagation(); downloadWallpaper(task, clock); }}
                          style={{ background: "#1e293b", border: "none", color: "#64748b", borderRadius: 8, padding: "6px 10px", cursor: "pointer", fontSize: 13 }}
                          title="Download wallpaper"
                        >↓</button>
                        <button
                          onClick={e => { e.stopPropagation(); setTasks(ts => ts.filter(t => t.id !== task.id)); }}
                          style={{ background: "#1e293b", border: "none", color: "#475569", borderRadius: 8, padding: "6px 10px", cursor: "pointer", fontSize: 13 }}
                        >×</button>
                      </div>
                    </div>
                    {generating === task.id ? (
                      <div style={{ marginTop: 8, fontSize: 11, color: "#818cf8" }}>✦ Generating motivational quote...</div>
                    ) : task.note ? (
                      <div style={{ marginTop: 8, fontSize: 12, color: "#475569", fontStyle: "italic" }}>{task.note}</div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ─── Download All ─── */}
        {tasks.length > 0 && (
          <div style={{ margin: "20px 20px 0", background: "#0f172a", border: "1px solid #1e293b", borderRadius: 16, padding: "16px 18px" }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 4 }}>Set up your wallpapers</div>
            <div style={{ fontSize: 12, color: "#475569", marginBottom: 12, lineHeight: 1.6 }}>
              Download each wallpaper and set as your <b style={{ color: "#94a3b8" }}>lock screen</b>. Change it when your task starts. Every phone glance = instant focus reminder.
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => tasks.forEach((t, i) => setTimeout(() => downloadWallpaper(t, clock), i * 400))}
                style={{
                  flex: 1, padding: "11px", background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                  border: "none", borderRadius: 10, color: "#fff", fontWeight: 700, fontSize: 13,
                  cursor: "pointer", fontFamily: "'Figtree', sans-serif",
                  boxShadow: "0 2px 12px #6366f155",
                }}
              >↓ Download All ({tasks.length})</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
