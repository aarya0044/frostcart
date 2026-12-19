import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../data/store';
import { isEmail, subscribe } from '../lib/subscribe';

/** Adds `.in` once the element scrolls into view (vertical reveal). */
function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}s` }}>{children}</div>;
}

/** Photo from /public/images. If the file is missing it falls back to a tinted block, so nothing breaks. */
function Photo({ src, label, tone, className = '' }: { src: string; label: string; tone: string; className?: string }) {
  const [ok, setOk] = useState(true);
  return (
    <div className={`relative overflow-hidden ${tone} ${className}`}>
      {ok
        ? <img src={src} alt={label} loading="lazy" onError={() => setOk(false)} className="absolute inset-0 h-full w-full object-cover" />
        : <span className="tracked absolute inset-0 grid place-items-center px-4 text-center text-xs text-forest/85">Photo · {label}</span>}
    </div>
  );
}

const SHELF = [
  { name: 'Fresh produce', note: 'Tomatoes, onions, potatoes, fruit', price: 'From ₹40', src: '/images/produce.jpg', tone: 'bg-moss' },
  { name: 'Pantry staples', note: 'Atta, rice, dal, oil, sugar', price: 'From ₹28', src: '/images/staples.jpg', tone: 'bg-sage' },
  { name: 'Dairy & eggs', note: 'Milk, eggs, butter, paneer', price: 'From ₹40', src: '/images/dairy.jpg', tone: 'bg-cream' },
];

const FEATURES = [
  ['Group carts', 'Neighbours, flatmates or colleagues pool one shared cart with per-person subtotals.'],
  ['Live rewards', 'Watch the group climb discount milestones in real time as items are added.'],
  ['Permanent clubs', 'Weekly or monthly planning cycles with a fresh cart each time and full history.'],
  ['Fair bill split', 'Everyone pays only their share, with paid/pending tracking and pickup codes.'],
];

export default function Landing() {
  const nav = useNavigate();
  const [scroll, setScroll] = useState(0);
  const [mail, setMail] = useState(''); const [subscribed, setSubscribed] = useState(false); const [mailErr, setMailErr] = useState(false); const [busyMail, setBusyMail] = useState(false);
  useEffect(() => {
    const on = () => setScroll(window.scrollY);
    window.addEventListener('scroll', on, { passive: true }); return () => window.removeEventListener('scroll', on);
  }, []);
  const demo = () => { api.login('demo@frostcart.app', 'demo123'); nav('/app'); };
  const par = (k: number): CSSProperties => ({ transform: `translateY(${scroll * 0.05 * k}px)` });
  const word = 'FROSTCART'.split('');

  return (
    <div className="bg-sage font-sans text-forest">

      {/* Fixed navigation */}
      <header className="fixed inset-x-0 top-0 z-50 grid grid-cols-[1fr_auto_1fr] items-center px-5 py-5 md:px-10">
        <Link to="/" className="text-lg font-bold uppercase tracking-tight text-forest">-FrostCart</Link>
        <nav className="hidden rounded-full border border-white/20 bg-[#ffffff1a] px-2 py-1.5 backdrop-blur-[20px] md:flex">
          {[['How it works', '#how'], ['The shelf', '#shelf'], ['Join', '#join']].map(([l, h]) => (
            <a key={h} href={h} className="rounded-full px-5 py-2 text-xs font-bold uppercase tracking-[0.25em] text-forest transition-colors duration-[1200ms] hover:bg-forest hover:text-cream" style={{ transitionTimingFunction: 'var(--ease)' }}>{l}</a>
          ))}
        </nav>
        <div className="col-start-3 flex items-center justify-end gap-3">
          <Link to="/login" className="tracked whitespace-nowrap text-xs text-forest">Log in</Link>
          <Link to="/register" className="tracked whitespace-nowrap rounded-full bg-white px-3 py-2 text-xs text-forest sm:px-4"><span className="sm:hidden">Start</span><span className="hidden sm:inline">Start a group</span></Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative flex min-h-screen flex-col justify-between overflow-hidden px-5 pb-20 pt-24 md:px-10">
        <div className="pointer-events-none absolute inset-0">
          <div style={par(-3)} className="absolute left-[4%] top-[10%] w-[clamp(6.5rem,24vw,16rem)]"><div className="float"><Photo src="/images/staples.jpg" label="staples" tone="bg-moss" className="aspect-[4/5] rounded-[3rem] forest-shadow" /></div></div>
          <div style={par(4)} className="absolute right-[6%] top-[14%] w-[clamp(5.5rem,19vw,14rem)]"><div className="float" style={{ animationDelay: '-2s' }}><Photo src="/images/produce.jpg" label="fresh produce" tone="bg-olive" className="aspect-square rounded-[3rem] forest-shadow" /></div></div>
          <div style={par(-5)} className="absolute bottom-[20%] right-[24%] hidden w-[14vw] max-w-[170px] md:block"><div className="float" style={{ animationDelay: '-4s' }}><Photo src="/images/dairy.jpg" label="dairy" tone="bg-cream" className="aspect-[4/5] rounded-[3rem] forest-shadow" /></div></div>
        </div>
        <div className="relative flex flex-1 items-center">
          <h1 className="font-display text-[min(19vw,38vh)] uppercase leading-[0.75] tracking-[-0.05em] text-forest" aria-label="FrostCart">
            {word.map((c, i) => <span key={i} className="letter" aria-hidden style={{ animationDelay: `${i * 0.05}s` }}>{c}</span>)}
          </h1>
        </div>
        <div className="relative grid gap-6 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <p className="max-w-sm text-sm leading-relaxed">Order together. Save together. Combine your society, hostel or flatmates' groceries into one group order.</p>
          <p className="max-w-sm text-sm leading-relaxed">Unlock shared discounts as the cart grows, then split the bill fairly and pick up with a code.</p>
          <div className="tracked text-xs md:text-right"><p>Pune, India</p><p className="mt-1 opacity-80">411005</p></div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="-mt-12 rounded-t-[5rem] bg-moss px-5 pb-24 pt-20 md:px-10">
        <Reveal><p className="tracked text-xs">How it works</p></Reveal>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(([t, d], i) => (
            <Reveal key={t} delay={i * 0.08}>
              <div className="h-full rounded-[2.5rem] bg-cream p-8 forest-shadow">
                <p className="tracked text-xs opacity-80">0{i + 1}</p>
                <h3 className="mt-10 font-display text-4xl uppercase leading-none">{t}</h3>
                <p className="mt-4 text-sm leading-relaxed">{d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Shelf */}
      <section id="shelf" className="-mt-12 rounded-t-[5rem] bg-olive px-5 pb-28 pt-20 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal><h2 className="font-display text-[min(12vw,22vh)] uppercase leading-[0.8] tracking-[-0.04em]">The shelf</h2></Reveal>
          <Reveal delay={0.1}>
            <button onClick={demo} className="tracked grid h-[clamp(7rem,18vh,10rem)] w-[clamp(7rem,18vh,10rem)] place-items-center rounded-full bg-forest text-xs text-cream transition-transform duration-[1200ms] hover:scale-105" style={{ transitionTimingFunction: 'var(--ease)' }}>Try the demo</button>
          </Reveal>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {SHELF.map((p, i) => (
            <Reveal key={p.name} delay={i * 0.1}>
              <div className="group">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem]">
                  <Photo src={p.src} label={p.name} tone={p.tone} className="h-full w-full transition-transform duration-[1200ms] group-hover:scale-110" />
                  <div className="absolute inset-0 flex items-end justify-center bg-forest/30 p-6 opacity-0 backdrop-blur-[2px] transition-opacity duration-[1200ms] group-hover:opacity-100" style={{ transitionTimingFunction: 'var(--ease)' }}>
                    <button onClick={demo} className="tracked translate-y-8 rounded-full bg-white px-7 py-3 text-xs tracking-widest text-forest transition-transform duration-[1200ms] group-hover:translate-y-0" style={{ transitionTimingFunction: 'var(--ease)' }}>Quick add</button>
                  </div>
                </div>
                <div className="mt-4 flex items-start justify-between">
                  <div><p className="font-bold">{p.name}</p><p className="mt-1 text-xs opacity-80">{p.note}</p></div>
                  <div className="text-right"><p className="tracked text-xs">{p.price}</p></div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer id="join" className="-mt-12 rounded-t-[5rem] bg-forest px-5 pb-8 pt-20 text-sage md:px-10">
        <div className="grid gap-14 md:grid-cols-12">
          <div className="md:col-span-6">
            <h2 className="font-display text-[clamp(2.75rem,9vh,6rem)] uppercase leading-[0.85]">Get the<br />group going</h2>
            {subscribed ? (
              <div className="mt-10 max-w-md">
                <p className="font-display text-4xl uppercase leading-none">Welcome to the club</p>
                <p className="mt-3 text-sm">Let's get you onboarded.</p>
                <Link to={`/register?email=${encodeURIComponent(mail.trim())}`} className="tracked mt-5 inline-block rounded-full bg-sage px-6 py-3 text-xs text-forest">Create your account</Link>
              </div>
            ) : (
              <form onSubmit={async e => { e.preventDefault(); if (!isEmail(mail)) { setMailErr(true); return; } setMailErr(false); setBusyMail(true); await subscribe(mail); setBusyMail(false); setSubscribed(true); }} className="mt-10 max-w-md" noValidate>
                <label className="tracked text-xs" htmlFor="mail">Join the club</label>
                <input id="mail" type="email" value={mail} onChange={e => { setMail(e.target.value); setMailErr(false); }} placeholder="you@example.com" autoComplete="email"
                  aria-invalid={mailErr} className={`mt-3 w-full border-0 border-b bg-transparent py-3 text-sm uppercase tracking-[0.2em] text-sage outline-none placeholder:text-sage/75 ${mailErr ? 'border-cream' : 'border-sage'}`} />
                <p className="mt-3 text-xs opacity-80">{mailErr ? 'Please enter a valid email address.' : 'We only use your email for FrostCart updates. Press Enter to join.'}</p>
                <button type="submit" disabled={busyMail} className="tracked mt-4 rounded-full bg-sage px-6 py-3 text-xs text-forest disabled:opacity-60">{busyMail ? 'Joining' : 'Join'}</button>
              </form>
            )}
          </div>
          <div className="grid grid-cols-2 gap-8 md:col-span-6 md:pl-16">
            <ul className="space-y-4 text-[11px] font-bold uppercase tracking-[0.3em]">
              <li><Link to="/register">Start a group</Link></li><li><Link to="/login">Log in</Link></li><li><button onClick={demo} className="uppercase tracking-[0.3em]">Try the demo</button></li>
            </ul>
            <ul className="space-y-4 text-[11px] font-bold uppercase tracking-[0.3em]">
              <li><a href="#how">How it works</a></li><li><a href="#shelf">The shelf</a></li><li><Link to="/credits">Photo credits</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-20 flex flex-col gap-3 text-[11px] uppercase tracking-[0.2em] opacity-75 md:flex-row md:justify-between">
          <p>© FrostCart prototype · <Link className="underline" to="/credits">Photo credits</Link></p>
          <p className="max-w-xl normal-case tracking-normal">Independent coordination layer. Not affiliated with Blinkit, Zepto or Swiggy Instamart. Rewards are demo values. No real payments are processed.</p>
        </div>
      </footer>
    </div>
  );
}
