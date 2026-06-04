import React from 'react';

const LoadingScreen = () => {
  return (
    <div className="flex flex-col h-screen w-screen items-center justify-center bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <style>{`
        @keyframes spin-reverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        .animate-spin-reverse {
          animation: spin-reverse 1s linear infinite;
        }
      `}</style>
      <div className="relative flex flex-col items-center">
        {/* Glow and outer ring */}
        <div className="relative w-20 h-20 mb-6">
          <div className="absolute inset-0 bg-indigo-500/20 blur-xl rounded-full animate-pulse"></div>
          <div className="absolute inset-0 border-4 border-indigo-500/20 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-t-indigo-500 rounded-full animate-spin"></div>
          {/* Inner ring spinning reverse */}
          <div className="absolute inset-2 border-4 border-orange-500/15 rounded-full"></div>
          <div className="absolute inset-2 border-4 border-b-orange-500 rounded-full animate-spin-reverse"></div>
        </div>
        
        {/* School Branding & Status */}
        <div className="flex flex-col items-center">
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">
            <span className="bg-gradient-to-r from-indigo-500 to-indigo-400 bg-clip-text text-transparent">Imamia Public School</span>
          </h2>
          <p className="text-[10px] text-gray-400 dark:text-gray-500 font-bold tracking-widest uppercase mt-1">Watergam</p>
          <p className="text-[11px] text-indigo-500/70 font-semibold mt-4 tracking-wider animate-pulse">Loading academic system...</p>
        </div>
      </div>
    </div>
  );
};

export default LoadingScreen;
