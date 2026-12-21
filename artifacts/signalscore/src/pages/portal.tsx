import { useMemo, useState, type ChangeEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Upload, FileText, Trash2, Copy, Download, Save, Radio, Send } from 'lucide-react';
import {
  useListSurveys, getListSurveysQueryKey, useCreateSurvey, useDeleteSurvey,
  useIngestDeviceReading, getListBuildingsQueryKey, getListOpportunitiesQueryKey, getGetPlatformSummaryQueryKey,
  type SurveyMetricRow, type StoredSurvey, type DeviceIngestInput, type DeviceIngestResult,
} from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { PageHead, ScoreChip, Sk, ErrorBox } from '@/components/shell';
import { draftScore, scoreColor, scoreText } from '@/lib/signal';

const SAMPLE_CSV = `network,floor,readings,rsrp_dbm,rsrp_weakest10_dbm,sinr_db,rsrq_db,download_mbps,upload_mbps,latency_ms,coverage_pct
Private Network,Floor 1,212,-84,-97,16.2,-9.1,288,61,18,97.4
Private Network,Floor 2,198,-86,-99,15.1,-9.6,264,58,19,96.1
Private Network,Floor 3,205,-89,-103,13.4,-10.2,231,52,21,93.8
Carrier A,Floor 1,212,-98,-112,8.7,-12.4,74,14,34,78.3
Carrier A,Floor 2,198,-101,-115,7.1,-13.0,61,11,37,71.9
Carrier A,Floor 3,205,-105,-119,4.9,-14.2,38,7,44,58.6
Carrier B,Floor 1,212,-108,-121,3.2,-15.1,24,4,52,47.2`;

const SAMPLE_REPORT = `Indoor Survey Summary - Ridgeline Medical Pavilion
Surveyed 2025-02-11 with Xense 6-antenna unit.
Floor 1 (Private Network): average RSRP -87 dBm, SINR 14.6 dB, RSRQ -9.8 dB, download 246 Mbps, upload 54 Mbps, latency 20 ms, coverage 95.2%.
Floor 2 (Private Network): average RSRP -91 dBm, SINR 12.3 dB, RSRQ -10.6 dB, download 198 Mbps, upload 47 Mbps, latency 23 ms, coverage 91.7%.
Floor 1 (Carrier C): average RSRP -99 dBm, SINR 7.9 dB, RSRQ -12.8 dB, download 66 Mbps, upload 12 Mbps, latency 39 ms, coverage 74.1%.`;

const num = (s: string | undefined) => { if (s == null || s.trim() === '') return null; const n = Number(s); return Number.isFinite(n) ? n : null; };
const withScore = (r: SurveyMetricRow): SurveyMetricRow => ({ ...r, score: r.rsrpDbm != null && r.sinrDb != null && r.downloadMbps != null ? draftScore(r.rsrpDbm, r.sinrDb, r.downloadMbps).total : null });

function parseCsv(text: string): SurveyMetricRow[] {
  const lines = text.trim().split(/\r?\n/);
  const head = lines[0].toLowerCase().split(',').map((h) => h.trim());
  const idx = (re: RegExp) => head.findIndex((h) => re.test(h));
  const c = { net: idx(/network|carrier/), floor: idx(/floor/), rd: idx(/reading|count|points/), rsrp: idx(/^rsrp(_dbm)?$|rsrp avg|rsrp_avg/), weak: idx(/weak/), sinr: idx(/sinr/), rsrq: idx(/rsrq/), dl: idx(/down|dl/), ul: idx(/up|ul/), lat: idx(/lat|ping/), cov: idx(/cov/) };
  if (c.rsrp < 0) c.rsrp = idx(/rsrp/);
  return lines.slice(1).filter(Boolean).map((l) => {
    const v = l.split(',');
    const g = (i: number) => (i >= 0 ? v[i] : undefined);
    return withScore({ network: g(c.net)?.trim() || 'Unknown', floor: g(c.floor)?.trim() || 'Floor 1', readingsCount: num(g(c.rd)), rsrpDbm: num(g(c.rsrp)), rsrpWeakest10Dbm: num(g(c.weak)), sinrDb: num(g(c.sinr)), rsrqDb: num(g(c.rsrq)), downloadMbps: num(g(c.dl)), uploadMbps: num(g(c.ul)), latencyMs: num(g(c.lat)), coveragePct: num(g(c.cov)) });
  });
}

