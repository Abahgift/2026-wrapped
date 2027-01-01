'use client';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { resources } from '../data/resources';

type Kind = 'article' | 'video';

export default function Home() {
  const [kind, setKind] = useState<Kind>('article');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('high-agency');
  const [displayedId, setDisplayedId] = useState('high-agency');
  const [platePhase, setPlatePhase] = useState<'idle' | 'exit' | 'enter'>('idle');
  const [playing, setPlaying] = useState(false);
  const [thumbTier, setThumbTier] = useState(0);
  const [dark, setDark] = useState(true);
  const [bubble, setBubble] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const introRef = useRef<HTMLVideoElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const swapTimerRef = useRef<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const tabRefs = useRef<Record<Kind, HTMLButtonElement | null>>({ article: null, video: null });

  const [rowRule, setRowRule] = useState<{ y: number; ready: boolean }>({ y: 0, ready: false });
  const [tabPill, setTabPill] = useState<{ x: number; w: number; ready: boolean }>({ x: 0, w: 0, ready: false });

  const normalizedQuery = query.trim().toLowerCase();

  const itemsByKind = useMemo(() => resources.filter((x) => x.type === kind), [kind]);

  const items = useMemo(() => {
    if (!normalizedQuery) return itemsByKind;
    return itemsByKind.filter((x) =>
      `${x.title} ${x.author} ${x.note} ${x.tag ?? ''}`.toLowerCase().includes(normalizedQuery)
    );
  }, [itemsByKind, normalizedQuery]);

  const otherKind: Kind = kind === 'article' ? 'video' : 'article';
  const otherMatches = useMemo(() => {
    if (!normalizedQuery) return 0;
    return resources.filter(
      (x) =>
        x.type === otherKind &&
        `${x.title} ${x.author} ${x.note} ${x.tag ?? ''}`.toLowerCase().includes(normalizedQuery)
    ).length;
  }, [otherKind, normalizedQuery]);

  const indexMap = useMemo(() => {
    const map: Record<string, string> = {};
    itemsByKind.forEach((r, idx) => {
      map[r.id] = String(idx + 1).padStart(2, '0');
    });
    return map;
  }, [itemsByKind]);

  const active = resources.find((x) => x.id === displayedId) ?? items[0] ?? resources[0];
  const displayedKind: Kind = active?.type ?? kind;
  const activeIssue =
    String(
      resources
        .filter((x) => x.type === displayedKind)
        .findIndex((x) => x.id === active.id) + 1
    ).padStart(2, '0');

  const prefersReducedMotion = useCallback(() => {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const selectResource = useCallback(
    (id: string) => {
      if (!id) return;
      setSelected(id);
      setPlaying(false);
      setThumbTier(0);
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
      const pool = resources.filter((x) => {
        if (x.type !== k) return false;
        if (!normalizedQuery) return true;
        return `${x.title} ${x.author} ${x.note} ${x.tag ?? ''}`.toLowerCase().includes(normalizedQuery);
      });
      const prev = pool.find((x) => x.id === selected);
      const nextId = prev?.id ?? pool[0]?.id ?? '';
      if (nextId) selectResource(nextId);
    },
    [kind, normalizedQuery, selected, selectResource]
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
    setDark(saved !== 'light');
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try {
      localStorage.setItem('wrapped-theme', dark ? 'dark' : 'light');
    } catch {}
  }, [dark]);

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (e.key === 'Escape') {
        if (target === searchRef.current) {
          if (query) setQuery('');
          else searchRef.current?.blur();
          return;
        }
        setBubble(false);
        setMobileOpen(false);
        return;
      }
      if (tag === 'BUTTON' || tag === 'VIDEO' || tag === 'INPUT' || items.length === 0) return;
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
  }, [items, query, selected, selectResource]);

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
        <div className="browse-bar">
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
          <span className="index-total">
            {normalizedQuery ? `${items.length} / ${itemsByKind.length}` : `${resources.length} total`}
          </span>
        </div>

        <div className="search-wrap">
          <input
            ref={searchRef}
            type="search"
            className="search-input"
            value={query}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              const q = next.trim().toLowerCase();
              const match = itemsByKind.find((x) =>
                !q || `${x.title} ${x.author} ${x.note} ${x.tag ?? ''}`.toLowerCase().includes(q)
              );
              if (match && match.id !== selected) selectResource(match.id);
            }}
            placeholder="Filter titles, authors, notes..."
            aria-label="Filter resources"
          />
          {query ? (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear filter"
              onClick={() => {
                setQuery('');
                searchRef.current?.focus();
              }}
            >
              ×
            </button>
          ) : (
            <kbd className="search-kbd" aria-hidden="true">/</kbd>
          )}
        </div>

        <div className="list" ref={listRef} role="listbox" aria-label={kind === 'article' ? 'Articles' : 'Videos'}>
          {items.length === 0 ? (
            <div className="empty-list">
              <p>No matching {kind === 'article' ? 'articles' : 'videos'}.</p>
              {otherMatches > 0 && (
                <button type="button" className="empty-switch" onClick={() => chooseKind(otherKind)}>
                  Show {otherMatches} matching {otherKind === 'article' ? 'articles' : 'videos'} ↗
                </button>
              )}
            </div>
          ) : (
            items.map((r) => (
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
                <span className="row-main">
                  <span className="row-num" aria-hidden="true">{indexMap[r.id]}</span>
                  <span className="row-title">{r.title}</span>
                </span>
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
            ))
          )}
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
            <button
              type="button"
              className="sheet-close"
              aria-label="Close details"
              onClick={(e) => {
                e.currentTarget.blur();
                setMobileOpen(false);
                rowRefs.current[selected]?.focus();
              }}
            >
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
                      <img
                        key={active.youtubeId}
                        src={`https://i.ytimg.com/vi/${active.youtubeId}/${thumbTier === 0 ? 'maxresdefault.jpg' : thumbTier === 1 ? 'sddefault.jpg' : 'hqdefault.jpg'}`}
                        alt=""
                        onError={() => setThumbTier((t) => (t < 2 ? t + 1 : t))}
                        onLoad={(e) => {
                          if (e.currentTarget.naturalWidth <= 120 && thumbTier < 2) {
                            setThumbTier((t) => t + 1);
                          }
                        }}
                      />
                    ) : active.thumb ? (
                      <img key={active.id} className="article-thumb" src={active.thumb} alt={active.title} />
                    ) : (
                      <div className="fallback">
                        <span className="fallback-issue" aria-hidden="true">{activeIssue}</span>
                        <span className="fallback-domain">
                          {active.url ? host(active.url) : displayedKind === 'article' ? 'READING NOTE' : 'RESOURCE'}
                        </span>
                        <strong>{active.title}</strong>
                        <small>{active.author === 'Unknown' ? 'Curated note' : active.author}</small>
                      </div>
                    )}
                    {active.youtubeId && (
                      <button type="button" className="play" aria-label="Play video" onClick={() => setPlaying(true)}>
                        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M6 4l15 8-15 8V4z" />
                        </svg>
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
                <div className="meta-author-row">
                  <dt>Author</dt>
                  <dd className="meta-author">
                    {active.authorImage && (
                      <img
                        className="author-avatar"
                        src={active.authorImage}
                        alt=""
                        width={32}
                        height={32}
                      />
                    )}
                    <span>{active.author}</span>
                  </dd>
                </div>
                <div>
                  <dt>Link</dt>
                  <dd>
                    {active.url ? (
                      <a href={active.url} target="_blank" rel="noreferrer">
                        {active.displayUrl || host(active.url)}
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
