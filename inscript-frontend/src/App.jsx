import { useState, useEffect, useRef, useCallback } from "react";

const T = {
  bg: "#080b12",
  surface: "#0f1320",
  surface2: "#161c2d",
  surface3: "#1d2438",
  border: "rgba(255,255,255,0.06)",
  border2: "rgba(255,255,255,0.11)",
  text: "#dde3f0",
  muted: "#5a6480",
  muted2: "#8892aa",
  accent: "#3d8bff",
  accent2: "#6c4fff",
  success: "#18c97e",
  warn: "#f0a030",
  danger: "#e84040",
  fontHead: "'Syne', sans-serif",
  fontBody: "'Instrument Sans', sans-serif",
  fontMono: "'DM Mono', monospace",
};

const GlobalStyle = () => {
  useEffect(() => {
    const id = "docvault-global";
    if (document.getElementById(id)) return;
    const s = document.createElement("style");
    s.id = id;
    s.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Syne:wght@400;500;600;700;800&family=Instrument+Sans:wght@400;500;600&display=swap');
      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
      ::-webkit-scrollbar { width: 5px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 99px; }
      select, input, button { font-family: inherit; }
      @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:none} }
      @keyframes slideUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:none} }
      @keyframes blink { 0%,100%{opacity:1} 50%{opacity:.25} }
      @keyframes toastIn { from{transform:translateX(24px);opacity:0} to{transform:none;opacity:1} }
      @keyframes progressPulse { 0%,100%{opacity:.7} 50%{opacity:1} }
      @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
    `;
    document.head.appendChild(s);
  }, []);
  return null;
};

// ── helpers ──────────────────────────────────────────────────────────────────
const statusMeta = (s) => ({
  done:       { color: "#18c97e", label: "Done" },
  verify:     { color: "#f0a030", label: "Needs Review" },
  processing: { color: "#3d8bff", label: "Processing" },
  queued:     { color: "#5a6480", label: "Queued" },
  failed:     { color: "#e84040", label: "Failed" },
}[s] || { color: T.muted, label: s });

const confColor = (c) => c >= 90 ? T.success : c >= 70 ? T.warn : T.danger;
const typeColor  = (t) => ({ text: T.accent, number: T.success, date: T.warn, name: T.accent2 }[t] || T.accent);

const EXT_ICON = { PDF: "📄", JPG: "🖼", PNG: "🖼", TIFF: "🖼", WEBP: "🖼" };

// ── micro components ──────────────────────────────────────────────────────────
function Pill({ color, children }) {
  return (
    <span style={{ fontFamily: T.fontMono, fontSize: 10, padding: "2px 9px", borderRadius: 99,
      background: color + "18", border: `1px solid ${color}35`, color, letterSpacing: .4,
      textTransform: "uppercase", whiteSpace: "nowrap", fontWeight: 500 }}>
      {children}
    </span>
  );
}

function Tag({ children }) {
  return (
    <span style={{ fontFamily: T.fontMono, fontSize: 10, padding: "2px 7px", borderRadius: 99,
      background: T.surface3, border: `1px solid ${T.border2}`, color: T.muted2,
      textTransform: "uppercase", letterSpacing: .4 }}>
      {children}
    </span>
  );
}

function Btn({ children, onClick, variant = "default", small, disabled, style: sx = {} }) {
  const base = { display:"inline-flex", alignItems:"center", gap:6, border:"none", cursor: disabled ? "not-allowed" : "pointer",
    fontFamily: T.fontBody, fontWeight:500, borderRadius:8, transition:"all .15s",
    padding: small ? "6px 12px" : "9px 18px", fontSize: small ? 12 : 13, opacity: disabled ? .45 : 1 };
  const variants = {
    default: { background: T.surface3, border:`1px solid ${T.border2}`, color: T.text },
    primary: { background: T.accent,   border:`1px solid ${T.accent}`,   color: "#fff" },
    success: { background: T.success+"1a", border:`1px solid ${T.success}40`, color: T.success },
    danger:  { background: T.danger+"12",  border:`1px solid ${T.danger}35`,  color: T.danger },
    ghost:   { background: "none", border:`1px solid ${T.border}`, color: T.muted2 },
  };
  return (
    <button onClick={disabled ? undefined : onClick}
      style={{ ...base, ...variants[variant], ...sx }}
      onMouseEnter={e => !disabled && (e.currentTarget.style.opacity = ".78")}
      onMouseLeave={e => !disabled && (e.currentTarget.style.opacity = "1")}>
      {children}
    </button>
  );
}

function ConfBar({ conf }) {
  const pct = Math.round(conf * 100);
  return (
    <div style={{ display:"flex", alignItems:"center", gap:8, marginTop:4 }}>
      <div style={{ flex:1, height:3, background: T.border2, borderRadius:99, overflow:"hidden" }}>
        <div style={{ width:`${pct}%`, height:"100%", background: confColor(pct), borderRadius:99 }} />
      </div>
      <span style={{ fontFamily: T.fontMono, fontSize:10, color: T.muted2 }}>{pct}%</span>
    </div>
  );
}

function Toggle({ on, onChange }) {
  return (
    <div onClick={() => onChange(!on)} style={{ width:38, height:21, borderRadius:99,
      background: on ? T.accent : T.surface3, border:`1px solid ${on ? T.accent : T.border2}`,
      position:"relative", cursor:"pointer", transition:"all .2s", flexShrink:0 }}>
      <div style={{ width:17, height:17, borderRadius:"50%", background:"#fff",
        position:"absolute", top:1, left: on ? 18 : 2, transition:"left .2s" }} />
    </div>
  );
}

function WsDot() {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:5, fontFamily: T.fontMono, fontSize:10,
      color: T.success, background: T.success+"12", border:`1px solid ${T.success}22`,
      padding:"3px 10px", borderRadius:99 }}>
      <div style={{ width:6, height:6, borderRadius:"50%", background: T.success, animation:"blink 2s infinite" }} />
      WS Live
    </div>
  );
}

function Toast({ toasts, remove }) {
  return (
    <div style={{ position:"fixed", bottom:24, right:24, display:"flex", flexDirection:"column",
      gap:8, zIndex:9999, pointerEvents:"none" }}>
      {toasts.map(t => (
        <div key={t.id} style={{ background: T.surface3, border:`1px solid ${T.border2}`, borderRadius:10,
          padding:"10px 14px", display:"flex", alignItems:"center", gap:10, minWidth:280,
          pointerEvents:"all", animation:"toastIn .25s ease", fontSize:13, color: T.text }}>
          <span style={{ fontSize:15 }}>{t.icon}</span>
          <span style={{ flex:1 }}>{t.msg}</span>
          <span onClick={() => remove(t.id)} style={{ cursor:"pointer", color: T.muted }}>✕</span>
        </div>
      ))}
    </div>
  );
}

// ── Sidebar ───────────────────────────────────────────────────────────────────
const NAV = [
  { id:"dashboard", label:"Dashboard",        icon:"⊞" },
  { id:"upload",    label:"Upload",           icon:"↑"  },
  { id:"documents", label:"My Documents",     icon:"📁", badge: null },
  { id:"verify",    label:"Review & Verify",  icon:"✓",  badge: 3   },
  { id:"search",    label:"Search",           icon:"◎"  },
  { id:"settings",  label:"Settings",         icon:"⚙"  },
];

function Sidebar({ page, setPage, docCount }) {
  const nav = NAV.map(n => n.id === "documents" ? { ...n, badge: docCount || null } : n);
  return (
    <aside style={{ width:228, flexShrink:0, background: T.surface,
      borderRight:`1px solid ${T.border}`, display:"flex", flexDirection:"column" }}>
      {/* Logo */}
      <div style={{ padding:"18px 16px 14px", borderBottom:`1px solid ${T.border}`,
        display:"flex", alignItems:"center", gap:10 }}>
        <div style={{ width:32, height:32, borderRadius:8,
          background:`linear-gradient(135deg,${T.accent},${T.accent2})`,
          display:"flex", alignItems:"center", justifyContent:"center", fontSize:17, flexShrink:0 }}>⬡</div>
        <div>
          <div style={{ fontFamily: T.fontHead, fontSize:16, fontWeight:700, letterSpacing:-.3, color: T.text }}>Inscript AI</div>
          <div style={{ fontFamily: T.fontMono, fontSize:9, color: T.muted, textTransform:"uppercase", letterSpacing:1 }}>AI · Local · Private</div>
        </div>
      </div>

      <nav style={{ flex:1, padding:"12px 8px", overflowY:"auto" }}>
        {nav.map(item => {
          const active = page === item.id;
          return (
            <div key={item.id} onClick={() => setPage(item.id)}
              style={{ display:"flex", alignItems:"center", gap:9, padding:"9px 10px", borderRadius:8,
                cursor:"pointer", fontSize:13.5, color: active ? T.accent : T.muted2,
                background: active ? T.accent+"14" : "none",
                border:`1px solid ${active ? T.accent+"28" : "transparent"}`,
                marginBottom:3, transition:"all .13s", userSelect:"none" }}
              onMouseEnter={e => !active && (e.currentTarget.style.background = T.surface2)}
              onMouseLeave={e => !active && (e.currentTarget.style.background = "none")}>
              <span style={{ width:18, textAlign:"center", fontSize:15 }}>{item.icon}</span>
              <span style={{ flex:1, fontFamily: T.fontBody }}>{item.label}</span>
              {item.badge > 0 && (
                <span style={{ fontFamily: T.fontMono, fontSize:10,
                  background: active ? T.accent+"25" : T.surface3,
                  border:`1px solid ${active ? T.accent+"40" : T.border2}`,
                  color: active ? T.accent : T.muted,
                  padding:"1px 6px", borderRadius:99 }}>{item.badge}</span>
              )}
            </div>
          );
        })}
      </nav>

      <div style={{ padding:"10px 8px", borderTop:`1px solid ${T.border}` }}>
        <WsDot />
        <div style={{ display:"flex", alignItems:"center", gap:9, padding:"8px 10px",
          borderRadius:8, cursor:"pointer", marginTop:6 }}
          onMouseEnter={e => e.currentTarget.style.background = T.surface2}
          onMouseLeave={e => e.currentTarget.style.background = "none"}>
          <div style={{ width:28, height:28, borderRadius:"50%",
            background:`linear-gradient(135deg,${T.accent},${T.accent2})`,
            display:"flex", alignItems:"center", justifyContent:"center",
            fontSize:11, fontWeight:600, flexShrink:0, color:"#fff" }}>DV</div>
          <div>
            <div style={{ fontSize:13, fontWeight:500, color: T.text }}>Dev User</div>
            <div style={{ fontSize:11, color: T.muted }}>Administrator</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

// ── Topbar ────────────────────────────────────────────────────────────────────
const PAGE_TITLES = {
  dashboard: "Dashboard", upload: "Upload Documents",
  documents: "My Documents", verify: "Review & Verify",
  search: "Search", settings: "Settings",
};

function Topbar({ page, setPage, onSearch, toast }) {
  const [q, setQ] = useState("");
  return (
    <div style={{ height:54, flexShrink:0, background: T.surface, borderBottom:`1px solid ${T.border}`,
      display:"flex", alignItems:"center", padding:"0 24px", gap:14 }}>
      <div style={{ fontFamily: T.fontHead, fontSize:15, fontWeight:600, flex:1, color: T.text }}>
        {PAGE_TITLES[page]}
      </div>
      <div style={{ display:"flex", alignItems:"center", gap:7, background: T.bg,
        border:`1px solid ${T.border2}`, borderRadius:8, padding:"6px 12px", width:240, cursor:"text" }}
        onClick={() => setPage("search")}>
        <span style={{ color: T.muted, fontSize:14 }}>◎</span>
        <input value={q} onChange={e => setQ(e.target.value)}
          onKeyDown={e => { if (e.key==="Enter") { onSearch(q); setPage("search"); }}}
          placeholder="Search documents…"
          style={{ background:"none", border:"none", outline:"none",
            color: T.text, fontSize:13, width:"100%", fontFamily: T.fontBody }} />
      </div>
      <Btn variant="primary" onClick={() => setPage("upload")}>↑ Upload</Btn>
      <button onClick={() => toast("No new notifications","🔔")}
        style={{ width:34, height:34, borderRadius:8, background:"none", border:`1px solid ${T.border}`,
          color: T.muted, cursor:"pointer", fontSize:16 }}>🔔</button>
    </div>
  );
}

// ── DocCard ───────────────────────────────────────────────────────────────────
function DocCard({ doc, onClick, onDelete }) {
  const [hov, setHov] = useState(false);
  const { color, label } = statusMeta(doc.status);
  return (
    <div onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ background: hov ? T.surface2 : T.surface, border:`1px solid ${hov ? T.border2 : T.border}`,
        borderRadius:12, padding:16, cursor:"pointer", transition:"all .18s",
        transform: hov ? "translateY(-2px)" : "none", display:"flex",
        flexDirection:"column", gap:10, position:"relative" }}>
      {/* delete btn */}
      {hov && (
        <button onClick={e => { e.stopPropagation(); onDelete(doc.id); }}
          style={{ position:"absolute", top:10, right:10, width:24, height:24, borderRadius:6,
            background: T.danger+"18", border:`1px solid ${T.danger}35`, color: T.danger,
            cursor:"pointer", fontSize:12, display:"flex", alignItems:"center", justifyContent:"center" }}>✕</button>
      )}
      <div onClick={onClick} style={{ display:"contents" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
          <div style={{ width:40, height:40, borderRadius:9, background: T.surface3,
            display:"flex", alignItems:"center", justifyContent:"center", fontSize:20 }}>
            {EXT_ICON[doc.ext] || "📄"}
          </div>
          <Pill color={color}>{label}</Pill>
        </div>
        <div style={{ fontSize:13, fontWeight:500, color: T.text, lineHeight:1.4, paddingRight:20 }}>
          {doc.name}
        </div>
        <div style={{ display:"flex", gap:12, fontFamily: T.fontMono, fontSize:11, color: T.muted }}>
          <span>{doc.size}</span>
          <span>{doc.ago}</span>
          {doc.conf && (
            <span style={{ color: confColor(doc.conf) }}>◉ {doc.conf}%</span>
          )}
        </div>
        <div style={{ display:"flex", gap:5, flexWrap:"wrap" }}>
          {doc.tags.map(t => <Tag key={t}>{t}</Tag>)}
        </div>
      </div>
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
function Dashboard({ docs, setPage, toast }) {
  const done       = docs.filter(d => d.status === "done").length;
  const needReview = docs.filter(d => d.status === "verify").length;
  const avgConf    = docs.filter(d => d.conf).reduce((a,d,_,arr) => a + d.conf/arr.length, 0);

  const stats = [
    { label:"Total Uploaded",  value: docs.length,       sub:"in this session",        accent: T.accent,  icon:"📁" },
    { label:"Processed",       value: done,               sub:`${docs.length ? Math.round(done/docs.length*100) : 0}% success rate`, accent: T.success, icon:"✓" },
    { label:"Needs Review",    value: needReview,         sub: needReview ? "⚠ action needed" : "All clear", accent: T.warn, icon:"◉" },
    { label:"Avg OCR Conf.",   value: docs.filter(d=>d.conf).length ? Math.round(avgConf)+"%": "—",
      sub:"PaddleOCR", accent: T.accent2, icon:"◎" },
  ];

  return (
    <div style={{ animation:"fadeIn .3s ease" }}>
      {/* Stats */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:13, marginBottom:26 }}>
        {stats.map((s,i) => (
          <div key={i} style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:12,
            padding:"18px 20px", position:"relative", overflow:"hidden",
            borderTop:`2px solid ${s.accent}` }}>
            <div style={{ fontFamily: T.fontMono, fontSize:10, textTransform:"uppercase",
              letterSpacing:1, color: T.muted, marginBottom:8 }}>{s.label}</div>
            <div style={{ fontFamily: T.fontHead, fontSize:28, fontWeight:700, color: T.text,
              letterSpacing:-1, marginBottom:5 }}>{s.value}</div>
            <div style={{ fontSize:12, color: T.muted2 }}>{s.sub}</div>
            <div style={{ position:"absolute", right:16, top:16, fontSize:24, opacity:.1 }}>{s.icon}</div>
          </div>
        ))}
      </div>

      {/* Recent uploads */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:13 }}>
        <div style={{ fontFamily: T.fontHead, fontSize:14, fontWeight:600, color: T.text }}>Recent Uploads</div>
        <button onClick={() => setPage("documents")}
          style={{ fontSize:12, color: T.accent, background:"none", border:"none", cursor:"pointer", fontFamily: T.fontBody }}>
          View all →
        </button>
      </div>

      {docs.length === 0 ? (
        <div style={{ background: T.surface, border:`2px dashed ${T.border2}`, borderRadius:14,
          padding:"52px 24px", textAlign:"center", color: T.muted }}>
          <div style={{ fontSize:40, marginBottom:13, opacity:.25 }}>📁</div>
          <div style={{ fontFamily: T.fontHead, fontSize:15, fontWeight:600, color: T.muted2, marginBottom:8 }}>No documents yet</div>
          <div style={{ fontSize:13, marginBottom:20 }}>Upload your first document to get started</div>
          <Btn variant="primary" onClick={() => setPage("upload")}>↑ Upload Document</Btn>
        </div>
      ) : (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))", gap:13 }}>
          {docs.slice(0,6).map(d => (
            <DocCard key={d.id} doc={d} onClick={() => { setPage("verify"); }}
              onDelete={() => toast("Document removed","🗑")} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Upload ────────────────────────────────────────────────────────────────────
const STEP_LABELS = ["Upload","Preprocess","Deskew","OCR","Extract","Index","Done"];

function Upload({ onUpload, toast }) {
  const [drag, setDrag]       = useState(false);
  const [queue, setQueue]     = useState([]);
  const [processing, setProcessing] = useState(null); // { name, progress, step }
  const fileRef = useRef();
  const timerRef = useRef();

  const runPipeline = useCallback((name) => {
    clearInterval(timerRef.current);
    let p = 0;
    setProcessing({ name, progress: 0, step: 1 });
    timerRef.current = setInterval(() => {
      p += Math.random() * 8 + 3;
      if (p >= 100) {
        p = 100;
        clearInterval(timerRef.current);
        setProcessing(null);
        setQueue(q => q.map(f => f.name === name ? { ...f, status:"done", pct:100 } : f));
        onUpload({ name, status:"done" });
        toast("Processing complete — document ready!", "✓");
        return;
      }
      const step = p < 20 ? 1 : p < 38 ? 2 : p < 54 ? 3 : p < 70 ? 4 : p < 85 ? 5 : p < 96 ? 6 : 7;
      setProcessing({ name, progress: Math.round(p), step });
      setQueue(q => q.map(f => f.name === name ? { ...f, pct: Math.round(p) } : f));
    }, 280);
  }, [onUpload, toast]);

  const addFiles = useCallback((files) => {
    const newFiles = Array.from(files).map(f => ({
      name: f.name,
      size: f.size > 1e6 ? (f.size/1e6).toFixed(1)+" MB" : Math.round(f.size/1000)+" KB",
      ext:  f.name.split(".").pop().toUpperCase(),
      status: "queued",
      pct: null,
    }));
    setQueue(q => [...q, ...newFiles]);
    toast(`${newFiles.length} file(s) added to queue`, "↑");
    // process first queued
    setTimeout(() => {
      const first = newFiles[0];
      setQueue(q => q.map(f => f.name === first.name ? { ...f, status:"processing" } : f));
      runPipeline(first.name);
    }, 400);
  }, [runPipeline, toast]);

  useEffect(() => () => clearInterval(timerRef.current), []);

  return (
    <div style={{ animation:"fadeIn .3s ease" }}>
      {/* Drop zone */}
      <div onDragOver={e => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={e => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
        onClick={() => fileRef.current.click()}
        style={{ border:`2px dashed ${drag ? T.accent : T.border2}`, borderRadius:14,
          background: drag ? T.accent+"08" : T.surface, padding:"52px 24px", textAlign:"center",
          cursor:"pointer", transition:"all .2s", marginBottom:22 }}>
        <div style={{ fontSize:42, marginBottom:13, transition:"transform .2s",
          transform: drag ? "scale(1.1) translateY(-4px)" : "none", opacity:.6 }}>☁️</div>
        <div style={{ fontFamily: T.fontHead, fontSize:16, fontWeight:600, color: T.text, marginBottom:8 }}>
          {drag ? "Drop to upload" : "Drag & drop documents here"}
        </div>
        <div style={{ fontSize:13, color: T.muted, marginBottom:20 }}>
          Supports PDF, JPG, PNG, TIFF, WEBP — multilingual & handwritten
        </div>
        <Btn variant="primary" onClick={e => { e.stopPropagation(); fileRef.current.click(); }}>
          ↑ Choose Files
        </Btn>
        <div style={{ display:"flex", justifyContent:"center", gap:7, flexWrap:"wrap", marginTop:16 }}>
          {["PDF","JPG","PNG","TIFF","WEBP"].map(t => (
            <span key={t} style={{ fontFamily: T.fontMono, fontSize:10, padding:"3px 10px",
              border:`1px solid ${T.border2}`, borderRadius:99, color: T.muted2, textTransform:"uppercase", letterSpacing:.5 }}>{t}</span>
          ))}
        </div>
      </div>
      <input ref={fileRef} type="file" style={{ display:"none" }} multiple
        accept=".pdf,.jpg,.jpeg,.png,.tiff,.webp"
        onChange={e => { addFiles(e.target.files); e.target.value = ""; }} />

      {/* Live pipeline */}
      {processing && (
        <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:12,
          padding:"18px 20px", marginBottom:22, animation:"slideUp .3s ease" }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:16 }}>
            <div style={{ fontSize:13, fontWeight:500, color: T.text, display:"flex", alignItems:"center", gap:9 }}>
              <span style={{ animation:"spin 1s linear infinite", display:"inline-block" }}>⟳</span>
              {processing.name}
              <Pill color={T.accent}>Processing</Pill>
            </div>
            <span style={{ fontFamily: T.fontMono, fontSize:12, color: T.accent }}>{processing.progress}%</span>
          </div>
          {/* Steps */}
          <div style={{ display:"flex", gap:0, marginBottom:14 }}>
            {STEP_LABELS.map((s, i) => {
              const done   = i + 1 < processing.step;
              const active = i + 1 === processing.step;
              return (
                <div key={s} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", position:"relative" }}>
                  {i < STEP_LABELS.length-1 && (
                    <div style={{ position:"absolute", top:13, left:"50%", width:"100%", height:2,
                      background: done ? T.success : T.border, zIndex:0, transition:"background .4s" }} />
                  )}
                  <div style={{ width:26, height:26, borderRadius:"50%", zIndex:1,
                    background: done ? T.success : active ? T.accent : T.surface3,
                    border:`2px solid ${done ? T.success : active ? T.accent : T.border2}`,
                    display:"flex", alignItems:"center", justifyContent:"center",
                    fontSize:11, fontWeight:600,
                    color: done ? T.bg : active ? "#fff" : T.muted,
                    animation: active ? "progressPulse 1.2s infinite" : "none",
                    transition:"all .3s" }}>
                    {done ? "✓" : i+1}
                  </div>
                  <div style={{ fontFamily: T.fontMono, fontSize:9, marginTop:5, textAlign:"center",
                    textTransform:"uppercase", letterSpacing:.4,
                    color: done || active ? T.text : T.muted }}>{s}</div>
                </div>
              );
            })}
          </div>
          <div style={{ height:3, background: T.border, borderRadius:99, overflow:"hidden" }}>
            <div style={{ width:`${processing.progress}%`, height:"100%", borderRadius:99,
              background:`linear-gradient(90deg,${T.accent},${T.accent2})`, transition:"width .35s ease" }} />
          </div>
        </div>
      )}

      {/* Queue table */}
      {queue.length > 0 && (
        <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:12, overflow:"hidden" }}>
          <div style={{ padding:"13px 18px", borderBottom:`1px solid ${T.border}`,
            fontFamily: T.fontHead, fontSize:13, fontWeight:600, color: T.text }}>
            Queue ({queue.length})
          </div>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead>
              <tr style={{ borderBottom:`1px solid ${T.border}` }}>
                {["File","Size","Type","Status","Progress"].map(h => (
                  <th key={h} style={{ padding:"9px 16px", textAlign:"left", fontFamily: T.fontMono,
                    fontSize:10, color: T.muted, textTransform:"uppercase", letterSpacing:.8, fontWeight:500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {queue.map((r, i) => {
                const { color, label } = statusMeta(r.status);
                return (
                  <tr key={i} style={{ borderBottom: i < queue.length-1 ? `1px solid ${T.border}` : "none" }}>
                    <td style={{ padding:"11px 16px", fontSize:13, color: T.text }}>{r.name}</td>
                    <td style={{ padding:"11px 16px", fontFamily: T.fontMono, fontSize:11, color: T.muted }}>{r.size}</td>
                    <td style={{ padding:"11px 16px" }}><Tag>{r.ext}</Tag></td>
                    <td style={{ padding:"11px 16px" }}><Pill color={color}>{label}</Pill></td>
                    <td style={{ padding:"11px 16px", fontFamily: T.fontMono, fontSize:12,
                      color: r.status === "done" ? T.success : T.muted }}>
                      {r.status === "done" ? "✓ Done" : r.pct ? `${r.pct}%` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {queue.length === 0 && (
        <div style={{ textAlign:"center", padding:"24px", color: T.muted,
          fontFamily: T.fontMono, fontSize:12 }}>
          No files in queue — drag some in above
        </div>
      )}
    </div>
  );
}

// ── Documents ─────────────────────────────────────────────────────────────────
const DOC_TYPES = ["all","invoice","form","handwritten","contract","receipt","healthcare","resume"];

function Documents({ docs, setPage, onDelete, toast }) {
  const [filter, setFilter] = useState("all");
  const filtered = filter === "all" ? docs : docs.filter(d => d.docType === filter || d.tags?.includes(filter));

  return (
    <div style={{ animation:"fadeIn .3s ease" }}>
      {/* Filter tabs */}
      <div style={{ display:"flex", gap:0, borderBottom:`1px solid ${T.border}`, marginBottom:20, overflowX:"auto" }}>
        {DOC_TYPES.map(t => {
          const count = t === "all" ? docs.length : docs.filter(d => d.docType===t||d.tags?.includes(t)).length;
          if (t !== "all" && count === 0) return null;
          return (
            <div key={t} onClick={() => setFilter(t)}
              style={{ padding:"9px 15px", fontSize:13, cursor:"pointer", fontFamily: T.fontBody,
                color: filter===t ? T.accent : T.muted, whiteSpace:"nowrap",
                borderBottom:`2px solid ${filter===t ? T.accent : "transparent"}`,
                marginBottom:-1, transition:"all .13s", textTransform:"capitalize" }}>
              {t==="all" ? `All (${docs.length})` : `${t} (${count})`}
            </div>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign:"center", padding:"52px 24px", color: T.muted }}>
          <div style={{ fontSize:36, marginBottom:12, opacity:.25 }}>📂</div>
          <div style={{ fontFamily: T.fontHead, fontSize:14, color: T.muted2, marginBottom:7 }}>No documents here yet</div>
          <div style={{ fontSize:13, marginBottom:18 }}>Upload some documents to see them here</div>
          <Btn variant="primary" onClick={() => setPage("upload")}>↑ Upload Now</Btn>
        </div>
      ) : (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))", gap:13 }}>
          {filtered.map(d => (
            <DocCard key={d.id} doc={d}
              onClick={() => setPage("verify")}
              onDelete={() => { onDelete(d.id); toast("Document removed","🗑"); }} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Verify ────────────────────────────────────────────────────────────────────
const FIELDS = [
  { key:"Invoice Number", val:"INV-2024-0342", conf:.96, type:"text" },
  { key:"Date",           val:"15 March 2024", conf:.99, type:"date" },
  { key:"Vendor Name",    val:"Acme Supplies Ltd.", conf:.88, type:"name" },
  { key:"GST Number",     val:"29ABCDE1234F1Z5", conf:.93, type:"text" },
  { key:"Total Amount",   val:"₹ 47,250.00",  conf:.97, type:"number" },
  { key:"Tax (18% GST)",  val:"₹ 7,211.86",   conf:.91, type:"number" },
  { key:"Due Date",       val:"15 April 2024", conf:.78, type:"date" },
  { key:"Payment Terms",  val:"Net 30",        conf:.65, type:"text" },
  { key:"PO Reference",   val:"PO-8821-XY",    conf:.84, type:"text" },
];

const BB = [
  { top:"7%",  left:"4%",  w:"46%", h:"9%", type:"text",   label:"Invoice No", conf:.96 },
  { top:"7%",  left:"58%", w:"35%", h:"9%", type:"date",   label:"Date",       conf:.99 },
  { top:"22%", left:"4%",  w:"54%", h:"7%", type:"name",   label:"Vendor",     conf:.88 },
  { top:"31%", left:"4%",  w:"40%", h:"7%", type:"text",   label:"GST No",     conf:.93 },
  { top:"57%", left:"53%", w:"40%", h:"8%", type:"number", label:"Total",      conf:.97 },
  { top:"67%", left:"53%", w:"40%", h:"8%", type:"number", label:"GST Amt",    conf:.91 },
  { top:"77%", left:"4%",  w:"35%", h:"7%", type:"date",   label:"Due Date",   conf:.78 },
];

function Verify({ docs, toast }) {
  const [selected, setSelected] = useState(null);
  const [fields,   setFields]   = useState(FIELDS.map(f => ({ ...f, editing: false, editVal: f.val })));
  const [approved, setApproved] = useState(false);

  const needReview = docs.filter(d => d.status === "verify");

  const toggleEdit = (i) => {
    setFields(fs => fs.map((f, fi) => fi===i ? { ...f, editing:!f.editing } : f));
  };

  if (approved) return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center",
      justifyContent:"center", height:"60vh", gap:16, animation:"fadeIn .4s ease" }}>
      <div style={{ fontSize:54 }}>✅</div>
      <div style={{ fontFamily: T.fontHead, fontSize:20, fontWeight:700, color: T.text }}>Document Approved</div>
      <div style={{ fontSize:14, color: T.muted }}>Indexed to ChromaDB — available for semantic search</div>
      <Btn variant="primary" onClick={() => setApproved(false)}>Review Another</Btn>
    </div>
  );

  return (
    <div style={{ animation:"fadeIn .3s ease" }}>
      {/* Toolbar */}
      <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:10,
        padding:"11px 16px", display:"flex", alignItems:"center", gap:12, marginBottom:18, flexWrap:"wrap" }}>
        <div style={{ display:"flex", gap:14, flexWrap:"wrap" }}>
          {[["High ≥90%",T.success],["Mid 70–89%",T.warn],["Low <70%",T.danger]].map(([l,c]) => (
            <div key={l} style={{ display:"flex", alignItems:"center", gap:5, fontSize:11, fontFamily: T.fontMono, color: T.muted }}>
              <div style={{ width:7, height:7, borderRadius:"50%", background:c }} />{l}
            </div>
          ))}
          <div style={{ width:1, background: T.border, margin:"0 4px" }} />
          {[["Text",T.accent],["Number",T.success],["Date",T.warn],["Name",T.accent2]].map(([l,c]) => (
            <div key={l} style={{ display:"flex", alignItems:"center", gap:5, fontSize:11, fontFamily: T.fontMono, color: T.muted }}>
              <div style={{ width:7, height:7, borderRadius:"50%", background:c }} />{l}
            </div>
          ))}
        </div>
        <div style={{ flex:1 }} />
        <Btn small variant="danger"   onClick={() => toast("Document flagged for re-processing","⚠")}>⚠ Flag</Btn>
        <Btn small                    onClick={() => toast("Draft saved","✓")}>Save Draft</Btn>
        <Btn small variant="success"  onClick={() => setApproved(true)}>✓ Approve</Btn>
      </div>

      {/* Docs needing review */}
      {needReview.length > 0 && (
        <div style={{ display:"flex", gap:10, marginBottom:16, overflowX:"auto", paddingBottom:4 }}>
          {needReview.map(d => (
            <div key={d.id} style={{ background: T.surface, border:`1px solid ${T.warn}30`,
              borderRadius:9, padding:"8px 14px", display:"flex", alignItems:"center", gap:9,
              flexShrink:0, cursor:"pointer", fontSize:13 }}>
              <span style={{ fontSize:16 }}>{EXT_ICON[d.ext] || "📄"}</span>
              <span style={{ color: T.text }}>{d.name}</span>
              <Pill color={T.warn}>Review</Pill>
            </div>
          ))}
        </div>
      )}

      {/* Split view */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
        {/* Preview */}
        <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:12, overflow:"hidden" }}>
          <div style={{ padding:"11px 16px", borderBottom:`1px solid ${T.border}`,
            display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <span style={{ fontFamily: T.fontMono, fontSize:10, textTransform:"uppercase", letterSpacing:.8, color: T.muted }}>Document Preview</span>
            <div style={{ display:"flex", gap:6 }}>
              {["+ Zoom","− Zoom","⊞ Fit"].map(b => (
                <button key={b} onClick={() => toast(b,"◎")}
                  style={{ padding:"3px 8px", fontSize:11, background:"none",
                    border:`1px solid ${T.border}`, color: T.muted, borderRadius:6, cursor:"pointer",
                    fontFamily: T.fontMono }}>{b}</button>
              ))}
            </div>
          </div>
          <div style={{ height:440, position:"relative", background:"#0d1120" }}>
            {/* Skeleton doc */}
            <div style={{ padding:"28px 32px", display:"flex", flexDirection:"column", gap:12, height:"100%" }}>
              {[55,82,66,74,0,90,46,0].map((w,i) => w ? (
                <div key={i} style={{ background:"#1a2035", height: i===0?15:10, borderRadius:3, width:`${w}%` }} />
              ) : <div key={i} style={{ height:5 }} />)}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginTop:6 }}>
                {[1,2,3,4,5,6].map(j => <div key={j} style={{ background:"#1a2035", height:10, borderRadius:3 }} />)}
              </div>
            </div>
            {/* BB overlay */}
            <div style={{ position:"absolute", inset:0, pointerEvents:"none" }}>
              {BB.map((b, i) => {
                const color    = typeColor(b.type);
                const isActive = selected === i;
                return (
                  <div key={i} onClick={() => setSelected(i === selected ? null : i)}
                    style={{ position:"absolute", top:b.top, left:b.left, width:b.w, height:b.h,
                      border:`1.5px solid ${color}${isActive ? "ff" : "99"}`, borderRadius:3,
                      cursor:"pointer", pointerEvents:"all",
                      background: isActive ? color+"22" : "transparent", transition:"all .15s" }}>
                    <span style={{ position:"absolute", top:-18, left:0, fontFamily: T.fontMono, fontSize:9,
                      background: color+"e0", color: ["number","date"].includes(b.type) ? "#000" : "#fff",
                      padding:"1px 5px", borderRadius:3, whiteSpace:"nowrap", pointerEvents:"none" }}>
                      {b.label} {Math.round(b.conf*100)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Fields */}
        <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:12, overflow:"hidden" }}>
          <div style={{ padding:"11px 16px", borderBottom:`1px solid ${T.border}`,
            display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <span style={{ fontFamily: T.fontMono, fontSize:10, textTransform:"uppercase", letterSpacing:.8, color: T.muted }}>
              Extracted Fields
            </span>
            <button onClick={() => toast("Copied as JSON","{ }")}
              style={{ padding:"3px 8px", fontSize:11, background:"none",
                border:`1px solid ${T.border}`, color: T.muted, borderRadius:6, cursor:"pointer",
                fontFamily: T.fontMono }}>{ } Export JSON</button>
          </div>
          <div style={{ height:440, overflowY:"auto", padding:13 }}>
            {fields.map((f, i) => {
              const color    = typeColor(f.type);
              const isActive = selected === i;
              return (
                <div key={i} onClick={() => !f.editing && setSelected(i === selected ? null : i)}
                  style={{ padding:"10px 12px", borderRadius:8,
                    border:`1px solid ${isActive ? color+"55" : T.border}`,
                    background: isActive ? color+"0d" : "none",
                    marginBottom:8, transition:"all .15s", cursor:"pointer" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                    <div style={{ fontFamily: T.fontMono, fontSize:10, textTransform:"uppercase",
                      letterSpacing:.8, color: T.muted, marginBottom:4 }}>{f.key}</div>
                    <button onClick={e => { e.stopPropagation(); toggleEdit(i); }}
                      style={{ fontSize:11, background:"none", border:"none", color: T.muted,
                        cursor:"pointer", padding:"0 2px" }}>✎</button>
                  </div>
                  {f.editing ? (
                    <input value={f.editVal}
                      onChange={e => setFields(fs => fs.map((ff,fi) => fi===i ? { ...ff, editVal:e.target.value } : ff))}
                      onBlur={() => {
                        setFields(fs => fs.map((ff,fi) => fi===i ? { ...ff, val:ff.editVal, editing:false } : ff));
                        toast("Field updated","✓");
                      }}
                      autoFocus
                      style={{ fontSize:13, fontWeight:500, color: T.text, background: T.surface3,
                        border:`1px solid ${T.border2}`, borderRadius:6, padding:"4px 8px",
                        width:"100%", outline:"none" }} />
                  ) : (
                    <div style={{ fontSize:13.5, fontWeight:500, color: T.text }}>{f.val}</div>
                  )}
                  <ConfBar conf={f.conf} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Search ─────────────────────────────────────────────────────────────────────
const SEARCH_MOCK = [
  { title:"invoice_march_2024.pdf", score:.94, excerpt:"total amount of ₹ 47,250 payable to Acme Supplies Ltd. by 15 April 2024", highlights:["₹ 47,250","15 April 2024"], path:"Finance / Invoices" },
  { title:"invoice_april_2024.pdf", score:.87, excerpt:"net payable amount ₹ 31,800 inclusive of GST. Payment terms Net 30.", highlights:["₹ 31,800","Net 30"], path:"Finance / Invoices" },
  { title:"contract_q1_2024.pdf",   score:.72, excerpt:"clause 4.2 specifies payment within 30 days of invoice receipt without penalty.", highlights:["payment within 30 days"], path:"Legal / Contracts" },
];

function SearchPage({ docs, initQuery }) {
  const [q,       setQ]       = useState(initQuery || "");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const run = (query) => {
    if (!query.trim()) return;
    setLoading(true);
    setTimeout(() => { setResults(SEARCH_MOCK); setLoading(false); }, 600);
  };

  useEffect(() => { if (initQuery) run(initQuery); }, [initQuery]);

  function hl(text, terms) {
    if (!terms?.length) return text;
    let r = text;
    terms.forEach(t => { r = r.replace(t, `<mark style="background:rgba(61,139,255,.2);color:#3d8bff;border-radius:3px;padding:0 2px;">${t}</mark>`); });
    return r;
  }

  return (
    <div style={{ animation:"fadeIn .3s ease" }}>
      <div style={{ display:"flex", gap:9, marginBottom:14 }}>
        <div style={{ flex:1, display:"flex", alignItems:"center", gap:9, background: T.surface,
          border:`1px solid ${T.border2}`, borderRadius:10, padding:"10px 16px" }}>
          <span style={{ color: T.muted }}>◎</span>
          <input value={q} onChange={e => setQ(e.target.value)}
            onKeyDown={e => e.key==="Enter" && run(q)}
            placeholder="Search across all indexed documents…"
            style={{ flex:1, background:"none", border:"none", outline:"none",
              color: T.text, fontSize:14, fontFamily: T.fontBody }} />
          {loading && <span style={{ animation:"spin 1s linear infinite", display:"inline-block", color: T.muted }}>⟳</span>}
        </div>
        <Btn variant="primary" onClick={() => run(q)}>Search</Btn>
      </div>

      {/* Quick filters */}
      <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:20 }}>
        <span style={{ fontSize:12, color: T.muted, paddingTop:4, fontFamily: T.fontMono }}>Try:</span>
        {["invoice total","payment terms","GST number","due date","vendor name"].map(t => (
          <button key={t} onClick={() => { setQ(t); run(t); }}
            style={{ padding:"3px 11px", borderRadius:99, fontSize:11, fontFamily: T.fontMono,
              background:"none", border:`1px solid ${T.border2}`, color: T.muted2, cursor:"pointer" }}>{t}</button>
        ))}
      </div>

      {results === null && !loading && (
        <div style={{ textAlign:"center", padding:"64px 20px", color: T.muted }}>
          <div style={{ fontSize:40, opacity:.18, marginBottom:13 }}>◎</div>
          <div style={{ fontFamily: T.fontMono, fontSize:13, marginBottom:6 }}>Type a query and press Enter</div>
          <div style={{ fontSize:12 }}>Powered by ChromaDB · paragraph + block chunking</div>
        </div>
      )}

      {results !== null && (
        <div style={{ animation:"fadeIn .25s ease" }}>
          <div style={{ fontFamily: T.fontMono, fontSize:11, color: T.muted, marginBottom:14 }}>
            {results.length} results for "<span style={{ color: T.accent }}>{q}</span>"
          </div>
          {results.map((r, i) => (
            <div key={i} style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:11,
              padding:16, marginBottom:10, cursor:"pointer", transition:"border-color .15s" }}
              onMouseEnter={e => e.currentTarget.style.borderColor = T.border2}
              onMouseLeave={e => e.currentTarget.style.borderColor = T.border}>
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:9 }}>
                <span style={{ fontSize:18 }}>📄</span>
                <span style={{ fontSize:14, fontWeight:500, color: T.text, flex:1 }}>{r.title}</span>
                <span style={{ fontFamily: T.fontMono, fontSize:11,
                  color: r.score>=.9 ? T.success : r.score>=.7 ? T.warn : T.muted }}>
                  ◉ {Math.round(r.score*100)}%
                </span>
              </div>
              <div style={{ fontSize:13, color: T.muted2, lineHeight:1.7 }}
                dangerouslySetInnerHTML={{ __html: hl(r.excerpt, r.highlights) }} />
              <div style={{ fontFamily: T.fontMono, fontSize:10, color: T.muted, marginTop:7,
                textTransform:"uppercase", letterSpacing:.4 }}>{r.path}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Settings ──────────────────────────────────────────────────────────────────
function Settings({ toast }) {
  const [toggles, setToggles] = useState({ shadow:true, deskew:true, contrast:true, noise:false });
  const [conf, setConf]       = useState(0.75);
  const [vdb, setVdb]         = useState("chroma");

  const Card = ({ title, children }) => (
    <div style={{ background: T.surface, border:`1px solid ${T.border}`, borderRadius:12,
      padding:"22px 24px", marginBottom:14 }}>
      <div style={{ fontFamily: T.fontHead, fontSize:14, fontWeight:600, color: T.text, marginBottom:18 }}>{title}</div>
      {children}
    </div>
  );
  const Field = ({ label, children }) => (
    <div style={{ marginBottom:16 }}>
      <div style={{ fontFamily: T.fontMono, fontSize:10, textTransform:"uppercase",
        letterSpacing:.8, color: T.muted, marginBottom:7 }}>{label}</div>
      {children}
    </div>
  );
  const Sel = ({ value, onChange, options }) => (
    <select value={value} onChange={e => onChange(e.target.value)}
      style={{ background: T.surface2, border:`1px solid ${T.border2}`, color: T.text,
        padding:"8px 12px", borderRadius:8, fontSize:13, width:"100%", outline:"none" }}>
      {options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
    </select>
  );
  const TR = ({ label, sub, k }) => (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between",
      padding:"11px 0", borderBottom:`1px solid ${T.border}` }}>
      <div>
        <div style={{ fontSize:13, fontWeight:500, color: T.text }}>{label}</div>
        <div style={{ fontSize:12, color: T.muted, marginTop:2 }}>{sub}</div>
      </div>
      <Toggle on={toggles[k]} onChange={v => setToggles(p => ({ ...p, [k]:v }))} />
    </div>
  );

  return (
    <div style={{ maxWidth:620, animation:"fadeIn .3s ease" }}>
      <Card title="OCR Configuration">
        <Field label="OCR Engine">
          <Sel value="paddle" onChange={() => {}} options={[
            { v:"paddle", l:"PaddleOCR — multilingual, bounding boxes (Recommended)" },
            { v:"easy",   l:"EasyOCR" },
            { v:"tess",   l:"Tesseract" },
          ]} />
        </Field>
        <Field label="Language">
          <Sel value="multi" onChange={() => {}} options={[
            { v:"multi", l:"English + Hindi (Multilingual)" },
            { v:"en",    l:"English only" },
            { v:"hi",    l:"Hindi only" },
            { v:"all",   l:"All supported languages" },
          ]} />
        </Field>
        <Field label={`Min Confidence Threshold — ${conf.toFixed(2)}`}>
          <input type="range" min={0} max={1} step={0.05} value={conf}
            onChange={e => setConf(parseFloat(e.target.value))}
            style={{ width:"100%", accentColor: T.accent }} />
          <div style={{ display:"flex", justifyContent:"space-between", fontFamily: T.fontMono,
            fontSize:10, color: T.muted, marginTop:4 }}>
            <span>0.00 — accept all</span><span>1.00 — perfect only</span>
          </div>
        </Field>
      </Card>

      <Card title="Preprocessing">
        <TR k="shadow"   label="Shadow Removal"       sub="Remove shadows from scanned docs" />
        <TR k="deskew"   label="Auto Deskew"           sub="Straighten rotated/tilted pages" />
        <TR k="contrast" label="Contrast Enhancement"  sub="Improve text on low-contrast images" />
        <TR k="noise"    label="Noise Reduction"        sub="Denoise photographed documents" />
      </Card>

      <Card title="Vector Database">
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:11, marginBottom:16 }}>
          {[{ id:"chroma", name:"ChromaDB", sub:"Active — metadata support, faster dev" },
            { id:"faiss",  name:"FAISS",    sub:"Lower-level, maximum performance" }].map(db => (
            <div key={db.id} onClick={() => setVdb(db.id)}
              style={{ background: T.surface2, borderRadius:9, padding:14, cursor:"pointer",
                border:`${vdb===db.id?"1.5":"1"}px solid ${vdb===db.id ? T.accent : T.border}`,
                opacity: vdb===db.id ? 1 : .5, transition:"all .15s" }}>
              <div style={{ fontSize:13, fontWeight:500, color: T.text, marginBottom:3 }}>{db.name}</div>
              <div style={{ fontSize:11, color: T.muted }}>{db.sub}</div>
            </div>
          ))}
        </div>
        <Field label="Chunk Strategy">
          <Sel value="para" onChange={() => {}} options={[
            { v:"para", l:"Paragraph + Block level (Recommended)" },
            { v:"doc",  l:"Document level" },
            { v:"line", l:"Line level" },
          ]} />
        </Field>
      </Card>

      <div style={{ display:"flex", gap:10 }}>
        <Btn variant="primary" onClick={() => toast("Settings saved","✓")}>Save Settings</Btn>
        <Btn onClick={() => toast("Reverted to defaults","↺")}>Reset Defaults</Btn>
      </div>
    </div>
  );
}

// ── SEED docs (shown on first load) ──────────────────────────────────────────
const SEED_DOCS = [
  { id:1,  name:"invoice_march_2024.pdf", ext:"PDF", docType:"invoice",     status:"done",    size:"2.4 MB", ago:"2h ago",  tags:["invoice","finance"],    conf:96 },
  { id:2,  name:"aadhaar_form_001.jpg",   ext:"JPG", docType:"form",        status:"verify",  size:"890 KB", ago:"7m ago",  tags:["form","id"],            conf:81 },
  { id:3,  name:"handwritten_notes.jpg",  ext:"JPG", docType:"handwritten", status:"verify",  size:"1.1 MB", ago:"18m ago", tags:["handwritten","notes"],  conf:72 },
  { id:4,  name:"contract_q1_2024.pdf",   ext:"PDF", docType:"contract",    status:"done",    size:"5.6 MB", ago:"34m ago", tags:["contract","legal"],     conf:98 },
  { id:5,  name:"receipt_coffee.jpg",     ext:"JPG", docType:"receipt",     status:"done",    size:"340 KB", ago:"1h ago",  tags:["receipt"],              conf:94 },
  { id:6,  name:"resume_john.pdf",        ext:"PDF", docType:"resume",      status:"done",    size:"1.2 MB", ago:"2h ago",  tags:["resume","hr"],          conf:97 },
];

// ── App root ──────────────────────────────────────────────────────────────────
export default function App() {
  const [page,        setPage]        = useState("dashboard");
  const [docs, setDocs] = useState([]);
  const [toasts,      setToasts]      = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const toastId = useRef(0);

  const toast = useCallback((msg, icon = "ℹ") => {
    const id = ++toastId.current;
    setToasts(t => [...t, { id, msg, icon }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200);
  }, []);

  const removeToast = id => setToasts(t => t.filter(x => x.id !== id));

  const handleUpload = useCallback(({ name, status }) => {
    const ext = name.split(".").pop().toUpperCase();
    const docType = name.includes("invoice") ? "invoice"
      : name.includes("form") || name.includes("aadhaar") ? "form"
      : name.includes("contract") ? "contract"
      : name.includes("receipt") ? "receipt"
      : name.includes("resume") ? "resume"
      : name.includes("handwrit") ? "handwritten"
      : "document";
    setDocs(d => [...d, {
      id: Date.now(), name, ext, docType, status,
      size: "—", ago: "just now",
      tags: [docType], conf: Math.floor(Math.random()*20)+78,
    }]);
  }, []);

  const handleDelete = useCallback(id => {
    setDocs(d => d.filter(x => x.id !== id));
  }, []);

  const handleSearch = useCallback(q => {
    setSearchQuery(q); setPage("search");
  }, []);

  const pages = {
    dashboard: <Dashboard docs={docs} setPage={setPage} toast={toast} />,
    upload:    <Upload onUpload={handleUpload} toast={toast} />,
    documents: <Documents docs={docs} setPage={setPage} onDelete={handleDelete} toast={toast} />,
    verify:    <Verify docs={docs} toast={toast} />,
    search:    <SearchPage docs={docs} initQuery={searchQuery} />,
    settings:  <Settings toast={toast} />,
  };

  return (
    <>
      <GlobalStyle />
      <div style={{ display:"flex", height:"100vh", overflow:"hidden",
        background: T.bg, fontFamily: T.fontBody }}>
        <Sidebar page={page} setPage={setPage} docCount={docs.length} />
        <main style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
          <Topbar page={page} setPage={setPage} onSearch={handleSearch} toast={toast} />
          <div style={{ flex:1, overflowY:"auto", padding:"26px 28px" }}>
            {pages[page]}
          </div>
        </main>
      </div>
      <Toast toasts={toasts} remove={removeToast} />
    </>
  );
}