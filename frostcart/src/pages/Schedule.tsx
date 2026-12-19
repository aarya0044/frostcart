import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CalendarClock, History, PauseCircle, PlayCircle, RefreshCw } from 'lucide-react';
import { api, useStore } from '../data/store';
import ProgressCard from '../components/ProgressCard';
import { Badge, Button, Card, Empty, Notice, inputCls } from '../components/ui';
import { addCycle, fmtDate, inr, toLocalInput } from '../lib/rewards';
import type { Frequency } from '../types';

export default function Schedule() {
  const { id } = useParams(); const nav = useNavigate(); const s = useStore();
  const g = s.groups.find(x => x.id === id); const me = s.users.find(u => u.id === s.currentUserId)!;
  const [freq, setFreq] = useState<Frequency | null>(null); const [next, setNext] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null); const [ok, setOk] = useState<string | null>(null);
  if (!g || g.kind !== 'permanent' || !g.frequency) return <Empty icon={CalendarClock} title="Club not found" action={<Link to="/app/permanent" className="text-sm font-semibold text-ice-600">Back to clubs</Link>} />;
  const isHost = g.hostId === me.id; const member = g.memberIds.includes(me.id); const paused = g.pausedIds.includes(me.id);
  const f = freq ?? g.frequency; const n = next ?? toLocalInput(g.closesAt);
  const dates: Date[] = [new Date(g.closesAt)]; for (let i = 0; i < 3; i++) dates.push(addCycle(dates[i].toISOString(), f));
  const flash = (m: string) => { setOk(m); setTimeout(() => setOk(null), 2200); };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h1 className="text-2xl font-extrabold">{g.name}</h1><p className="text-sm text-slate-500">Cycle {g.cycle} · {g.frequency} · {g.memberIds.length} members</p></div>
        <Link to={`/app/groups/${g.id}`} className="rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white">Open cart & payments</Link>
      </div>
      <ProgressCard g={g} />
      {err && <Notice>{err}</Notice>}{ok && <Notice kind="ok">{ok}</Notice>}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-bold"><CalendarClock size={16} />Schedule</h2>
          {isHost ? (
            <div className="space-y-3">
              <label className="block text-sm font-medium">Frequency<select className={inputCls} value={f} onChange={e => setFreq(e.target.value as Frequency)}><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>
              <label className="block text-sm font-medium">Next order date<input type="datetime-local" className={inputCls} value={n} onChange={e => setNext(e.target.value)} /></label>
              <Button onClick={() => { const r = api.setSchedule(g.id, f, n); setErr(r); if (!r) { setFreq(null); setNext(null); flash('Schedule saved'); } }}>Save schedule</Button>
            </div>
          ) : <p className="text-sm text-slate-600">Next order: <b>{fmtDate(g.closesAt)}</b> ({g.frequency}). Only the host can change the schedule.</p>}
          <h3 className="mb-1 mt-5 text-sm font-bold">Upcoming orders</h3>
          <ul className="space-y-1 text-sm">{dates.map((d, i) => <li key={i} className="flex justify-between rounded-lg bg-ice-50 px-3 py-2"><span>{fmtDate(d.toISOString())}</span>{i === 0 && <Badge tone="mint">Current cycle</Badge>}</li>)}</ul>
          <p className="mt-2 text-xs text-slate-400">Each cycle needs host confirmation. Nothing is charged or ordered automatically.</p>
        </Card>
        <Card>
          <h2 className="mb-3 font-bold">Cycle controls</h2>
          <div className="space-y-3 text-sm">
            <p>Status: <Badge tone={g.status === 'open' ? 'mint' : 'amber'}>{g.status}</Badge></p>
            {isHost && g.status === 'open' && <Button onClick={() => { setErr(api.closeOrder(g.id)); }}>Close this cycle</Button>}
            {isHost && g.status !== 'open' && <Button variant="mint" onClick={() => { const r = api.startNextCycle(g.id); setErr(r); if (!r) flash('Fresh cart started for the next cycle'); }}><RefreshCw size={14} />Start next cycle (fresh cart)</Button>}
            {isHost && <p className="text-xs text-slate-500">Close → collect payments → place order → start next cycle. Previous carts are kept in history.</p>}
            {member && <Button variant="outline" onClick={() => setErr(api.togglePause(g.id))}>{paused ? <><PlayCircle size={14} />Resume my membership</> : <><PauseCircle size={14} />Pause my membership</>}</Button>}
            {member && !isHost && <Button variant="danger" onClick={() => { const r = api.leaveGroup(g.id); setErr(r); if (!r) nav('/app/permanent'); }}>Leave club</Button>}
          </div>
        </Card>
      </div>
      <Card>
        <h2 className="mb-2 flex items-center gap-2 font-bold"><History size={16} />Order history</h2>
        {g.history.length === 0 ? <p className="text-sm text-slate-500">Completed cycles will appear here.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="py-1">Cycle</th><th>Closed</th><th>Members</th><th>Items</th><th>Discount</th><th className="text-right">Total</th></tr></thead>
            <tbody className="divide-y divide-ice-100">{[...g.history].reverse().map(h => <tr key={h.cycle}><td className="py-2 font-semibold">#{h.cycle}</td><td>{fmtDate(h.closedOn)}</td><td>{h.members}</td><td>{h.items}</td><td className="text-mint-600">{h.discountPct}%</td><td className="text-right font-bold">{inr(h.total)}</td></tr>)}</tbody></table></div>
        )}
      </Card>
    </div>
  );
}
