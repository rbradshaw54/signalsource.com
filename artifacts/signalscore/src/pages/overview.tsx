import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { ArrowRight, ShieldCheck, Smartphone, Radar, Router, Cpu, BadgeCheck } from 'lucide-react';
import { useGetPlatformSummary } from '@workspace/api-client-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { ScoreChip, Sk, ErrorBox } from '@/components/shell';
import { band, scoreColor, scoreText, draftScore } from '@/lib/signal';

const NETWORKS = ['Private Network', 'Carrier A', 'Carrier B', 'Carrier C'] as const;
type Net = (typeof NETWORKS)[number];
const FLOORS = ['Floor 5', 'Floor 4', 'Floor 3', 'Floor 2', 'Floor 1', 'Garage'];
const ROOMS = ['West Office', 'Conference', 'Core / Lifts', 'East Suite'];

const DATA: Record<Net, number[][]> = {
  'Private Network': [[88, 91, 79, 93], [86, 89, 74, 90], [84, 87, 71, 92], [82, 85, 69, 88], [80, 83, 66, 86], [61, 64, 52, 67]],
  'Carrier A': [[78, 72, 49, 84], [74, 66, 44, 80], [69, 61, 38, 76], [63, 55, 33, 71], [58, 49, 27, 64], [17, 12, 6, 21]],
  'Carrier B': [[62, 54, 31, 68], [57, 48, 27, 63], [51, 43, 22, 59], [46, 37, 19, 52], [41, 33, 14, 47], [9, 6, 3, 11]],
  'Carrier C': [[71, 77, 58, 66], [68, 73, 53, 61], [64, 70, 48, 58], [60, 66, 44, 55], [54, 61, 39, 50], [28, 31, 19, 26]],
};

