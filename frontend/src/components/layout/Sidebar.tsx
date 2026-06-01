import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Dumbbell,
  ListChecks,
  TrendingUp,
  LogOut,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';

function getAvatar(seed: string | undefined) {
  return `https://api.dicebear.com/10.x/avataaars/svg?accessoriesVariant=eyepatch,prescription01&clothesGraphicVariant=&eyebrowsVariant=angryNatural,default,defaultNatural,flatNatural&eyesVariant=squint,surprised,winkWacky&mouthVariant=default,grimace,serious,smile,twinkle&noseProbability=100&topVariant=dreads01,dreads02,shortCurly,shortFlat,shortRound,shortWaved,theCaesar,theCaesarAndSidePart&accessoriesColor=262e33,65c9ff,5199e4,25557c,929598,3c4f5c,b1e2ff,a7ffc4,ffdeb5,ffafb9,ffffb1,ff488e,ff5c5c,ffffff&skinColor=d08b5b,edb98a,ffdbb4,fd9841,f8d25c&seed=${seed}`;
}

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/workouts', icon: Dumbbell, label: 'Workouts', end: true },
  { to: '/exercises', icon: ListChecks, label: 'Exercises', end: true },
  { to: '/workouts/progress', icon: TrendingUp, label: 'Progress', end: true },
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
        <img src="/Taqadumi.png" alt="Taqadumi" className="w-8 h-8 rounded-lg object-contain shrink-0" />
        <span className="text-white font-bold text-lg tracking-tight">Taqadumi</span>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {navItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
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
        ))}
      </nav>

      {/* Logout */}
      <div className="px-3 pb-4 space-y-0.5 border-t border-zinc-800 pt-3">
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
        <div className="w-8 h-8 rounded-full overflow-hidden bg-zinc-800 shrink-0">
          <img src={getAvatar(user?.username)} alt="avatar" className="w-full h-full object-cover" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-white truncate">{user?.username}</p>
          <p className="text-xs text-zinc-500 truncate">{user?.email}</p>
        </div>
      </NavLink>
    </aside>
  );
}
