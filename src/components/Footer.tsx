'use client';

import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 bg-white/80 backdrop-blur mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
        <span>SEC Hostel Room Allocation &amp; Booking System</span>
        <span className="font-semibold text-slate-700">
          Built by <span className="text-indigo-600 font-bold">rdxkeerthi</span> &amp;{' '}
          <span className="text-indigo-600 font-bold">Madeswaran</span>
        </span>
      </div>
    </footer>
  );
};
