'use client';

import React, { useState } from 'react';
import { useAuthAndPhase } from '@/context/AuthAndPhaseContext';
import { autoAllocateSoloAndIncompleteAction, updateSystemPhaseAction } from '@/lib/adminActions';
import { SystemPhase } from '@/types/hostel';
import { Power, Radio, Sparkles } from 'lucide-react';

export const PhaseController: React.FC = () => {
  const { systemConfig } = useAuthAndPhase();
  const [endTimeStr, setEndTimeStr] = useState(
    new Date(systemConfig.phaseEndTime || Date.now() + 86_400_000).toISOString().slice(0, 16)
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const p1Open = systemConfig.phase1Open ?? systemConfig.currentPhase === 'PHASE_1';
  const p2Open = systemConfig.phase2Open ?? systemConfig.currentPhase === 'PHASE_2';

  const applyToggles = async (nextP1: boolean, nextP2: boolean) => {
    const ts = new Date(endTimeStr).getTime() || Date.now() + 86_400_000;
    const nextPhase: SystemPhase = nextP2 ? 'PHASE_2' : nextP1 ? 'PHASE_1' : 'CLOSED';
    await updateSystemPhaseAction(nextPhase, ts, systemConfig.holdDurationSeconds || 180, nextP1, nextP2);

    if (nextP2 && !p2Open) {
      const filled = await autoAllocateSoloAndIncompleteAction();
      setStatusMsg(`Phase 2 turned ON! Auto-assigned ${filled} "No Group" students into incomplete groups/rooms.`);
    } else {
      setStatusMsg(`Updated: Phase 1 is ${nextP1 ? 'ON' : 'OFF'} • Phase 2 is ${nextP2 ? 'ON' : 'OFF'}`);
    }
  };

  const handleAutoAllocate = async () => {
    const count = await autoAllocateSoloAndIncompleteAction();
    setStatusMsg(`Auto-allocated ${count} solo / incomplete-group students!`);
  };

  return (
    <div className="bg-white rounded-2xl border p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Radio className="h-5 w-5 text-emerald-600" /> Phase Control Center (ON / OFF)
        </h2>
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-indigo-100 text-indigo-800">
          Active: {systemConfig.currentPhase}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Phase 1 Toggle */}
        <div className={`p-4 rounded-xl border-2 flex items-center justify-between ${p1Open ? 'border-emerald-400 bg-emerald-50/50' : 'border-slate-200 bg-slate-50'}`}>
          <div>
            <div className="font-bold text-sm text-slate-900">Phase 1: Group Formation</div>
            <div className="text-xs text-slate-500">Create/join groups &amp; &quot;No Group For Me&quot; pool</div>
          </div>
          <button
            type="button"
            onClick={() => applyToggles(!p1Open, p2Open)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
              p1Open ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-slate-300 text-slate-800 hover:bg-slate-400'
            }`}
          >
            <Power className="h-3.5 w-3.5" /> {p1Open ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Phase 2 Toggle */}
        <div className={`p-4 rounded-xl border-2 flex items-center justify-between ${p2Open ? 'border-emerald-400 bg-emerald-50/50' : 'border-slate-200 bg-slate-50'}`}>
          <div>
            <div className="font-bold text-sm text-slate-900">Phase 2: Live Room Booking</div>
            <div className="text-xs text-slate-500">Group Leader RedBus-style room &amp; door booking</div>
          </div>
          <button
            type="button"
            onClick={() => applyToggles(p1Open, !p2Open)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
              p2Open ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-slate-300 text-slate-800 hover:bg-slate-400'
            }`}
          >
            <Power className="h-3.5 w-3.5" /> {p2Open ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3 pt-2 border-t">
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Phase Countdown End Time</label>
          <input
            type="datetime-local"
            value={endTimeStr}
            onChange={(e) => setEndTimeStr(e.target.value)}
            className="border rounded-xl px-3 py-2 text-sm"
          />
        </div>

        <button
          onClick={handleAutoAllocate}
          className="px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5"
        >
          <Sparkles className="h-4 w-4" /> Auto-Fill Incomplete Groups &amp; Solo Pool
        </button>
      </div>

      {statusMsg && <div className="text-xs font-semibold text-emerald-700">{statusMsg}</div>}
    </div>
  );
};
