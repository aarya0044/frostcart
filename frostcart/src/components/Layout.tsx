import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Compass, LayoutDashboard, LogOut, PlusCircle, Repeat, Store, User } from 'lucide-react';
import { api, useStore } from '../data/store';
import { Logo } from './ui';

const links = [
  { to: '/app', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/app/explore', label: 'Explore', icon: Compass },
  { to: '/app/permanent', label: 'Clubs', icon: Repeat },
  { to: '/app/vendors', label: 'Vendors', icon: Store },
  { to: '/app/groups/new', label: 'Create', icon: PlusCircle },
  { to: '/app/profile', label: 'Profile', icon: User },
];

export default function Layout() {
  const s = useStore(); const nav = useNavigate();
  const me = s.users.find(u => u.id === s.currentUserId);
  if (!me) return <Navigate to="/login" replace />;
  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <header className="sticky top-0 z-20 border-b border-ice-100 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <NavLink to="/app"><Logo /></NavLink>
          <nav className="hidden items-center gap-1 md:flex">
            {links.map(l => (
              <NavLink key={l.to} to={l.to} end={l.end}
                className={({ isActive }) => `flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-navy-900 text-white' : 'text-navy-700 hover:bg-ice-100'}`}>
                <l.icon size={16} />{l.label}
              </NavLink>
            ))}
          </nav>
          <button onClick={() => { api.logout(); nav('/'); }} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-ice-100" aria-label="Log out">
            <LogOut size={16} /><span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </header>
      <main className="fade-up mx-auto max-w-5xl px-4 py-6"><Outlet /></main>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 border-t border-ice-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {links.map(l => (
          <NavLink key={l.to} to={l.to} end={l.end}
            className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${isActive ? 'text-ice-600' : 'text-slate-400'}`}>
            <l.icon size={20} />{l.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
