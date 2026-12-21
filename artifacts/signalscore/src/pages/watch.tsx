import { useMemo, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Zap, WifiOff, RotateCcw, Copy, Check } from 'lucide-react';
import {
  useListWatchLocations, getListWatchLocationsQueryKey, useListWatchEvents, getListWatchEventsQueryKey,
  useSimulateWatchEvent, useCreateInquiry, getGetPlatformSummaryQueryKey, type WatchSimulateInputEventType,
} from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { PageHead, Sk, ErrorBox } from '@/components/shell';

const RANGES = { '24h': 24, '7d': 28, '30d': 30 } as const;
type R = keyof typeof RANGES;
function series(r: R) {
  const n = RANGES[r];
  let seed = r === '24h' ? 7 : r === '7d' ? 13 : 29;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  return Array.from({ length: n }, (_, i) => {
    const dip = r === '24h' ? (i >= 17 && i <= 21 ? 0.45 : 1) : 1;
    return { t: r === '24h' ? `${String(i).padStart(2, '0')}:00` : r === '7d' ? `D${Math.floor(i / 4) + 1} ${(i % 4) * 6}h` : `Day ${i + 1}`, mbps: Math.round((170 + rnd() * 90) * dip) };
  });
}
const sevColor = { down: 'bg-destructive', warn: 'bg-amber', info: 'bg-teal' } as const;
const statColor = { ok: 'bg-teal', warn: 'bg-amber', down: 'bg-destructive' } as const;

function ReportBuilder() {
  const { toast } = useToast();
  const [f, setF] = useState({ business: 'Ferro & Sons Bakery', account: '8841-2290', provider: 'Metro Cable', plan: 300, bill: 189, ask: 'credit' as 'credit' | 'repair' | 'cancel' });
  const actual = 142.6;
  const text = `To ${f.provider} Business Support,\n\nAccount ${f.account} (${f.business}) pays $${f.bill}/mo for ${f.plan} Mbps. Independent SignalScore Watch measurements over the last 30 days average ${actual} Mbps (${((actual / f.plan) * 100).toFixed(1)}% of plan), with 3 recorded outages totalling 4h 12m.\n\n${f.ask === 'credit' ? `We request a prorated credit of $${(f.bill * (1 - actual / f.plan)).toFixed(2)} for undelivered service.` : f.ask === 'repair' ? 'We request a technician visit to repair the line within 5 business days.' : 'Given repeated under-delivery, we request cancellation without early termination fees.'}\n\nMeasurement log attached.\n${f.business}`;
  return (
    <div className="panel p-6">
      <div className="eyebrow mb-3">ISP provider report builder</div>
      <div className="grid sm:grid-cols-2 gap-3">
        <input className="field" value={f.business} onChange={(e) => setF({ ...f, business: e.target.value })} placeholder="Business name" data-testid="input-report-business" />
        <input className="field" value={f.account} onChange={(e) => setF({ ...f, account: e.target.value })} placeholder="Account #" data-testid="input-report-account" />
        <input className="field" value={f.provider} onChange={(e) => setF({ ...f, provider: e.target.value })} placeholder="Provider" data-testid="input-report-provider" />
        <div className="grid grid-cols-2 gap-3">
          <input className="field" type="number" value={f.plan} onChange={(e) => setF({ ...f, plan: Number(e.target.value) })} data-testid="input-report-plan" />
          <input className="field" type="number" value={f.bill} onChange={(e) => setF({ ...f, bill: Number(e.target.value) })} data-testid="input-report-bill" />
        </div>
      </div>
      <div className="seg mt-3">{(['credit', 'repair', 'cancel'] as const).map((a) => <button key={a} data-active={f.ask === a} onClick={() => setF({ ...f, ask: a })} data-testid={`button-ask-${a}`}>{a[0].toUpperCase() + a.slice(1)}</button>)}</div>
      <pre className="mt-4 whitespace-pre-wrap text-xs bg-muted p-4 rounded-md font-mono" data-testid="text-isp-report">{text}</pre>
      <button className="btn btn-primary mt-3" onClick={() => { navigator.clipboard.writeText(text); toast({ title: 'Report copied' }); }} data-testid="button-copy-isp-report"><Copy size={14} /> Copy report</button>
    </div>
  );
}

