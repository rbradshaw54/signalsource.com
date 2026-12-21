import { type ReactNode, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Menu, X } from 'lucide-react';
import { scoreColor, scoreText, band } from '@/lib/signal';

const NAV = [
  { href: '/', label: 'Overview' },
  { href: '/repository', label: 'Repository' },
  { href: '/perf', label: 'Perf Test' },
  { href: '/portal', label: 'Survey Portal' },
  { href: '/home-app', label: 'Home 5G' },
  { href: '/watch', label: 'Watch' },
  { href: '/alliance', label: 'Alliance' },
];

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" data-testid="link-home-logo">
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden>
        <rect x="1" y="1" width="28" height="28" rx="5" fill="hsl(var(--ink))" />
        <rect x="6" y="18" width="4" height="6" fill="hsl(220 9% 56%)" />
        <rect x="13" y="13" width="4" height="11" fill="hsl(28 89% 67%)" />
        <rect x="20" y="7" width="4" height="17" fill="hsl(var(--amber))" />
      </svg>
      <span className="font-display text-[1.15rem] font-extrabold tracking-tight text-ink">
        Signal<span className="text-teal">Score</span>
      </span>
    </Link>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-[100dvh] flex flex-col">
      <header className="sticky top-0 z-40 border-b border-border bg-[hsl(var(--paper)/0.85)] backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 md:px-6 h-16 flex items-center justify-between gap-6">
          <Logo />
          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((n) => {
              const active = n.href === '/' ? loc === '/' : loc.startsWith(n.href);
              return (
                <Link key={n.href} href={n.href} data-testid={`link-nav-${n.label.toLowerCase().replace(/\s/g, '-')}`}
                  className={`relative px-3 py-2 text-sm font-semibold rounded-md transition-colors ${active ? 'text-ink' : 'text-muted-foreground hover:text-ink'}`}>
                  {n.label}
                  {active && <span className="absolute left-3 right-3 -bottom-[13px] h-[3px] rounded-full bg-amber" />}
                </Link>
              );
            })}
          </nav>
          <div className="hidden md:flex items-center gap-2 eyebrow">
            <span className="h-2 w-2 rounded-full bg-amber pulse-dot" /> Independent record
          </div>
          <button className="md:hidden p-2" onClick={() => setOpen(!open)} data-testid="button-mobile-menu" aria-label="Menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {open && (
          <nav className="md:hidden border-t border-border px-4 py-2 flex flex-col">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="py-2.5 font-semibold text-ink">{n.label}</Link>
            ))}
          </nav>
        )}
      </header>
      <main key={loc} className="flex-1 rise">{children}</main>
      <footer className="mt-24 panel-ink rounded-none border-x-0 border-b-0">
        <div className="mx-auto max-w-7xl px-6 py-10 flex flex-col md:flex-row justify-between gap-6 text-sm">
          <div>
            <div className="font-display text-xl font-extrabold">SignalScore <span className="text-amber">/ Autonomous Systems</span></div>
            <p className="mt-2 max-w-md text-[hsl(220_9%_72%)]">The measured record of how wireless actually performs indoors and outdoors. Built by Autonomous Systems. Nobody can buy a better score.</p>
          </div>
          <div className="eyebrow !text-[hsl(220_9%_62%)]">Scores 1-100 / RSRP 40 / SINR 30 / Speed 30</div>
        </div>
      </footer>
    </div>
  );
}

export function PageHead({ eyebrow, title, sub, right }: { eyebrow: string; title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6 pt-12 pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
      <div className="max-w-3xl">
        <div className="eyebrow mb-3">{eyebrow}</div>
        <h1 className="text-4xl md:text-6xl font-extrabold text-ink leading-[0.95]">{title}</h1>
        {sub && <p className="mt-4 text-lg text-muted-foreground max-w-2xl">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function ScoreChip({ score, size = 'md', testId }: { score: number | null | undefined; size?: 'sm' | 'md' | 'lg'; testId?: string }) {
  const dims = size === 'lg' ? 'h-16 w-16 text-2xl' : size === 'sm' ? 'h-8 w-8 text-xs' : 'h-11 w-11 text-base';
  return (
    <div data-testid={testId} title={score == null ? 'No data' : band(score)}
      className={`${dims} shrink-0 rounded-md grid place-items-center font-mono font-bold`}
      style={{ background: scoreColor(score), color: scoreText(score), boxShadow: score != null && score >= 80 ? `0 0 0 1px hsl(142 70% 35% / .45), 0 6px 18px -6px ${scoreColor(score)}` : undefined }}>
      {score == null ? '--' : Math.round(score)}
    </div>
  );
}

export function Sk({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-muted ${className}`} />;
}

export function ErrorBox({ onRetry, label = 'Could not load data.' }: { onRetry: () => void; label?: string }) {
  return (
    <div className="panel p-6 text-center">
      <p className="text-sm text-muted-foreground">{label}</p>
      <button className="btn btn-ghost mt-3" onClick={onRetry} data-testid="button-retry">Retry</button>
    </div>
  );
}
