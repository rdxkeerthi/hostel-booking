'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { onValue, ref } from 'firebase/database';
import { db } from '@/lib/firebase';
import { exportAllotmentCSV, toggleRoomMaintenanceAction } from '@/lib/adminActions';
import { Floor, HostelGroup, HostelUser, Room } from '@/types/hostel';
import { Crown, DoorOpen, Download, Search, ShieldCheck, Users, Wrench, X } from 'lucide-react';

export const OccupancyTable: React.FC = () => {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [floors, setFloors] = useState<Record<string, Floor>>({});
  const [groups, setGroups] = useState<Record<string, HostelGroup>>({});
  const [users, setUsers] = useState<Record<string, HostelUser>>({});
  const [search, setSearch] = useState('');
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);

  useEffect(() => {
    const u1 = onValue(ref(db, 'rooms'), (s) => {
      const val = s.val() || {};
      setRooms(Object.entries(val).map(([id, d]: [string, any]) => ({ id, ...d })));
    });
    const u2 = onValue(ref(db, 'floors'), (s) => setFloors(s.val() || {}));
    const u3 = onValue(ref(db, 'groups'), (s) => setGroups(s.val() || {}));
    const u4 = onValue(ref(db, 'users'), (s) => setUsers(s.val() || {}));
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, []);

  const stats = useMemo(() => {
    const totalRooms = rooms.length;
    const totalBeds = rooms.reduce((acc, r) => acc + r.capacity, 0);
    const bookedRooms = rooms.filter((r) => r.status === 'BOOKED').length;
    const availableRooms = rooms.filter((r) => r.status === 'AVAILABLE').length;
    return { totalRooms, totalBeds, bookedRooms, availableRooms };
  }, [rooms]);

  const filteredRooms = rooms.filter(
    (r) =>
      r.doorNumber.toLowerCase().includes(search.toLowerCase()) ||
      (floors[r.floorId]?.name || '').toLowerCase().includes(search.toLowerCase()) ||
      r.status.toLowerCase().includes(search.toLowerCase())
  );

  const getRoomOccupants = (room: Room): Array<{ uid: string; user: HostelUser | null; name: string; rollNumber: string; isLeader: boolean }> => {
    const grp = room.bookedByGroupId ? groups[room.bookedByGroupId] : null;
    if (grp?.members) {
      return Object.entries(grp.members).map(([uid, m]) => ({
        uid,
        user: users[uid] || null,
        name: users[uid]?.name || m.name,
        rollNumber: users[uid]?.rollNumber || m.rollNumber,
        isLeader: m.isLeader,
      }));
    }
    return Object.entries(users)
      .filter(([, u]) => u.allocatedRoomId === room.id)
      .map(([uid, u]) => ({
        uid,
        user: u,
        name: u.name,
        rollNumber: u.rollNumber,
        isLeader: false,
      }));
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ['Total Rooms', stats.totalRooms],
          ['Total Beds', stats.totalBeds],
          ['Booked Rooms', stats.bookedRooms],
          ['Available', stats.availableRooms],
        ].map(([label, val]) => (
          <div key={String(label)} className="bg-white rounded-2xl border p-4 shadow-sm">
            <div className="text-xs font-bold text-slate-500 uppercase">{label}</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{val}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by Door #, Floor, or Status... (Click any room to view students)"
              className="w-full border rounded-xl pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <button
            onClick={() => exportAllotmentCSV(rooms, floors, groups, users)}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-2.5 text-left text-xs font-bold text-slate-500 uppercase">Door #</th>
                <th className="px-4 py-2.5 text-left text-xs font-bold text-slate-500 uppercase">Hostel / Floor</th>
                <th className="px-4 py-2.5 text-left text-xs font-bold text-slate-500 uppercase">Capacity</th>
                <th className="px-4 py-2.5 text-left text-xs font-bold text-slate-500 uppercase">Status</th>
                <th className="px-4 py-2.5 text-left text-xs font-bold text-slate-500 uppercase">Booked Group</th>
                <th className="px-4 py-2.5 text-right text-xs font-bold text-slate-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRooms.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => setSelectedRoom(r)}
                  className="hover:bg-indigo-50/50 cursor-pointer transition"
                >
                  <td className="px-4 py-3 font-mono font-bold text-indigo-700">{r.doorNumber}</td>
                  <td className="px-4 py-3">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 mr-1.5">
                      {r.hostelGender === 'FEMALE' ? 'GIRLS' : 'BOYS'}
                    </span>
                    {floors[r.floorId]?.name || r.floorId}
                  </td>
                  <td className="px-4 py-3">{r.capacity}-Share</td>
                  <td className="px-4 py-3 font-bold text-xs">
                    <span className={`px-2 py-0.5 rounded-full ${r.status === 'BOOKED' ? 'bg-rose-100 text-rose-700' : r.status === 'AVAILABLE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">{r.bookedByGroupId ? groups[r.bookedByGroupId]?.groupName || r.bookedByGroupId : '-'}</td>
                  <td className="px-4 py-3 text-right space-x-3" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => setSelectedRoom(r)}
                      className="text-xs font-bold text-indigo-600 hover:underline inline-flex items-center gap-1"
                    >
                      <Users className="h-3.5 w-3.5" /> View
                    </button>
                    {r.status !== 'BOOKED' && (
                      <button
                        onClick={() => toggleRoomMaintenanceAction(r)}
                        className="text-xs font-bold text-slate-600 hover:underline inline-flex items-center gap-1"
                      >
                        <Wrench className="h-3.5 w-3.5" /> {r.status === 'MAINTENANCE' ? 'Available' : 'Maint.'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Registered Users Overview */}
      <div className="bg-white rounded-2xl border p-5 shadow-sm space-y-3">
        <h3 className="font-bold text-base flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-indigo-600" /> Registered Users ({Object.keys(users).length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {Object.entries(users).map(([uid, u]) => (
            <div key={uid} className="p-3 rounded-xl border bg-slate-50 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold">{u.name}</div>
                <div className="text-slate-500">{u.email}</div>
                {u.role === 'STUDENT' && (
                  <div className="text-[11px] text-slate-600 font-mono">
                    {u.rollNumber} • {u.gender} • {u.department} (Yr {u.year})
                  </div>
                )}
              </div>
              <span
                className={`px-2.5 py-1 rounded-full font-bold ${
                  u.role === 'ADMIN' ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {u.role}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Room & Student Details Modal */}
      {selectedRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-lg font-extrabold flex items-center gap-2">
                  <DoorOpen className="h-5 w-5 text-indigo-600" />
                  Door {selectedRoom.doorNumber} ({selectedRoom.capacity}-Sharing)
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedRoom.hostelGender === 'FEMALE' ? 'Girls Hostel' : 'Boys Hostel'} •{' '}
                  {floors[selectedRoom.floorId]?.name || selectedRoom.floorId} • Status: <strong>{selectedRoom.status}</strong>
                </p>
              </div>
              <button onClick={() => setSelectedRoom(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedRoom.bookedByGroupId && groups[selectedRoom.bookedByGroupId] && (
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-950">
                <strong>Group:</strong> {groups[selectedRoom.bookedByGroupId].groupName} •{' '}
                <strong>Invite Code:</strong> <span className="font-mono">{groups[selectedRoom.bookedByGroupId].inviteCode}</span>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase text-slate-500">Students in This Room</div>
              {(() => {
                const occupants = getRoomOccupants(selectedRoom);
                if (occupants.length === 0) {
                  return <div className="p-4 rounded-xl bg-slate-50 border text-xs text-slate-500">No students allocated to this room yet.</div>;
                }
                return (
                  <div className="space-y-2">
                    {occupants.map((occ) => (
                      <div key={occ.uid} className="p-3.5 rounded-xl border bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm flex items-center gap-1.5">
                            {occ.name}
                            {occ.isLeader && <Crown className="h-4 w-4 text-amber-500" />}
                          </div>
                          <div className="text-xs text-slate-600 font-mono">
                            Reg: {occ.rollNumber} • {occ.user?.email || 'N/A'}
                          </div>
                        </div>
                        <div className="text-xs text-slate-700 sm:text-right">
                          <div>Year {occ.user?.year || '-'} • {occ.user?.department || '-'}</div>
                          <div className="font-mono text-slate-500">Mobile: {occ.user?.mobileNumber || '-'}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
