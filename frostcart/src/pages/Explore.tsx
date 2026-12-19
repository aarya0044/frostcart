import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api, useStore } from '../data/store';
import GroupCard from '../components/GroupCard';
import { Button, Card, Empty, Notice, inputCls } from '../components/ui';

export default function Explore() {
  const s = useStore(); const nav = useNavigate(); const [sp] = useSearchParams();
  const me = s.users.find(u => u.id === s.currentUserId)!;
  const [q, setQ] = useState(''); const [kind, setKind] = useState<'all' | 'one-time' | 'permanent'>('all');
  const [code, setCode] = useState(sp.get('code') ?? ''); const [err, setErr] = useState<string | null>(null);
  const list = s.groups.filter(g => !g.memberIds.includes(me.id) && g.status === 'open' && (kind === 'all' || g.kind === kind)
    && (g.name + g.location + g.society).toLowerCase().includes(q.toLowerCase()));
  const join = (id: string) => { const r = api.joinGroup(id); setErr(r); if (!r) nav(`/app/groups/${id}`); };
  const byCode = () => {
    const g = api.findByCode(code); if (!g) return setErr('No group found with that code');
    if (g.memberIds.includes(me.id)) return nav(`/app/groups/${g.id}`);
    join(g.id);
  };
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Explore groups</h1>
      <Card className="flex flex-col gap-3 sm:flex-row">
        <input className={inputCls} placeholder="Have an invite code? e.g. SUN8WK" value={code} onChange={e => setCode(e.target.value.toUpperCase())} />
        <Button onClick={byCode} disabled={!code.trim()}>Join with code</Button>
      </Card>
      {err && <Notice>{err}</Notice>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1"><Search size={16} className="absolute left-3 top-3.5 text-slate-400" /><input className={inputCls + ' pl-9'} placeholder="Search by name, location or society" value={q} onChange={e => setQ(e.target.value)} /></div>
        <div className="flex gap-1 rounded-xl bg-white p-1 shadow-card">
          {(['all', 'one-time', 'permanent'] as const).map(k => <button key={k} onClick={() => setKind(k)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold capitalize ${kind === k ? 'bg-navy-900 text-white' : 'text-navy-700'}`}>{k}</button>)}
        </div>
      </div>
      {list.length === 0 ? <Empty icon={Search} title="No open groups match" text="Try another search, or create the first group for your society." />
        : <div className="grid gap-4 md:grid-cols-2">{list.map(g => <GroupCard key={g.id} g={g}><Button variant="mint" onClick={() => join(g.id)}>Join group</Button></GroupCard>)}</div>}
    </div>
  );
}
