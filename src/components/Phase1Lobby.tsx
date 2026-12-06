'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuthAndPhase } from '@/context/AuthAndPhaseContext';
import {
  createGroupAction,
  joinGroupAction,
  joinSoloPoolAction,
  leaveOrDeleteGroupAction,
  leaveSoloPoolAction,
} from '@/lib/phase1Actions';
import { ArrowRight, CheckCircle2, Copy, Crown, KeyRound, Plus, Sparkles, Trash2, Users } from 'lucide-react';

export const Phase1Lobby: React.FC = () => {
  const { profile, group, soloEntry, systemConfig, isLeader } = useAuthAndPhase();
  const [groupName, setGroupName] = useState('');
  const [capacity, setCapacity] = useState<2 | 4 | 8>(4);
  const [inviteCode, setInviteCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (!profile) return null;

  const isPhase1 = systemConfig.phase1Open ?? systemConfig.currentPhase === 'PHASE_1';
  const isPhase2 = systemConfig.phase2Open ?? systemConfig.currentPhase === 'PHASE_2';
  const memberEntries = group ? Object.entries(group.members || {}) : [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      setBusy(true);
      await createGroupAction(profile, groupName, capacity);
      setGroupName('');
      setMessage({ type: 'ok', text: 'Group created! You are the Group Leader.' });
    } catch (err: any) {
      setMessage({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      setBusy(true);
      await joinGroupAction(profile, inviteCode);
      setInviteCode('');
      setMessage({ type: 'ok', text: 'Successfully joined group!' });
    } catch (err: any) {
      setMessage({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveOrDelete = async () => {
    if (!group) return;
    setMessage(null);
    try {
      setBusy(true);
      await leaveOrDeleteGroupAction(profile, group);
      setMessage({ type: 'ok', text: isLeader ? 'Group deleted.' : 'Left group.' });
    } catch (err: any) {
      setMessage({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {message && (
        <div
          className={`p-3.5 rounded-xl border text-sm font-semibold ${
            message.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {message.text}
        </div>
      )}

      {!group ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Create Group */}
          <form onSubmit={handleCreate} className="bg-white rounded-2xl border p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5">
              <Crown className="h-5 w-5 text-amber-600" />
              <h2 className="text-lg font-bold">Create Group (Become Leader)</h2>
            </div>
            <input
              type="text"
              required
              disabled={!isPhase1 || busy}
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group Name (e.g. Code Warriors)"
              className="w-full border rounded-xl px-3.5 py-2.5 text-sm"
            />
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">Room Sharing Capacity</label>
              <div className="grid grid-cols-3 gap-2">
                {([2, 4, 8] as const).map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => setCapacity(cap)}
                    className={`py-2.5 rounded-xl text-xs font-bold border ${
                      capacity === cap ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    {cap}-Sharing
                  </button>
                ))}
              </div>
            </div>
            <button
              type="submit"
              disabled={!isPhase1 || busy}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Plus className="h-4 w-4" /> Create Group
            </button>
          </form>

          {/* Join Group */}
          <form onSubmit={handleJoin} className="bg-white rounded-2xl border p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-bold">Join Existing Group</h2>
            </div>
            <p className="text-xs text-slate-500">Enter your Group Leader&apos;s invite code (e.g. HSTL-4829). You can only belong to one group.</p>
            <input
              type="text"
              required
              disabled={!isPhase1 || busy}
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="HSTL-XXXX"
              className="w-full border rounded-xl px-3.5 py-2.5 text-sm font-mono uppercase"
            />
            <button
              type="submit"
              disabled={!isPhase1 || busy}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Users className="h-4 w-4" /> Join Group
            </button>
          </form>

          {/* No Group For Me */}
          <div className="bg-white rounded-2xl border border-purple-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-purple-600" />
              <h2 className="text-lg font-bold">No Group For Me?</h2>
            </div>
            <p className="text-xs text-slate-500">
              Don&apos;t have a group in Phase 1? Join the solo auto-allocation pool and the Admin/system will assign you a room in Phase 2.
            </p>
            {soloEntry ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs font-bold text-purple-900">
                  Registered in Solo Pool ({soloEntry.preferredCapacity}-Sharing)
                </div>
                <button
                  onClick={() => leaveSoloPoolAction(profile.uid)}
                  className="w-full py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold hover:bg-rose-50"
                >
                  Remove from Solo Pool
                </button>
              </div>
            ) : (
              <button
                disabled={!isPhase1 || busy}
                onClick={() => joinSoloPoolAction(profile, capacity).then(() => setMessage({ type: 'ok', text: 'Added to Solo Auto-Allocation Pool!' }))}
                className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm disabled:opacity-50"
              >
                No Group For Me ({capacity}-Share Pref)
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border p-6 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold">{group.groupName}</h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    group.status === 'READY' || group.status === 'BOOKED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {group.status} ({memberEntries.length}/{group.capacity})
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Only complete groups (<strong>READY</strong>) can enter Phase 2 room booking.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(group.inviteCode);
                  setMessage({ type: 'ok', text: `Copied invite code: ${group.inviteCode}` });
                }}
                className="px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 font-mono text-xs font-bold flex items-center gap-2"
              >
                {group.inviteCode} <Copy className="h-3.5 w-3.5" />
              </button>

              {group.status !== 'BOOKED' && (
                <button
                  onClick={handleLeaveOrDelete}
                  disabled={busy}
                  className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1.5"
                >
                  <Trash2 className="h-3.5 w-3.5" /> {isLeader ? 'Delete Group' : 'Leave Group'}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: group.capacity }).map((_, idx) => {
              const entry = memberEntries[idx];
              if (!entry) {
                return (
                  <div key={idx} className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400 text-xs font-semibold flex items-center justify-center min-h-[84px]">
                    Empty Slot #{idx + 1}
                  </div>
                );
              }
              const [uid, member] = entry;
              return (
                <div
                  key={uid}
                  className={`p-4 rounded-xl border ${member.isLeader ? 'bg-amber-50/70 border-amber-300' : 'bg-slate-50 border-slate-200'}`}
                >
                  <div className="font-bold text-sm flex items-center gap-1.5">
                    {member.name}
                    {member.isLeader && <Crown className="h-4 w-4 text-amber-600" />}
                  </div>
                  <div className="text-xs font-mono text-slate-500 mt-0.5">{member.rollNumber}</div>
                  <div className="mt-2 text-[10px] font-bold uppercase text-emerald-700">
                    {member.isLeader ? 'GROUP LEADER' : 'MEMBER'}
                  </div>
                </div>
              );
            })}
          </div>

          {(group.status === 'READY' || isPhase2) && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-emerald-900 font-semibold">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                {group.status === 'READY'
                  ? `Group is READY! ${isPhase2 ? 'Phase 2 Live Booking is ON.' : 'Waiting for Admin to turn Phase 2 ON.'}`
                  : `Phase 2 is ON! Your group is ${memberEntries.length}/${group.capacity}. You can view the Phase 2 map while waiting for auto-fill.`}
              </div>
              {isPhase2 && (
                <Link
                  href="/book"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-2"
                >
                  Enter Phase 2 Live Map <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
