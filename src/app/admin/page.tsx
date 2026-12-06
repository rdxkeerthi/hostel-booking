'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { onValue, ref } from 'firebase/database';
import { db } from '@/lib/firebase';
import { AdminShell } from '@/components/admin/AdminShell';
import { PhaseController } from '@/components/admin/PhaseController';
import { ArrowRight, DoorOpen, Layers, Users } from 'lucide-react';

export default function AdminOverviewPage() {
  const [counts, setCounts] = useState({ rooms: 0, booked: 0, groups: 0, students: 0 });

  useEffect(() => {
    const u1 = onValue(ref(db, 'rooms'), (s) => {
      const list = Object.values(s.val() || {}) as any[];
      setCounts((p) => ({ ...p, rooms: list.length, booked: list.filter((r) => r.status === 'BOOKED').length }));
    });
    const u2 = onValue(ref(db, 'groups'), (s) => {
      setCounts((p) => ({ ...p, groups: Object.keys(s.val() || {}).length }));
    });
    const u3 = onValue(ref(db, 'users'), (s) => {
      const list = Object.values(s.val() || {}) as any[];
      setCounts((p) => ({ ...p, students: list.filter((u) => u.role === 'STUDENT').length }));
    });
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  return (
    <AdminShell
      title="Overview & Phase Control"
      subtitle="Manage Phase 1 & Phase 2 switches, auto-allocation, and monitor live hostel metrics."
    >
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          ['Total Rooms', counts.rooms, 'bg-indigo-50 border-indigo-200 text-indigo-900'],
          ['Booked Rooms', counts.booked, 'bg-rose-50 border-rose-200 text-rose-900'],
          ['Active Groups', counts.groups, 'bg-amber-50 border-amber-200 text-amber-900'],
          ['Students', counts.students, 'bg-emerald-50 border-emerald-200 text-emerald-900'],
        ].map(([label, val, cls]) => (
          <div key={String(label)} className={`rounded-2xl border p-4 shadow-sm ${cls}`}>
            <div className="text-[11px] font-bold uppercase opacity-75">{label}</div>
            <div className="text-3xl font-extrabold mt-1">{val}</div>
          </div>
        ))}
      </div>

      <PhaseController />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/admin/rooms" className="bg-white rounded-2xl border p-5 shadow-sm hover:border-indigo-400 transition flex items-center justify-between">
          <div>
            <div className="font-bold text-sm flex items-center gap-2"><Layers className="h-4 w-4 text-indigo-600" /> Floors &amp; Doors</div>
            <div className="text-xs text-slate-500 mt-1">Create Male/Female floors &amp; bulk doors</div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>
        <Link href="/admin/groups" className="bg-white rounded-2xl border p-5 shadow-sm hover:border-indigo-400 transition flex items-center justify-between">
          <div>
            <div className="font-bold text-sm flex items-center gap-2"><Users className="h-4 w-4 text-indigo-600" /> Groups &amp; Students</div>
            <div className="text-xs text-slate-500 mt-1">Add or remove students from groups</div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>
        <Link href="/admin/occupancy" className="bg-white rounded-2xl border p-5 shadow-sm hover:border-indigo-400 transition flex items-center justify-between">
          <div>
            <div className="font-bold text-sm flex items-center gap-2"><DoorOpen className="h-4 w-4 text-indigo-600" /> Occupancy &amp; Export</div>
            <div className="text-xs text-slate-500 mt-1">Click any room to view students &amp; CSV</div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>
      </div>
    </AdminShell>
  );
}
