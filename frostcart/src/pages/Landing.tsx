import { Link, useNavigate } from 'react-router-dom';
import { Gift, Repeat, ShieldCheck, Snowflake, Users, Wallet } from 'lucide-react';
import { api } from '../data/store';
import { Logo } from '../components/ui';

const feats = [
  { icon: Users, t: 'Group carts', d: 'Neighbours, flatmates or colleagues pool one shared cart with per-person subtotals.' },
  { icon: Gift, t: 'Live rewards', d: 'Watch the group climb discount milestones in real time as items are added.' },
  { icon: Repeat, t: 'Permanent clubs', d: 'Weekly or monthly planning cycles with a fresh cart each time and full history.' },
  { icon: Wallet, t: 'Fair bill split', d: 'Everyone pays only their share, with paid/pending tracking and pickup codes.' },
];

export default function Landing() {
  const nav = useNavigate();
  return (
    <div className="min-h-screen bg-white">
      <section className="bg-gradient-to-br from-navy-950 via-navy-900 to-navy-600 text-white">
        <div className="mx-auto max-w-5xl px-4 pb-20 pt-5">
          <div className="flex items-center justify-between"><Logo light />
            <div className="flex gap-2"><Link to="/login" className="rounded-xl px-4 py-2 text-sm font-semibold hover:bg-white/10">Log in</Link>
              <Link to="/register" className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-navy-900">Sign up</Link></div></div>
          <div className="mt-16 max-w-2xl fade-up">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-ice-200"><Snowflake size={12} />Built for AWS Winter Hacks</span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight sm:text-6xl">Order together. <span className="text-mint-400">Save together.</span></h1>
            <p className="mt-4 text-lg text-ice-200">FrostCart lets your society, hostel, office or flat-mates combine groceries into one group order, unlock shared rewards and split the bill fairly.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="rounded-xl bg-mint-500 px-6 py-3 font-semibold hover:bg-mint-600">Start a group</Link>
              <button onClick={() => { api.login('demo@frostcart.app', 'demo123'); nav('/app'); }} className="rounded-xl bg-white/10 px-6 py-3 font-semibold ring-1 ring-white/30 hover:bg-white/20">Try the demo</button>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto -mt-10 grid max-w-5xl gap-4 px-4 sm:grid-cols-2 lg:grid-cols-4">
        {feats.map(f => (
          <div key={f.t} className="rounded-2xl border border-ice-100 bg-white p-5 shadow-card"><div className="grid h-10 w-10 place-items-center rounded-xl bg-ice-100 text-ice-600"><f.icon size={20} /></div>
            <h3 className="mt-3 font-bold">{f.t}</h3><p className="mt-1 text-sm text-slate-500">{f.d}</p></div>
        ))}
      </section>
      <section className="mx-auto my-14 flex max-w-5xl items-start gap-3 px-4 text-sm text-slate-500">
        <ShieldCheck className="mt-0.5 shrink-0 text-mint-600" size={18} />
        <p>FrostCart is an independent coordination layer. It is not affiliated with Blinkit, Zepto or Swiggy Instamart. The host places the combined order on any platform or with a local vendor. Rewards shown are demo values funded by FrostCart promotions, vendors or brand partners. No real payments are processed.</p>
      </section>
    </div>
  );
}
