import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Menu, User, Bell, LogOut, Sun, Moon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useNotifications } from '../hooks/useNotifications';

const Navbar = ({ onMenuClick }) => {
  const { userRole, logout, currentUser } = useAuth();
  const { notifications, unreadCount, markAsRead } = useNotifications();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef(null);
  
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleNotificationClick = (notif) => {
    if (!notif.is_read) {
      markAsRead(notif.id);
    }
    setShowNotifications(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  return (
    <nav className="glass-dark sticky top-0 z-30 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <div className="flex-shrink-0 flex items-center">
              <button
                type="button"
                className="md:hidden p-2 rounded-md text-gray-300 hover:text-white hover:bg-white/10 focus:outline-none transition-colors mr-2"
                onClick={onMenuClick}
              >
                <span className="sr-only">Open sidebar</span>
                <Menu className="h-6 w-6" aria-hidden="true" />
              </button>
              
              <Link to="/dashboard" className="flex items-center group">
                <div className="bg-white/90 backdrop-blur rounded-xl p-1 shadow-lg border border-white/20 mr-3 transition-transform group-hover:scale-105">
                  <img src="/logo.png" alt="IPS Logo" className="h-10 w-auto object-contain mix-blend-multiply" />
                </div>
                <div className="flex flex-col items-start justify-center">
                  <span className="text-xl font-bold text-white leading-none tracking-tight group-hover:text-secondary transition-colors">IPS</span>
                  <span className="text-[0.6rem] font-medium text-gray-400 uppercase tracking-widest hidden sm:block mt-1">Watergam</span>
                </div>
              </Link>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Dark Mode Toggle */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-full transition-colors"
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDarkMode ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </button>

            {/* Notification Bell */}
            <div className="relative" ref={notificationRef}>
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className={`p-2 text-gray-300 hover:text-white transition-colors relative rounded-full hover:bg-white/10 ${unreadCount > 0 ? 'animate-shake' : ''}`}
              >
                <Bell className="h-6 w-6" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-4 w-4">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-4 w-4 bg-secondary text-[10px] text-white justify-center items-center font-bold">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  </span>
                )}
              </button>
              
              {showNotifications && (
                <div className="origin-top-right absolute right-0 mt-2 w-80 rounded-xl shadow-3d-hover py-1 bg-white dark:bg-gray-800 ring-1 ring-black ring-opacity-5 dark:ring-gray-700 focus:outline-none z-50 overflow-hidden animate-slide-up">
                  <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50/80 dark:bg-gray-900/80 backdrop-blur">
                    <h3 className="text-sm font-bold text-text-primary">Notifications</h3>
                    <span className="text-xs text-primary font-bold bg-primary/10 px-2 py-1 rounded-full">{unreadCount} New</span>
                  </div>
                  
                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-8 text-sm text-text-secondary text-center flex flex-col items-center">
                        <Bell className="h-8 w-8 text-gray-300 mb-2" />
                        You have no notifications.
                      </div>
                    ) : (
                      <ul className="divide-y divide-gray-50">
                        {notifications.map((notif) => (
                          <li 
                            key={notif.id} 
                            onClick={() => handleNotificationClick(notif)}
                            className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors ${!notif.is_read ? 'bg-primary/5' : ''}`}
                          >
                            <p className={`text-sm ${!notif.is_read ? 'font-bold text-text-primary' : 'font-medium text-text-secondary'}`}>
                              {notif.title}
                            </p>
                            <p className="text-xs text-text-secondary mt-1 line-clamp-2">{notif.message}</p>
                            <p className="text-[10px] text-gray-400 mt-2 font-medium">
                              {new Date(notif.created_at).toLocaleDateString()}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center">
              <Link to="/profile" className="flex items-center text-sm font-medium text-gray-300 hover:text-white hover:bg-white/10 px-3 py-2 rounded-lg transition-colors">
                <span className="hidden sm:block mr-2 capitalize">{userRole}</span>
                <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-primary to-primary-light flex items-center justify-center text-white shadow-inner-soft border border-white/20">
                  <User className="h-4 w-4" />
                </div>
              </Link>
            </div>
            
            <button
              onClick={handleLogout}
              className="ml-2 p-2 text-gray-400 hover:text-secondary hover:bg-white/10 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
