'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ref, update } from 'firebase/database';
import { db } from '@/lib/firebase';
import { useAuthAndPhase } from '@/context/AuthAndPhaseContext';
import { Gender } from '@/types/hostel';
import { ArrowRight, CheckCircle2, Edit3, Save, User, X } from 'lucide-react';

export const StudentProfileCard: React.FC = () => {
  const { profile, group, systemConfig } = useAuthAndPhase();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [name, setName] = useState(profile?.name || '');
  const [rollNumber, setRollNumber] = useState(profile?.rollNumber || '');
  const [year, setYear] = useState<number>(profile?.year || 1);
  const [department, setDepartment] = useState(profile?.department || '');
  const [mobileNumber, setMobileNumber] = useState(profile?.mobileNumber || '');
  const [gender, setGender] = useState<Gender>(profile?.gender || 'MALE');

  if (!profile) return null;

  const p2Open = systemConfig.phase2Open ?? systemConfig.currentPhase === 'PHASE_2';

  const startEdit = () => {
    setName(profile.name);
    setRollNumber(profile.rollNumber);
    setYear(profile.year || 1);
    setDepartment(profile.department || '');
    setMobileNumber(profile.mobileNumber || '');
    setGender(profile.gender || 'MALE');
    setMsg(null);
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{10}$/.test(mobileNumber.trim())) {
      setMsg('Error: Mobile number must be 10 digits.');
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      await update(ref(db, `users/${profile.uid}`), {
        name: name.trim(),
        rollNumber: rollNumber.trim().toUpperCase(),
        year,
        department: department.trim().toUpperCase(),
        mobileNumber: mobileNumber.trim(),
        gender,
      });
      setEditing(false);
      setMsg('Profile details updated!');
    } catch (err: any) {
      setMsg(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-100 text-indigo-700">
            <User className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900">Student Dashboard &amp; Profile</h1>
            <p className="text-xs text-slate-500">
              {profile.email} • <span className="font-bold text-indigo-700">{profile.gender} HOSTEL</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!editing && (
            <button
              onClick={startEdit}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 flex items-center gap-1.5"
            >
              <Edit3 className="h-3.5 w-3.5" /> Edit Details
            </button>
          )}
          {p2Open && (
            <Link
              href="/book"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              Go to Phase 2 Bus Map <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {msg && (
        <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${msg.startsWith('Error') ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-800'}`}>
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}

      {editing ? (
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Full Name</label>
            <input className="w-full border rounded-xl px-3 py-2 text-sm" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Register Number</label>
            <input className="w-full border rounded-xl px-3 py-2 text-sm font-mono uppercase" value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} required />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Year</label>
            <select className="w-full border rounded-xl px-3 py-2 text-sm" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              <option value={1}>1st Year</option>
              <option value={2}>2nd Year</option>
              <option value={3}>3rd Year</option>
              <option value={4}>4th Year</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Department</label>
            <input className="w-full border rounded-xl px-3 py-2 text-sm uppercase" value={department} onChange={(e) => setDepartment(e.target.value)} required />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Mobile Number</label>
            <input className="w-full border rounded-xl px-3 py-2 text-sm font-mono" value={mobileNumber} onChange={(e) => setMobileNumber(e.target.value)} required />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Gender (Hostel)</label>
            <select
              className="w-full border rounded-xl px-3 py-2 text-sm disabled:opacity-60"
              value={gender}
              disabled={Boolean(profile.groupId || profile.allocatedRoomId)}
              onChange={(e) => setGender(e.target.value as Gender)}
              title={profile.groupId ? 'Leave or delete your group to change gender' : undefined}
            >
              <option value="MALE">Male (Boys Hostel)</option>
              <option value="FEMALE">Female (Girls Hostel)</option>
            </select>
          </div>
          <div className="sm:col-span-3 flex items-end justify-end gap-2">
            <button type="submit" disabled={saving} className="flex-1 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center justify-center gap-1.5">
              <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save'}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="px-3 py-2 rounded-xl border text-xs font-bold text-slate-600">
              <X className="h-4 w-4" />
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border">
            <div className="text-slate-400 font-semibold">Name</div>
            <div className="font-bold text-slate-900 mt-0.5 truncate">{profile.name}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border">
            <div className="text-slate-400 font-semibold">Register No</div>
            <div className="font-mono font-bold text-slate-900 mt-0.5">{profile.rollNumber}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border">
            <div className="text-slate-400 font-semibold">Year &amp; Dept</div>
            <div className="font-bold text-slate-900 mt-0.5">Yr {profile.year || 1} • {profile.department || '-'}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border">
            <div className="text-slate-400 font-semibold">Mobile</div>
            <div className="font-mono font-bold text-slate-900 mt-0.5">{profile.mobileNumber || '-'}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border">
            <div className="text-slate-400 font-semibold">Group Status</div>
            <div className="font-bold text-indigo-700 mt-0.5">{group ? `${group.status} (${Object.keys(group.members || {}).length}/${group.capacity})` : 'No Group'}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border">
            <div className="text-slate-400 font-semibold">Allocated Door</div>
            <div className="font-mono font-bold text-emerald-700 mt-0.5">{profile.allocatedDoorNumber || 'Pending'}</div>
          </div>
        </div>
      )}
    </div>
  );
};
