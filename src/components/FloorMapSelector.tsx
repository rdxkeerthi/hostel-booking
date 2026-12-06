'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { equalTo, onValue, orderByChild, query, ref } from 'firebase/database';
import { db } from '@/lib/firebase';
import { useAuthAndPhase } from '@/context/AuthAndPhaseContext';
import { instantBookRoomAction } from '@/lib/phase2Actions';
import { Floor, Room } from '@/types/hostel';
import { Compass, Crown, DoorOpen, Lock, Radio, ShieldCheck, X } from 'lucide-react';

export const FloorMapSelector: React.FC = () => {
  const { profile, group, soloEntry, isLeader } = useAuthAndPhase();
  const [floors, setFloors] = useState<Floor[]>([]);
  const [selectedFloorId, setSelectedFloorId] = useState<string>('');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [confirmRoom, setConfirmRoom] = useState<Room | null>(null);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    const unsub = onValue(query(ref(db, 'floors'), orderByChild('floorNumber')), (snap) => {
      const val = snap.val() || {};
      const list: Floor[] = Object.entries(val)
        .map(([id, d]: [string, any]) => ({ id, ...d }))
        .filter((f) => !f.hostelGender || f.hostelGender === profile.gender)
        .sort((a, b) => a.floorNumber - b.floorNumber);
      setFloors(list);
      if (list.length > 0 && !list.some((f) => f.id === selectedFloorId)) {
        setSelectedFloorId(list[0].id);
      }
    });
    return () => unsub();
  }, [profile, selectedFloorId]);

  // Optimized per-floor RTDB listener for 10k+ concurrent users
  useEffect(() => {
    if (!selectedFloorId) return;
    const roomsQuery = query(ref(db, 'rooms'), orderByChild('floorId'), equalTo(selectedFloorId));
    const unsub = onValue(roomsQuery, (snap) => {
      const val = snap.val() || {};
      const list: Room[] = Object.entries(val)
        .map(([id, d]: [string, any]) => ({ id, ...d }))
        .sort((a, b) => a.doorNumber.localeCompare(b.doorNumber, undefined, { numeric: true }));
      setRooms(list);
    });
    return () => unsub();
  }, [selectedFloorId]);

  // Bus-style 2 + Aisle + 2 row pairing
  const busRows = useMemo(() => {
    const rows: Array<{ left: Room[]; right: Room[] }> = [];
    for (let i = 0; i < rooms.length; i += 4) {
      rows.push({
        left: rooms.slice(i, i + 2),
        right: rooms.slice(i + 2, i + 4),
      });
    }
    return rows;
  }, [rooms]);

  if (!profile || (!group && !soloEntry)) return null;

  const targetCap = group ? group.capacity : (soloEntry?.preferredCapacity || 4);
  const canLeaderBook = Boolean(group && isLeader && group.status !== 'BOOKED');

  const handleConfirmBook = async () => {
    if (!confirmRoom || !group || !canLeaderBook) return;
    setError(null);
    setBooking(true);
    try {
      await instantBookRoomAction(profile, group, confirmRoom.id);
      setConfirmRoom(null);
    } catch (err: any) {
      setError(err.message);
      setConfirmRoom(null);
    } finally {
      setBooking(false);
    }
  };

  const renderBusDoorSeat = (room: Room) => {
    const isBooked = room.status === 'BOOKED';
    const isMaint = room.status === 'MAINTENANCE';
    const isMismatch = room.capacity !== targetCap;
    const disabled = isBooked || isMaint || isMismatch || !canLeaderBook || booking;

    let style = 'bg-emerald-500/15 border-emerald-400 text-emerald-100 hover:bg-emerald-500/25';
    let label = 'AVAILABLE';

    if (isBooked) {
      style = 'bg-rose-500/20 border-rose-500/50 text-rose-200 opacity-70 cursor-not-allowed';
      label = 'BOOKED';
    } else if (isMaint) {
      style = 'bg-slate-800 border-slate-700 text-slate-400 opacity-60 cursor-not-allowed';
      label = 'MAINTENANCE';
    } else if (isMismatch) {
      style = 'bg-slate-800 border-slate-700 text-slate-400 opacity-55 cursor-not-allowed';
      label = `${room.capacity}-SHARE ONLY`;
    } else if (!canLeaderBook) {
      style = 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200 cursor-not-allowed';
    } else {
      label = 'BOOK NOW';
    }

    return (
      <motion.button
        key={room.id}
        whileHover={disabled ? undefined : { scale: 1.04 }}
        whileTap={disabled ? undefined : { scale: 0.96 }}
        disabled={disabled}
        onClick={() => { setError(null); setConfirmRoom(room); }}
        title={isMismatch ? `Requires ${room.capacity}-sharing group` : `Door ${room.doorNumber}`}
        className={`relative rounded-xl border-2 p-2.5 text-left transition flex flex-col justify-between min-h-[86px] ${style}`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="font-mono font-extrabold text-sm flex items-center gap-1">
            <DoorOpen className="h-3.5 w-3.5" /> {room.doorNumber}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/30 font-bold">{room.capacity}P</span>
        </div>

        <div className="text-[9px] font-extrabold uppercase tracking-wider mt-2 truncate">
          {label}
        </div>
      </motion.button>
    );
  };

  const leaderName = group?.members?.[group.leaderUid]?.name || 'Group Leader';
  const currentFloorObj = floors.find((f) => f.id === selectedFloorId);

  return (
    <div className="space-y-5">
      {!group ? (
        <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 flex items-center gap-3 text-sm">
          <Lock className="h-5 w-5 text-purple-600 shrink-0" />
          <span>
            <strong>Solo Pool Mode (Read-Only):</strong> You chose &quot;No Group For Me&quot;. You will be automatically added to an incomplete group or assigned an available room.
          </span>
        </div>
      ) : !isLeader ? (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 flex items-center gap-3 text-sm">
          <Lock className="h-5 w-5 text-amber-600 shrink-0" />
          <span>
            Only your Group Leader (<strong>{leaderName}</strong>) can select and book a room. Live updates will appear here automatically.
          </span>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-950 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-amber-600" />
            <strong>Group Leader Bus Deck:</strong> Click any green <strong>{group.capacity}-Sharing</strong> door to book immediately (first-click atomic lock).
          </span>
          <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
            <Radio className="h-3.5 w-3.5 animate-pulse" /> RTDB LIVE SYNC
          </span>
        </div>
      )}

      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold">{error}</div>}

      {/* Floor Deck Tabs + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {floors.map((fl) => (
            <button
              key={fl.id}
              onClick={() => setSelectedFloorId(fl.id)}
              className={`px-4 py-2 rounded-xl text-sm font-bold border transition ${
                selectedFloorId === fl.id ? 'bg-indigo-600 text-white border-indigo-600 shadow' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {fl.name} ({fl.wing})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-500 inline-block" /> Available</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-rose-500 inline-block" /> Booked</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-slate-500 inline-block" /> Size Mismatch / Maint.</span>
        </div>
      </div>

      {/* RedBus-Style Bus Chassis Container */}
      <div className="max-w-3xl mx-auto bg-slate-900 rounded-3xl border-4 border-slate-800 p-5 sm:p-6 text-white shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-700 pb-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-300">
            <Compass className="h-4 w-4 text-indigo-400" />
            {currentFloorObj ? `${currentFloorObj.name} • ${currentFloorObj.wing}` : 'FLOOR DECK'}
          </div>
          <div className="px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            ENTRANCE / STAIRS
          </div>
        </div>

        {rooms.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-400">No rooms configured on this floor yet.</div>
        ) : (
          <div className="space-y-3">
            {busRows.map((row, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_36px_1fr] sm:grid-cols-[1fr_56px_1fr] gap-2.5 items-center">
                <div className="grid grid-cols-2 gap-2.5">{row.left.map(renderBusDoorSeat)}</div>
                <div className="h-full flex items-center justify-center border-x border-dashed border-slate-700/80 text-[9px] font-bold text-slate-500">
                  {idx === Math.floor(busRows.length / 2) ? 'AISLE' : ''}
                </div>
                <div className="grid grid-cols-2 gap-2.5">{row.right.map(renderBusDoorSeat)}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Instant Atomic Booking Confirmation Modal */}
      {confirmRoom && group && canLeaderBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 font-extrabold text-lg">
                <DoorOpen className="h-5 w-5 text-indigo-600" />
                Confirm Door {confirmRoom.doorNumber}
              </div>
              <button onClick={() => setConfirmRoom(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="text-xs text-slate-600 space-y-2">
              <p>
                Book <strong>Door {confirmRoom.doorNumber}</strong> ({confirmRoom.capacity}-Sharing) permanently for group{' '}
                <strong>{group.groupName}</strong>?
              </p>
              <ul className="space-y-1">
                {Object.entries(group.members || {}).map(([uid, m]) => (
                  <li key={uid} className="bg-slate-50 border rounded-lg px-2.5 py-1.5 flex justify-between">
                    <span className="font-semibold">{m.name}</span>
                    <span className="font-mono text-slate-500">{m.rollNumber}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setConfirmRoom(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmBook}
                disabled={booking}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <ShieldCheck className="h-4 w-4" />
                {booking ? 'Booking...' : 'Confirm & Book Room'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
