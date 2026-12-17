"use client";

import { useEffect, useState } from "react";
import CloudLibrary from "./cloud-library";

type Resource = { id:string; title:string; openUrl:string; source:string; type:string; category:string; openCount?:number; openedAt?:number; favorite?:boolean };
const KEY = "orbit.cloud-library.v1";

export default function HomePage() {
  const [active,setActive] = useState<"home"|"library">("home");
  const [items,setItems] = useState<Resource[]>([]);
  useEffect(() => {
    try { const value=JSON.parse(localStorage.getItem(KEY)||"[]"); setItems(Array.isArray(value)?value:[]); } catch { setItems([]); }
  },[active]);
  const mostOpened=[...items].sort((a,b)=>(b.openCount||0)-(a.openCount||0)).filter(x=>(x.openCount||0)>0).slice(0,4);
  const totalOpens=items.reduce((sum,item)=>sum+(item.openCount||0),0);
  return <main className="orbit-app simple-orbit">
    <aside className="sidebar">
      <a className="brand" href="#" onClick={e=>{e.preventDefault();setActive("home");}}><span className="brand-mark">◉</span><span>ORBIT</span><small>LINK LIBRARY</small></a>
      <div className="side-caption">YOUR SPACE</div>
      <nav className="side-nav" aria-label="Main navigation">
        <button className={active==="home"?"active":""} onClick={()=>setActive("home")}><span>◈</span>Overview</button>
        <button className={active==="library"?"active":""} onClick={()=>setActive("library")}><span>▧</span>My links</button>
      </nav>
      <div className="sidebar-foot"><div className="universe-card"><span>✦</span><div><b>Your collection</b><small>Everything in one place</small></div></div><span className="local-status"><i/> SAVED IN THIS BROWSER</span></div>
    </aside>
    <section className="main-area">
      <header className="topbar"><div className="crumb">ORBIT <span>/</span> <b>{active==="home"?"Overview":"My links"}</b></div><div className="top-actions"><button className="legacy-link" onClick={()=>setActive("library")}>＋ Add a link</button><span className="avatar">O</span></div></header>
      <div className="page-content">
        {active==="library" ? <CloudLibrary/> : <>
          <section className="welcome"><div className="eyebrow">YOUR PERSONAL LINK SPACE</div><h1>Your resources,<br/><em>within reach.</em></h1><p>A clean home for your Google Drive files and favorite learning resources.</p><button className="primary-cta" onClick={()=>setActive("library")}>Explore my links <span>↗</span></button></section>
          <section className="stats-grid">
            <Stat label="SAVED LINKS" value={items.length} detail="Your collection"/>
            <Stat label="TOTAL OPENS" value={totalOpens} detail="All-time activity"/>
            <Stat label="FAVORITES" value={items.filter(x=>x.favorite).length} detail="Quick access"/>
            <Stat label="RECENTLY OPENED" value={items.filter(x=>(x.openedAt||0)>0).length} detail="Resources explored"/>
          </section>
          <section className="section-heading"><div><small>YOUR READING HABITS</small><h2>Most opened resources</h2></div><button className="text-action" onClick={()=>setActive("library")}>View all ↗</button></section>
          {mostOpened.length ? <section className="top-links">{mostOpened.map((item,index)=><a className="top-link surface" href={item.openUrl} target="_blank" rel="noreferrer" key={item.id} onClick={()=>{const next=items.map(x=>x.id===item.id?{...x,openedAt:Date.now(),openCount:(x.openCount||0)+1}:x);localStorage.setItem(KEY,JSON.stringify(next));setItems(next);}}><span className="rank">{String(index+1).padStart(2,"0")}</span><span className="top-link-info"><b>{item.title}</b><small>{item.source} · {item.type.toUpperCase()}</small></span><span className="open-count">{item.openCount} <small>OPENS</small></span><span className="link-arrow">↗</span></a>)}</section> : <section className="surface empty-dashboard"><span>↗</span><h3>Your reading activity starts here.</h3><p>Open a saved resource and ORBIT will start keeping track of your most-used links.</p><button onClick={()=>setActive("library")}>Add your first link</button></section>}
          <section className="bottom-grid"><article className="surface dashboard-tip"><small>BUILT FOR FOCUS</small><h3>One place for all your resources.</h3><p>Save a Drive link once. Find it later, preview it when supported, and see what you return to most.</p></article><article className="surface dashboard-tip"><small>YOUR DATA</small><h3>Simple and private.</h3><p>Your links and open counts are stored in this browser. Export a backup from My Links to keep a copy.</p></article></section>
        </>}
        <footer className="app-footer">ORBIT · YOUR PERSONAL LINK LIBRARY <span>LESS CLUTTER. MORE DISCOVERY.</span></footer>
      </div>
    </section>
  </main>;
}
function Stat({label,value,detail}:{label:string;value:number;detail:string}) { return <article className="stat-card"><small>{label}</small><b>{value}</b><span>{detail}</span></article>; }
