import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Dumbbell,
  ListChecks,
  Apple,
  Users,
  Bell,
  Settings,
  LogOut,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/workouts', icon: Dumbbell, label: 'Workouts' },
  { to: '/exercises', icon: ListChecks, label: 'Exercises' },
  { to: '/nutrition', icon: Apple, label: 'Nutrition', soon: true },
  { to: '/feed', icon: Users, label: 'Feed', soon: true },
  { to: '/notifications', icon: Bell, label: 'Notifications', soon: true },
];

export default function Sidebar() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <aside className="hidden lg:flex flex-col w-70 shrink-0 bg-zinc-900 border-r border-zinc-800 h-dvh sticky top-0">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 h-16 border-b border-zinc-800">
        <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center shrink-0">
          <span className="text-white font-black text-sm">G</span>
        </div>
        <span className="text-white font-bold text-lg tracking-tight">GainTrack</span>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {navItems.map(({ to, icon: Icon, label, soon }) =>
          soon ? (
            <div
              key={to}
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-base font-medium text-zinc-700 cursor-not-allowed select-none"
            >
              <Icon size={20} />
              <span>{label}</span>
              <span className="ml-auto text-[10px] bg-zinc-800 text-zinc-600 px-1.5 py-0.5 rounded font-medium">
                Soon
              </span>
            </div>
          ) : (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-base font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-red-500/10 text-red-500'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                }`
              }
            >
              <Icon size={20} />
              {label}
            </NavLink>
          )
        )}
      </nav>

      {/* Settings + logout */}
      <div className="px-3 pb-4 space-y-0.5 border-t border-zinc-800 pt-3">
        <div className="flex items-center gap-3 px-4 py-3 rounded-lg text-base font-medium text-zinc-700 cursor-not-allowed select-none">
          <Settings size={20} />
          <span>Settings</span>
          <span className="ml-auto text-[10px] bg-zinc-800 text-zinc-600 px-1.5 py-0.5 rounded font-medium">
            Soon
          </span>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-base font-medium text-zinc-400 hover:text-red-400 hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <LogOut size={20} />
          Sign out
        </button>
      </div>

      {/* User info → profile link */}
      <NavLink
        to="/profile"
        className={({ isActive }) =>
          `px-4 py-4 border-t border-zinc-800 flex items-center gap-3 transition-colors ${
            isActive ? 'bg-red-500/10' : 'hover:bg-zinc-800'
          }`
        }
      >
        <div className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center shrink-0">
          <span className="text-white font-bold text-xs uppercase">
            {user?.username?.[0] ?? '?'}
          </span>
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-white truncate">{user?.username}</p>
          <p className="text-xs text-zinc-500 truncate">{user?.email}</p>
        </div>
      </NavLink>
    </aside>
  );
}
