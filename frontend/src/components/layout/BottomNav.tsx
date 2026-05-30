import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Dumbbell, ListChecks, TrendingUp, User } from 'lucide-react';

const items = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Home', end: true },
  { to: '/workouts', icon: Dumbbell, label: 'Workouts', end: true },
  { to: '/exercises', icon: ListChecks, label: 'Exercises', end: true },
  { to: '/workouts/progress', icon: TrendingUp, label: 'Progress', end: true },
  { to: '/profile', icon: User, label: 'Profile', end: true },
];

export default function BottomNav() {
  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-zinc-900 border-t border-zinc-800 flex z-50">
      {items.map(({ to, icon: Icon, label, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex-1 flex flex-col items-center justify-center py-2 gap-0.5 text-xs font-medium transition-colors ${
              isActive ? 'text-red-500' : 'text-zinc-500 hover:text-zinc-300'
            }`
          }
        >
          <Icon size={20} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