function DowntimeCalc() {
  const [rev, setRev] = useState(1450);
  const [hrs, setHrs] = useState(10);
  const [out, setOut] = useState(4.2);
  const cost = (rev / hrs) * out * 0.62;
  return (
    <div className="panel p-6">
      <div className="eyebrow mb-3">Downtime cost calculator</div>
      <div className="grid grid-cols-3 gap-3 text-sm">
        <label>Daily revenue $<input className="field mt-1" type="number" value={rev} onChange={(e) => setRev(Number(e.target.value))} data-testid="input-daily-revenue" /></label>
        <label>Open hours<input className="field mt-1" type="number" value={hrs} onChange={(e) => setHrs(Math.max(1, Number(e.target.value)))} data-testid="input-open-hours" /></label>
        <label>Outage hrs/mo<input className="field mt-1" type="number" step="0.1" value={out} onChange={(e) => setOut(Number(e.target.value))} data-testid="input-outage-hours" /></label>
      </div>
      <div className="mt-4 flex items-baseline gap-2"><span className="tnum text-4xl font-bold text-ink" data-testid="text-downtime-cost">${cost.toFixed(2)}</span><span className="text-sm text-muted-foreground">lost per month (card-only sales share 62%)</span></div>
    </div>
  );
}

function Trial() {
  const create = useCreateInquiry();
  const [f, setF] = useState({ name: '', company: '', email: '', buildingsCount: '1' });
  const [done, setDone] = useState<string | null>(null);
  const submit = (e: FormEvent) => { e.preventDefault(); create.mutate({ data: { inquiryType: 'watch_trial', ...f, interest: 'SignalScore Watch' } }, { onSuccess: (r) => setDone(r.message) }); };
  if (done) return <div className="panel-ink p-8"><Check className="text-amber" /><div className="font-display text-2xl font-bold mt-2">You are in.</div><p className="text-[hsl(180_15%_72%)] mt-1" data-testid="text-trial-success">{done}</p></div>;
  return (
    <form onSubmit={submit} className="panel-ink p-8 space-y-3">
      <div className="font-display text-2xl font-bold">Start a free month</div>
      <input required className="field !text-ink" placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} data-testid="input-trial-name" />
      <input required className="field !text-ink" placeholder="Business" value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} data-testid="input-trial-company" />
      <input required type="email" className="field !text-ink" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} data-testid="input-trial-email" />
      <select className="field !text-ink" value={f.buildingsCount} onChange={(e) => setF({ ...f, buildingsCount: e.target.value })} data-testid="select-trial-locations"><option value="1">1 location</option><option value="2">2 locations</option><option value="3+">3+ locations</option></select>
      {create.isError && <p className="text-sm text-amber">Could not submit. Try again.</p>}
      <button className="btn btn-amber w-full" disabled={create.isPending} data-testid="button-start-trial">{create.isPending ? 'Starting...' : 'Start Free Month'}</button>
    </form>
  );
}

