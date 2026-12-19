import { Link } from 'react-router-dom';
import { CalendarClock, PlusCircle, Repeat } from 'lucide-react';
import { api, useStore } from '../data/store';
import GroupCard from '../components/GroupCard';
import { Badge, Button, Empty } from '../components/ui';
import { fmtDate } from '../lib/rewards';
import { useNavigate } from 'react-router-dom';

export default function Permanent() {
  const s = useStore(); const nav = useNavigate();
  const me = s.users.find(u => u.id === s.currentUserId)!;
  const mine = s.groups.filter(g => g.kind === 'permanent' && g.memberIds.includes(me.id));
  const others = s.groups.filter(g => g.kind === 'permanent' && !g.memberIds.includes(me.id) && g.status === 'open');
  const upcoming = [...mine].sort((a, b) => +new Date(a.closesAt) - +new Date(b.closesAt));
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold">Permanent clubs</h1>
        <Link to="/app/groups/new?kind=permanent" className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white"><PlusCircle size={16} />New club</Link></div>
      {upcoming.length > 0 && (
        <div className="rounded-2xl bg-white p-4 shadow-card"><h2 className="mb-2 flex items-center gap-2 text-sm font-bold"><CalendarClock size={16} />Upcoming scheduled orders</h2>
          <ul className="divide-y divide-ice-100 text-sm">{upcoming.map(g => <li key={g.id} className="flex items-center justify-between py-2"><Link to={`/app/permanent/${g.id}`} className="font-semibold">{g.name}</Link><span className="flex items-center gap-2 text-slate-500">{fmtDate(g.closesAt)}<Badge tone="navy">{g.frequency}</Badge></span></li>)}</ul></div>
      )}
      {mine.length === 0 ? <Empty icon={Repeat} title="No clubs yet" text="Create a club for your flat-mates and plan a weekly or monthly grocery run together." />
        : <div className="grid gap-4 md:grid-cols-2">{mine.map(g => <GroupCard key={g.id} g={g} to={`/app/permanent/${g.id}`} />)}</div>}
      {others.length > 0 && <section><h2 className="mb-3 text-lg font-bold">Clubs you can join</h2>
        <div className="grid gap-4 md:grid-cols-2">{others.map(g => <GroupCard key={g.id} g={g}><Button variant="mint" onClick={() => { const r = api.joinGroup(g.id); if (!r) nav(`/app/permanent/${g.id}`); else alert(r); }}>Join club</Button></GroupCard>)}</div></section>}
    </div>
  );
}
