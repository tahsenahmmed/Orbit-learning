"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";

type Resource = {
  id: string; title: string; url: string; openUrl: string; preview: string | null;
  thumbnail: string | null; type: string; source: string; category: string; tags: string;
  folder: string; favorite: boolean; createdAt: number; openedAt: number; openCount?: number; extractedText: string;
};
const KEY = "orbit.cloud-library.v1";
type Parsed = Pick<Resource, "url" | "openUrl" | "preview" | "thumbnail" | "type" | "source">;
function parseUrl(raw: string, chosen = "auto"): Parsed | null {
  try {
    const u = new URL(raw.trim()); if (u.protocol !== "https:") return null;
    const host = u.hostname.toLowerCase(), path = u.pathname.toLowerCase();
    const drive = host === "drive.google.com" || host === "docs.google.com" || host === "drive.usercontent.google.com";
    const id = (u.pathname.match(/\/d\/([\w-]+)/) || [])[1] || u.searchParams.get("id") || "";
    let type = chosen === "auto" ? "file" : chosen, preview: string | null = null, thumbnail: string | null = null;
    let source = "Web link", openUrl = u.href;
    if (drive) {
      source = "Google Drive";
      if (chosen === "auto" && host === "docs.google.com") type = path.includes("/document/") ? "document" : path.includes("/spreadsheets/") ? "sheet" : path.includes("/presentation/") ? "slides" : "file";
      if (chosen === "auto" && /\.pdf(?:$|[?#])/.test(path)) type = "pdf";
      const base = type === "document" ? "https://docs.google.com/document/d/" : type === "sheet" ? "https://docs.google.com/spreadsheets/d/" : type === "slides" ? "https://docs.google.com/presentation/d/" : "https://drive.google.com/file/d/";
      if (id) preview = base + encodeURIComponent(id) + "/preview";
      if (id && type === "pdf") thumbnail = "https://drive.google.com/thumbnail?id=" + encodeURIComponent(id) + "&sz=w640";
    } else if (host.includes("dropbox.com")) {
      source = "Dropbox"; u.searchParams.set("raw", "1"); openUrl = u.href;
      if (chosen === "auto") type = /\.pdf(?:$|[?#])/.test(path) ? "pdf" : "file";
      if (["pdf", "image", "video"].includes(type)) preview = openUrl;
    } else if (host.includes("1drv.ms") || host.includes("onedrive.live.com")) {
      source = "OneDrive"; if (chosen === "auto") type = /\.pdf(?:$|[?#])/.test(path) ? "pdf" : "file";
    } else if (host === "github.com") {
      source = "GitHub"; const m = u.pathname.match(/^\/([^/]+)\/([^/]+)\/blob\/(.+)$/);
      if (m) preview = "https://raw.githubusercontent.com/" + m[1] + "/" + m[2] + "/" + m[3].split("/").map(encodeURIComponent).join("/");
      if (chosen === "auto") type = /\.pdf$/.test(path) ? "pdf" : /\.(png|jpe?g|gif|webp|svg)$/.test(path) ? "image" : "file";
    } else {
      if (chosen === "auto") type = /\.pdf(?:$|[?#])/.test(path) ? "pdf" : /\.(png|jpe?g|gif|webp|svg)(?:$|[?#])/.test(path) ? "image" : /\.(mp4|webm|ogg)(?:$|[?#])/.test(path) ? "video" : "file";
      if (["pdf", "image", "video"].includes(type)) preview = u.href;
    }
    return { url: u.href, openUrl, preview, thumbnail, type, source };
  } catch { return null; }
}
function inferTitle(url: string) {
  try { return decodeURIComponent(new URL(url).pathname.split("/").filter(Boolean).pop() || "Untitled resource").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[-_]+/g, " "); } catch { return "Untitled resource"; }
}
export default function CloudLibrary() {
  const [items, setItems] = useState<Resource[]>([]);
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState(""); const [category, setCategory] = useState("All");
  const [folder, setFolder] = useState("All"); const [sort, setSort] = useState("recent");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [title, setTitle] = useState(""); const [url, setUrl] = useState("");
  const [type, setType] = useState("auto"); const [cat, setCat] = useState("Study");
  const [tags, setTags] = useState(""); const [folderName, setFolderName] = useState("Unsorted");
  const [bulk, setBulk] = useState(""); const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<Resource | null>(null);
  const [pdfText, setPdfText] = useState("");
  useEffect(() => {
    try { const parsed = JSON.parse(localStorage.getItem(KEY) || "[]"); if (Array.isArray(parsed)) setItems(parsed); } catch { setMessage("Saved library data could not be read."); }
    setReady(true);
  }, []);
  function persist(next: Resource[]) {
    try { localStorage.setItem(KEY, JSON.stringify(next)); setItems(next); setMessage("Saved in this browser."); return true; }
    catch { setMessage("Browser storage is full. Export a backup or remove large indexes."); return false; }
  }
  const folders = useMemo(() => [...new Set(items.map(x => x.folder || "Unsorted"))].sort(), [items]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter(x => (category === "All" || x.category === category) && (folder === "All" || (x.folder || "Unsorted") === folder) && (!favoritesOnly || x.favorite) && (!q || [x.title,x.tags,x.category,x.source,x.folder,x.extractedText].join(" ").toLowerCase().includes(q)));
    return list.sort((a,b) => sort === "az" ? a.title.localeCompare(b.title) : sort === "popular" ? (b.openCount||0)-(a.openCount||0) : sort === "opened" ? b.openedAt-a.openedAt : b.createdAt-a.createdAt);
  }, [items, query, category, folder, favoritesOnly, sort]);
  function openForm(item?: Resource) {
    setEditing(item?.id || null); setTitle(item?.title || ""); setUrl(item?.url || "");
    setType(item?.type || "auto"); setCat(item?.category || "Study"); setTags(item?.tags || "");
    setFolderName(item?.folder || "Unsorted"); setPdfText(item?.extractedText || "");
    setMessage(item?.extractedText ? "Existing PDF text index retained unless replaced." : "");
  }
  function submit(e: FormEvent) {
    e.preventDefault(); const parsed = parseUrl(url, type);
    if (!parsed || !title.trim()) { setMessage("Enter a title and a valid HTTPS link."); return; }
    const old = items.find(x => x.id === editing);
    const item: Resource = { ...parsed, id: old?.id || (crypto.randomUUID?.() || String(Date.now())), title: title.trim(), category: cat, tags: tags.trim(), folder: folderName.trim() || "Unsorted", favorite: old?.favorite || false, createdAt: old?.createdAt || Date.now(), openedAt: old?.openedAt || 0, extractedText: pdfText || old?.extractedText || "" };
    persist(editing ? items.map(x => x.id === editing ? item : x) : [item, ...items]);
    setEditing(null); setTitle(""); setUrl(""); setTags(""); setPdfText("");
  }
  function remove(id: string) { persist(items.filter(x => x.id !== id)); if (selected?.id === id) setSelected(null); }
  function toggleFavorite(item: Resource) { persist(items.map(x => x.id === item.id ? { ...x, favorite: !x.favorite } : x)); }
  function preview(item: Resource) { const updated = { ...item, openedAt: Date.now(), openCount: (item.openCount || 0) + 1 }; persist(items.map(x => x.id === item.id ? updated : x)); setSelected(updated); }\n  function countOpen(item: Resource) { persist(items.map(x => x.id === item.id ? { ...x, openedAt: Date.now(), openCount: (x.openCount || 0) + 1 } : x)); }
  async function indexPdf(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) { setMessage("Choose a PDF file."); return; }
    setMessage("Extracting PDF text locally…");
    try {
      const w = window as Window & { pdfjsLib?: { getDocument: (x: {data: ArrayBuffer}) => {promise: Promise<{numPages:number;getPage:(n:number)=>Promise<{getTextContent:()=>Promise<{items:Array<{str?:string}>}>}>}>}; GlobalWorkerOptions: {workerSrc:string} } };
      if (!w.pdfjsLib) await new Promise<void>((resolve,reject) => { const s=document.createElement("script"); s.src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"; s.onload=()=>resolve(); s.onerror=()=>reject(new Error("PDF engine unavailable")); document.head.append(s); });
      if (!w.pdfjsLib) throw new Error("PDF engine unavailable");
      w.pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      const pdf=await w.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise; let text="";
      for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n);const content=await page.getTextContent();text += content.items.map(v=>v.str||"").join(" ")+" ";}
      setPdfText(text.replace(/\s+/g," ").slice(0,120000)); setMessage("PDF text indexed locally. Save the resource to keep it searchable.");
    } catch(err) { setMessage(err instanceof Error ? err.message : "PDF extraction failed."); }
  }
  function importBulk(e: FormEvent) {
    e.preventDefault(); let added=0, skipped=0; const next=[...items];
    bulk.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).forEach(line=>{
      const [t,u,c="Other",tg="",f="Unsorted"]=line.split("|").map(x=>x.trim()); const p=parseUrl(u||"");
      if(!t||!p||next.some(x=>x.url===p.url)){skipped++;return;}
      next.unshift({...p,id:crypto.randomUUID?.()||String(Date.now()+added),title:t,category:["Study","Books","Research","Other"].includes(c)?c:"Other",tags:tg,folder:f||"Unsorted",favorite:false,createdAt:Date.now()+added,openedAt:0,openCount:0,extractedText:""});added++;
    });
    if(persist(next)){setBulk("");setMessage(added+" imported · "+skipped+" skipped.");}
  }
  function exportLibrary() { const blob=new Blob([JSON.stringify(items,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="orbit-cloud-library-backup.json";a.click();URL.revokeObjectURL(a.href); }
  async function checkLink(item: Resource) {
    setMessage("Checking public link…");
    try { const r=await fetch(item.openUrl,{method:"HEAD",mode:"cors"});setMessage(r.ok?"Link responded successfully ("+r.status+").":"Server responded with "+r.status+"."); }
    catch { setMessage("Could not verify in-browser. The host may block checks; try opening the original link."); }
  }
  return <section className="module-landing cloud-library">
    <div className="eyebrow">YOUR PERSONAL COLLECTION</div><h1>Cloud Library<span>.</span></h1>
    <p className="module-intro">Keep files in their original cloud services. ORBIT stores links, previews, tags, folders, favorites, and optional local PDF text indexes.</p>
    <div className="library-stats"><div><small>RESOURCES</small><b>{items.length}</b></div><div><small>FOLDERS</small><b>{folders.length}</b></div><div><small>FAVORITES</small><b>{items.filter(x=>x.favorite).length}</b></div><div><small>PDFs INDEXED</small><b>{items.filter(x=>!!x.extractedText).length}</b></div></div>
    <form className="surface module-form library-form" onSubmit={submit}>
      <small>{editing ? "EDIT RESOURCE" : "QUICK SAVE / NEW RESOURCE"}</small><h2>{editing ? "Update resource" : "Add a resource link"}</h2>
      <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Resource title" maxLength={140} required/>
      <input value={url} onChange={e=>setUrl(e.target.value)} placeholder="Paste a public Google Drive, Dropbox, OneDrive, GitHub or HTTPS link" type="url" required/>
      <div className="library-form-grid"><select value={type} onChange={e=>setType(e.target.value)}><option value="auto">Auto-detect type</option>{["pdf","document","sheet","slides","image","video","file"].map(x=><option key={x} value={x}>{x.toUpperCase()}</option>)}</select><select value={cat} onChange={e=>setCat(e.target.value)}>{["Study","Books","Research","Other"].map(x=><option key={x}>{x}</option>)}</select><input value={folderName} onChange={e=>setFolderName(e.target.value)} placeholder="Folder / collection"/><input value={tags} onChange={e=>setTags(e.target.value)} placeholder="Tags, comma separated"/></div>
      <label className="pdf-index-label">OPTIONAL LOCAL PDF TEXT INDEX<input type="file" accept="application/pdf,.pdf" onChange={indexPdf}/><small>The PDF itself is not uploaded. Scanned PDFs need OCR and are not indexed.</small></label>
      <div className="library-form-actions"><button type="submit">{editing ? "Save changes" : "Add to library +"}</button>{editing && <button type="button" className="secondary" onClick={()=>openForm()}>Cancel edit</button>}</div>
    </form>
    <form className="surface bulk-import" onSubmit={importBulk}><details><summary>Bulk import links</summary><p>One per line: title | URL | category | tags | folder</p><textarea rows={4} value={bulk} onChange={e=>setBulk(e.target.value)} placeholder="Cell Biology | https://example.com/cell.pdf | Study | cell,biology | Biology"/><button type="submit">Import resources</button></details></form>
    <div className="library-toolbar-native"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search titles, tags, folders and indexed PDF text…"/><select value={sort} onChange={e=>setSort(e.target.value)}><option value="recent">Recently added</option><option value="opened">Recently opened</option><option value="popular">Most opened</option><option value="az">Title A–Z</option></select><button type="button" className={favoritesOnly?"selected":""} onClick={()=>setFavoritesOnly(!favoritesOnly)}>{favoritesOnly?"★ Favorites":"☆ Favorites"}</button><button type="button" onClick={exportLibrary}>Export backup ↓</button></div>
    <div className="library-filter-row">{["All","Study","Books","Research","Other"].map(x=><button type="button" key={x} className={category===x?"selected":""} onClick={()=>setCategory(x)}>{x}</button>)}<select value={folder} onChange={e=>setFolder(e.target.value)}><option value="All">All folders</option>{folders.map(x=><option key={x}>{x}</option>)}</select></div>
    {message && <p className="library-message" role="status">{message}</p>}
    {!ready ? <p className="muted">Loading your collection…</p> : <div className="cloud-native-grid">{shown.map(item=><article className="surface cloud-native-card" key={item.id}><button type="button" className="cloud-card-open" onClick={()=>preview(item)}><span className="cloud-file-icon">{item.type.toUpperCase()}</span><b>{item.title}</b><small>{item.source} · {item.type.toUpperCase()}</small><span className="cloud-card-meta">{item.category} · {item.folder} · {item.openCount || 0} opens</span><span className="cloud-card-tags">{item.tags}</span></button><div className="cloud-card-buttons"><button type="button" onClick={()=>preview(item)}>Preview</button><button type="button" onClick={()=>toggleFavorite(item)}>{item.favorite?"★":"☆"}</button><button type="button" onClick={()=>openForm(item)}>Edit</button><button type="button" onClick={()=>checkLink(item)}>Check link</button><button type="button" onClick={()=>remove(item.id)}>Remove</button></div></article>)}
    {!shown.length && <div className="surface library-empty-native"><h3>{items.length?"No matching resources.":"Your collection starts here."}</h3><p>{items.length?"Try a different search or filter.":"Add a public resource link above to create your first preview card."}</p></div>}</div>}
    <p className="library-footnote">Links and metadata stay in this browser. Restricted Drive files may require sign-in; public links can be accessed by anyone with the link. PDF text extraction works for text-based PDFs, not scanned documents.</p>
    {selected && <div className="library-viewer-backdrop" role="presentation" onClick={()=>setSelected(null)}><section className="library-viewer" role="dialog" aria-modal="true" aria-label={selected.title} onClick={e=>e.stopPropagation()}><header><div><small>RESOURCE PREVIEW</small><h2>{selected.title}</h2></div><button type="button" onClick={()=>setSelected(null)}>✕</button></header><div className="library-viewer-body">{selected.type==="image"&&selected.preview?<img src={selected.preview} alt={selected.title}/>:selected.type==="video"&&selected.preview?<video src={selected.preview} controls/>:selected.preview?<iframe src={selected.preview} title={selected.title} allowFullScreen/>:<p>This source does not provide an embedded preview. Open the original resource instead.</p>}</div><footer><span>{selected.source} · {selected.type.toUpperCase()}</span><a href={selected.openUrl} target="_blank" rel="noreferrer" onClick={()=>countOpen(selected)}>Open original ↗</a></footer></section></div>}
  </section>;
}
