import { useEffect, useState } from 'preact/hooks';
import { LocationProvider, Router, Route, lazy, ErrorBoundary, useLocation } from 'preact-iso';
import { useApi } from './api/client';
import type { Freshness } from './api/types';
import { CommandPalette } from './ui/CommandPalette';
import { PageBoundary } from './ui/PageBoundary';
import { AUTHOR } from './lib/author';
import { density, themePref, type ThemePref } from './lib/prefs';
import { longDate } from './lib/format';
import { reloadOnce, watchBuild, withReload } from './lib/notices';
import { onGeneration } from './api/client';
import { useCarry } from './scope/scope';

// A page whose code chunk is gone after a deploy reloads once (lib/notices.ts).
const Market = lazy(withReload(() => import('./pages/Market')));
const Company = lazy(withReload(() => import('./pages/company')));
const Firms = lazy(withReload(() => import('./pages/Firms')));
const Funds = lazy(withReload(() => import('./pages/Funds')));
const Firm = lazy(withReload(() => import('./pages/firm')));
const Fund = lazy(withReload(() => import('./pages/fund')));
const Activity = lazy(withReload(() => import('./pages/Activity')));
const Explore = lazy(withReload(() => import('./pages/Explore')));
const Sectors = lazy(withReload(() => import('./pages/Sectors')));
const SectorDetail = lazy(withReload(() => import('./pages/sectors/Detail')));
const Tracked = lazy(withReload(() => import('./pages/Tracked')));
const Compare = lazy(withReload(() => import('./pages/Compare')));
const About = lazy(withReload(() => import('./pages/About')));
const Status = lazy(withReload(() => import('./pages/Status')));
const NotFound = lazy(withReload(() => import('./pages/NotFound')));
// Vite's own preload of a chunk's dependencies failed: the same recovery.
if (typeof window !== 'undefined')
  window.addEventListener('vite:preloadError', e => {
    if (reloadOnce()) e.preventDefault();
  });

// Home first, then the most-used views (review 2026-10-15 W2). The section is
// "Data" so no item shares its name with the heading above it.
const NAV: { href: string; label: string; match: (p: string) => boolean }[] = [
  { href: '/', label: 'Market', match: p => p === '/' },
  { href: '/firms', label: 'Firms', match: p => p.startsWith('/firm') },
  { href: '/funds', label: 'Funds', match: p => p.startsWith('/fund') },
  { href: '/sectors', label: 'Sectors', match: p => p.startsWith('/sectors') },
  { href: '/activity', label: "What's new", match: p => p.startsWith('/activity') },
  { href: '/explore', label: 'Explore', match: p => p.startsWith('/explore') },
  { href: '/compare', label: 'Compare', match: p => p.startsWith('/compare') },
  { href: '/watchlist', label: 'Watchlist', match: p => p.startsWith('/watchlist') || p.startsWith('/tracked') },
];
const MORE = [
  { href: '/about', label: 'About' },
  { href: '/status', label: 'Status' },
];

// The views that read a date keep the one in use; What's new has its own dates.
const DATED = new Set(['/', '/firms', '/funds', '/sectors', '/explore', '/compare', '/watchlist']);

function Sidebar() {
  const { path } = useLocation();
  const carry = useCarry();
  return (
    <aside class="sidebar">
      <a class="brandmark" href="/" style={{ textDecoration: 'none' }}>
        <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true">
          <rect width="32" height="32" rx="6" fill="#1a3557" />
          <path
            d="M7 22 L14 12 L19 18 L25 8"
            stroke="#e0b64a"
            stroke-width="2.6"
            fill="none"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span>Vantage</span>
      </a>
      <nav class="nav" aria-label="Main">
        <div class="nav-section">Data</div>
        {NAV.map(n => (
          <a
            key={n.href}
            href={DATED.has(n.href) ? carry(n.href) : n.href}
            aria-current={n.match(path) ? 'page' : undefined}
          >
            {n.label}
          </a>
        ))}
        <div class="nav-section">More</div>
        {MORE.map(n => (
          <a key={n.href} href={n.href} aria-current={path === n.href ? 'page' : undefined}>
            {n.label}
          </a>
        ))}
      </nav>
      <div class="sidebar-foot">
        Private holdings and marks from SEC N-PORT filings. Every number links to its filing. Not investment advice.
      </div>
    </aside>
  );
}

