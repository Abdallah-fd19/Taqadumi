import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Dumbbell, ListChecks, Apple, User } from 'lucide-react';

const items = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Home', active: true },
  { to: '/workouts', icon: Dumbbell, label: 'Workouts', active: true },
  { to: '/exercises', icon: ListChecks, label: 'Exercises', active: true },
  { to: '/nutrition', icon: Apple, label: 'Nutrition', active: false },
  { to: '/profile', icon: User, label: 'Profile', active: true },
];

export default function BottomNav() {
  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-zinc-900 border-t border-zinc-800 flex z-50">
      {items.map(({ to, icon: Icon, label, active }) =>
        active ? (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center py-2 gap-0.5 text-xs font-medium transition-colors ${
                isActive ? 'text-red-500' : 'text-zinc-500 hover:text-zinc-300'
              }`
            }
          >
            <Icon size={20} />
            <span>{label}</span>
          </NavLink>
        ) : (
          <div
            key={to}
            className="flex-1 flex flex-col items-center justify-center py-2 gap-0.5 text-xs font-medium text-zinc-700 cursor-not-allowed select-none"
          >
            <Icon size={20} />
            <span>{label}</span>
          </div>
        )
      )}
    </nav>
  );
}
