import { Link } from 'react-router-dom';
import { Compass, Gift, PlusCircle, Store, Users, Wallet } from 'lucide-react';
import { useStore } from '../data/store';
import GroupCard from '../components/GroupCard';
import { Card, Empty } from '../components/ui';
import { inr, memberDue, memberSubtotal, progress } from '../lib/rewards';

export default function Dashboard() {
  const s = useStore(); const me = s.users.find(u => u.id === s.currentUserId)!;
  const mine = s.groups.filter(g => g.memberIds.includes(me.id));
  const committed = mine.reduce((a, g) => a + memberSubtotal(g, me.id), 0);
  const saved = mine.reduce((a, g) => a + memberSubtotal(g, me.id) - memberDue(g, me.id), 0);
  const vendorOrders = me.role === 'vendor' ? s.groups.filter(g => g.status === 'closed' || g.status === 'placed') : [];
  const stat = (Icon: typeof Users, l: string, v: string, c = 'text-ice-600') => (
    <Card className="!p-4"><Icon size={18} className={c} /><p className="mt-2 text-2xl font-extrabold">{v}</p><p className="text-xs text-slate-500">{l}</p></Card>
  );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold">Hi, {me.name.split(' ')[0]} 👋</h1><p className="text-sm text-slate-500">{me.society}</p></div>
        <div className="flex gap-2">
          <Link to="/app/explore" className="inline-flex items-center gap-1.5 rounded-xl border border-ice-200 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-ice-50"><Compass size={16} />Explore</Link>
          <Link to="/app/groups/new" className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-700"><PlusCircle size={16} />New group</Link>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {stat(Users, 'my groups', String(mine.length))}{stat(Wallet, 'my committed', inr(committed))}{stat(Gift, 'my savings', inr(saved), 'text-mint-600')}
      </div>
      {vendorOrders.length > 0 && (
        <Card><h2 className="mb-2 flex items-center gap-2 font-bold"><Store size={16} />Vendor order queue</h2>
          <ul className="divide-y divide-ice-100 text-sm">{vendorOrders.map(g => <li key={g.id} className="flex justify-between py-2"><Link className="font-semibold text-ice-600" to={`/app/groups/${g.id}`}>{g.name}</Link><span>{inr(progress(g).payable)} · {g.status}</span></li>)}</ul>
          <p className="mt-2 text-xs text-slate-400">Prototype view of consolidated lists. Vendor-created deals are a future feature.</p></Card>
      )}
      <section><h2 className="mb-3 text-lg font-bold">My groups</h2>
        {mine.length === 0 ? <Empty icon={Users} title="You haven't joined any groups yet" text="Explore groups near you or start your own." action={<Link to="/app/explore" className="text-sm font-semibold text-ice-600">Explore groups →</Link>} />
          : <div className="grid gap-4 md:grid-cols-2">{mine.map(g => <GroupCard key={g.id} g={g} />)}</div>}
      </section>
    </div>
  );
}
