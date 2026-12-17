"use client";

import { useEffect, useMemo, useState } from "react";
import WorkspaceModules from "./workspace-modules";
import CloudLibrary from "./cloud-library";

type WorkspaceData = {
  notes?: Array<{ id?: string | number; text?: string }>;
  tasks?: Array<{ id?: string | number; text?: string; done?: boolean; date?: string }>;
  courses?: Array<{ name?: string; desc?: string }>;
  activity?: Array<{ s?: string; at?: string }>;
};

const STORAGE_KEY = "orbit.workspace.v1";
const LEGACY = "https://tahsenahmmed.github.io/Orbit-learning/legacy/index.html";
const nav = [
  ["overview", "Overview", "◈"], ["academics", "Academics", "▤"],
  ["knowledge", "Knowledge base", "⌘"], ["biology", "Biology lab", "⌬"],
  ["space", "Space observatory", "✧"], ["library", "Cloud Library", "▧"],
  ["planner", "Planner", "▦"], ["settings", "Settings & data", "⚙"]
] as const;

export default function HomePage() {
  const [data, setData] = useState<WorkspaceData>({});
  const [active, setActive] = useState("overview");
  const [note, setNote] = useState("");
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setData(JSON.parse(raw) as WorkspaceData);
    } catch { /* Keep the workspace usable if old data is malformed. */ }
    setReady(true);
  }, [active]);

  const notes = data.notes ?? [];
  const tasks = data.tasks ?? [];
  const courses = data.courses ?? [];
  const done = tasks.filter((task) => task.done).length;
  const pending = tasks.length - done;
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return [
      ...notes.filter((item) => (item.text ?? "").toLowerCase().includes(q)).map((item) => ({ type: "NOTE", title: item.text ?? "Untitled note" })),
      ...courses.filter((item) => (item.name ?? "").toLowerCase().includes(q)).map((item) => ({ type: "COURSE", title: item.name ?? "Untitled course" })),
      ...tasks.filter((item) => (item.text ?? "").toLowerCase().includes(q)).map((item) => ({ type: "TASK", title: item.text ?? "Untitled task" }))
    ].slice(0, 8);
  }, [query, notes, courses, tasks]);

  function saveNote() {
    const text = note.trim();
    if (!text) return;
    const next = { ...data, notes: [...notes, { id: Date.now(), text }] };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setData(next);
      setNote("");
    } catch {
      window.alert("Browser storage is full. Export a backup or remove some stored content.");
    }
  }

  const activeLabel = nav.find(([id]) => id === active)?.[1] ?? "Overview";
  const legacyHref = `${LEGACY}#${active}`;

  return (
    <main className="orbit-app">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setActive("overview"); }}>
          <span className="brand-mark">◉</span><span>ORBIT</span><small>PERSONAL EDITION</small>
        </a>
        <div className="side-caption">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {nav.map(([id, label, icon]) => (
            <button key={id} className={active === id ? "active" : ""} onClick={() => { setActive(id); setQuery(""); }}>
              <span>{icon}</span>{label}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="universe-card"><span>✦</span><div><b>Your universe</b><small>Learning in motion</small></div></div>
          <span className="local-status"><i /> LOCAL WORKSPACE</span>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="crumb">Workspace <span>/</span> <b>{activeLabel}</b></div>
          <div className="top-actions">
            <label className="global-search"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your universe…" /><kbd>⌘ K</kbd></label>
            <a className="legacy-link" href={LEGACY} target="_blank" rel="noreferrer">Original workspace ↗</a>
            <span className="avatar">T</span>
          </div>
        </header>

        <div className="page-content">
          {query.trim() ? (
            <section className="search-panel">
              <div className="eyebrow">WORKSPACE SEARCH</div><h1>Search results<span>.</span></h1>
              {searchResults.length ? searchResults.map((item, index) => <article className="search-row" key={index}><small>{item.type}</small><span>{item.title}</span></article>) : <p className="muted">No matching notes, courses, or tasks found.</p>}
            </section>
          ) : active === "overview" ? (
            <>
              <section className="welcome">
                <div className="eyebrow">YOUR PERSONAL LEARNING UNIVERSE</div>
                <h1>Explore what<br /><em>moves you forward.</em></h1>
                <p>A space to study deeply, connect ideas, and stay curious.</p>
              </section>
              <section className="stats-grid">
                <Stat label="COURSES" value={ready ? courses.length : "—"} detail="Learning paths" />
                <Stat label="NOTES" value={ready ? notes.length : "—"} detail="Ideas captured" />
                <Stat label="TASKS COMPLETED" value={ready ? done : "—"} detail="Goals achieved" />
                <Stat label="TASKS AHEAD" value={ready ? pending : "—"} detail="Still in motion" />
              </section>
              <section className="hero-grid">
                <article className="hero-card constellation-card"><div className="card-kicker">KNOWLEDGE IN MOTION <span>LIVE VISUAL</span></div><div className="constellation-art"><i className="star s1"/><i className="star s2"/><i className="star s3"/><i className="orbit-ring ring-one"/><i className="orbit-ring ring-two"/><i className="orbit-core">◉</i></div><div><small>THE BIG PICTURE</small><h2>Everything is connected.</h2><p>Follow curiosity. Find a new perspective.</p></div></article>
                <article className="hero-card quote-card"><span>“</span><h2>The important thing is to never stop questioning.</h2><small>ALBERT EINSTEIN</small><div className="quote-glow" /></article>
              </section>
              <section className="section-heading"><div><small>YOUR WORKSPACE</small><h2>Launch into a subject</h2></div><span>01 — 08</span></section>
              <section className="module-grid">
                {nav.slice(1, 7).map(([id, label, icon], index) => <button className={`module-card tone-${index}`} key={id} onClick={() => setActive(id)}><span>{icon}</span><small>{["STRUCTURED LEARNING","CONNECTED THINKING","LIFE SCIENCES","COSMIC SCIENCE","YOUR COLLECTION","STAY ON TRACK"][index]}</small><b>{label}</b><i>Explore module ↗</i></button>)}
              </section>
              <section className="bottom-grid">
                <article className="surface capture-card"><small>QUICK CAPTURE</small><h3>Save a thought</h3><textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="A concept, question, or idea worth exploring…" /><div><span>Saved privately in this browser</span><button onClick={saveNote}>Save note ↗</button></div></article>
                <article className="surface activity-card"><small>YOUR RECENT ACTIVITY</small><h3>Keep the momentum</h3>{data.activity?.length ? data.activity.slice(0, 4).map((item, i) => <p key={i}>{item.s}<small>{item.at}</small></p>) : <p className="muted">Your learning journey starts here.</p>}</article>
              </section>
            </>
          ) : ["academics", "knowledge", "planner"].includes(active) ? (
            <WorkspaceModules active={active} />
          ) : active === "library" ? (
            <CloudLibrary />
          ) : (
            <section className="module-landing">
              <div className="eyebrow">ORBIT WORKSPACE / MODULE</div>
              <h1>{activeLabel}<span>.</span></h1>
              <p className="module-intro">This module is being migrated into the Next.js application. Your existing workspace remains available and unchanged.</p>
              <div className="surface migration-card"><div className="migration-symbol">{nav.find(([id]) => id === active)?.[2]}</div><div><small>COMPATIBILITY MODE</small><h2>Continue in the original ORBIT</h2><p>Use the established module while its native React version is prepared. Your existing browser data remains in place.</p><a href={legacyHref} target="_blank" rel="noreferrer">Open {activeLabel} ↗</a></div></div>
              {active === "knowledge" && <div className="surface preview-list"><small>YOUR SAVED NOTES · READ-ONLY PREVIEW</small>{notes.slice(-5).reverse().map((item, i) => <p key={i}>{item.text}</p>)}{!notes.length && <p className="muted">No notes saved yet.</p>}</div>}
              {active === "academics" && <div className="surface preview-list"><small>YOUR COURSES · READ-ONLY PREVIEW</small>{courses.map((item, i) => <p key={i}><b>{item.name}</b> <span>{item.desc}</span></p>)}{!courses.length && <p className="muted">No courses saved yet.</p>}</div>}
              {active === "planner" && <div className="surface preview-list"><small>YOUR TASKS · READ-ONLY PREVIEW</small>{tasks.slice(-8).reverse().map((item, i) => <p key={i}><b>{item.done ? "✓" : "○"} {item.text}</b><span>{item.date}</span></p>)}{!tasks.length && <p className="muted">No tasks saved yet.</p>}</div>}
            </section>
          )}
          <footer className="app-footer">ORBIT · BUILT FOR CURIOUS MINDS <span>YOUR UNIVERSE. YOUR PACE.</span></footer>
        </div>
      </section>
    </main>
  );
}

function Stat({ label, value, detail }: { label: string; value: string | number; detail: string }) {
  return <article className="stat-card"><small>{label}</small><b>{value}</b><span>{detail}</span></article>;
}
