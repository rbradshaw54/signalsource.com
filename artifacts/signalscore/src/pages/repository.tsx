import { useEffect, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, Search, AlertTriangle, Lock, Eye, Building2 } from 'lucide-react';
import {
  useListBuildings, getListBuildingsQueryKey, useGetBuilding, getGetBuildingQueryKey,
  useCreateBuilding, useUpdateBuildingSharing, getGetPlatformSummaryQueryKey,
  type BuildingRecord, type ListBuildingsParams, type BuildingSharingUpdateSharingLevel,
  type BuildingInputBuildingType, type BuildingInputEnvironment, type ListBuildingsEnvironment,
} from '@workspace/api-client-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { PageHead, ScoreChip, Sk, ErrorBox } from '@/components/shell';
import { band } from '@/lib/signal';

const FILTERS = ['All', 'Commercial', 'Residential', 'Shared', 'Retest Due'] as const;
const ENVS: ListBuildingsEnvironment[] = ['All', 'Indoor', 'Outdoor', 'Campus'];
type F = (typeof FILTERS)[number];

function paramsFor(f: F, env: ListBuildingsEnvironment, search: string): ListBuildingsParams {
  const p: ListBuildingsParams = {};
  if (search) p.search = search;
  if (f === 'Commercial' || f === 'Residential') p.type = f;
  if (f === 'Shared') p.filter = 'Shared';
  if (f === 'Retest Due') p.filter = 'RetestDue';
  if (env !== 'All') p.environment = env;
  return p;
}