function MobileNav() {
  const { path } = useLocation();
  const carry = useCarry();
  return (
    <nav class="mobile-nav" aria-label="Main">
      {NAV.map(n => (
        <a
          key={n.href}
          href={DATED.has(n.href) ? carry(n.href) : n.href}
          aria-current={n.match(path) ? 'page' : undefined}
        >
          {n.label}
        </a>
      ))}
      {/* phones have no sidebar: About and Status stay one tap away (review N1) */}
      {MORE.map(n => (
        <a key={n.href} href={n.href} aria-current={path === n.href ? 'page' : undefined}>
          {n.label}
        </a>
      ))}
    </nav>
  );
}

// The last warehouse job, when it needs attention (Codex verification V05): the
// data version alone cannot show a running, failed or warning job. A job whose
// process ended mid-run is 'interrupted' (lib/warehouse/job-state.js).
function JobPill({ job }: { job: Freshness['job'] }) {
  if (!job) return null;
  const [tone, text, title] =
    job.status === 'running'
      ? ['info', 'Job running', `${job.kind} started ${job.startedAt}`]
      : job.status === 'failed' || job.status === 'interrupted'
        ? [
            'neg',
            job.status === 'failed' ? 'Last job failed' : 'Last job interrupted',
            `${job.kind}: ${job.error ?? job.status}; the data shown is the last published generation`,
          ]
        : job.warning
          ? ['warn', 'Published with warnings', `${job.kind}: ${job.warning}`]
          : [null, null, null];
  if (!tone) return null;
  return (
    <span class={`badge ${tone}`} role="status" title={title ?? undefined}>
      {text}
    </span>
  );
}

function Topbar({ onSearch }: { onSearch: () => void }) {
  const fresh = useApi<Freshness>('/api/freshness');
  const f = fresh.data;
  const cycle: Record<ThemePref, ThemePref> = { system: 'light', light: 'dark', dark: 'system' };
  return (
    <header class="topbar">
      {/* its name is its visible text, which a voice user can say (WCAG 2.5.3, review F-15) */}
      <button class="search-trigger" type="button" onClick={onSearch} aria-keyshortcuts="Meta+K Control+K">
        <span aria-hidden="true">⌕</span>
        <span>Search companies, funds, firms…</span>
        <span class="spacer" />
        <kbd>⌘K</kbd>
      </button>
      <span class="spacer" />
      <JobPill job={f?.job} />
      {f && (
        <span
          class="muted small hide-sm"
          title={`SEC bulk data through ${f.latestBulkQuarter}, then the nightly EDGAR catch-up. The newest mark is the latest mark date of any private holding; funds file 30 to 60 days after it.`}
        >
          Filings to {longDate(f.newestFilingDate)}
          {f.newestPrivateMark ? ` · newest mark ${longDate(f.newestPrivateMark)}` : ''}
        </span>
      )}
      {/* a toggle names what it controls and says whether it is on (review N6) */}
      <button
        class="btn sm ghost hide-sm"
        type="button"
        aria-pressed={density.value === 'compact'}
        onClick={() => (density.value = density.value === 'compact' ? 'comfortable' : 'compact')}
        title="Tighter table rows"
      >
        Compact rows
      </button>
      <button
        class="btn sm ghost hide-sm"
        type="button"
        onClick={() => (themePref.value = cycle[themePref.value])}
        aria-label={`Theme: ${themePref.value}. Switch to ${cycle[themePref.value]}`}
        title={`Theme: ${themePref.value}. Click for ${cycle[themePref.value]} (system follows your device)`}
      >
        Theme: {themePref.value}
      </button>
    </header>
  );
}

