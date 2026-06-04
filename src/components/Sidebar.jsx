import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Users, Calendar, BookOpen, Settings, Mail, FileText, IndianRupee, Award, Sliders } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const Sidebar = ({ isOpen, setClose }) => {
  const { userRole } = useAuth();

  const getLinks = () => {
    const common = [
      { name: 'Dashboard', to: '/dashboard', icon: Home },
      { name: 'Announcements', to: '/announcements', icon: BookOpen },
      { name: 'Calendar', to: '/calendar', icon: Calendar },
      { name: 'Messages', to: '/messages', icon: Mail },
      { name: 'Resources', to: '/resources', icon: FileText },
    ];

    if (userRole === 'admin') {
      return [
        ...common,
        { name: 'Academic Config', to: '/admin/config', icon: Sliders },
        { name: 'Manage Users', to: '/admin/users', icon: Users },
        { name: 'Manage Fees', to: '/fees/manage', icon: IndianRupee },
        { name: 'Exams', to: '/exams', icon: Award },
        { name: 'Manage Timetable', to: '/timetable/edit', icon: Calendar },
        { name: 'Registrations', to: '/registrations', icon: FileText },
        { name: 'System Settings', to: '/admin/settings', icon: Settings },
      ];
    }
    if (userRole === 'teacher') {
      return [
        ...common,
        { name: 'My Class', to: '/my-class', icon: Users },
        { name: 'Timetable', to: '/timetable', icon: Calendar },
        { name: 'Homework', to: '/homework', icon: BookOpen },
        { name: 'Attendance', to: '/attendance/mark', icon: Users },
        { name: 'Exams', to: '/exams', icon: Award },
        { name: 'Results Entry', to: '/results/enter', icon: BookOpen },
        { name: 'Manage Fees', to: '/fees/manage', icon: IndianRupee },
        { name: 'Registrations', to: '/registrations', icon: FileText },
      ];
    }
    if (userRole === 'student') {
      return [
        ...common,
        { name: 'Timetable', to: '/timetable', icon: Calendar },
        { name: 'Homework', to: '/homework', icon: BookOpen },
        { name: 'My Attendance', to: '/attendance', icon: Users },
        { name: 'My Results', to: '/results', icon: BookOpen },
        { name: 'Exams', to: '/exams', icon: Award },
        { name: 'My Fees', to: '/fees', icon: IndianRupee },
      ];
    }
    
    return common;
  };

  const links = getLinks();

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-20 bg-gray-900/50 backdrop-blur-sm transition-opacity md:hidden"
          onClick={setClose}
        ></div>
      )}

      {/* Sidebar Content */}
      <div className={`fixed inset-y-0 left-0 z-20 w-64 bg-surface-dark transform transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:inset-0 border-r border-white/10 ${isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}>
        <div className="h-full flex flex-col pt-5 pb-4 overflow-y-auto custom-scrollbar">
          <nav className="mt-2 flex-1 px-3 space-y-1">
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.name}
                  to={link.to}
                  end={link.to === '/dashboard'}
                  onClick={() => { if(window.innerWidth < 768) setClose(); }}
                  className={({ isActive }) =>
                    `group flex items-center px-3 py-3 text-sm font-medium rounded-xl transition-all duration-200 relative overflow-hidden ${
                      isActive
                        ? 'text-white bg-white/10 shadow-inner-soft'
                        : 'text-gray-300 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-secondary rounded-r-full animate-fade-in"></div>
                      )}
                      <Icon
                        className={`flex-shrink-0 -ml-1 mr-3 h-5 w-5 transition-transform duration-200 group-hover:scale-110 ${
                          isActive ? 'text-secondary' : 'text-gray-400 group-hover:text-gray-300'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{link.name}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
