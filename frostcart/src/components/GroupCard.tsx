import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Repeat, Users } from 'lucide-react';
import type { Group } from '../types';
import { fmtDate, inr, itemsTotal } from '../lib/rewards';
import { Badge, Card } from './ui';
import { MiniProgress } from './ProgressCard';

export default function GroupCard({ g, children, to }: { g: Group; children?: ReactNode; to?: string }) {
  return (
    <Card className="flex flex-col gap-3 transition hover:-translate-y-0.5 hover:shadow-lg">
      <Link to={to ?? `/app/groups/${g.id}`} className="block space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold leading-snug">{g.name}</h3>
          <div className="flex shrink-0 gap-1">
            {g.kind === 'permanent' && <Badge tone="navy"><Repeat size={11} />{g.frequency}</Badge>}
            {g.status !== 'open' && <Badge tone="amber">{g.status}</Badge>}
            {g.societyOnly && <Badge tone="mint">society only</Badge>}
          </div>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
          <span className="flex items-center gap-1"><MapPin size={12} />{g.location}</span>
          <span className="flex items-center gap-1"><Users size={12} />{g.memberIds.length} members</span>
          <span className="flex items-center gap-1"><Clock size={12} />{g.kind === 'permanent' ? 'Next' : 'Closes'} {fmtDate(g.closesAt)}</span>
        </div>
        <div className="flex items-baseline justify-between"><span className="text-xl font-extrabold">{inr(itemsTotal(g))}</span><span className="text-xs text-slate-400">committed</span></div>
        <MiniProgress g={g} />
      </Link>
      {children}
    </Card>
  );
}
