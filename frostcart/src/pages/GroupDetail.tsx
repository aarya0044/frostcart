import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bell, CalendarClock, Copy, Crown, Gift, MapPin, Repeat, RotateCcw, Search, Store, Tag } from 'lucide-react';
import { api, useStore } from '../data/store';
import ProgressCard from '../components/ProgressCard';
import CartPanel from '../components/CartPanel';
import PaymentsPanel from '../components/PaymentsPanel';
import OrderPanel from '../components/OrderPanel';
import TierEditor from '../components/TierEditor';
import { Avatar, Badge, Button, Card, Empty, Notice } from '../components/ui';
import { DEMO_COUPONS, DEMO_VENDORS, fmtDate, inr, memberSubtotal, progress } from '../lib/rewards';
import type { Tier } from '../types';

const tabs = [['overview', 'Overview'], ['cart', 'Shared cart'], ['pay', 'Payments'], ['order', 'Order & pickup']] as const;

export default function GroupDetail() {
  const { id } = useParams(); const nav = useNavigate(); const s = useStore();
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('overview');
  const [err, setErr] = useState<string | null>(null); const [ok, setOk] = useState<string | null>(null);
  const [tiers, setTiers] = useState<Tier[] | null>(null); const [copied, setCopied] = useState(false);
  const g = s.groups.find(x => x.id === id); const me = s.users.find(u => u.id === s.currentUserId)!;
  if (!g) return <Empty icon={Search} title="Group not found" text="It may have been deleted by the host." action={<Link to="/app/explore" className="text-sm font-semibold text-ice-600">Explore groups</Link>} />;
  const member = g.memberIds.includes(me.id); const isHost = g.hostId === me.id; const p = progress(g);
  const host = s.users.find(u => u.id === g.hostId);
  const editing = tiers ?? g.tiers;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-extrabold">{g.name}</h1>
            {g.kind === 'permanent' && <Badge tone="navy"><Repeat size={11} />{g.frequency} · cycle {g.cycle}</Badge>}
            <Badge tone={g.status === 'open' ? 'mint' : 'amber'}>{g.status}</Badge></div>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
            <span className="flex items-center gap-1"><MapPin size={14} />{g.location}</span>
            <span className="flex items-center gap-1"><CalendarClock size={14} />{g.kind === 'permanent' ? 'Next order' : 'Closes'} {fmtDate(g.closesAt)}</span>
            <span className="flex items-center gap-1"><Crown size={14} />Host: {host?.name}</span></p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => { navigator.clipboard?.writeText(`${location.origin}/app/explore?code=${g.code}`); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
            <Copy size={14} />{copied ? 'Link copied' : `Invite · ${g.code}`}</Button>
          {g.kind === 'permanent' && member && <Link to={`/app/permanent/${g.id}`} className="inline-flex items-center rounded-xl border border-ice-200 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-ice-50">Schedule</Link>}
          {isHost && g.status === 'open' && <Button variant="outline" onClick={() => { const r = api.sendReminder(g.id); setErr(r); if (!r) { setOk('Reminder sent to group members'); setTimeout(() => setOk(null), 2500); } }}><Bell size={14} />Remind</Button>}
          {!member && <Button variant="mint" onClick={() => setErr(api.joinGroup(g.id))}>Join group</Button>}
          {member && !isHost && <Button variant="danger" onClick={() => { const r = api.leaveGroup(g.id); setErr(r); if (!r) nav('/app'); }}>Leave</Button>}
          {isHost && <Button variant="danger" onClick={() => { if (confirm('Delete this group for everyone?')) { api.deleteGroup(g.id); nav('/app'); } }}>Delete</Button>}
        </div>
      </div>
      {err && <Notice>{err}</Notice>}
      {g.lastReminderAt && g.status === 'open' && (
        <div className="flex items-center gap-2 rounded-2xl border border-ice-100 bg-ice-100 px-4 py-2.5 text-sm text-forest">
          <Bell size={16} className="shrink-0 text-forest" />
          <span>Host reminder: Order closes {fmtDate(g.closesAt)} — add or finalize your items soon! (Last nudged {fmtDate(g.lastReminderAt)})</span>
        </div>
      )}
      {g.vendorId && (
        <div className="flex items-center justify-between rounded-2xl border border-ice-300 bg-mint-50 px-4 py-2.5 text-sm text-forest">
          <span className="flex items-center gap-2"><Store size={16} /> Fulfilled by <b>{DEMO_VENDORS.find(v => v.id === g.vendorId)?.name ?? 'Local Vendor'}</b> ({g.fulfillment ?? 'pickup'})</span>
          <Link to="/app/vendors" className="text-xs font-semibold underline">View shops</Link>
        </div>
      )}
      <ProgressCard g={g} />
      <div className="flex gap-1 overflow-x-auto rounded-2xl bg-white p-1 shadow-card">
        {tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold ${tab === k ? 'bg-ice-100 text-navy-800' : 'text-slate-600 hover:bg-ice-50'}`}>{l}</button>)}
      </div>

      {tab === 'overview' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <h3 className="mb-2 font-bold">Members ({g.memberIds.length})</h3>
            <ul className="divide-y divide-ice-100">
              {g.memberIds.map(uid => { const u = s.users.find(x => x.id === uid)!; return (
                <li key={uid} className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-3"><Avatar name={u.name} /><div><p className="text-sm font-semibold">{uid === me.id ? 'You' : u.name}</p><p className="text-xs text-slate-500">{u.society}</p></div></div>
                  <div className="flex items-center gap-2">{uid === g.hostId && <Badge tone="navy">Host</Badge>}{g.pausedIds.includes(uid) && <Badge tone="gray">Paused</Badge>}
                    <span className="text-sm font-bold">{inr(memberSubtotal(g, uid))}</span></div>
                </li>); })}
            </ul>
          </Card>
          <div className="space-y-4">
            {g.description && <Card><h3 className="mb-1 font-bold">About</h3><p className="text-sm text-slate-600">{g.description}</p></Card>}
            <Card>
              <h3 className="mb-2 flex items-center gap-2 font-bold"><Gift size={16} className="text-mint-600" />Group rewards</h3>
              {isHost ? (
                <>
                  <TierEditor tiers={editing} onChange={setTiers} disabled={g.status !== 'open'} />
                  {g.status !== 'open' && <p className="mt-2 text-xs text-slate-500">Rewards are locked once the order closes.</p>}
                  {tiers && <div className="mt-3 flex gap-2"><Button onClick={() => { const r = api.setTiers(g.id, tiers); setErr(r); if (!r) { setTiers(null); setOk('Rewards updated'); setTimeout(() => setOk(null), 2000); } }}>Save rewards</Button>
                    <Button variant="outline" onClick={() => setTiers(null)}>Discard</Button></div>}
                  {ok && <div className="mt-2"><Notice kind="ok">{ok}</Notice></div>}
                </>
              ) : (
                <ul className="space-y-1.5 text-sm">{p.tiers.map(t => <li key={t.id} className={`flex justify-between rounded-lg px-3 py-2 ${p.total >= t.threshold ? 'bg-mint-50 text-mint-700' : 'bg-ice-50 text-slate-500'}`}><span>{t.label}</span><b>{inr(t.threshold)}</b></li>)}</ul>
              )}
              <p className="mt-3 text-xs text-slate-400">Demo values. Rewards are funded by FrostCart promotions, local vendors or brand partners — not by any grocery platform.</p>
            </Card>
            <Card>
              <h3 className="mb-1 flex items-center gap-2 font-bold"><Tag size={16} className="text-ice-600" />Coupons & offers</h3>
              {!isHost && <p className="mb-2 text-xs text-slate-500">Only the host can apply a coupon.</p>}
              <div className="mb-1" />
              <div className="space-y-2">
                {DEMO_COUPONS.map(c => {
                  const active = g.appliedCoupon === c.code;
                  return (
                    <div key={c.id} className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${active ? 'border-mint-500 bg-mint-50' : 'border-ice-100 bg-ice-50/50'}`}>
                      <div>
                        <p className="font-bold text-navy-900">{c.code} · <span className="font-semibold text-mint-700">{c.title}</span></p>
                        <p className="text-slate-500">{c.description}</p>
                      </div>
                      {isHost && g.status === 'open' && (
                        <Button variant={active ? 'outline' : 'mint'} onClick={() => setErr(api.applyCoupon(g.id, active ? null : c.code))}>
                          {active ? 'Remove' : 'Apply'}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
            {g.history.length > 0 && member && g.status === 'open' && (
              <Card>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold">Repeat previous order</h3>
                    <p className="text-xs text-slate-500">Add your items from Cycle #{g.history[g.history.length - 1].cycle} to this cart.</p>
                  </div>
                  <Button variant="outline" onClick={() => { const r = api.repeatCycle(g.id, g.history[g.history.length - 1].cycle); setErr(r); if (!r) { setOk('Previous items added to cart'); setTimeout(() => setOk(null), 2000); } }}>
                    <RotateCcw size={14} />Repeat
                  </Button>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
      {tab === 'cart' && <CartPanel g={g} meId={me.id} />}
      {tab === 'pay' && <PaymentsPanel g={g} meId={me.id} />}
      {tab === 'order' && <OrderPanel g={g} meId={me.id} />}
    </div>
  );
}
