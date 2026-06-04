import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Calendar, BookOpen, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const BottomNav = () => {
  const { userRole } = useAuth();

  const getLinks = () => {
    const common = [
      { name: 'Home', to: '/dashboard', icon: Home },
    ];
    
    // Customize based on roles or keep it generic for Phase 1
    return [
      ...common,
      { name: 'Schedule', to: '/timetable', icon: Calendar },
      { name: 'Homework', to: '/homework', icon: BookOpen },
      { name: 'Profile', to: '/profile', icon: User },
    ];
  };

  const links = getLinks();

  return (
    <div className="md:hidden fixed bottom-0 w-full bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 z-50 pb-safe transition-colors duration-300">
      <div className="flex justify-around items-center h-16">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.name}
              to={link.to}
              className={({ isActive }) => `
                flex flex-col items-center justify-center w-full h-full space-y-1
                ${isActive ? 'text-primary' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'}
              `}
            >
              <Icon className="h-6 w-6" />
              <span className="text-[10px] font-medium">{link.name}</span>
            </NavLink>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNav;