function parseText(text: string): SurveyMetricRow[] {
  const out: SurveyMetricRow[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!/rsrp/i.test(line)) continue;
    const m = (re: RegExp) => { const x = line.match(re); return x ? Number(x[1]) : null; };
    const fl = line.match(/(floor\s*\w+|basement|garage|lobby)/i)?.[1] ?? 'Floor 1';
    const net = line.match(/\(([^)]+)\)/)?.[1] ?? line.match(/(carrier\s*\w|private network)/i)?.[1] ?? 'Unknown';
    out.push(withScore({ network: net, floor: fl.replace(/\b\w/g, (c) => c.toUpperCase()), readingsCount: null,
      rsrpDbm: m(/rsrp[^-\d]*(-?\d+(?:\.\d+)?)/i), sinrDb: m(/sinr[^-\d]*(-?\d+(?:\.\d+)?)/i), rsrqDb: m(/rsrq[^-\d]*(-?\d+(?:\.\d+)?)/i),
      downloadMbps: m(/download[^\d]*(\d+(?:\.\d+)?)/i), uploadMbps: m(/upload[^\d]*(\d+(?:\.\d+)?)/i), latencyMs: m(/latency[^\d]*(\d+(?:\.\d+)?)/i), coveragePct: m(/coverage[^\d]*(\d+(?:\.\d+)?)/i), rsrpWeakest10Dbm: null }));
  }
  return out;
}

const COLS: { k: keyof SurveyMetricRow; label: string }[] = [
  { k: 'rsrpDbm', label: 'RSRP' }, { k: 'sinrDb', label: 'SINR' }, { k: 'rsrqDb', label: 'RSRQ' }, { k: 'downloadMbps', label: 'DL' },
  { k: 'uploadMbps', label: 'UL' }, { k: 'latencyMs', label: 'Lat' }, { k: 'coveragePct', label: 'Cov%' },
];

