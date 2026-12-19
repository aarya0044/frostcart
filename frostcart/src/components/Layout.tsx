import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api, useStore } from '../data/store';
import { Logo } from './ui';

const links = [
  { to: '/app', label: 'Home', end: true },
  { to: '/app/explore', label: 'Explore' },
  { to: '/app/permanent', label: 'Clubs' },
  { to: '/app/groups/new', label: 'Create' },
  { to: '/app/profile', label: 'Profile' },
];

export default function Layout() {
  const s = useStore(); const nav = useNavigate();
  const me = s.users.find(u => u.id === s.currentUserId);
  if (!me) return <Navigate to="/login" replace />;
  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <header className="sticky top-0 z-20 bg-ice-50/90">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-3 px-5 py-4 md:grid-cols-[1fr_auto_1fr]">
          <NavLink to="/app"><Logo /></NavLink>
          <nav className="hidden rounded-full border border-forest/15 bg-white/40 p-1.5 backdrop-blur-[20px] md:flex">
            {links.map(l => (
              <NavLink key={l.to} to={l.to} end={l.end}
                className={({ isActive }) => `rounded-full px-5 py-2 text-[10px] font-bold uppercase tracking-[0.25em] transition-colors duration-[1200ms] ${isActive ? 'bg-forest text-cream' : 'text-forest hover:bg-ice-200'}`}
                style={{ transitionTimingFunction: 'var(--ease)' }}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex justify-end">
            <button onClick={() => { api.logout(); nav('/'); }} className="rounded-full bg-white px-4 py-2 text-[10px] font-bold uppercase tracking-[0.25em] text-forest" aria-label="Log out">Log out</button>
          </div>
        </div>
      </header>
      <main className="app-shell mx-auto max-w-6xl px-5 py-6"><Outlet /></main>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-ice-200 bg-cream pb-[env(safe-area-inset-bottom)] md:hidden">
        {links.map(l => (
          <NavLink key={l.to} to={l.to} end={l.end}
            className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-bold uppercase tracking-wider ${isActive ? 'text-forest' : 'text-forest/50'}`}>
            {l.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
