import { useState } from 'react';
import { ArrowRight, Sun, Antenna, Wifi, Building } from 'lucide-react';
import { PageHead } from '@/components/shell';

const SPOTS = [
  { id: 'east', name: 'Upstairs East Window', mbps: 212, x: 380, y: 112 },
  { id: 'kitchen', name: 'Kitchen Window', mbps: 96, x: 380, y: 222 },
  { id: 'hall', name: 'Upstairs Hall', mbps: 71, x: 210, y: 112 },
  { id: 'living', name: 'Living Room Shelf', mbps: 48, x: 150, y: 222 },
  { id: 'base', name: 'Basement', mbps: 11, x: 260, y: 312 },
];
const shade = (m: number) => {
  const t = Math.min(1, m / 212);
  return `hsl(${Math.round(22 + t * 8)} ${Math.round(35 + t * 60)}% ${Math.round(20 + t * 36)}%)`;
};

export default function HomeApp() {
  const [cur, setCur] = useState('living');
  const spot = SPOTS.find((s) => s.id === cur)!;
  const start = SPOTS.find((s) => s.id === 'living')!;
  const best = SPOTS[0];
  const delta = spot.mbps - start.mbps;
  return (
    <div>
      <PageHead eyebrow="SignalScore Home / 5G gateway placement" title={<>Same plan.<br /><span className="text-teal">4.4x</span> the speed.</>} sub="Most 5G home gateways sit on the wrong shelf. Click any spot in the house to move yours and see what you would actually get." />
      <div className="mx-auto max-w-7xl px-4 md:px-6 grid lg:grid-cols-[1.4fr_1fr] gap-6">
        <div className="panel-ink p-4 md:p-6">
          <svg viewBox="0 0 480 370" className="w-full h-auto">
            <polygon points="60,70 240,10 420,70" fill="hsl(220 12% 16%)" stroke="hsl(220 12% 28%)" />
            <g stroke="hsl(220 14% 7%)" strokeWidth="2">
              <rect x="60" y="70" width="240" height="90" fill={shade(71)} />
              <rect x="300" y="70" width="120" height="90" fill={shade(212)} />
              <rect x="60" y="160" width="200" height="100" fill={shade(48)} />
              <rect x="260" y="160" width="160" height="100" fill={shade(96)} />
              <rect x="60" y="260" width="360" height="80" fill={shade(11)} />
            </g>
            <rect x="416" y="90" width="8" height="40" fill="hsl(0 0% 94%)" />
            <rect x="416" y="190" width="8" height="36" fill="hsl(0 0% 94%)" />
            <text x="470" y="60" fontSize="10" fill="hsl(24 94% 54%)" fontFamily="JetBrains Mono" textAnchor="end">TOWER EAST</text>
            <path d="M440 70 L470 40" stroke="hsl(24 94% 54%)" strokeDasharray="3 3" />
            {SPOTS.map((s) => (
              <g key={s.id} onClick={() => setCur(s.id)} className="cursor-pointer" data-testid={`spot-${s.id}`}>
                <circle cx={s.x} cy={s.y} r={cur === s.id ? 16 : 10} fill={cur === s.id ? 'hsl(220 14% 7%)' : 'hsl(0 0% 98% / .9)'} stroke="hsl(24 94% 54%)" strokeWidth="2" style={{ transition: 'r .25s' }} />
                {cur === s.id && <circle cx={s.x} cy={s.y} r="24" fill="none" stroke="hsl(24 94% 54%)" className="pulse-dot" />}
                <text x={s.x} y={s.y + 32} textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono" fontWeight="700" fill="hsl(0 0% 98%)">{s.mbps} Mbps</text>
              </g>
            ))}
          </svg>
          <div className="text-sm text-[hsl(220_9%_70%)] mt-2">Gateway at: <span className="text-amber font-semibold" data-testid="text-current-spot">{spot.name}</span></div>
        </div>
        <div className="flex flex-col gap-4">
          <div className="panel p-6">
            <div className="eyebrow">Before / after</div>
            <div className="flex items-center gap-4 mt-3">
              <div><div className="tnum text-3xl font-bold text-muted-foreground">{start.mbps}</div><div className="text-xs">Living Room Shelf</div></div>
              <ArrowRight className="text-teal" />
              <div><div className="tnum text-5xl font-bold text-ink" data-testid="text-after-mbps">{spot.mbps}</div><div className="text-xs">{spot.name}</div></div>
            </div>
            <div className={`mt-3 tnum text-sm font-bold ${delta >= 0 ? 'text-teal' : 'text-destructive'}`}>{delta >= 0 ? '+' : ''}{delta} Mbps ({((spot.mbps / start.mbps) * 100 - 100).toFixed(0)}%)</div>
          </div>
          <div className="rounded-lg bg-amber p-6 text-ink">
            <div className="eyebrow !text-ink/70">One clear recommendation</div>
            <div className="font-display text-3xl font-extrabold mt-1" data-testid="text-recommendation">Put it in the upstairs east window.</div>
            <p className="text-sm mt-2">Faces the tower, one wall of glass, {best.mbps} Mbps measured. {cur !== best.id && <button className="underline font-semibold" onClick={() => setCur(best.id)} data-testid="button-apply-best">Move it there</button>}</p>
          </div>
          <div className="panel p-5">
            <div className="eyebrow mb-3">Carrier comparison at best window</div>
            {[['Carrier A', 212], ['Carrier C', 164], ['Carrier B', 58]].map(([n, v]) => (
              <div key={n} className="flex items-center gap-3 py-1"><span className="w-20 text-sm font-semibold">{n}</span><div className="flex-1 h-3 bg-muted rounded-full overflow-hidden"><div className="h-full" style={{ width: `${(Number(v) / 212) * 100}%`, background: shade(Number(v)) }} /></div><span className="tnum text-xs w-16 text-right">{v} Mbps</span></div>
            ))}
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 md:px-6 mt-14">
        <h2 className="text-3xl font-extrabold text-ink mb-5">If the window is not enough</h2>
        <div className="grid md:grid-cols-[1.3fr_1fr_1fr] gap-4">
          {[{ i: Sun, t: 'Window mount', p: '$39', d: 'Suction bracket keeps the gateway against the east glass. Typical gain 20-40 Mbps over a sill.' }, { i: Antenna, t: 'Outdoor antenna', p: '$129', d: 'MIMO panel on the eave, cabled inside. For homes with low-E glass or no tower-facing window.' }, { i: Wifi, t: 'Mesh Wi-Fi', p: '$179', d: 'Gateway stays in the window; mesh carries the speed to the basement office.' }].map((h) => (
            <div key={h.t} className="panel p-6">
              <h.i className="text-teal" /><div className="flex justify-between mt-3"><div className="font-bold">{h.t}</div><div className="tnum text-sm">{h.p}</div></div>
              <p className="text-sm text-muted-foreground mt-2">{h.d}</p>
            </div>
          ))}
        </div>
        <div className="panel-ink mt-8 p-8 grid md:grid-cols-[auto_1fr] gap-6 items-center">
          <Building size={40} className="text-amber" />
          <div>
            <div className="eyebrow !text-amber">White-label for ISPs</div>
            <h3 className="text-2xl font-extrabold mt-1">Ship SignalScore Home under your brand.</h3>
            <p className="text-[hsl(220_9%_72%)] mt-2 max-w-2xl">Fixed wireless providers embed the placement simulator in onboarding. Fewer truck rolls, fewer "slow internet" tickets in week one, and placement data that maps where your coverage really lands indoors.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
