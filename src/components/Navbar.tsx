'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuthAndPhase } from '@/context/AuthAndPhaseContext';
import { Building2, Clock, Crown, LogOut, ShieldCheck } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { profile, group, systemConfig, isLeader, logout } = useAuthAndPhase();
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, Math.floor((systemConfig.phaseEndTime - Date.now()) / 1000));
      const h = Math.floor(diff / 3600);
      const m = Math.floor((diff % 3600) / 60);
      const s = diff % 60;
      setTimeLeft(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [systemConfig.phaseEndTime]);

  const phaseBadge =
    systemConfig.currentPhase === 'PHASE_1'
      ? 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40'
      : systemConfig.currentPhase === 'PHASE_2'
        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
        : 'bg-rose-500/20 text-rose-200 border-rose-400/40';

  return (
    <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="flex items-center gap-2 font-extrabold text-lg">
            <Building2 className="h-6 w-6 text-indigo-400" />
            <span>SEC Hostel RTDB</span>
          </Link>

          <div className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-2 ${phaseBadge}`}>
            <span>{systemConfig.phaseTitle}</span>
            <span className="font-mono flex items-center gap-1 opacity-90">
              <Clock className="h-3 w-3" /> {timeLeft}
            </span>
          </div>
        </div>

        {profile && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold">{profile.name}</div>
              <div className="text-[11px] text-slate-400 font-mono">{profile.rollNumber}</div>
            </div>

            {profile.role === 'ADMIN' ? (
              <Link
                href="/admin"
                className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-1.5"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Admin Panel
              </Link>
            ) : (
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-800 border border-slate-700 flex items-center gap-1">
                {isLeader && <Crown className="h-3.5 w-3.5 text-amber-400" />}
                {isLeader ? 'GROUP LEADER' : 'STUDENT'}
                {group && ` • ${Object.keys(group.members || {}).length}/${group.capacity}`}
              </span>
            )}

            <button
              onClick={logout}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1.5"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