export default function Watch() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [range, setRange] = useState<R>('24h');
  const data = useMemo(() => series(range), [range]);
  const locs = useListWatchLocations();
  const events = useListWatchEvents();
  const sim = useSimulateWatchEvent();
  const loc = locs.data?.[0];
  const run = (eventType: WatchSimulateInputEventType) => loc && sim.mutate({ id: loc.id, data: { eventType } }, {
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: getListWatchLocationsQueryKey() });
      qc.invalidateQueries({ queryKey: getListWatchEventsQueryKey() });
      qc.invalidateQueries({ queryKey: getGetPlatformSummaryQueryKey() });
      toast({ title: r.event.title, description: r.event.detail });
    },
  });
  const avg = data.reduce((a, b) => a + b.mbps, 0) / data.length;
  const plan = loc?.planMbps ?? 300;
  return (
    <div>
      <PageHead eyebrow="SignalScore Watch / small business monitoring" title={<>You pay for 300.<br />Here is what you get.</>} sub="A small sensor measures your connection around the clock, checks cell backup readiness, and writes the complaint letter for you." />
      <div className="mx-auto max-w-7xl px-4 md:px-6 space-y-6">
        <div className="grid lg:grid-cols-[1.6fr_1fr] gap-6">
          <div className="panel p-6">
            <div className="flex flex-wrap justify-between gap-3 items-center mb-4">
              <div><div className="eyebrow">Measured download vs plan</div><div className="tnum text-2xl font-bold">{avg.toFixed(1)} <span className="text-sm text-muted-foreground">avg Mbps / plan {plan}</span></div></div>
              <div className="seg">{(Object.keys(RANGES) as R[]).map((r) => <button key={r} data-active={range === r} onClick={() => setRange(r)} data-testid={`button-range-${r}`}>{r}</button>)}</div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="hsl(41 96% 56%)" stopOpacity={0.7} /><stop offset="100%" stopColor="hsl(41 96% 56%)" stopOpacity={0.05} /></linearGradient></defs>
                  <CartesianGrid stroke="hsl(184 20% 85%)" vertical={false} />
                  <XAxis dataKey="t" tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }} interval="preserveStartEnd" />
                  <YAxis domain={[0, 340]} tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }} width={36} />
                  <Tooltip contentStyle={{ background: 'hsl(192 62% 11%)', border: 0, color: '#f6f0dc', fontFamily: 'JetBrains Mono', fontSize: 12 }} />
                  <ReferenceLine y={plan} stroke="hsl(187 68% 22%)" strokeDasharray="5 4" label={{ value: `Plan ${plan}`, fontSize: 10, fill: 'hsl(187 68% 22%)', position: 'insideTopRight' }} />
                  <Area type="monotone" dataKey="mbps" stroke="hsl(36 90% 45%)" strokeWidth={2} fill="url(#g)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 space-y-2">
              {[['Paid for', plan, 'bg-ink'], ['Actually delivered', Math.round(avg), 'bg-amber']].map(([l, v, c]) => (
                <div key={l as string} className="flex items-center gap-3"><span className="w-36 text-sm">{l}</span><div className="flex-1 h-4 bg-muted rounded overflow-hidden"><div className={`h-full ${c}`} style={{ width: `${(Number(v) / plan) * 100}%`, transition: 'width .5s' }} /></div><span className="tnum text-sm w-20 text-right">{v} Mbps</span></div>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <div className="panel-ink p-6">
              <div className="eyebrow !text-amber">Live demo controls</div>
              {locs.isLoading ? <Sk className="h-20 mt-3 !bg-[hsl(190_40%_20%)]" /> : loc ? (
                <>
                  <div className="flex items-center gap-2 mt-2"><span className={`h-2.5 w-2.5 rounded-full ${statColor[loc.status]} pulse-dot`} /><span className="font-bold" data-testid="text-watch-status">{loc.name}: {loc.status.toUpperCase()}</span></div>
                  <p className="text-sm text-[hsl(180_15%_72%)]">{loc.statusDetail} / {loc.currentMbps} Mbps now</p>
                  <div className="grid grid-cols-1 gap-2 mt-4">
                    <button className="btn bg-destructive text-white" disabled={sim.isPending} onClick={() => run('outage')} data-testid="button-simulate-outage"><Zap size={14} /> Simulate Outage</button>
                    <button className="btn btn-amber" disabled={sim.isPending} onClick={() => run('slow_wifi')} data-testid="button-simulate-slow"><WifiOff size={14} /> Simulate Slow Wi-Fi</button>
                    <button className="btn bg-[hsl(190_40%_22%)] text-white" disabled={sim.isPending} onClick={() => run('restore')} data-testid="button-restore"><RotateCcw size={14} /> Restore Online</button>
                  </div>
                </>
              ) : <p className="text-sm mt-2">No locations configured.</p>}
            </div>
            <div className="panel p-5">
              <div className="eyebrow mb-3">Cell & 5G backup readiness</div>
              {[['Carrier A', 82, 'Ready'], ['Carrier C', 64, 'Ready'], ['Carrier B', 23, 'Weak']].map(([c, s, l]) => (
                <div key={c} className="flex items-center gap-3 py-1"><span className="w-20 text-sm font-semibold">{c}</span><div className="flex-1 h-2.5 bg-muted rounded-full overflow-hidden"><div className="h-full bg-teal" style={{ width: `${s}%` }} /></div><span className="text-xs w-12 text-right font-mono">{l}</span></div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="panel p-5">
            <div className="eyebrow mb-3">Alert log</div>
            {events.isLoading ? <div className="space-y-2">{[0, 1, 2].map((i) => <Sk key={i} className="h-12" />)}</div>
              : events.isError ? <ErrorBox onRetry={() => events.refetch()} />
              : (events.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">Quiet. No alerts recorded.</p>
              : <div className="max-h-80 overflow-y-auto space-y-1.5">{[...(events.data ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((e) => (
                <div key={e.id} className="flex gap-3 p-2.5 rounded-md hover:bg-muted rise" data-testid={`row-event-${e.id}`}>
                  <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${sevColor[e.severity]}`} />
                  <div className="flex-1"><div className="text-sm font-semibold">{e.title}</div><div className="text-xs text-muted-foreground">{e.detail}</div></div>
                  <span className="text-[10px] font-mono text-muted-foreground whitespace-nowrap">{new Date(e.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              ))}</div>}
          </div>
          <div className="panel p-5">
            <div className="eyebrow mb-3">Locations</div>
            {locs.isLoading ? <Sk className="h-40" /> : locs.isError ? <ErrorBox onRetry={() => locs.refetch()} /> : (
              <table className="w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1">Site</th><th>Now</th><th>Uptime 30d</th><th>Outages</th><th>Backup</th></tr></thead>
                <tbody className="tnum">{(locs.data ?? []).map((l) => (
                  <tr key={l.id} className="border-t border-border" data-testid={`row-location-${l.id}`}>
                    <td className="py-2 font-sans"><span className={`inline-block h-2 w-2 rounded-full mr-2 ${statColor[l.status]}`} />{l.name}</td>
                    <td>{l.currentMbps}/{l.planMbps}</td><td>{l.uptime30d}%</td><td>{l.outages30d}</td><td className="font-sans text-xs">{l.backupBestCarrier}</td>
                  </tr>))}</tbody></table>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6"><ReportBuilder /><DowntimeCalc /></div>

        <div className="grid lg:grid-cols-[1.5fr_1fr] gap-6 items-start">
          <div>
            <h2 className="text-3xl font-extrabold text-ink mb-4">Transparent pricing</h2>
            <div className="grid sm:grid-cols-3 gap-0 border border-ink/20 rounded-lg overflow-hidden">
              {[['Single location', '$15', '/mo', 'Sensor, 24/7 speed log, alerts, ISP reports.'], ['Multi-location', '$12', '/mo each', '3 or more sites, one dashboard, rollup reports.'], ['Backup check', '$5', '/mo add-on', 'Weekly cell & 5G failover readiness test by carrier.']].map(([t, p, u, d], i) => (
                <div key={t} className={`p-6 ${i === 1 ? 'bg-ink text-[hsl(44_40%_94%)]' : 'bg-[hsl(var(--paper))]'} ${i ? 'sm:border-l border-ink/20' : ''}`}>
                  <div className={`eyebrow ${i === 1 ? '!text-amber' : ''}`}>{t}</div>
                  <div className="mt-2"><span className="tnum text-4xl font-bold">{p}</span><span className="text-sm opacity-70"> {u}</span></div>
                  <p className="text-sm opacity-75 mt-2">{d}</p>
                </div>
              ))}
            </div>
          </div>
          <Trial />
        </div>
      </div>
    </div>
  );
}