function Uploader() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateSurvey();
  const [rows, setRows] = useState<SurveyMetricRow[]>([]);
  const [meta, setMeta] = useState({ buildingName: '', surveyDate: new Date().toISOString().slice(0, 10), deviceUsed: 'Android Phone', streetAddressPrivate: '', sourceFileName: '', extractionMethod: '' });

  const ingest = (text: string, name: string) => {
    const isCsv = /\.csv$/i.test(name) || text.split('\n')[0].includes(',') && /rsrp/i.test(text.split('\n')[0]);
    const parsed = isCsv ? parseCsv(text) : parseText(text);
    setRows(parsed);
    setMeta((m) => ({ ...m, sourceFileName: name, extractionMethod: isCsv ? 'csv-columns' : 'text-pattern', buildingName: m.buildingName || (text.match(/-\s*([^\n]+)\n/)?.[1]?.trim() ?? '') }));
    toast({ title: `${parsed.length} metric rows extracted`, description: name });
  };
  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    f.text().then((t) => ingest(t, f.name));
    e.target.value = '';
  };
  const edit = (i: number, k: keyof SurveyMetricRow, v: string) => setRows((rs) => rs.map((r, j) => j === i ? withScore({ ...r, [k]: k === 'network' || k === 'floor' ? v : num(v) }) : r));
  const save = () => create.mutate({ data: { ...meta, streetAddressPrivate: meta.streetAddressPrivate || undefined, rows } }, {
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: getListSurveysQueryKey() });
      qc.invalidateQueries({ queryKey: getGetPlatformSummaryQueryKey() });
      toast({ title: 'Survey saved', description: meta.buildingName });
      setRows([]); setMeta((m) => ({ ...m, buildingName: '', sourceFileName: '' }));
    },
    onError: () => toast({ title: 'Save failed', variant: 'destructive' }),
  });

  return (
    <div className="panel p-6">
      <div className="flex flex-wrap gap-3 items-center">
        <label className="btn btn-primary cursor-pointer" data-testid="button-upload-file"><Upload size={16} /> Upload CSV / text
          <input type="file" accept=".csv,.txt,text/plain,text/csv" className="hidden" onChange={onFile} data-testid="input-file" />
        </label>
        <button className="btn btn-ghost" onClick={() => { setMeta((m) => ({ ...m, buildingName: 'Harborview Lofts', deviceUsed: 'Android Phone' })); ingest(SAMPLE_CSV, 'phone-export.csv'); }} data-testid="button-sample-csv"><FileText size={16} /> Sample Phone Export (CSV)</button>
        <button className="btn btn-ghost" onClick={() => { setMeta((m) => ({ ...m, buildingName: 'Ridgeline Medical Pavilion', deviceUsed: 'Xense' })); ingest(SAMPLE_REPORT, 'written-report.txt'); }} data-testid="button-sample-report"><FileText size={16} /> Sample Written Report</button>
      </div>
      {rows.length === 0 ? (
        <div className="mt-6 border-2 border-dashed border-border rounded-lg p-10 text-center">
          <div className="font-display text-xl font-bold">Drop in a survey to begin</div>
          <p className="text-sm text-muted-foreground mt-1">We extract RSRP, SINR, RSRQ, download, upload, latency and coverage. Nothing leaves your browser until you save.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <div className="grid md:grid-cols-4 gap-3">
            <input className="field" placeholder="Building name" value={meta.buildingName} onChange={(e) => setMeta({ ...meta, buildingName: e.target.value })} data-testid="input-survey-building" />
            <input className="field" type="date" value={meta.surveyDate} onChange={(e) => setMeta({ ...meta, surveyDate: e.target.value })} data-testid="input-survey-date" />
            <select className="field" value={meta.deviceUsed} onChange={(e) => setMeta({ ...meta, deviceUsed: e.target.value })} data-testid="select-survey-device">
              <option>Android Phone</option><option>Xense</option><option>Third-party Scanner</option><option>5G Gateway</option>
            </select>
            <input className="field" placeholder="Street address (private)" value={meta.streetAddressPrivate} onChange={(e) => setMeta({ ...meta, streetAddressPrivate: e.target.value })} data-testid="input-survey-address" />
          </div>
          <div className="eyebrow">Review extracted values / source {meta.sourceFileName} / {meta.extractionMethod}</div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1">Network</th><th>Floor</th>{COLS.map((c) => <th key={c.k}>{c.label}</th>)}<th>Score</th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-t border-border">
                    <td className="py-1 pr-1"><input className="field !py-1 min-w-[120px]" value={r.network} onChange={(e) => edit(i, 'network', e.target.value)} /></td>
                    <td className="pr-1"><input className="field !py-1 min-w-[80px]" value={r.floor} onChange={(e) => edit(i, 'floor', e.target.value)} /></td>
                    {COLS.map((c) => <td key={c.k} className="pr-1"><input className="field !py-1 tnum w-[72px]" value={(r[c.k] as number | null | undefined) ?? ''} onChange={(e) => edit(i, c.k, e.target.value)} data-testid={`input-row-${i}-${c.k}`} /></td>)}
                    <td><ScoreChip score={r.score} size="sm" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-3 justify-end">
            <button className="btn btn-ghost" onClick={() => setRows([])} data-testid="button-discard">Discard</button>
            <button className="btn btn-amber" disabled={!meta.buildingName || create.isPending} onClick={save} data-testid="button-save-survey"><Save size={16} /> {create.isPending ? 'Saving...' : 'Save survey'}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function ReportGen({ survey }: { survey: StoredSurvey }) {
  const { toast } = useToast();
  const [t, setT] = useState({ rsrp: -100, sinr: 5, pass: 90 });
  const rows = survey.rows;
  const floors = useMemo(() => Array.from(new Set(rows.map((r) => r.floor))), [rows]);
  const nets = useMemo(() => Array.from(new Set(rows.map((r) => r.network))), [rows]);
  const passing = rows.filter((r) => (r.rsrpDbm ?? -200) >= t.rsrp && (r.sinrDb ?? -99) >= t.sinr);
  const passPct = rows.length ? (passing.length / rows.length) * 100 : 0;
  const ok = passPct >= t.pass;
  const buckets = [['Excellent  > -85', (v: number) => v > -85], ['Good  -85 to -95', (v: number) => v <= -85 && v > -95], ['Fair  -95 to -105', (v: number) => v <= -95 && v > -105], ['Poor  < -105', (v: number) => v <= -105]] as const;
  const dist = buckets.map(([l, f]) => ({ l, n: rows.filter((r) => r.rsrpDbm != null && f(r.rsrpDbm)).length }));
  const summary = `${survey.buildingName} (${survey.surveyDate}, ${survey.deviceUsed}): ${passing.length}/${rows.length} floor-network results meet RSRP >= ${t.rsrp} dBm and SINR >= ${t.sinr} dB (${passPct.toFixed(1)}%). Target ${t.pass}%: ${ok ? 'PASS' : 'FAIL'}.`;
  const csv = ['network,floor,rsrp_dbm,sinr_db,rsrq_db,download_mbps,upload_mbps,latency_ms,coverage_pct,score', ...rows.map((r) => [r.network, r.floor, r.rsrpDbm, r.sinrDb, r.rsrqDb, r.downloadMbps, r.uploadMbps, r.latencyMs, r.coveragePct, r.score].map((x) => x ?? '').join(','))].join('\n');
  const dl = (content: string, name: string, type: string) => { const u = URL.createObjectURL(new Blob([content], { type })); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); URL.revokeObjectURL(u); };
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>SignalScore Report - ${survey.buildingName}</title><style>body{font-family:system-ui;background:#f6f3ea;color:#0b2a30;padding:40px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #c9d6d4;padding:6px 10px;text-align:left}h1{margin:0}.b{background:#0b2a30;color:#f7c434;padding:16px}</style></head><body><div class="b"><h1>SignalScore Engineering Report</h1><p>${survey.buildingName} / ${survey.surveyDate} / ${survey.deviceUsed}</p></div><p>${summary}</p><table><tr><th>Network</th><th>Floor</th><th>RSRP</th><th>SINR</th><th>DL</th><th>Score</th></tr>${rows.map((r) => `<tr><td>${r.network}</td><td>${r.floor}</td><td>${r.rsrpDbm ?? ''}</td><td>${r.sinrDb ?? ''}</td><td>${r.downloadMbps ?? ''}</td><td>${r.score ?? ''}</td></tr>`).join('')}</table></body></html>`;
  const max = Math.max(1, ...dist.map((d) => d.n));
  return (
    <div className="panel overflow-hidden" data-testid="panel-report">
      <div className="bg-ink text-[hsl(44_40%_94%)] p-6 flex flex-wrap justify-between gap-4">
        <div><div className="eyebrow !text-amber">Engineering & customer report</div><h3 className="text-2xl font-extrabold">{survey.buildingName}</h3><div className="text-sm text-[hsl(180_15%_70%)]">{survey.surveyDate} / {survey.deviceUsed} / {survey.sourceFileName}</div></div>
        <div className={`self-center px-4 py-2 rounded-md font-mono font-bold ${ok ? 'bg-amber text-ink' : 'bg-destructive text-white'}`} data-testid="status-report-pass">{ok ? 'PASS' : 'FAIL'} {passPct.toFixed(1)}%</div>
      </div>
      <div className="p-6 grid md:grid-cols-3 gap-4">
        {([['RSRP target (dBm)', 'rsrp', -125, -70], ['SINR target (dB)', 'sinr', -5, 25], ['% must pass', 'pass', 50, 100]] as const).map(([l, k, a, b]) => (
          <label key={k} className="text-sm font-semibold">{l}<div className="flex items-center gap-2 mt-1"><input type="range" min={a} max={b} value={t[k]} onChange={(e) => setT({ ...t, [k]: Number(e.target.value) })} className="flex-1 accent-[hsl(187_68%_22%)]" data-testid={`slider-target-${k}`} /><span className="tnum w-12 text-right">{t[k]}</span></div></label>
        ))}
      </div>
      <div className="px-6 grid lg:grid-cols-2 gap-6">
        <div>
          <div className="eyebrow mb-2">Floor-by-floor score heatmap</div>
          <div className="overflow-x-auto">
            <table className="text-xs">
              <thead><tr><th />{nets.map((n) => <th key={n} className="px-1 pb-1 font-semibold text-muted-foreground">{n}</th>)}</tr></thead>
              <tbody>{floors.map((f) => (
                <tr key={f}><td className="pr-2 font-mono text-muted-foreground">{f}</td>{nets.map((n) => { const r = rows.find((x) => x.floor === f && x.network === n); return <td key={n} className="p-0.5"><div className="h-10 min-w-[64px] rounded grid place-items-center font-mono font-bold" style={{ background: scoreColor(r?.score), color: scoreText(r?.score) }}>{r?.score ?? '--'}</div></td>; })}</tr>
              ))}</tbody>
            </table>
          </div>
        </div>
        <div>
          <div className="eyebrow mb-2">Signal strength distribution (RSRP)</div>
          {dist.map((d, i) => (
            <div key={d.l} className="flex items-center gap-3 py-1.5">
              <span className="w-36 text-xs font-mono">{d.l}</span>
              <div className="flex-1 h-5 bg-muted rounded overflow-hidden"><div className="h-full" style={{ width: `${(d.n / max) * 100}%`, background: scoreColor(90 - i * 25), transition: 'width .5s' }} /></div>
              <span className="tnum text-xs w-6 text-right">{d.n}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="p-6">
        <p className="text-sm bg-muted rounded-md p-4 font-mono" data-testid="text-report-summary">{summary}</p>
        <div className="flex flex-wrap gap-2 mt-4">
          <button className="btn btn-ghost" onClick={() => { navigator.clipboard.writeText(summary); toast({ title: 'Summary copied' }); }} data-testid="button-copy-summary"><Copy size={14} /> Copy summary</button>
          <button className="btn btn-primary" onClick={() => dl(html, `signalscore-${survey.id}.html`, 'text/html')} data-testid="button-export-html"><Download size={14} /> HTML report</button>
          <button className="btn btn-ghost" onClick={() => dl(csv, `signalscore-${survey.id}.csv`, 'text/csv')} data-testid="button-export-csv"><Download size={14} /> CSV</button>
        </div>
      </div>
    </div>
  );
}

const DEVICE_PRESETS: { label: string; payload: DeviceIngestInput }[] = [
  {
    label: 'Xense Outdoor Yard',
    payload: {
      siteName: 'Westport Marine Terminal Lot 4',
      city: 'Tacoma, WA',
      environment: 'Outdoor',
      zoneType: 'Marine Container Yard',
      latitude: 47.2718,
      longitude: -122.4085,
      deviceVendor: 'Autonomous Systems',
      deviceModel: 'Xense 6-Antenna',
      network: 'Carrier A',
      rsrpDbm: -112,
      sinrDb: 3.5,
      downloadMbps: 14,
      uploadMbps: 2.4,
      latencyMs: 68,
    },
  },
  {
    label: 'Drive-Test Scanner',
    payload: {
      siteName: 'I-80 Logistics Corridor Mile 14',
      city: 'Sparks, NV',
      environment: 'Outdoor',
      zoneType: 'Highway / Fleet Corridor',
      latitude: 39.5412,
      longitude: -119.7211,
      deviceVendor: 'PCTEL',
      deviceModel: 'IBflex Scanner',
      network: 'Carrier B',
      rsrpDbm: -115,
      sinrDb: 1.8,
      downloadMbps: 9,
      uploadMbps: 1.2,
      latencyMs: 84,
    },
  },
  {
    label: 'Drone RF Probe',
    payload: {
      siteName: 'Columbia Basin Solar & Ag Field',
      city: 'Pasco, WA',
      environment: 'Campus',
      zoneType: 'Outdoor Ag / Solar Farm',
      latitude: 46.2396,
      longitude: -119.1006,
      deviceVendor: 'Third-Party UAV',
      deviceModel: 'LTE/5G Drone Payload',
      network: 'Carrier C',
      rsrpDbm: -116,
      sinrDb: 2.1,
      downloadMbps: 11,
      uploadMbps: 1.9,
      latencyMs: 79,
    },
  },
  {
    label: 'Android Phone Logger',
    payload: {
      siteName: 'Cascade Regional Hospital Wing B',
      city: 'Bend, OR',
      environment: 'Indoor',
      zoneType: 'Hospital Wing',
      latitude: 44.0582,
      longitude: -121.3153,
      deviceVendor: 'G-NetTrack Pro',
      deviceModel: 'Pixel 9 Pro',
      network: 'Carrier A',
      rsrpDbm: -109,
      sinrDb: 4.0,
      downloadMbps: 18,
      uploadMbps: 3.1,
      latencyMs: 55,
    },
  },
];

function UniversalDeviceIngest() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const ingest = useIngestDeviceReading();
  const [payload, setPayload] = useState<DeviceIngestInput>(DEVICE_PRESETS[0].payload);
  const [result, setResult] = useState<DeviceIngestResult | null>(null);

  const send = () => {
    ingest.mutate({ data: payload }, {
      onSuccess: (res) => {
        setResult(res);
        qc.invalidateQueries({ queryKey: getListBuildingsQueryKey() });
        qc.invalidateQueries({ queryKey: getListOpportunitiesQueryKey() });
        qc.invalidateQueries({ queryKey: getGetPlatformSummaryQueryKey() });
        toast({
          title: `Score ${res.computedScore} (${res.band})`,
          description: res.opportunityCreated ? 'Weak signal auto-flagged a new Alliance opportunity.' : 'Site updated in repository.',
        });
      },
      onError: () => toast({ title: 'Ingest failed', variant: 'destructive' }),
    });
  };

  return (
    <div className="panel-ink p-6 md:p-8" data-testid="panel-universal-ingest">
      <div className="flex flex-wrap justify-between items-start gap-4 mb-5">
        <div>
          <div className="eyebrow !text-amber flex items-center gap-1.5"><Radio size={12} /> Open hardware-agnostic ingestion API</div>
          <h2 className="text-2xl md:text-3xl font-extrabold mt-1">Feed SignalScore from any RF device</h2>
          <p className="text-sm text-[hsl(180_15%_72%)] mt-1 max-w-2xl">
            Any equipment that captures signal strength — Xense, drive-test scanners, drones, Android logging apps, fixed Watch probes, or 5G gateways — can POST directly to <span className="font-mono text-amber">/api/ingest</span>. Readings scoring under 55 automatically create a private-network opportunity.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DEVICE_PRESETS.map((p) => (
            <button key={p.label} type="button" onClick={() => { setPayload(p.payload); setResult(null); }}
              className={`px-3 py-1.5 rounded text-xs font-mono border transition-colors ${payload.siteName === p.payload.siteName ? 'bg-amber text-ink border-amber font-bold' : 'border-white/25 text-white/85 hover:border-amber'}`}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <input className="field !text-ink" placeholder="Site name" value={payload.siteName} onChange={(e) => setPayload({ ...payload, siteName: e.target.value })} />
            <input className="field !text-ink" placeholder="City" value={payload.city} onChange={(e) => setPayload({ ...payload, city: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <select className="field !text-ink" value={payload.environment} onChange={(e) => setPayload({ ...payload, environment: e.target.value as DeviceIngestInput['environment'] })}>
              <option>Indoor</option><option>Outdoor</option><option>Campus</option>
            </select>
            <input className="field !text-ink" placeholder="Device vendor" value={payload.deviceVendor} onChange={(e) => setPayload({ ...payload, deviceVendor: e.target.value })} />
            <input className="field !text-ink" placeholder="Device model" value={payload.deviceModel} onChange={(e) => setPayload({ ...payload, deviceModel: e.target.value })} />
          </div>
          <div className="grid grid-cols-4 gap-2">
            <input className="field !text-ink" placeholder="Network" value={payload.network} onChange={(e) => setPayload({ ...payload, network: e.target.value })} />
            <input className="field !text-ink tnum" type="number" placeholder="RSRP dBm" value={payload.rsrpDbm} onChange={(e) => setPayload({ ...payload, rsrpDbm: Number(e.target.value) })} />
            <input className="field !text-ink tnum" type="number" step="0.1" placeholder="SINR dB" value={payload.sinrDb} onChange={(e) => setPayload({ ...payload, sinrDb: Number(e.target.value) })} />
            <input className="field !text-ink tnum" type="number" placeholder="DL Mbps" value={payload.downloadMbps} onChange={(e) => setPayload({ ...payload, downloadMbps: Number(e.target.value) })} />
          </div>
          <button type="button" className="btn btn-amber w-full" disabled={ingest.isPending} onClick={send} data-testid="button-send-ingest">
            <Send size={15} /> {ingest.isPending ? 'Ingesting...' : 'Send live reading to POST /api/ingest'}
          </button>
          {result && (
            <div className="rounded-md bg-white/10 border border-amber/50 p-4 text-sm" data-testid="status-ingest-result">
              <div className="font-mono text-amber font-bold">HTTP 201 · Score {result.computedScore} ({result.band}) · {result.environment}</div>
              <p className="text-white/90 mt-1">{result.message}</p>
            </div>
          )}
        </div>
        <div className="rounded-md bg-black/40 border border-white/15 p-4 font-mono text-xs text-white/85 overflow-x-auto">
          <div className="text-amber mb-2">POST /api/ingest · Content-Type: application/json</div>
          <pre className="whitespace-pre-wrap">{JSON.stringify(payload, null, 2)}</pre>
        </div>
      </div>
    </div>
  );
}

export default function Portal() {
  const qc = useQueryClient();
  const list = useListSurveys();
  const del = useDeleteSurvey();
  const [sel, setSel] = useState<number | null>(null);
  const surveys = list.data ?? [];
  const current = surveys.find((s) => s.id === sel) ?? surveys[0];
  return (
    <div>
      <PageHead eyebrow="Universal survey upload & device ingestion portal" title={<>Any RF device in.<br />Scored opportunities out.</>} sub="Upload walk-test exports or stream indoor and outdoor readings directly from Xense, scanners, drones, phones, or gateways." />
      <div className="mx-auto max-w-7xl px-4 md:px-6 space-y-8">
        <UniversalDeviceIngest />
        <Uploader />
        <div className="grid lg:grid-cols-[340px_1fr] gap-6 items-start">
          <div className="panel p-4">
            <div className="eyebrow mb-3">Stored surveys</div>
            {list.isLoading ? <div className="space-y-2">{[0, 1, 2].map((i) => <Sk key={i} className="h-14" />)}</div>
              : list.isError ? <ErrorBox onRetry={() => list.refetch()} />
              : surveys.length === 0 ? <p className="text-sm text-muted-foreground p-4 text-center">No surveys stored yet. Load a sample above.</p>
              : <div className="space-y-1.5">{surveys.map((s) => (
                <div key={s.id} className={`flex items-center gap-2 rounded-md p-2.5 cursor-pointer transition-colors ${current?.id === s.id ? 'bg-ink text-[hsl(44_40%_94%)]' : 'hover:bg-muted'}`} onClick={() => setSel(s.id)} data-testid={`card-survey-${s.id}`}>
                  <div className="flex-1 min-w-0"><div className="font-semibold text-sm truncate">{s.buildingName}{s.isDemo && <span className="ml-2 text-[10px] font-mono text-amber">DEMO</span>}</div><div className="text-xs opacity-70">{s.surveyDate} / {s.rows.length} rows</div></div>
                  <button className="p-1.5 rounded hover:bg-destructive hover:text-white" disabled={del.isPending} aria-label="Delete survey"
                    onClick={(e) => { e.stopPropagation(); if (confirm(`Delete survey for ${s.buildingName}?`)) del.mutate({ id: s.id }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListSurveysQueryKey() }); qc.invalidateQueries({ queryKey: getGetPlatformSummaryQueryKey() }); } }); }}
                    data-testid={`button-delete-survey-${s.id}`}><Trash2 size={14} /></button>
                </div>
              ))}</div>}
          </div>
          {current ? <ReportGen key={current.id} survey={current} /> : <div className="panel p-10 text-center text-muted-foreground">Select or save a survey to generate a report.</div>}
        </div>
      </div>
    </div>
  );
}