function Detail({ id }: { id: number }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const q = useGetBuilding(id, { query: { enabled: !!id, queryKey: getGetBuildingQueryKey(id) } });
  const upd = useUpdateBuildingSharing();
  if (q.isLoading) return <div className="panel p-6 space-y-4"><Sk className="h-10 w-2/3" /><Sk className="h-24" /><Sk className="h-40" /></div>;
  if (q.isError || !q.data) return <ErrorBox onRetry={() => q.refetch()} />;
  const b = q.data;
  const setSharing = (sharingLevel: BuildingSharingUpdateSharingLevel, showBuildingName: boolean) =>
    upd.mutate({ id, data: { sharingLevel, showBuildingName } }, {
      onSuccess: (nb) => {
        qc.setQueryData(getGetBuildingQueryKey(id), nb);
        qc.invalidateQueries({ queryKey: getListBuildingsQueryKey() });
        toast({ title: 'Sharing updated', description: `${nb.sharingLevel} visibility` });
      },
    });
  const sorted = [...b.surveys].sort((a, c) => a.surveyDate.localeCompare(c.surveyDate));
  return (
    <div className="panel overflow-hidden" data-testid="panel-building-detail">
      <div className="bg-ink text-[hsl(44_40%_94%)] p-6 flex justify-between gap-4">
        <div>
          <div className="eyebrow !text-amber">{b.environment}{b.zoneType ? ` / ${b.zoneType}` : ''} / {b.buildingType} / {b.city}</div>
          <h2 className="text-3xl font-extrabold mt-1" data-testid="text-building-name">{b.name}</h2>
          <p className="text-sm text-[hsl(180_15%_72%)] mt-1">{b.generalDescription}</p>
          {b.latitude != null && b.longitude != null && (
            <div className="text-xs font-mono text-amber/90 mt-1.5">GPS {b.latitude.toFixed(4)}, {b.longitude.toFixed(4)}</div>
          )}
        </div>
        <ScoreChip score={b.privateScore} size="lg" />
      </div>
      {b.retestDue && (
        <div className="flex items-center gap-2 px-6 py-3 bg-amber/25 text-sm font-semibold border-b border-amber" data-testid="status-retest-due">
          <AlertTriangle size={16} /> Retest due. Last survey {b.latestSurveyDate} is older than 12 months.
        </div>
      )}
      <div className="p-6 grid sm:grid-cols-4 gap-3">
        {([['Private', b.privateScore], ['Carrier A', b.carrierAScore], ['Carrier B', b.carrierBScore], ['Carrier C', b.carrierCScore]] as const).map(([k, v]) => (
          <div key={k} className="rounded-md border border-border p-3 flex items-center gap-3">
            <ScoreChip score={v} size="sm" />
            <div><div className="text-sm font-semibold">{k}</div><div className="text-xs text-muted-foreground">{v == null ? 'Not measured' : band(v)}</div></div>
          </div>
        ))}
      </div>
      <div className="px-6 grid sm:grid-cols-2 gap-3">
        <div className="rounded-md bg-muted p-4"><div className="eyebrow">Home 5G best window</div><div className="tnum text-2xl font-bold">{b.home5gMbps != null ? `${b.home5gMbps} Mbps` : '--'}</div></div>
        <div className="rounded-md bg-muted p-4"><div className="eyebrow">Latest device</div><div className="font-semibold">{b.latestDevice}</div><div className="text-xs text-muted-foreground">{b.latestSurveyDate}</div></div>
      </div>
      <div className="p-6">
        <div className="eyebrow mb-2">Survey history</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-2">Date</th><th>Device</th><th>Points</th><th>Score</th><th className="text-right">Delta</th></tr></thead>
            <tbody className="tnum">
              {sorted.length === 0 && <tr><td colSpan={5} className="py-4 text-muted-foreground font-sans">No surveys yet.</td></tr>}
              {sorted.map((s, i) => {
                const prev = i > 0 ? sorted[i - 1].privateScore : null;
                const d = s.privateScore != null && prev != null ? s.privateScore - prev : null;
                return (
                  <tr key={s.id} className="border-t border-border" data-testid={`row-survey-${s.id}`}>
                    <td className="py-2">{s.surveyDate}</td><td className="font-sans">{s.device}</td><td>{s.pointsCount}</td>
                    <td>{s.privateScore ?? '--'}</td>
                    <td className={`text-right ${d == null ? 'text-muted-foreground' : d >= 0 ? 'text-teal' : 'text-destructive'}`}>{d == null ? '--' : `${d > 0 ? '+' : ''}${d}`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <div className="p-6 border-t border-border bg-muted/40">
        <div className="eyebrow mb-3">Sharing visibility</div>
        <div className="flex flex-wrap items-center gap-4 justify-between">
          <div className="seg">
            {(['private', 'summary', 'full'] as const).map((l) => (
              <button key={l} data-active={b.sharingLevel === l} disabled={upd.isPending} onClick={() => setSharing(l, b.showBuildingName)} data-testid={`button-sharing-${l}`}>
                {l === 'private' ? <span className="inline-flex items-center gap-1"><Lock size={12} />Private</span> : l === 'summary' ? 'Summary' : <span className="inline-flex items-center gap-1"><Eye size={12} />Full</span>}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <Switch checked={b.showBuildingName} disabled={upd.isPending} onCheckedChange={(v) => setSharing(b.sharingLevel, v)} data-testid="switch-show-name" />
            Show building name
          </label>
        </div>
        <p className="text-xs text-muted-foreground mt-3">Street addresses are never published at any level.</p>
      </div>
    </div>
  );
}

function AddBuilding({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (v: boolean) => void; onCreated: (b: BuildingRecord) => void }) {
  const qc = useQueryClient();
  const create = useCreateBuilding();
  const [f, setF] = useState({ name: '', city: '', generalDescription: '', buildingType: 'Commercial' as BuildingInputBuildingType, environment: 'Indoor' as BuildingInputEnvironment, zoneType: '', latitude: '', longitude: '', streetAddressPrivate: '', home5gMbps: '' });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate({ data: { name: f.name, city: f.city, generalDescription: f.generalDescription, buildingType: f.buildingType, environment: f.environment, zoneType: f.zoneType || undefined, latitude: f.latitude ? Number(f.latitude) : null, longitude: f.longitude ? Number(f.longitude) : null, streetAddressPrivate: f.streetAddressPrivate || undefined, sharingLevel: 'private', showBuildingName: false, home5gMbps: f.home5gMbps ? Number(f.home5gMbps) : null } }, {
      onSuccess: (b) => {
        qc.invalidateQueries({ queryKey: getListBuildingsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetPlatformSummaryQueryKey() });
        onCreated(b); onOpenChange(false);
        setF({ name: '', city: '', generalDescription: '', buildingType: 'Commercial', environment: 'Indoor', zoneType: '', latitude: '', longitude: '', streetAddressPrivate: '', home5gMbps: '' });
      },
    });
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[hsl(var(--paper))]">
        <DialogHeader><DialogTitle className="font-display text-2xl">Add an indoor or outdoor site</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <input required className="field" placeholder="Site or building name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} data-testid="input-building-name" />
          <div className="grid grid-cols-3 gap-2">
            <input required className="field" placeholder="City" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} data-testid="input-building-city" />
            <select className="field" value={f.environment} onChange={(e) => setF({ ...f, environment: e.target.value as BuildingInputEnvironment })} data-testid="select-building-env">
              <option>Indoor</option><option>Outdoor</option><option>Campus</option>
            </select>
            <select className="field" value={f.buildingType} onChange={(e) => setF({ ...f, buildingType: e.target.value as BuildingInputBuildingType })} data-testid="select-building-type">
              <option>Commercial</option><option>Residential</option>
            </select>
          </div>
          <input className="field" placeholder="Zone type (e.g. Container Yard, Office, Rail Corridor, Ag Campus)" value={f.zoneType} onChange={(e) => setF({ ...f, zoneType: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <input className="field" type="number" step="any" placeholder="Latitude (optional)" value={f.latitude} onChange={(e) => setF({ ...f, latitude: e.target.value })} />
            <input className="field" type="number" step="any" placeholder="Longitude (optional)" value={f.longitude} onChange={(e) => setF({ ...f, longitude: e.target.value })} />
          </div>
          <input className="field" placeholder="General description (e.g. 12-storey office, glass curtain wall)" value={f.generalDescription} onChange={(e) => setF({ ...f, generalDescription: e.target.value })} data-testid="input-building-description" />
          <input className="field" placeholder="Street address (private, never published)" value={f.streetAddressPrivate} onChange={(e) => setF({ ...f, streetAddressPrivate: e.target.value })} data-testid="input-building-address" />
          <input className="field" type="number" placeholder="Home 5G best-window Mbps (optional)" value={f.home5gMbps} onChange={(e) => setF({ ...f, home5gMbps: e.target.value })} data-testid="input-building-home5g" />
          {create.isError && <p className="text-sm text-destructive">Could not save. Check the fields and try again.</p>}
          <button className="btn btn-primary w-full" disabled={create.isPending} data-testid="button-submit-building">{create.isPending ? 'Saving...' : 'Add to repository'}</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Repository() {
  const [filter, setFilter] = useState<F>('All');
  const [env, setEnv] = useState<ListBuildingsEnvironment>('All');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  useEffect(() => { const t = setTimeout(() => setDebounced(search.trim()), 250); return () => clearTimeout(t); }, [search]);
  const params = paramsFor(filter, env, debounced);
  const list = useListBuildings(params, { query: { queryKey: getListBuildingsQueryKey(params) } });
  const items = list.data ?? [];
  useEffect(() => { if (selected == null && items.length) setSelected(items[0].id); }, [items, selected]);

  return (
    <div>
      <PageHead eyebrow="Indoor & outdoor weak-signal repository" title={<>Every location,<br />on the record.</>} sub="Search measured indoor buildings, outdoor industrial yards, and hybrid campuses fed by any RF device."
        right={<button className="btn btn-amber" onClick={() => setAdding(true)} data-testid="button-add-building"><Plus size={16} /> Add site</button>} />
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="flex flex-col gap-3 mb-5">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input type="search" className="field pl-9" placeholder="Search by site, city, device, or zone" value={search} onChange={(e) => setSearch(e.target.value)} data-testid="input-search-buildings" />
            </div>
            <div className="seg">
              {ENVS.map((e) => <button key={e} data-active={env === e} onClick={() => setEnv(e)} data-testid={`button-env-${e.toLowerCase()}`}>{e === 'All' ? 'All zones' : e}</button>)}
            </div>
          </div>
          <div className="seg self-start">
            {FILTERS.map((f) => <button key={f} data-active={filter === f} onClick={() => setFilter(f)} data-testid={`button-filter-${f.replace(' ', '-').toLowerCase()}`}>{f}</button>)}
          </div>
        </div>
        <div className="grid lg:grid-cols-[380px_1fr] gap-6 items-start">
          <div className="flex flex-col gap-2">
            {list.isLoading ? Array.from({ length: 5 }).map((_, i) => <Sk key={i} className="h-20" />)
              : list.isError ? <ErrorBox onRetry={() => list.refetch()} />
              : items.length === 0 ? (
                <div className="panel p-8 text-center">
                  <Building2 className="mx-auto text-muted-foreground" />
                  <p className="font-semibold mt-3">No buildings match.</p>
                  <p className="text-sm text-muted-foreground">Try another filter, or add the first one.</p>
                </div>
              ) : items.map((b) => (
                <button key={b.id} onClick={() => setSelected(b.id)} data-testid={`card-building-${b.id}`}
                  className={`panel p-4 flex items-center gap-4 text-left transition-all ${selected === b.id ? 'ring-2 ring-amber -translate-y-0.5' : 'hover:-translate-y-0.5'}`}>
                  <ScoreChip score={b.privateScore} />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold truncate">{b.name}</div>
                    <div className="text-xs text-muted-foreground">{b.buildingType} / {b.city}</div>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      <span className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${b.environment === 'Outdoor' ? 'bg-teal text-white' : b.environment === 'Campus' ? 'bg-ink text-amber' : 'bg-muted'}`}>{b.environment}</span>
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-muted">{b.sharingLevel}</span>
                      {b.retestDue && <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber/40">retest due</span>}
                    </div>
                  </div>
                </button>
              ))}
          </div>
          {selected != null ? <Detail id={selected} /> : <div className="panel p-10 text-center text-muted-foreground">Select a building to see its record.</div>}
        </div>
      </div>
      <AddBuilding open={adding} onOpenChange={setAdding} onCreated={(b) => setSelected(b.id)} />
    </div>
  );
}
