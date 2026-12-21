import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Check, MapPin, Plus } from 'lucide-react';
import {
  useListOpportunities, getListOpportunitiesQueryKey, useListProblemAreas, getListProblemAreasQueryKey,
  useCreateProblemReport, useCreateInquiry, getGetPlatformSummaryQueryKey,
  type ListOpportunitiesRole, type ProblemReportReceipt, type AllianceOpportunitySurveyStatus,
} from '@workspace/api-client-react';
import { PageHead, Sk, ErrorBox } from '@/components/shell';

const ROLES: { v: ListOpportunitiesRole; l: string }[] = [{ v: 'all', l: 'All' }, { v: 'survey', l: 'We Survey' }, { v: 'build', l: 'We Build' }, { v: 'manage', l: 'We Manage' }];
const stStyle: Record<AllianceOpportunitySurveyStatus, string> = { covered: 'bg-teal text-white', needed: 'bg-amber text-ink', not_yet: 'bg-muted text-muted-foreground' };
const stLabel: Record<AllianceOpportunitySurveyStatus, string> = { covered: 'Covered', needed: 'Needed', not_yet: 'Not yet' };
const ISSUES = ['Dropped calls', 'No signal', 'Slow data', 'Texts fail', 'Cannot call 911', 'Wi-Fi calling only'];

function Opportunities() {
  const [role, setRole] = useState<ListOpportunitiesRole>('all');
  const params = { role };
  const q = useListOpportunities(params, { query: { queryKey: getListOpportunitiesQueryKey(params) } });
  return (
    <section>
      <div className="flex flex-wrap justify-between items-end gap-3 mb-4">
        <h2 className="text-3xl font-extrabold text-ink">Opportunities marketplace</h2>
        <div className="seg">{ROLES.map((r) => <button key={r.v} data-active={role === r.v} onClick={() => setRole(r.v)} data-testid={`button-role-${r.v}`}>{r.l}</button>)}</div>
      </div>
      {q.isLoading ? <div className="grid md:grid-cols-2 gap-4">{[0, 1, 2, 3].map((i) => <Sk key={i} className="h-40" />)}</div>
        : q.isError ? <ErrorBox onRetry={() => q.refetch()} />
        : (q.data ?? []).length === 0 ? <div className="panel p-8 text-center text-muted-foreground">No open opportunities for this role right now.</div>
        : <div className="grid md:grid-cols-2 gap-4">{(q.data ?? []).map((o) => (
          <div key={o.id} className="panel p-5 hover:-translate-y-0.5 transition-transform" data-testid={`card-opportunity-${o.id}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="eyebrow flex items-center gap-1"><MapPin size={11} />{o.city}</div>
              <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded ${o.environment === 'Outdoor' ? 'bg-teal text-white' : o.environment === 'Campus' ? 'bg-ink text-amber' : 'bg-muted text-ink'}`}>{o.environment}</span>
            </div>
            <div className="font-display text-xl font-bold mt-1">{o.title}</div>
            <div className="text-xs font-mono text-teal font-semibold mt-0.5">{o.recommendedSolution}</div>
            <p className="text-sm text-muted-foreground mt-1.5">{o.summary}</p>
            <div className="grid grid-cols-3 gap-2 mt-4">
              {([['Survey', o.surveyStatus], ['Build', o.buildStatus], ['Manage', o.manageStatus]] as const).map(([k, s]) => (
                <div key={k} className={`rounded px-2 py-1.5 text-xs ${stStyle[s]}`}><div className="font-mono uppercase text-[10px] opacity-80">{k}</div><div className="font-semibold">{stLabel[s]}</div></div>
              ))}
            </div>
          </div>
        ))}</div>}
    </section>
  );
}

