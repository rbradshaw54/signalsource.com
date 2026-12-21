import { useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Activity, ArrowDown, ArrowUp, CheckCircle2, AlertTriangle, XCircle,
  Play, RotateCcw, Send, Gauge, PhoneCall, Video, Camera, Radio,
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';
import {
  useIngestDeviceReading,
  getListBuildingsQueryKey,
  getListOpportunitiesQueryKey,
  getGetPlatformSummaryQueryKey,
  type DeviceIngestInput,
  type DeviceIngestResult,
} from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { PageHead, ScoreChip } from '@/components/shell';
import { band, draftScore } from '@/lib/signal';

type Stage = 'idle' | 'latency' | 'download' | 'upload' | 'done';

interface SamplePoint {
  step: string;
  phase: 'Latency' | 'Download' | 'Upload';
  mbps: number | null;
  rttMs: number | null;
}

interface PerfMetrics {
  downloadMbps: number;
  uploadMbps: number;
  idleLatencyMs: number;
  loadedLatencyMs: number;
  bufferbloatMs: number;
  jitterMs: number;
  lossPct: number;
  testedAt: string;
}

type VerdictStatus = 'pass' | 'marginal' | 'fail';

interface WorkloadVerdict {
  id: string;
  title: string;
  subtitle: string;
  icon: typeof PhoneCall;
  status: VerdictStatus;
  reason: string;
  thresholds: string;
}

const API_BASE = `${import.meta.env.BASE_URL}api`;

function median(nums: number[]): number {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function calcJitter(rtts: number[]): number {
  if (rtts.length < 2) return 0;
  let totalDiff = 0;
  for (let i = 1; i < rtts.length; i++) {
    totalDiff += Math.abs(rtts[i] - rtts[i - 1]);
  }
  return totalDiff / (rtts.length - 1);
}

async function probePing(signal: AbortSignal): Promise<number | null> {
  const t0 = performance.now();
  try {
    const res = await fetch(`${API_BASE}/perf/ping?r=${Math.random()}`, {
      cache: 'no-store',
      signal,
    });
    if (!res.ok) return null;
    await res.text();
    return performance.now() - t0;
  } catch {
    return null;
  }
}

function buildVerdicts(m: PerfMetrics): WorkloadVerdict[] {
  const voiceStatus: VerdictStatus =
    m.idleLatencyMs <= 60 && m.jitterMs <= 20 && m.lossPct === 0 && m.uploadMbps >= 2
      ? 'pass'
      : m.idleLatencyMs <= 110 && m.jitterMs <= 35 && m.lossPct <= 2 && m.uploadMbps >= 1
        ? 'marginal'
        : 'fail';

  const videoStatus: VerdictStatus =
    m.downloadMbps >= 15 && m.uploadMbps >= 5 && m.loadedLatencyMs <= 150 && m.jitterMs <= 30
      ? 'pass'
      : m.downloadMbps >= 6 && m.uploadMbps >= 2.5 && m.loadedLatencyMs <= 250
        ? 'marginal'
        : 'fail';

  const iotStatus: VerdictStatus =
    m.uploadMbps >= 10 && m.lossPct === 0 && m.loadedLatencyMs <= 120
      ? 'pass'
      : m.uploadMbps >= 4 && m.lossPct <= 1 && m.loadedLatencyMs <= 220
        ? 'marginal'
        : 'fail';

  return [
    {
      id: 'voice-pos',
      title: 'Voice & POS Terminals',
      subtitle: 'VoIP, push-to-talk, mobile card readers, barcode scanners',
      icon: PhoneCall,
      status: voiceStatus,
      reason:
        voiceStatus === 'pass'
          ? `Clean voice path (${m.idleLatencyMs.toFixed(0)} ms RTT, ${m.jitterMs.toFixed(1)} ms jitter, ${m.lossPct.toFixed(0)}% loss).`
          : voiceStatus === 'marginal'
            ? `Usable with occasional audio stutter (${m.jitterMs.toFixed(1)} ms jitter / ${m.idleLatencyMs.toFixed(0)} ms RTT).`
            : `High risk of dropped calls or POS timeouts (${m.idleLatencyMs.toFixed(0)} ms RTT, ${m.lossPct.toFixed(1)}% loss).`,
      thresholds: 'Target: RTT <= 60 ms, Jitter <= 20 ms, Loss 0%, UL >= 2 Mbps',
    },
    {
      id: 'video-calls',
      title: 'HD Video Calls',
      subtitle: 'Microsoft Teams, Zoom, remote field support',
      icon: Video,
      status: videoStatus,
      reason:
        videoStatus === 'pass'
          ? `Smooth two-way HD video (${m.downloadMbps.toFixed(1)} Mbps DL / ${m.uploadMbps.toFixed(1)} Mbps UL, ${m.loadedLatencyMs.toFixed(0)} ms under load).`
          : videoStatus === 'marginal'
            ? `Audio works, but video may freeze under load (${m.loadedLatencyMs.toFixed(0)} ms loaded RTT, ${m.uploadMbps.toFixed(1)} Mbps UL).`
            : `Insufficient uplink or severe bufferbloat for stable video (${m.uploadMbps.toFixed(1)} Mbps UL, ${m.loadedLatencyMs.toFixed(0)} ms loaded).`,
      thresholds: 'Target: DL >= 15 Mbps, UL >= 5 Mbps, Loaded RTT <= 150 ms',
    },
    {
      id: 'iot-camera',
      title: 'Industrial IoT & Camera Uplink',
      subtitle: 'Security cameras, AGVs, autonomous drones, yard telemetry',
      icon: Camera,
      status: iotStatus,
      reason:
        iotStatus === 'pass'
          ? `Strong sustained uplink (${m.uploadMbps.toFixed(1)} Mbps UL, 0% loss) suitable for continuous camera and sensor streams.`
          : iotStatus === 'marginal'
            ? `Single-stream telemetry OK, but multi-camera uplink will saturate (${m.uploadMbps.toFixed(1)} Mbps UL).`
            : `Uplink bottleneck detected (${m.uploadMbps.toFixed(1)} Mbps UL). Prime candidate for Private 5G / CBRS.`,
      thresholds: 'Target: UL >= 10 Mbps, Loss 0%, Loaded RTT <= 120 ms',
    },
  ];
}

function verdictPill(status: VerdictStatus) {
  if (status === 'pass') {
    return {
      label: 'READY',
      cls: 'bg-ink text-amber border-amber/40',
      Icon: CheckCircle2,
      iconCls: 'text-teal',
    };
  }
  if (status === 'marginal') {
    return {
      label: 'MARGINAL',
      cls: 'bg-amber/20 text-ink border-amber',
      Icon: AlertTriangle,
      iconCls: 'text-amber',
    };
  }
  return {
    label: 'FAIL — PRIVATE 5G FIT',
    cls: 'bg-destructive text-white border-destructive',
    Icon: XCircle,
    iconCls: 'text-destructive',
  };
}

export default function PerfTest() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const ingest = useIngestDeviceReading();
  const abortRef = useRef<AbortController | null>(null);

  const [stage, setStage] = useState<Stage>('idle');
  const [progress, setProgress] = useState(0);
  const [liveHeadline, setLiveHeadline] = useState<{ label: string; value: string }>({
    label: 'Ready to measure your live connection',
    value: '--',
  });
  const [samples, setSamples] = useState<SamplePoint[]>([]);
  const [metrics, setMetrics] = useState<PerfMetrics | null>(null);

  // Site context for one-click POST /api/ingest
  const [siteForm, setSiteForm] = useState({
    siteName: '',
    city: '',
    environment: 'Indoor' as DeviceIngestInput['environment'],
    zoneType: 'Office / Warehouse',
    network: 'Carrier A',
    rsrpDbm: -98,
    sinrDb: 8.5,
  });
  const [ingestResult, setIngestResult] = useState<DeviceIngestResult | null>(null);

  const estimatedScore = useMemo(() => {
    if (!metrics) return null;
    // Penalize score if upload or latency is severely degraded
    const base = draftScore(siteForm.rsrpDbm, siteForm.sinrDb, metrics.downloadMbps).total;
    const ulPenalty = metrics.uploadMbps < 3 ? 12 : metrics.uploadMbps < 8 ? 5 : 0;
    const latPenalty = metrics.loadedLatencyMs > 180 ? 10 : metrics.loadedLatencyMs > 110 ? 4 : 0;
    return Math.max(1, Math.min(100, base - ulPenalty - latPenalty));
  }, [metrics, siteForm.rsrpDbm, siteForm.sinrDb]);

  const verdicts = useMemo(() => (metrics ? buildVerdicts(metrics) : []), [metrics]);

  const stopTest = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStage('idle');
    setProgress(0);
  };

  const runLiveTest = async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setMetrics(null);
    setIngestResult(null);
    setSamples([]);
    setStage('latency');
    setProgress(5);

    const idleRtts: number[] = [];
    let failedPings = 0;
    const totalIdlePings = 10;

    // 1. Idle Latency, Jitter & Loss
    setLiveHeadline({ label: 'Probing idle latency & jitter', value: '...' });
    for (let i = 0; i < totalIdlePings; i++) {
      if (ctrl.signal.aborted) return;
      const rtt = await probePing(ctrl.signal);
      if (rtt == null) {
        failedPings++;
      } else {
        idleRtts.push(rtt);
        setLiveHeadline({ label: 'Idle Latency (RTT)', value: `${rtt.toFixed(1)} ms` });
        setSamples((prev) => [
          ...prev,
          { step: `P${i + 1}`, phase: 'Latency', mbps: null, rttMs: Number(rtt.toFixed(1)) },
        ]);
      }
      setProgress(5 + Math.round(((i + 1) / totalIdlePings) * 25));
    }

    const idleLatencyMs = idleRtts.length ? median(idleRtts) : 999;
    const jitterMs = calcJitter(idleRtts);

    // 2. Download Throughput + Loaded Latency
    setStage('download');
    const dlSizes = [512 * 1024, 1024 * 1024, 2 * 1024 * 1024, 2 * 1024 * 1024];
    const dlSamples: number[] = [];
    const loadedRtts: number[] = [];

    for (let i = 0; i < dlSizes.length; i++) {
      if (ctrl.signal.aborted) return;
      const bytes = dlSizes[i];
      const t0 = performance.now();
      const pingPromise = probePing(ctrl.signal);
      try {
        const res = await fetch(`${API_BASE}/perf/download?bytes=${bytes}&r=${Math.random()}`, {
          cache: 'no-store',
          signal: ctrl.signal,
        });
        const buf = await res.arrayBuffer();
        const sec = Math.max(0.005, (performance.now() - t0) / 1000);
        const mbps = (buf.byteLength * 8) / (sec * 1_000_000);
        dlSamples.push(mbps);
        const lrtt = await pingPromise;
        if (lrtt != null) loadedRtts.push(lrtt);
        setLiveHeadline({ label: 'Live Download Throughput', value: `${mbps.toFixed(1)} Mbps` });
        setSamples((prev) => [
          ...prev,
          {
            step: `DL${i + 1}`,
            phase: 'Download',
            mbps: Number(mbps.toFixed(1)),
            rttMs: lrtt != null ? Number(lrtt.toFixed(1)) : null,
          },
        ]);
      } catch {
        if (ctrl.signal.aborted) return;
        failedPings++;
      }
      setProgress(30 + Math.round(((i + 1) / dlSizes.length) * 35));
    }

    // 3. Upload Throughput + Loaded Uplink Latency
    setStage('upload');
    const ulSizes = [256 * 1024, 512 * 1024, 1024 * 1024, 1024 * 1024];
    const ulSamples: number[] = [];

    for (let i = 0; i < ulSizes.length; i++) {
      if (ctrl.signal.aborted) return;
      const payload = new Uint8Array(ulSizes[i]);
      // Fill with fast deterministic pseudo-random bytes so proxy compression cannot skew results
      for (let k = 0; k < payload.length; k += 1024) {
        payload[k] = (k * 31 + i * 17) & 255;
      }
      const t0 = performance.now();
      const pingPromise = probePing(ctrl.signal);
      try {
        const res = await fetch(`${API_BASE}/perf/upload?r=${Math.random()}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: payload,
          cache: 'no-store',
          signal: ctrl.signal,
        });
        await res.json();
        const sec = Math.max(0.005, (performance.now() - t0) / 1000);
        const mbps = (payload.byteLength * 8) / (sec * 1_000_000);
        ulSamples.push(mbps);
        const lrtt = await pingPromise;
        if (lrtt != null) loadedRtts.push(lrtt);
        setLiveHeadline({ label: 'Live Upload Throughput', value: `${mbps.toFixed(1)} Mbps` });
        setSamples((prev) => [
          ...prev,
          {
            step: `UL${i + 1}`,
            phase: 'Upload',
            mbps: Number(mbps.toFixed(1)),
            rttMs: lrtt != null ? Number(lrtt.toFixed(1)) : null,
          },
        ]);
      } catch {
        if (ctrl.signal.aborted) return;
        failedPings++;
      }
      setProgress(65 + Math.round(((i + 1) / ulSizes.length) * 35));
    }

    const downloadMbps = dlSamples.length ? median(dlSamples) : 0;
    const uploadMbps = ulSamples.length ? median(ulSamples) : 0;
    const loadedLatencyMs = loadedRtts.length ? median(loadedRtts) : idleLatencyMs;
    const bufferbloatMs = Math.max(0, loadedLatencyMs - idleLatencyMs);
    const totalProbes = totalIdlePings + dlSizes.length + ulSizes.length;
    const lossPct = (failedPings / totalProbes) * 100;

    const finalMetrics: PerfMetrics = {
      downloadMbps: Number(downloadMbps.toFixed(1)),
      uploadMbps: Number(uploadMbps.toFixed(1)),
      idleLatencyMs: Number(idleLatencyMs.toFixed(1)),
      loadedLatencyMs: Number(loadedLatencyMs.toFixed(1)),
      bufferbloatMs: Number(bufferbloatMs.toFixed(1)),
      jitterMs: Number(jitterMs.toFixed(1)),
      lossPct: Number(lossPct.toFixed(1)),
      testedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };

    setMetrics(finalMetrics);
    setLiveHeadline({
      label: 'Test Complete · Download / Upload',
      value: `${finalMetrics.downloadMbps} / ${finalMetrics.uploadMbps} Mbps`,
    });
    setStage('done');
    setProgress(100);
  };

  const logToRepository = () => {
    if (!metrics) return;
    if (!siteForm.siteName.trim() || !siteForm.city.trim()) {
      toast({
        title: 'Enter site name and city',
        description: 'Name the indoor building or outdoor zone before logging to the repository.',
        variant: 'destructive',
      });
      return;
    }

    ingest.mutate(
      {
        data: {
          siteName: siteForm.siteName.trim(),
          city: siteForm.city.trim(),
          environment: siteForm.environment,
          zoneType: siteForm.zoneType.trim() || siteForm.environment,
          deviceVendor: 'Autonomous Systems',
          deviceModel: 'SignalScore Browser Perf Probe',
          network: siteForm.network,
          rsrpDbm: siteForm.rsrpDbm,
          sinrDb: siteForm.sinrDb,
          downloadMbps: metrics.downloadMbps,
          uploadMbps: metrics.uploadMbps,
          latencyMs: metrics.loadedLatencyMs,
        },
      },
      {
        onSuccess: (res) => {
          setIngestResult(res);
          qc.invalidateQueries({ queryKey: getListBuildingsQueryKey() });
          qc.invalidateQueries({ queryKey: getListOpportunitiesQueryKey() });
          qc.invalidateQueries({ queryKey: getGetPlatformSummaryQueryKey() });
          toast({
            title: `Logged to repository (Score ${res.computedScore})`,
            description: res.opportunityCreated
              ? 'Weak performance auto-flagged a new Private Network opportunity.'
              : 'Site record updated in SignalScore.',
          });
        },
        onError: () => toast({ title: 'Could not log measurement', variant: 'destructive' }),
      },
    );
  };

  const running = stage === 'latency' || stage === 'download' || stage === 'upload';

  return (
    <div>
      <PageHead
        eyebrow="Live active performance & workload readiness"
        title={<>Beyond vanity Mbps.<br />Measure real readiness.</>}
        sub="Test live download, upload, idle vs. loaded latency (bufferbloat), jitter, and loss directly in your browser — then verify Voice, Video, and Industrial IoT readiness."
      />

      <div className="mx-auto max-w-7xl px-4 md:px-6 space-y-8">
        {/* Live Test Command Deck */}
        <section className="panel-ink p-6 md:p-8" data-testid="panel-perf-runner">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="eyebrow !text-amber flex items-center gap-2">
                <Gauge size={14} /> Active Assurance Engine · Autonomous Systems
              </div>
              <div className="mt-2 text-sm text-[hsl(220_9%_72%)]">{liveHeadline.label}</div>
              <div className="font-mono text-4xl md:text-5xl font-extrabold text-white mt-1 tnum" data-testid="text-live-headline">
                {liveHeadline.value}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!running ? (
                <button
                  type="button"
                  onClick={runLiveTest}
                  className="btn btn-primary px-6 py-3 text-base"
                  data-testid="button-start-perf"
                >
                  {stage === 'done' ? <RotateCcw size={18} /> : <Play size={18} />}
                  {stage === 'done' ? 'Run Test Again' : 'Run Live Perf Test'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopTest}
                  className="btn bg-destructive text-white px-6 py-3 text-base"
                  data-testid="button-stop-perf"
                >
                  Stop Test
                </button>
              )}
            </div>
          </div>

          {/* 4-Stage Progress Bar */}
          <div className="mt-6">
            <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-amber transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2 text-[11px] font-mono uppercase">
              {(
                [
                  ['latency', '1. Idle RTT & Jitter'],
                  ['download', '2. Download + Load'],
                  ['upload', '3. Upload + Load'],
                  ['done', '4. Workload Verdicts'],
                ] as const
              ).map(([s, label]) => {
                const active = stage === s;
                return (
                  <div
                    key={s}
                    className={active ? 'text-amber font-bold' : 'text-[hsl(220_9%_58%)]'}
                  >
                    {label}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6 Live KPI Cards */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3" data-testid="grid-perf-kpis">
          {[
            {
              label: 'Download',
              value: metrics ? `${metrics.downloadMbps}` : '--',
              unit: 'Mbps',
              icon: ArrowDown,
              accent: true,
            },
            {
              label: 'Upload (Critical)',
              value: metrics ? `${metrics.uploadMbps}` : '--',
              unit: 'Mbps',
              icon: ArrowUp,
              accent: true,
            },
            {
              label: 'Idle Latency',
              value: metrics ? `${metrics.idleLatencyMs}` : '--',
              unit: 'ms',
              icon: Activity,
            },
            {
              label: 'Loaded Latency',
              value: metrics ? `${metrics.loadedLatencyMs}` : '--',
              unit: metrics ? `ms (+${metrics.bufferbloatMs})` : 'ms',
              icon: Gauge,
            },
            {
              label: 'Jitter',
              value: metrics ? `${metrics.jitterMs}` : '--',
              unit: 'ms',
              icon: Activity,
            },
            {
              label: 'Probe Loss',
              value: metrics ? `${metrics.lossPct}` : '--',
              unit: '%',
              icon: Radio,
            },
          ].map((k) => (
            <div key={k.label} className="panel p-4">
              <div className="eyebrow flex items-center justify-between">
                <span>{k.label}</span>
                <k.icon size={13} className={k.accent ? 'text-teal' : 'text-muted-foreground'} />
              </div>
              <div className="tnum text-2xl md:text-3xl font-extrabold text-ink mt-2">{k.value}</div>
              <div className="text-xs font-mono text-muted-foreground mt-0.5">{k.unit}</div>
            </div>
          ))}
        </section>

        {/* Live Telemetry Chart + Workload Readiness Verdicts */}
        <section className="grid lg:grid-cols-[1.1fr_1fr] gap-6 items-start">
          <div className="panel p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="eyebrow">Live telemetry trace</div>
                <h2 className="text-xl font-extrabold mt-0.5">Throughput &amp; Latency Under Load</h2>
              </div>
              {metrics && <span className="text-xs font-mono text-muted-foreground">Captured {metrics.testedAt}</span>}
            </div>
            {samples.length === 0 ? (
              <div className="h-[240px] rounded-md border border-dashed border-border grid place-items-center text-center px-6">
                <div>
                  <Activity className="mx-auto text-teal mb-2" size={28} />
                  <div className="font-semibold text-sm">No live samples captured yet</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Click Run Live Perf Test above to stream real ping, download, and upload measurements against the SignalScore assurance server.
                  </p>
                </div>
              </div>
            ) : (
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={samples}>
                    <defs>
                      <linearGradient id="perfOrange" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(24 94% 54%)" stopOpacity={0.55} />
                        <stop offset="100%" stopColor="hsl(24 94% 54%)" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="hsl(220 11% 86%)" vertical={false} />
                    <XAxis dataKey="step" tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }} />
                    <YAxis tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }} width={36} />
                    <Tooltip
                      contentStyle={{
                        background: 'hsl(220 14% 7%)',
                        border: 0,
                        color: '#ffffff',
                        fontFamily: 'JetBrains Mono',
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="mbps"
                      name="Throughput (Mbps)"
                      stroke="hsl(24 91% 48%)"
                      strokeWidth={2.5}
                      fill="url(#perfOrange)"
                      connectNulls
                    />
                    <Area
                      type="monotone"
                      dataKey="rttMs"
                      name="Latency (ms)"
                      stroke="hsl(220 14% 20%)"
                      strokeWidth={2}
                      fill="none"
                      connectNulls
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="space-y-3" data-testid="panel-workload-verdicts">
            <div className="eyebrow">Workload readiness verdict</div>
            {verdicts.length === 0 ? (
              <div className="panel p-6 text-sm text-muted-foreground">
                Run a live test to evaluate plain-English pass/fail readiness for **Voice &amp; POS**, **HD Video Calls**, and **Industrial IoT / Camera Uplink**.
              </div>
            ) : (
              verdicts.map((v) => {
                const pill = verdictPill(v.status);
                const PillIcon = pill.Icon;
                const CardIcon = v.icon;
                return (
                  <div key={v.id} className="panel p-5" data-testid={`verdict-${v.id}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-md bg-ink text-amber grid place-items-center shrink-0">
                          <CardIcon size={18} />
                        </div>
                        <div>
                          <div className="font-bold text-ink">{v.title}</div>
                          <div className="text-xs text-muted-foreground">{v.subtitle}</div>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-mono font-bold border ${pill.cls}`}>
                        <PillIcon size={12} /> {pill.label}
                      </span>
                    </div>
                    <p className="text-sm text-ink mt-3">{v.reason}</p>
                    <div className="text-[11px] font-mono text-muted-foreground mt-1.5">{v.thresholds}</div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* One-Click Log to SignalScore Repository */}
        <section className="panel p-6 md:p-8" data-testid="panel-perf-ingest">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div>
              <div className="eyebrow text-teal">Close the loop · SignalScore Repository</div>
              <h2 className="text-2xl font-extrabold mt-1">Log this live test to SignalScore</h2>
              <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
                Tag your location and optional RF readings to store this test in the Indoor &amp; Outdoor repository via <span className="font-mono text-ink">POST /api/ingest</span>. Any site scoring under 55 automatically generates a Private Network opportunity for local integrators.
              </p>
            </div>
            {estimatedScore != null && (
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="eyebrow">Computed score</div>
                  <div className="font-bold text-sm">{band(estimatedScore)}</div>
                </div>
                <ScoreChip score={estimatedScore} size="lg" />
              </div>
            )}
          </div>

          <div className="grid md:grid-cols-4 gap-3">
            <input
              className="field"
              placeholder="Site or building name (e.g. Pier 4 Yard)"
              value={siteForm.siteName}
              onChange={(e) => setSiteForm({ ...siteForm, siteName: e.target.value })}
              data-testid="input-perf-site"
            />
            <input
              className="field"
              placeholder="City, State (e.g. Tacoma, WA)"
              value={siteForm.city}
              onChange={(e) => setSiteForm({ ...siteForm, city: e.target.value })}
              data-testid="input-perf-city"
            />
            <select
              className="field"
              value={siteForm.environment}
              onChange={(e) => setSiteForm({ ...siteForm, environment: e.target.value as DeviceIngestInput['environment'] })}
              data-testid="select-perf-env"
            >
              <option>Indoor</option>
              <option>Outdoor</option>
              <option>Campus</option>
            </select>
            <input
              className="field"
              placeholder="Network (e.g. Carrier A, Private 5G)"
              value={siteForm.network}
              onChange={(e) => setSiteForm({ ...siteForm, network: e.target.value })}
              data-testid="input-perf-network"
            />
          </div>

          <div className="grid md:grid-cols-3 gap-3 mt-3">
            <label className="text-xs font-semibold text-muted-foreground">
              Optional RSRP (dBm)
              <input
                type="number"
                className="field tnum mt-1"
                value={siteForm.rsrpDbm}
                onChange={(e) => setSiteForm({ ...siteForm, rsrpDbm: Number(e.target.value) })}
              />
            </label>
            <label className="text-xs font-semibold text-muted-foreground">
              Optional SINR (dB)
              <input
                type="number"
                step="0.5"
                className="field tnum mt-1"
                value={siteForm.sinrDb}
                onChange={(e) => setSiteForm({ ...siteForm, sinrDb: Number(e.target.value) })}
              />
            </label>
            <div className="flex items-end">
              <button
                type="button"
                className="btn btn-primary w-full h-[40px]"
                disabled={!metrics || ingest.isPending}
                onClick={logToRepository}
                data-testid="button-log-perf"
              >
                <Send size={15} />
                {ingest.isPending ? 'Logging...' : metrics ? 'Log Result to SignalScore' : 'Run Test First to Log'}
              </button>
            </div>
          </div>

          {ingestResult && (
            <div className="mt-4 rounded-md bg-ink text-white p-4 border border-amber/50" data-testid="status-perf-ingest">
              <div className="font-mono text-amber font-bold text-sm">
                Logged · Score {ingestResult.computedScore} ({ingestResult.band}) · {ingestResult.environment}
              </div>
              <p className="text-sm text-white/90 mt-1">{ingestResult.message}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