// Notices for an open tab (P9): a new deploy offers a reload; a new data
// version (the nightly refresh) is said once, quietly. The data itself updates
// on its own (api/client.ts re-fetches every answer on a new generation).
function Notices() {
  const [newBuild, setNewBuild] = useState(false);
  const [dataNote, setDataNote] = useState<string | null>(null);
  useEffect(() => watchBuild(() => setNewBuild(true)), []);
  useEffect(
    () =>
      onGeneration(() => {
        fetch('/api/freshness', { cache: 'no-store', headers: { Accept: 'application/json' } })
          .then(r => r.json())
          .then((f: Freshness) => setDataNote(`Data updated: filings through ${longDate(f.newestFilingDate)}.`))
          .catch(() => setDataNote('Data updated.'));
      }),
    []
  );
  useEffect(() => {
    if (!dataNote) return;
    const t = setTimeout(() => setDataNote(null), 8000);
    return () => clearTimeout(t);
  }, [dataNote]);
  if (!newBuild && !dataNote) return null;
  return (
    <div class="toasts" role="status" aria-live="polite">
      {newBuild && (
        <div class="toast">
          <span>A new version of Vantage is available.</span>
          <button class="btn sm" type="button" onClick={() => window.location.reload()}>
            Reload
          </button>
          <button class="btn sm ghost" type="button" aria-label="Dismiss" onClick={() => setNewBuild(false)}>
            ✕
          </button>
        </div>
      )}
      {dataNote && (
        <div class="toast">
          <span>{dataNote}</span>
          <button class="btn sm ghost" type="button" aria-label="Dismiss" onClick={() => setDataNote(null)}>
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

// Phones have no room for the header's freshness chip: one line at the top of
// the page says the same (review 2026-10-15 N9). Hidden above 860 px.
function MobileFreshness() {
  const f = useApi<Freshness>('/api/freshness').data;
  if (!f?.newestFilingDate) return null;
  return (
    <p class="fresh-sm muted small">
      Filings to {longDate(f.newestFilingDate)}
      {f.newestPrivateMark ? ` · newest mark ${longDate(f.newestPrivateMark)}` : ''}
    </p>
  );
}

// The watchlist page was /tracked until the 2026-10-15 review: an old in-app link
// moves to it with its query (the server redirects a fresh visit, server.js).
function TrackedMoved() {
  const { route } = useLocation();
  useEffect(() => route(`/watchlist${window.location.search}`, true), [route]);
  return null;
}

function Shell() {
  const { path } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.('input, textarea, select, [contenteditable]');
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div class="shell">
      {/* keyboard users jump past the nav (review 2026-10-15 accessibility) */}
      <a class="skip-link" href="#main">
        Skip to content
      </a>
      <Sidebar />
      <Topbar onSearch={() => setOpen(true)} />
      <main class="main" id="main" tabIndex={-1}>
        <div class="page">
          <MobileFreshness />
          <PageBoundary path={path}>
            <ErrorBoundary>
              <Router>
                <Route path="/" component={Market} />
                <Route path="/company/:slug" component={Company} />
                <Route path="/name/:key" component={Company} />
                <Route path="/firms" component={Firms} />
                <Route path="/funds" component={Funds} />
                <Route path="/firm/:id" component={Firm} />
                <Route path="/fund/:key" component={Fund} />
                <Route path="/activity" component={Activity} />
                <Route path="/explore" component={Explore} />
                <Route path="/sectors" component={Sectors} />
                <Route path="/sectors/:level/:code" component={SectorDetail} />
                <Route path="/watchlist" component={Tracked} />
                <Route path="/tracked" component={TrackedMoved} />
                <Route path="/compare" component={Compare} />
                <Route path="/about" component={About} />
                <Route path="/status" component={Status} />
                <Route default component={NotFound} />
              </Router>
            </ErrorBoundary>
          </PageBoundary>
        </div>
        <footer class="site-foot">
          <a href="/about">About</a>
          <a href="/status">Data status</a>
          {/* the author line, the same on About and in the README (review 2026-10-15 W4) */}
          <span>
            Built by{' '}
            <a href={AUTHOR.site} target="_blank" rel="noopener noreferrer" aria-label={`${AUTHOR.name}'s website`}>
              {AUTHOR.name}
            </a>{' '}
            ·{' '}
            <a
              href={AUTHOR.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${AUTHOR.name} on LinkedIn`}
            >
              LinkedIn
            </a>
          </span>
          <a href={AUTHOR.source} target="_blank" rel="noopener noreferrer">
            Source code on GitHub
          </a>
          <span>From public SEC filings. Not investment advice.</span>
        </footer>
      </main>
      <MobileNav />
      <CommandPalette open={open} onClose={() => setOpen(false)} />
      <Notices />
    </div>
  );
}

export function App() {
  return (
    <LocationProvider>
      <Shell />
    </LocationProvider>
  );
}
