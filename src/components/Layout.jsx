import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import BottomNav from './BottomNav';
import AIAssistant from './AIAssistant';

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <Navbar onMenuClick={() => setSidebarOpen(true)} />
      
      <div className="flex-1 flex overflow-hidden mt-16 pb-16 md:pb-0">
        <Sidebar isOpen={sidebarOpen} setClose={() => setSidebarOpen(false)} />
        
        <main className="flex-1 overflow-y-auto focus:outline-none">
          <Outlet />
        </main>
      </div>

      <BottomNav />

      {/* Global AI Assistant - available on all pages */}
      <AIAssistant />
    </div>
  );
};

export default Layout;

