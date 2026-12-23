'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { resources, type Resource } from '../data/resources';

type Kind = 'article' | 'video';
export default function Home() {
  const [kind,setKind]=useState<Kind>('article');
  const [selected,setSelected]=useState('high-agency');
  const [playing,setPlaying]=useState(false);
  const [dark,setDark]=useState(false);
  const [bubble,setBubble]=useState(false);
  const [mobileOpen,setMobileOpen]=useState(false);
  const introRef=useRef<HTMLVideoElement>(null);
  const openBubble=()=>{setBubble(true);const v=introRef.current;if(v){v.muted=false;v.loop=false;v.currentTime=0;v.play().catch(()=>{});}};
  const closeBubble=()=>{setBubble(false);const v=introRef.current;if(v){v.muted=true;v.loop=true;v.play().catch(()=>{});}};
  useEffect(()=>{const v=introRef.current;if(!v)return;v.muted=!bubble;v.loop=!bubble;if(!bubble)v.play().catch(()=>{});},[bubble]);
  const items=useMemo(()=>resources.filter(x=>x.type===kind),[kind]);
  const active=resources.find(x=>x.id===selected) ?? items[0];
  const chooseKind=(k:Kind)=>{setKind(k);setPlaying(false);const prev=resources.find(x=>x.id===selected&&x.type===k);setSelected(prev?.id??resources.find(x=>x.type===k)?.id??'');};
  useEffect(()=>{const saved=localStorage.getItem('wrapped-theme');setDark(saved?saved==='dark':matchMedia('(prefers-color-scheme: dark)').matches);},[]);
  useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';try{localStorage.setItem('wrapped-theme',dark?'dark':'light');}catch{}},[dark]);
  useEffect(()=>{const f=(e:KeyboardEvent)=>{if(e.key==='Escape'){setBubble(false);return;}if((e.target as HTMLElement)?.tagName==='BUTTON'||(e.target as HTMLElement)?.tagName==='VIDEO')return;const i=items.findIndex(x=>x.id===selected);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setSelected(items[Math.max(0,Math.min(items.length-1,i+(e.key==='ArrowDown'?1:-1)))].id);setPlaying(false);}if(e.key==='Home')setSelected(items[0].id);if(e.key==='End')setSelected(items[items.length-1].id);};window.addEventListener('keydown',f);return()=>window.removeEventListener('keydown',f);},[items,selected]);
  const host=(url:string)=>{try{return new URL(url).hostname.replace(/^www\./,'')}catch{return 'Link to come'}};
  if(!active)return null;
  return <main className="shell">
    <header className="masthead"><h1><span>2026</span><span>wrapped</span></h1><div className="theme" role="group" aria-label="Color theme"><button type="button" className={!dark?'on':''} aria-label="Light theme" aria-pressed={!dark} onClick={()=>setDark(false)}><img className="icon" src="/icons/sun.svg" width={19} height={19} alt=""/></button><button type="button" className={dark?'on':''} aria-label="Dark theme" aria-pressed={dark} onClick={()=>setDark(true)}><img className="icon" src="/icons/moon.svg" width={19} height={19} alt=""/></button></div></header>
    <section className="browse"><div className="tabs" role="tablist" aria-label="Resource type">{(['article','video'] as Kind[]).map(k=><button key={k} role="tab" aria-selected={kind===k} className={kind===k?'on':''} onClick={()=>chooseKind(k)}>{k==='article'?'Articles':'Videos'}<sup>{resources.filter(r=>r.type===k).length}</sup></button>)}</div>
      <div className="list" role="listbox" aria-label={kind==='article'?'Articles':'Videos'}>{items.map(r=><button key={r.id} role="option" aria-selected={selected===r.id} className={'row '+(selected===r.id?'selected':'')} onClick={()=>{setSelected(r.id);setPlaying(false);setMobileOpen(true);}}>
        <span className="row-title">{r.title}</span><span className="chips">{r.author!=='Unknown'&&<span className="chip author"><img className="icon" src="/icons/author.svg" width={17} height={17} alt=""/>{r.author}</span>}{r.tag&&<span className="chip tag"><img className="icon" src="/icons/tag.svg" width={17} height={17} alt=""/>{r.tag}</span>}</span>
      </button>)}</div>
      <p className="incomplete">{items.length} resources · Some links, authors and notes still need review.</p>
    </section>
    <section className="stage" aria-label="Resource detail panel">
      <div className="detail-frame">
        <aside className={'detail '+(mobileOpen?'mobile-open':'')} aria-label="Resource detail">
          <button className="sheet-close" aria-label="Close details" onClick={()=>setMobileOpen(false)}>Close ×</button>
          <div className={'media '+(playing?'is-playing':'')}>
            {playing&&active.youtubeId?<iframe title={active.title} src={`https://www.youtube-nocookie.com/embed/${active.youtubeId}?autoplay=1&rel=0`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/>:<>
              {active.youtubeId?<img src={`https://i.ytimg.com/vi/${active.youtubeId}/hqdefault.jpg`} alt=""/>:<div className="fallback"><span>{kind==='article'?'READING NOTE':'RESOURCE'}</span><strong>{active.title}</strong><small>{active.author==='Unknown'?'':active.author}</small></div>}
              {active.youtubeId&&<button className="play" aria-label="Play video" onClick={()=>setPlaying(true)}>▶</button>}
            </>}
          </div>
          <div className="detail-title"><h2>{active.title}</h2>{active.url?<a href={active.url} target="_blank" rel="noreferrer">{kind==='article'?'Read article':'Open resource'}<img className="icon icon-ext" src="/icons/arrow-up-right.svg" width={9} height={9} alt=""/></a>:<span className="muted">Link to come</span>}</div>
          <dl className="meta"><div><dt>Author</dt><dd>{active.author}</dd></div><div><dt>Link</dt><dd>{active.url?<a href={active.url} target="_blank" rel="noreferrer">{host(active.url)}</a>:'Link to come'}</dd></div><div className="note"><dt>Personal note</dt><dd>{active.note||<span className="muted">Note to come</span>}</dd></div></dl>
          {active.youtubeId&&<a className="watch" href={active.url} target="_blank" rel="noreferrer">Watch on YouTube<img className="icon icon-ext" src="/icons/arrow-up-right.svg" width={9} height={9} alt=""/></a>}
        </aside>
      </div>
    </section>
    <div className={'intro '+(bubble?'expanded':'')}>
      {bubble&&<div className="intro-head"><strong>Why I made this</strong><button className="intro-close" aria-label="Minimise intro video" onClick={closeBubble}>×</button></div>}
      <video ref={introRef} className="intro-video" src="/media/intro.mp4" autoPlay muted loop playsInline controls={bubble} preload="auto" aria-label="Why I made this intro video"/>
      {!bubble&&<button className="intro-poster" aria-label="Why I made this — expand video with sound" onClick={openBubble}><svg aria-hidden="true" viewBox="0 0 256 256" fill="currentColor"><path d="M200,80v32a8,8,0,0,1-16,0V88H160a8,8,0,0,1,0-16h32A8,8,0,0,1,200,80ZM96,168H72V144a8,8,0,0,0-16,0v32a8,8,0,0,0,8,8H96a8,8,0,0,0,0-16ZM232,56V200a16,16,0,0,1-16,16H40a16,16,0,0,1-16-16V56A16,16,0,0,1,40,40H216A16,16,0,0,1,232,56ZM216,200V56H40V200H216Z"/></svg></button>}
    </div>
    <footer>Made to be read slowly.</footer>
  </main>;
}
