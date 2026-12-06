'use client';

import React from 'react';
import { useAuthAndPhase } from '@/context/AuthAndPhaseContext';
import { CheckCircle2, Crown, DoorOpen } from 'lucide-react';

export const AllotmentPass: React.FC = () => {
  const { profile, group } = useAuthAndPhase();
  if (!profile?.allocatedDoorNumber) return null;

  return (
    <div className="bg-white rounded-2xl border-2 border-emerald-500 p-6 shadow-lg max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-2xl bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
            Digital Hostel Allotment Pass
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <DoorOpen className="h-6 w-6 text-indigo-600" />
            Door #{profile.allocatedDoorNumber}
          </h2>
          <p className="text-xs text-slate-500">
            Student: {profile.name} ({profile.rollNumber})
          </p>
        </div>
      </div>

      {group && (
        <div className="border-t pt-4 space-y-2">
          <div className="text-xs font-bold uppercase text-slate-500">
            Group: {group.groupName} ({group.capacity}-Sharing)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {Object.entries(group.members || {}).map(([uid, m]) => (
              <div key={uid} className="p-3 rounded-xl bg-slate-50 border flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm flex items-center gap-1.5">
                    {m.name}
                    {m.isLeader && <Crown className="h-3.5 w-3.5 text-amber-500" />}
                  </div>
                  <div className="text-xs font-mono text-slate-500">{m.rollNumber}</div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  ALLOCATED
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