function ProblemForm() {
  const qc = useQueryClient();
  const create = useCreateProblemReport();
  const [f, setF] = useState({ locationType: 'Home', issues: [] as string[], carrier: '', cityNeighborhood: '', streetAddressPrivate: '', floorRoomPrivate: '', allowAdvocacy: true, allowContact: false, contactEmail: '' });
  const [err, setErr] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ProblemReportReceipt | null>(null);
  const toggle = (i: string) => setF({ ...f, issues: f.issues.includes(i) ? f.issues.filter((x) => x !== i) : [...f.issues, i] });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!f.issues.length) return setErr('Pick at least one issue.');
    if (f.cityNeighborhood.trim().length < 2) return setErr('Enter a city or neighborhood.');
    if (/\d{2,}\s+\w+/.test(f.cityNeighborhood) || /\b(st|street|ave|avenue|rd|road|blvd|lane|ln|dr)\b\.?/i.test(f.cityNeighborhood)) return setErr('That looks like a street address. Use the private address field below instead; the public field is city or neighborhood only.');
    setErr(null);
    create.mutate({ data: { locationType: f.locationType, issues: f.issues, carrier: f.carrier || undefined, cityNeighborhood: f.cityNeighborhood.trim(), streetAddressPrivate: f.streetAddressPrivate || undefined, floorRoomPrivate: f.floorRoomPrivate || undefined, allowAdvocacy: f.allowAdvocacy, allowContact: f.allowContact, contactEmail: f.allowContact ? f.contactEmail : undefined } }, {
      onSuccess: (r) => { setReceipt(r); qc.invalidateQueries({ queryKey: getListProblemAreasQueryKey() }); qc.invalidateQueries({ queryKey: getGetPlatformSummaryQueryKey() }); },
      onError: () => setErr('Could not submit. Try again.'),
    });
  };
  if (receipt) return (
    <div className="panel p-6" data-testid="panel-report-receipt">
      <Check className="text-teal" /><div className="font-display text-2xl font-bold mt-2">Report logged in {receipt.areaName}</div>
      <p className="text-sm text-muted-foreground mt-1">{receipt.message}</p>
      <div className="tnum mt-3">Area total: <b>{receipt.newAreaCount}</b></div>
      {receipt.hiddenFields.length > 0 && <div className="text-xs mt-2 text-muted-foreground">Kept private: {receipt.hiddenFields.join(', ')}</div>}
      <button className="btn btn-ghost mt-4" onClick={() => { setReceipt(null); setF({ ...f, issues: [], cityNeighborhood: '', streetAddressPrivate: '', floorRoomPrivate: '' }); }} data-testid="button-new-report">File another</button>
    </div>
  );
  return (
    <form onSubmit={submit} className="panel p-6 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <select className="field" value={f.locationType} onChange={(e) => setF({ ...f, locationType: e.target.value })} data-testid="select-location-type">{['Home', 'Apartment', 'Office', 'Retail', 'School', 'Hospital', 'Other'].map((x) => <option key={x}>{x}</option>)}</select>
        <select className="field" value={f.carrier} onChange={(e) => setF({ ...f, carrier: e.target.value })} data-testid="select-carrier"><option value="">Carrier (optional)</option><option>Carrier A</option><option>Carrier B</option><option>Carrier C</option></select>
      </div>
      <div className="flex flex-wrap gap-2">{ISSUES.map((i) => (
        <button type="button" key={i} onClick={() => toggle(i)} data-testid={`checkbox-issue-${i.replace(/\s/g, '-').toLowerCase()}`}
          className={`px-3 py-1.5 rounded-md text-sm border transition-colors ${f.issues.includes(i) ? 'bg-ink text-amber border-ink' : 'border-border hover:bg-muted'}`}>{i}</button>
      ))}</div>
      {f.issues.includes('Cannot call 911') && (
        <div className="flex gap-3 p-4 rounded-md bg-destructive text-white text-sm" data-testid="banner-911"><AlertTriangle className="shrink-0" size={18} /><div><b>If this is an emergency, move outside or to a window and call 911 now.</b> Report inability to reach 911 to your carrier and building management immediately. We escalate these reports first.</div></div>
      )}
      <input className="field" placeholder="City or neighborhood (public)" value={f.cityNeighborhood} onChange={(e) => setF({ ...f, cityNeighborhood: e.target.value })} data-testid="input-city-neighborhood" />
      <div className="rounded-md border border-dashed border-border p-3 space-y-2">
        <div className="eyebrow">Private, never shown</div>
        <input className="field" placeholder="Street address (optional)" value={f.streetAddressPrivate} onChange={(e) => setF({ ...f, streetAddressPrivate: e.target.value })} data-testid="input-private-address" />
        <input className="field" placeholder="Floor / room (optional)" value={f.floorRoomPrivate} onChange={(e) => setF({ ...f, floorRoomPrivate: e.target.value })} data-testid="input-private-floor" />
      </div>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={f.allowAdvocacy} onChange={(e) => setF({ ...f, allowAdvocacy: e.target.checked })} className="accent-[hsl(187_68%_22%)]" data-testid="checkbox-advocacy" />Count my report in area advocacy to carriers and the city</label>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={f.allowContact} onChange={(e) => setF({ ...f, allowContact: e.target.checked })} className="accent-[hsl(187_68%_22%)]" data-testid="checkbox-contact" />You may contact me about a fix</label>
      {f.allowContact && <input type="email" required className="field" placeholder="Email" value={f.contactEmail} onChange={(e) => setF({ ...f, contactEmail: e.target.value })} data-testid="input-contact-email" />}
      {err && <p className="text-sm text-destructive" data-testid="text-form-error">{err}</p>}
      <button className="btn btn-primary w-full" disabled={create.isPending} data-testid="button-submit-problem">{create.isPending ? 'Submitting...' : 'Report the problem'}</button>
    </form>
  );
}

