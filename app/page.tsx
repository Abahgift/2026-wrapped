'use client';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { resources } from '../data/resources';

type Kind = 'article' | 'video';

export default function Home() {
  const [kind, setKind] = useState<Kind>('article');
  const [selected, setSelected] = useState('high-agency');
  const [displayedId, setDisplayedId] = useState('high-agency');
  const [platePhase, setPlatePhase] = useState<'idle' | 'exit' | 'enter'>('idle');
  const [playing, setPlaying] = useState(false);
  const [dark, setDark] = useState(false);
  const [bubble, setBubble] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const introRef = useRef<HTMLVideoElement>(null);
  const swapTimerRef = useRef<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const tabRefs = useRef<Record<Kind, HTMLButtonElement | null>>({ article: null, video: null });

  const [rowRule, setRowRule] = useState<{ y: number; ready: boolean }>({ y: 0, ready: false });
  const [tabPill, setTabPill] = useState<{ x: number; w: number; ready: boolean }>({ x: 0, w: 0, ready: false });

  const items = useMemo(() => resources.filter((x) => x.type === kind), [kind]);
  const active = resources.find((x) => x.id === displayedId) ?? items[0];
  const displayedKind: Kind = active?.type ?? kind;

  const prefersReducedMotion = useCallback(() => {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const selectResource = useCallback(
    (id: string) => {
      if (!id) return;
      setSelected(id);
      setPlaying(false);
      if (id === displayedId) {
        if (swapTimerRef.current !== null) {
          window.clearTimeout(swapTimerRef.current);
          swapTimerRef.current = null;
        }
        setPlatePhase('idle');
        return;
      }
      if (swapTimerRef.current !== null) {
        window.clearTimeout(swapTimerRef.current);
        swapTimerRef.current = null;
      }
      if (prefersReducedMotion()) {
        setDisplayedId(id);
        setPlatePhase('idle');
        return;
      }
      setPlatePhase('exit');
      swapTimerRef.current = window.setTimeout(() => {
        setDisplayedId(id);
        setPlatePhase('enter');
        swapTimerRef.current = null;
      }, 150);
    },
    [displayedId, prefersReducedMotion]
  );

  const chooseKind = useCallback(
    (k: Kind) => {
      if (k === kind) return;
      setKind(k);
      const prev = resources.find((x) => x.id === selected && x.type === k);
      const nextId = prev?.id ?? resources.find((x) => x.type === k)?.id ?? '';
      selectResource(nextId);
    },
    [kind, selected, selectResource]
  );

  const openBubble = () => {
    setBubble(true);
    const v = introRef.current;
    if (v) {
      v.muted = false;
      v.loop = false;
      v.currentTime = 0;
      v.play().catch(() => {});
    }
  };

  const closeBubble = () => {
    setBubble(false);
    const v = introRef.current;
    if (v) {
      v.muted = true;
      v.loop = true;
      v.play().catch(() => {});
    }
  };

  useEffect(() => {
    return () => {
      if (swapTimerRef.current !== null) window.clearTimeout(swapTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const v = introRef.current;
    if (!v) return;
    v.muted = !bubble;
    v.loop = !bubble;
    if (!bubble) v.play().catch(() => {});
  }, [bubble]);

  useEffect(() => {
    const saved = localStorage.getItem('wrapped-theme');
    setDark(saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try {
      localStorage.setItem('wrapped-theme', dark ? 'dark' : 'light');
    } catch {}
  }, [dark]);

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBubble(false);
        setMobileOpen(false);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'BUTTON' || tag === 'VIDEO') return;
      const i = items.findIndex((x) => x.id === selected);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const nextIdx = Math.max(0, Math.min(items.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
        const nextId = items[nextIdx].id;
        selectResource(nextId);
        rowRefs.current[nextId]?.scrollIntoView({ block: 'nearest' });
      }
      if (e.key === 'Home') {
        const nextId = items[0].id;
        selectResource(nextId);
        rowRefs.current[nextId]?.scrollIntoView({ block: 'nearest' });
      }
      if (e.key === 'End') {
        const nextId = items[items.length - 1].id;
        selectResource(nextId);
        rowRefs.current[nextId]?.scrollIntoView({ block: 'nearest' });
      }
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [items, selected, selectResource]);

  useLayoutEffect(() => {
    const measure = () => {
      const btn = rowRefs.current[selected];
      if (!btn) {
        setRowRule((prev) => (prev.ready ? { y: prev.y, ready: false } : prev));
        return;
      }
      setRowRule({ y: btn.offsetTop + btn.offsetHeight - 1, ready: true });
    };
    measure();
    const listEl = listRef.current;
    if (!listEl || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(listEl);
    return () => ro.disconnect();
  }, [selected, items]);

  useLayoutEffect(() => {
    const measureTab = () => {
      const el = tabRefs.current[kind];
      if (!el) return;
      setTabPill({ x: el.offsetLeft, w: el.offsetWidth, ready: true });
    };
    measureTab();
    window.addEventListener('resize', measureTab);
    return () => window.removeEventListener('resize', measureTab);
  }, [kind]);

  const host = (url: string) => {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return 'Link to come';
    }
  };

  if (!active) return null;

  return (
    <main className="shell">
      <header className="masthead">
        <h1>
          <span>2026</span>
          <span>wrapped</span>
        </h1>
        <div className="theme" role="group" aria-label="Color theme">
          <span
            className="theme-indicator"
            aria-hidden="true"
            style={{ transform: `translateX(${dark ? '100%' : '0%'})` }}
          />
          <button
            type="button"
            className={!dark ? 'on' : ''}
            aria-label="Light theme"
            aria-pressed={!dark}
            onClick={() => setDark(false)}
          >
            <img className="icon" src="/icons/sun.svg" width={19} height={19} alt="" />
          </button>
          <button
            type="button"
            className={dark ? 'on' : ''}
            aria-label="Dark theme"
            aria-pressed={dark}
            onClick={() => setDark(true)}
          >
            <img className="icon" src="/icons/moon.svg" width={19} height={19} alt="" />
          </button>
        </div>
      </header>

      <section className="browse">
        <div className="tabs" role="tablist" aria-label="Resource type">
          <span
            className={`tabs-indicator ${tabPill.ready ? 'is-ready' : ''}`}
            aria-hidden="true"
            style={{ transform: `translateX(${tabPill.x}px) scaleX(${tabPill.w})` }}
          />
          {(['article', 'video'] as Kind[]).map((k) => (
            <button
              key={k}
              ref={(el) => {
                tabRefs.current[k] = el;
              }}
              type="button"
              role="tab"
              aria-selected={kind === k}
              className={kind === k ? 'on' : ''}
              onClick={() => chooseKind(k)}
            >
              {k === 'article' ? 'Articles' : 'Videos'}
              <sup>{resources.filter((r) => r.type === k).length}</sup>
            </button>
          ))}
        </div>

        <div className="list" ref={listRef} role="listbox" aria-label={kind === 'article' ? 'Articles' : 'Videos'}>
          {items.map((r) => (
            <button
              key={r.id}
              ref={(el) => {
                rowRefs.current[r.id] = el;
              }}
              type="button"
              role="option"
              aria-selected={selected === r.id}
              className={'row ' + (selected === r.id ? 'selected' : '')}
              onClick={() => {
                selectResource(r.id);
                setMobileOpen(true);
              }}
            >
              <span className="row-title">{r.title}</span>
              <span className="chips">
                {r.author !== 'Unknown' && (
                  <span className="chip author">
                    <img className="icon" src="/icons/author.svg" width={17} height={17} alt="" />
                    {r.author}
                  </span>
                )}
                {r.tag && (
                  <span className="chip tag">
                    <img className="icon" src="/icons/tag.svg" width={17} height={17} alt="" />
                    {r.tag}
                  </span>
                )}
              </span>
            </button>
          ))}
          <span
            className={`list-indicator ${rowRule.ready ? 'is-ready' : ''}`}
            aria-hidden="true"
            style={{ transform: `translateY(${rowRule.y}px)` }}
          />
        </div>
        <p className="incomplete">{items.length} resources · Some links, authors and notes still need review.</p>
      </section>

      <button
        type="button"
        className={`sheet-scrim ${mobileOpen ? 'is-open' : ''}`}
        aria-label="Close details"
        tabIndex={mobileOpen ? 0 : -1}
        onClick={() => setMobileOpen(false)}
      />

      <section className="stage" aria-label="Resource detail panel">
        <div className="detail-frame">
          <aside className={'detail ' + (mobileOpen ? 'mobile-open' : '')} aria-label="Resource detail">
            <button type="button" className="sheet-close" aria-label="Close details" onClick={() => setMobileOpen(false)}>
              Close ×
            </button>
            <div className={`plate ${platePhase !== 'idle' ? `is-${platePhase}` : ''}`}>
              <div className={'media ' + (playing ? 'is-playing' : '')}>
                {playing && active.youtubeId ? (
                  <iframe
                    title={active.title}
                    src={`https://www.youtube-nocookie.com/embed/${active.youtubeId}?autoplay=1&rel=0`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : (
                  <>
                    {active.youtubeId ? (
                      <img src={`https://i.ytimg.com/vi/${active.youtubeId}/hqdefault.jpg`} alt="" />
                    ) : (
                      <div className="fallback">
                        <span>{displayedKind === 'article' ? 'READING NOTE' : 'RESOURCE'}</span>
                        <strong>{active.title}</strong>
                        <small>{active.author === 'Unknown' ? '' : active.author}</small>
                      </div>
                    )}
                    {active.youtubeId && (
                      <button type="button" className="play" aria-label="Play video" onClick={() => setPlaying(true)}>
                        ▶
                      </button>
                    )}
                  </>
                )}
              </div>
              <div className="detail-title">
                <h2>{active.title}</h2>
                {active.url ? (
                  <a href={active.url} target="_blank" rel="noreferrer">
                    {displayedKind === 'article' ? 'Read article' : 'Open resource'}
                    <img className="icon icon-ext" src="/icons/arrow-up-right.svg" width={9} height={9} alt="" />
                  </a>
                ) : (
                  <span className="muted">Link to come</span>
                )}
              </div>
              <dl className="meta">
                <div>
                  <dt>Author</dt>
                  <dd>{active.author}</dd>
                </div>
                <div>
                  <dt>Link</dt>
                  <dd>
                    {active.url ? (
                      <a href={active.url} target="_blank" rel="noreferrer">
                        {host(active.url)}
                      </a>
                    ) : (
                      'Link to come'
                    )}
                  </dd>
                </div>
                <div className="note">
                  <dt>Personal note</dt>
                  <dd>{active.note || <span className="muted">Note to come</span>}</dd>
                </div>
              </dl>
              {active.youtubeId && (
                <a className="watch" href={active.url} target="_blank" rel="noreferrer">
                  Watch on YouTube
                  <img className="icon icon-ext" src="/icons/arrow-up-right.svg" width={9} height={9} alt="" />
                </a>
              )}
            </div>
          </aside>
        </div>
      </section>

      <div className={`intro ${bubble ? 'expanded' : ''}`}>
        <div className="intro-surface">
          <div className="intro-head" aria-hidden={!bubble}>
            <strong>Why I made this</strong>
            <button
              type="button"
              className="intro-close"
              aria-label="Minimise intro video"
              tabIndex={bubble ? 0 : -1}
              onClick={closeBubble}
            >
              ×
            </button>
          </div>
          <video
            ref={introRef}
            className="intro-video"
            src="/media/intro.mp4"
            autoPlay
            muted={!bubble}
            loop={!bubble}
            playsInline
            controls={bubble}
            preload="auto"
            aria-label="Why I made this intro video"
          />
        </div>
        <button
          type="button"
          className="intro-poster"
          aria-label="Why I made this — expand video with sound"
          tabIndex={bubble ? -1 : 0}
          aria-hidden={bubble}
          onClick={openBubble}
        >
          <svg aria-hidden="true" viewBox="0 0 256 256" fill="currentColor">
            <path d="M200,80v32a8,8,0,0,1-16,0V88H160a8,8,0,0,1,0-16h32A8,8,0,0,1,200,80ZM96,168H72V144a8,8,0,0,0-16,0v32a8,8,0,0,0,8,8H96a8,8,0,0,0,0-16ZM232,56V200a16,16,0,0,1-16,16H40a16,16,0,0,1-16-16V56A16,16,0,0,1,40,40H216A16,16,0,0,1,232,56ZM216,200V56H40V200H216Z" />
          </svg>
        </button>
      </div>

      <footer>Made to be read slowly.</footer>
    </main>
  );
}