function BuildingExplorer() {
  const [net, setNet] = useState<Net>('Private Network');
  const [hover, setHover] = useState<{ f: number; r: number } | null>(null);
  const grid = DATA[net];
  const stats = useMemo(() => {
    const all = grid.flat();
    const avg = all.reduce((a, b) => a + b, 0) / all.length;
    const cov = (all.filter((s) => s >= 50).length / all.length) * 100;
    const floorAvgs = grid.map((row) => row.reduce((a, b) => a + b, 0) / row.length);
    const weakest = floorAvgs.indexOf(Math.min(...floorAvgs));
    return { avg, cov, weakest, floorAvgs };
  }, [grid]);

  const W = 560, floorH = 62, top = 60, left = 40, roomW = (W - left * 2) / 4;
  return (
    <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6">
      <div className="panel-ink p-4 md:p-6 overflow-hidden relative">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="eyebrow !text-[hsl(180_15%_60%)]">Cutaway / 1200 Harbor Exchange</div>
          <div className="flex flex-wrap gap-1 bg-[hsl(190_40%_16%)] p-1 rounded-md">
            {NETWORKS.map((n) => (
              <button key={n} onClick={() => setNet(n)} data-testid={`button-network-${n.replace(/\s/g, '-').toLowerCase()}`}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${net === n ? 'bg-amber text-ink' : 'text-[hsl(180_15%_70%)] hover:text-white'}`}>{n}</button>
            ))}
          </div>
        </div>
        <svg viewBox={`0 0 ${W} ${top + floorH * 6 + 30}`} className="w-full h-auto" role="img" aria-label="Building cutaway">
          <polygon points={`${left - 10},${top} ${W / 2},${top - 48} ${W - left + 10},${top}`} fill="hsl(190 40% 16%)" stroke="hsl(190 40% 28%)" />
          <line x1={W / 2} y1={top - 48} x2={W / 2} y2={top - 72} stroke="hsl(41 96% 56%)" strokeWidth="2" />
          <circle cx={W / 2} cy={top - 74} r="4" fill="hsl(41 96% 56%)" className="pulse-dot" />
          {grid.map((row, f) => row.map((s, r) => {
            const x = left + r * roomW, y = top + f * floorH;
            const isH = hover?.f === f && hover?.r === r;
            return (
              <g key={`${f}-${r}`} onMouseEnter={() => setHover({ f, r })} onMouseLeave={() => setHover(null)} className="cursor-crosshair">
                <rect x={x + 2} y={y + 2} width={roomW - 4} height={floorH - 4} rx="2"
                  fill={scoreColor(s)} style={{ transition: 'fill .6s cubic-bezier(.2,.7,.2,1)' }}
                  stroke={isH ? 'hsl(44 50% 96%)' : 'hsl(192 55% 9%)'} strokeWidth={isH ? 2 : 1} />
                <rect x={x + 10} y={y + 12} width="18" height="14" fill="hsl(192 55% 9% / .25)" />
                <text x={x + roomW - 10} y={y + floorH - 12} textAnchor="end" fontFamily="JetBrains Mono" fontWeight="700" fontSize="16" fill={scoreText(s)}>{s}</text>
              </g>
            );
          }))}
          {FLOORS.map((f, i) => (
            <text key={f} x={left - 8} y={top + i * floorH + floorH / 2 + 4} textAnchor="end" fontSize="9" fontFamily="JetBrains Mono" fill="hsl(180 15% 60%)">{i === 5 ? 'G' : 5 - i}</text>
          ))}
          <rect x={left - 10} y={top + floorH * 6} width={W - left * 2 + 20} height="6" fill="hsl(190 40% 24%)" />
        </svg>
        <div className="mt-3 flex items-center gap-3 text-xs text-[hsl(180_15%_70%)]">
          <span className="font-mono">1</span>
          <div className="h-2 flex-1 rounded-full" style={{ background: `linear-gradient(90deg, ${scoreColor(0)}, ${scoreColor(35)}, ${scoreColor(65)}, ${scoreColor(100)})` }} />
          <span className="font-mono">100</span>
        </div>
        <div className="mt-2 h-5 text-sm font-mono text-amber" data-testid="text-room-hover">
          {hover ? `${FLOORS[hover.f]} / ${ROOMS[hover.r]} : ${grid[hover.f][hover.r]} (${band(grid[hover.f][hover.r])})` : 'Hover a room for its measured score'}
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <div className="panel p-6 flex items-center gap-5">
          <ScoreChip score={Math.round(stats.avg)} size="lg" testId="text-building-avg" />
          <div>
            <div className="eyebrow">Building average / {net}</div>
            <div className="font-display text-3xl font-extrabold text-ink">{band(stats.avg)}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="panel p-5"><div className="eyebrow">Coverage (score 50+)</div><div className="tnum text-3xl font-bold mt-1" data-testid="text-coverage">{stats.cov.toFixed(1)}%</div></div>
          <div className="panel p-5"><div className="eyebrow">Weakest floor</div><div className="font-display text-2xl font-bold mt-1" data-testid="text-weakest-floor">{FLOORS[stats.weakest]}</div><div className="tnum text-xs text-muted-foreground">avg {stats.floorAvgs[stats.weakest].toFixed(1)}</div></div>
        </div>
        <div className="panel p-5">
          <div className="eyebrow mb-3">Floor by floor</div>
          {stats.floorAvgs.map((a, i) => (
            <div key={i} className="flex items-center gap-3 py-1">
              <span className="w-16 text-xs font-mono text-muted-foreground">{FLOORS[i]}</span>
              <div className="flex-1 h-2.5 bg-muted rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${a}%`, background: scoreColor(a), transition: 'width .6s, background .6s' }} />
              </div>
              <span className="tnum text-xs w-8 text-right">{a.toFixed(0)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Gauge({ value }: { value: number }) {
  const r = 80, c = Math.PI * r, off = c * (1 - value / 100);
  return (
    <svg viewBox="0 0 200 120" className="w-full max-w-[280px]">
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="hsl(var(--muted))" strokeWidth="16" strokeLinecap="round" />
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke={scoreColor(value)} strokeWidth="16" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={off} style={{ transition: 'stroke-dashoffset .4s, stroke .4s' }} />
      <text x="100" y="92" textAnchor="middle" fontFamily="JetBrains Mono" fontWeight="700" fontSize="38" fill="hsl(var(--ink))">{value}</text>
      <text x="100" y="114" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="10" letterSpacing="2" fill="hsl(var(--muted-foreground))">{band(value).toUpperCase()}</text>
    </svg>
  );
}

function Calculator() {
  const [rsrp, setRsrp] = useState(-92);
  const [sinr, setSinr] = useState(11);
  const [dl, setDl] = useState(84);
  const s = draftScore(rsrp, sinr, dl);
  const rows = [
    { label: 'RSRP', unit: 'dBm', w: 40, v: rsrp, set: setRsrp, min: -125, max: -70, sub: s.rsrp, id: 'rsrp' },
    { label: 'SINR', unit: 'dB', w: 30, v: sinr, set: setSinr, min: -5, max: 25, sub: s.sinr, id: 'sinr' },
    { label: 'Download', unit: 'Mbps', w: 30, v: dl, set: setDl, min: 1, max: 500, sub: s.speed, id: 'download' },
  ];
  return (
    <div className="panel p-6 md:p-8 grid md:grid-cols-[1fr_300px] gap-8 items-center">
      <div className="space-y-6">
        {rows.map((r) => (
          <div key={r.id}>
            <div className="flex justify-between items-baseline">
              <label className="font-semibold">{r.label} <span className="eyebrow ml-2">weight {r.w}%</span></label>
              <span className="tnum text-lg font-bold" data-testid={`text-${r.id}-value`}>{r.v} {r.unit}</span>
            </div>
            <input type="range" min={r.min} max={r.max} value={r.v} onChange={(e) => r.set(Number(e.target.value))}
              className="w-full accent-[hsl(187_68%_22%)] mt-2" data-testid={`slider-${r.id}`} />
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <div className="h-1.5 flex-1 bg-muted rounded-full overflow-hidden"><div className="h-full bg-teal" style={{ width: `${r.sub}%` }} /></div>
              <span className="tnum w-28 text-right">{r.sub.toFixed(0)} x {r.w}% = {(r.sub * r.w / 100).toFixed(1)}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col items-center" data-testid="text-draft-score">
        <Gauge value={s.total} />
        <p className="text-xs text-muted-foreground text-center mt-2">Draft score. Final scores require a full walk survey across every floor.</p>
      </div>
    </div>
  );
}

const DEVICES = [
  { icon: Smartphone, name: 'Android Phone', desc: 'Network-signal export via approved logging apps. Fastest path to a draft score.' },
  { icon: Radar, name: 'Third-party Scanner', desc: 'Ingest CSV exports from professional scanners. Device attribution preserved.' },
  { icon: Router, name: '5G Gateway', desc: 'Home internet gateways report window-by-window throughput for Home 5G.' },
];

const FAQ = [
  ['What does a score of 1-100 mean?', 'A weighted blend of measured RSRP (40%), SINR (30%) and download speed (30%), averaged room by room. 80+ is Excellent, 60+ Good, 40+ Fair, below that Poor.'],
  ['Who owns the survey data?', 'The building owner or the surveyor who uploaded it. Sharing is Private by default; owners choose Summary or Full visibility.'],
  ['Why do scores expire?', 'Networks change. A survey older than 12 months is flagged Retest Due and loses its Verified badge until re-measured.'],
  ['Can a carrier or landlord pay to improve a score?', 'No. Scores are computed only from measurements. The only way to raise a score is to fix the signal.'],
];

export default function Overview() {
  const sum = useGetPlatformSummary();
  const metrics = sum.data ? [
    ['Buildings surveyed', sum.data.totalBuildings],
    ['Surveys on record', sum.data.totalSurveys],
    ['Readings ingested', sum.data.totalReadings.toLocaleString()],
    ['Avg private score', sum.data.avgPrivateScore.toFixed(1)],
    ['Open opportunities', sum.data.openOpportunities],
    ['Watch locations', sum.data.watchLocations],
    ['Problem reports', sum.data.problemReportCount],
  ] : [];
  return (
    <div>
      <section className="mx-auto max-w-7xl px-4 md:px-6 pt-14 pb-10">
        <div className="eyebrow mb-4">Indoor wireless intelligence / est. by Autonomous Systems</div>
        <h1 className="font-display text-5xl md:text-8xl font-extrabold text-ink leading-[0.9] max-w-5xl">
          The Carfax for a building's <span className="relative inline-block"><span className="relative z-10">signal.</span><span className="absolute inset-x-0 bottom-1 md:bottom-3 h-4 md:h-7 bg-amber -z-0" /></span>
        </h1>
        <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl">Measured, room by room, on real devices. Cellular, private 5G / CBRS and 5G home internet, scored 1 to 100 and kept on record.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/repository" className="btn btn-primary" data-testid="link-hero-repository">Browse the repository <ArrowRight size={16} /></Link>
          <Link href="/portal" className="btn btn-ghost" data-testid="link-hero-portal">Upload a survey</Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 md:px-6"><BuildingExplorer /></section>

      <section className="mx-auto max-w-7xl px-4 md:px-6 mt-16">
        <div className="eyebrow mb-4">Live platform record</div>
        {sum.isLoading ? <div className="grid grid-cols-2 md:grid-cols-7 gap-3">{Array.from({ length: 7 }).map((_, i) => <Sk key={i} className="h-24" />)}</div>
          : sum.isError ? <ErrorBox onRetry={() => sum.refetch()} />
          : <div className="grid grid-cols-2 md:grid-cols-7 border-y border-ink/20">
              {metrics.map(([k, v], i) => (
                <div key={k as string} className={`py-5 px-3 ${i ? 'md:border-l border-ink/15' : ''}`}>
                  <div className="tnum text-3xl font-bold text-ink" data-testid={`text-metric-${i}`}>{v}</div>
                  <div className="text-xs text-muted-foreground mt-1">{k}</div>
                </div>
              ))}
            </div>}
      </section>

      <section className="mx-auto max-w-7xl px-4 md:px-6 mt-20">
        <div className="grid md:grid-cols-[1fr_2fr] gap-6 mb-6 items-end">
          <h2 className="text-4xl font-extrabold text-ink">Draft scoring calculator</h2>
          <p className="text-muted-foreground">Move the sliders to see exactly how a room is scored. No black box, no hidden multipliers.</p>
        </div>
        <Calculator />
      </section>

      <section className="mx-auto max-w-7xl px-4 md:px-6 mt-20">
        <h2 className="text-4xl font-extrabold text-ink mb-6">Hardware that does the measuring</h2>
        <div className="grid lg:grid-cols-[1.3fr_1fr] gap-6">
          <div className="panel-ink overflow-hidden grid md:grid-cols-2">
            <img src={`${import.meta.env.BASE_URL}images/xense.jpg`} alt="Autonomous Systems Xense survey unit" className="w-full h-full object-cover min-h-[280px]" data-testid="img-xense" />
            <div className="p-6 flex flex-col justify-between">
              <div>
                <div className="eyebrow !text-amber flex items-center gap-2"><Cpu size={14} /> Reference unit</div>
                <h3 className="text-3xl font-extrabold mt-2">Xense</h3>
                <p className="mt-3 text-sm text-[hsl(180_15%_75%)]">Autonomous Systems' six-antenna 5G NR and Wi-Fi 6 survey unit. Captures every band simultaneously while you walk the floor.</p>
              </div>
              <dl className="grid grid-cols-2 gap-3 mt-6 text-sm">
                {[['Antennas', '6'], ['Radios', '5G NR / Wi-Fi 6'], ['Bands', 'n41 n48 n77 n78'], ['Output', 'Signed CSV']].map(([k, v]) => (
                  <div key={k}><dt className="eyebrow !text-[hsl(180_15%_55%)]">{k}</dt><dd className="font-mono font-semibold">{v}</dd></div>
                ))}
              </dl>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            {DEVICES.map((d) => (
              <div key={d.name} className="panel p-5 flex gap-4 hover:-translate-y-0.5 transition-transform">
                <div className="h-11 w-11 rounded-md bg-ink text-amber grid place-items-center shrink-0"><d.icon size={20} /></div>
                <div><div className="font-bold">{d.name}</div><p className="text-sm text-muted-foreground">{d.desc}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 md:px-6 mt-20 grid lg:grid-cols-2 gap-6">
        <div className="panel p-0 overflow-hidden">
          <div className="bg-ink text-[hsl(44_40%_94%)] px-6 py-4 flex justify-between items-center">
            <div><div className="eyebrow !text-amber">Sample report</div><div className="font-display text-xl font-bold">88 Wharf Street, Building B</div></div>
            <ScoreChip score={82} />
          </div>
          <table className="w-full text-sm">
            <thead><tr className="eyebrow text-left"><th className="px-6 py-3">Network</th><th>RSRP</th><th>SINR</th><th>DL</th><th className="pr-6 text-right">Score</th></tr></thead>
            <tbody className="tnum">
              {[['Private 5G', -81, 18.4, 312, 91], ['Carrier A', -97, 9.1, 87, 64], ['Carrier B', -106, 4.2, 31, 41], ['Carrier C', -94, 11.7, 119, 70]].map((r) => (
                <tr key={r[0] as string} className="border-t border-border"><td className="px-6 py-2.5 font-sans font-semibold">{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td><td>{r[3]}</td><td className="pr-6 py-2"><div className="flex justify-end"><ScoreChip score={r[4] as number} size="sm" /></div></td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="panel p-8 flex flex-col items-center justify-center text-center">
          <div className="eyebrow mb-5">Verified listing badge</div>
          <div className="relative rounded-lg border-2 border-ink p-6 w-full max-w-sm bg-[hsl(var(--paper))]">
            <div className="absolute -top-3 left-6 bg-amber px-2 text-xs font-bold font-mono">VERIFIED / 2025-03</div>
            <div className="flex items-center gap-4">
              <BadgeCheck size={44} className="text-teal" />
              <div className="text-left">
                <div className="font-display text-2xl font-extrabold">Indoor Signal 82</div>
                <div className="text-sm text-muted-foreground">Measured on 6 floors / 1,412 readings</div>
              </div>
            </div>
          </div>
          <p className="text-sm text-muted-foreground mt-5 max-w-sm">Embed it on a listing. The badge links back to the public summary and expires automatically after 12 months.</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 md:px-6 mt-20 grid lg:grid-cols-[1fr_1.2fr] gap-10">
        <div className="panel-ink p-8">
          <ShieldCheck className="text-amber" size={32} />
          <h2 className="text-4xl font-extrabold mt-4">Nobody can buy a better score.</h2>
          <ul className="mt-6 space-y-3 text-[hsl(180_15%_78%)]">
            <li>Scores come only from measured readings with device attribution.</li>
            <li>Carriers, landlords and installers cannot sponsor, edit, or suppress results.</li>
            <li>Street addresses are never published. Owners choose what is shared.</li>
            <li>Every score carries a date and expires after 12 months.</li>
          </ul>
        </div>
        <div>
          <h2 className="text-3xl font-extrabold text-ink mb-4">Questions</h2>
          <Accordion type="single" collapsible>
            {FAQ.map(([q, a], i) => (
              <AccordionItem key={i} value={`q${i}`}>
                <AccordionTrigger className="text-left font-semibold" data-testid={`button-faq-${i}`}>{q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </div>
  );
}