function AreaLog() {
  const q = useListProblemAreas();
  return (
    <div className="panel p-5">
      <div className="eyebrow mb-3">Area problem log</div>
      {q.isLoading ? <div className="space-y-2">{[0, 1, 2].map((i) => <Sk key={i} className="h-14" />)}</div>
        : q.isError ? <ErrorBox onRetry={() => q.refetch()} />
        : (q.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">No reports yet.</p>
        : <div className="space-y-2">{[...(q.data ?? [])].sort((a, b) => b.reportCount - a.reportCount).map((a) => (
          <div key={a.id} className="flex gap-3 items-start p-3 rounded-md bg-muted/60" data-testid={`row-area-${a.id}`}>
            <div className="tnum text-2xl font-bold w-12 text-teal">{a.reportCount}</div>
            <div className="flex-1"><div className="font-semibold">{a.areaName}</div><div className="text-xs text-muted-foreground">{a.summary}</div></div>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-ink text-amber whitespace-nowrap">{a.status}</span>
          </div>
        ))}</div>}
    </div>
  );
}

function MembershipForm() {
  const create = useCreateInquiry();
  const [f, setF] = useState({ name: '', company: '', email: '', role: 'Survey', collectionMethod: 'Android Phone', buildingsCount: '1-10', interest: '' });
  const [done, setDone] = useState<string | null>(null);
  const submit = (e: FormEvent) => { e.preventDefault(); create.mutate({ data: { inquiryType: 'alliance', ...f } }, { onSuccess: (r) => setDone(r.message) }); };
  if (done) return <div className="panel-ink p-8"><Check className="text-amber" /><div className="font-display text-2xl font-bold mt-2">Inquiry received.</div><p className="text-[hsl(180_15%_72%)]" data-testid="text-inquiry-success">{done}</p></div>;
  return (
    <form onSubmit={submit} className="panel-ink p-8 grid sm:grid-cols-2 gap-3">
      <div className="sm:col-span-2 font-display text-2xl font-bold">Founding membership & sales</div>
      <input required className="field !text-ink" placeholder="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} data-testid="input-inquiry-name" />
      <input required className="field !text-ink" placeholder="Company" value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} data-testid="input-inquiry-company" />
      <input required type="email" className="field !text-ink sm:col-span-2" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} data-testid="input-inquiry-email" />
      <select className="field !text-ink" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} data-testid="select-inquiry-role"><option>Survey</option><option>Build</option><option>Manage</option><option>Property owner</option></select>
      <select className="field !text-ink" value={f.collectionMethod} onChange={(e) => setF({ ...f, collectionMethod: e.target.value })} data-testid="select-inquiry-method"><option>Android Phone</option><option>Xense</option><option>Third-party Scanner</option><option>None yet</option></select>
      <select className="field !text-ink sm:col-span-2" value={f.buildingsCount} onChange={(e) => setF({ ...f, buildingsCount: e.target.value })} data-testid="select-inquiry-buildings"><option>1-10</option><option>11-50</option><option>51-200</option><option>200+</option></select>
      <textarea className="field !text-ink sm:col-span-2" rows={3} placeholder="What do you want to do with the Alliance?" value={f.interest} onChange={(e) => setF({ ...f, interest: e.target.value })} data-testid="input-inquiry-interest" />
      <button className="btn btn-amber sm:col-span-2" disabled={create.isPending} data-testid="button-submit-inquiry">{create.isPending ? 'Sending...' : 'Send inquiry'}</button>
    </form>
  );
}

export default function Alliance() {
  return (
    <div>
      <PageHead eyebrow="Indoor & Outdoor Private Network Alliance" title={<>Find dead zones.<br />Win builds together.</>} sub="Macro carriers are saturated and cutting spend. Independent integrators use shared indoor and outdoor weak-signal data to discover real private 5G, CBRS, and neutral-host opportunities." />
      <div className="mx-auto max-w-7xl px-4 md:px-6 space-y-16">
        <section className="grid md:grid-cols-[1.5fr_1fr] gap-4">
          <div className="panel-ink p-8">
            <div className="eyebrow !text-amber">Founding member</div>
            <div className="font-display text-4xl font-extrabold mt-2">Autonomous Systems</div>
            <p className="text-[hsl(180_15%_72%)] mt-2 max-w-lg">Builder of the Xense survey unit and the SignalScore platform. Surveys, private 5G / CBRS builds, and managed networks.</p>
            <div className="flex gap-2 mt-4">{['Survey', 'Build', 'Manage'].map((t) => <span key={t} className="px-2.5 py-1 rounded bg-amber text-ink text-xs font-bold">{t}</span>)}</div>
          </div>
          <a href="#membership" className="rounded-lg border-2 border-dashed border-ink/30 p-8 flex flex-col justify-center items-center text-center hover:border-amber hover:bg-amber/10 transition-colors" data-testid="link-open-slot">
            <Plus className="text-teal" size={32} />
            <div className="font-display text-2xl font-bold mt-2">Open founding slot</div>
            <p className="text-sm text-muted-foreground">One remaining. Regional survey or integrator teams.</p>
          </a>
        </section>
        <Opportunities />
        <section>
          <h2 className="text-3xl font-extrabold text-ink mb-1">Report a bad signal problem</h2>
          <p className="text-muted-foreground mb-5">Privacy first. Only your city or neighborhood is ever shown.</p>
          <div className="grid lg:grid-cols-2 gap-6 items-start"><ProblemForm /><AreaLog /></div>
        </section>
        <section id="membership"><MembershipForm /></section>
      </div>
    </div>
  );
}
