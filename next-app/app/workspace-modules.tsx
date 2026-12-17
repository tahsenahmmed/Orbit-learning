"use client";

import { FormEvent, useEffect, useState } from "react";

type Note = { id?: string | number; text?: string };
type Course = { name?: string; desc?: string };
type Task = { id?: string | number; text?: string; date?: string; done?: boolean };
type Data = { notes?: Note[]; courses?: Course[]; tasks?: Task[] };
const KEY = "orbit.workspace.v1";

export default function WorkspaceModules({ active }: { active: string }) {
  const [data, setData] = useState<Data>({});
  const [course, setCourse] = useState("");
  const [description, setDescription] = useState("");
  const [note, setNote] = useState("");
  const [task, setTask] = useState("");
  const [date, setDate] = useState("");

  useEffect(() => {
    try { setData(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { setData({}); }
  }, []);

  const notes = data.notes ?? [];
  const courses = data.courses ?? [];
  const tasks = data.tasks ?? [];
  function save(next: Data) {
    try { localStorage.setItem(KEY, JSON.stringify({ ...data, ...next })); setData((old) => ({ ...old, ...next })); }
    catch { window.alert("Browser storage is full. Export a backup before adding more data."); }
  }
  function createCourse(event: FormEvent) {
    event.preventDefault();
    if (!course.trim()) return;
    save({ courses: [...courses, { name: course.trim(), desc: description.trim() }] });
    setCourse(""); setDescription("");
  }
  function createNote(event: FormEvent) {
    event.preventDefault();
    if (!note.trim()) return;
    save({ notes: [...notes, { id: Date.now(), text: note.trim() }] });
    setNote("");
  }
  function createTask(event: FormEvent) {
    event.preventDefault();
    if (!task.trim()) return;
    save({ tasks: [...tasks, { id: Date.now(), text: task.trim(), date, done: false }] });
    setTask(""); setDate("");
  }
  const heading = active === "academics" ? "Academics" : active === "knowledge" ? "Knowledge base" : "Planner";

  return <section className="module-landing">
    <div className="eyebrow">{active === "academics" ? "STRUCTURED LEARNING" : active === "knowledge" ? "IDEAS THAT CONNECT" : "INTENTION INTO ACTION"}</div>
    <h1>{heading}<span>.</span></h1>
    <p className="module-intro">{active === "academics" ? "Build a structured home for courses, lectures and study resources." : active === "knowledge" ? "Capture useful concepts, questions and discoveries in your personal archive." : "Plan study sessions, keep deadlines visible and turn intentions into progress."}</p>

    {active === "academics" && <>
      <form className="surface module-form" onSubmit={createCourse}>
        <small>NEW LEARNING PATH</small><h2>Create a course</h2>
        <input value={course} onChange={(e) => setCourse(e.target.value)} placeholder="Course or subject name" maxLength={100} required />
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description (optional)" maxLength={180} />
        <button type="submit">Create course +</button>
      </form>
      <div className="section-heading"><div><small>COURSE COLLECTION</small><h2>Your courses</h2></div><span>{courses.length} TOTAL</span></div>
      <div className="native-list">{courses.length ? courses.map((item, i) => <article className="native-row" key={i}><span className="row-icon">▤</span><div><b>{item.name}</b><small>{item.desc || "Personal learning path"}</small></div></article>) : <p className="muted">No courses yet. Create your first learning path above.</p>}</div>
    </>}

    {active === "knowledge" && <>
      <form className="surface module-form" onSubmit={createNote}>
        <small>QUICK CAPTURE</small><h2>Save a thought</h2>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Write a concept, question or idea…" required />
        <button type="submit">Save note ↗</button>
      </form>
      <div className="section-heading"><div><small>CONCEPT ARCHIVE</small><h2>Saved notes</h2></div><span>{notes.length} NOTES</span></div>
      <div className="native-list">{notes.length ? [...notes].reverse().map((item, i) => <article className="native-row" key={item.id ?? i}><span className="row-icon">⌘</span><div><p>{item.text}</p><small>Saved in this browser</small></div><button type="button" aria-label="Delete note" onClick={() => save({ notes: notes.filter((n) => String(n.id) !== String(item.id)) })}>×</button></article>) : <p className="muted">Your concept archive is empty.</p>}</div>
    </>}

    {active === "planner" && <>
      <form className="surface module-form task-form" onSubmit={createTask}>
        <small>YOUR TASKS</small><h2>What needs your attention?</h2>
        <input value={task} onChange={(e) => setTask(e.target.value)} placeholder="Add a task or study goal…" maxLength={180} required />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <button type="submit">Add task +</button>
      </form>
      <div className="section-heading"><div><small>STAY IN MOTION</small><h2>Task list</h2></div><span>{tasks.filter((item) => item.done).length}/{tasks.length} COMPLETE</span></div>
      <div className="native-list">{tasks.length ? tasks.map((item, i) => <article className={"native-row task-row" + (item.done ? " is-done" : "")} key={item.id ?? i}><input type="checkbox" checked={!!item.done} onChange={(e) => save({ tasks: tasks.map((t) => String(t.id) === String(item.id) ? { ...t, done: e.target.checked } : t) })} /><div><b>{item.text}</b><small>{item.date || "No due date"}</small></div><button type="button" aria-label="Delete task" onClick={() => save({ tasks: tasks.filter((t) => String(t.id) !== String(item.id)) })}>×</button></article>) : <p className="muted">Nothing on your list yet. Add your first task above.</p>}</div>
    </>}
  </section>;
}
