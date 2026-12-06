'use client';

import React, { useEffect, useState } from 'react';
import { onValue, ref } from 'firebase/database';
import { db } from '@/lib/firebase';
import { adminAddUserToGroupAction, adminRemoveUserFromGroupAction } from '@/lib/adminActions';
import { HostelGroup, HostelUser } from '@/types/hostel';
import { Crown, Trash2, UserPlus, Users } from 'lucide-react';

export const GroupManager: React.FC = () => {
  const [groups, setGroups] = useState<HostelGroup[]>([]);
  const [users, setUsers] = useState<HostelUser[]>([]);
  const [selectedStudentByGroup, setSelectedStudentByGroup] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const u1 = onValue(ref(db, 'groups'), (snap) => {
      const val = snap.val() || {};
      setGroups(Object.entries(val).map(([id, d]: [string, any]) => ({ id, ...d })));
    });
    const u2 = onValue(ref(db, 'users'), (snap) => {
      const val = snap.val() || {};
      setUsers(
        Object.entries(val)
          .map(([uid, d]: [string, any]) => ({ uid, ...d }))
          .filter((u) => u.role === 'STUDENT')
      );
    });
    return () => {
      u1();
      u2();
    };
  }, []);

  const handleAdd = async (grp: HostelGroup) => {
    const uid = selectedStudentByGroup[grp.id];
    const student = users.find((u) => u.uid === uid);
    if (!student) return;
    setMsg(null);
    try {
      await adminAddUserToGroupAction(grp, student);
      setMsg(`Added ${student.name} to ${grp.groupName}.`);
      setSelectedStudentByGroup((prev) => ({ ...prev, [grp.id]: '' }));
    } catch (err: any) {
      setMsg(`Error: ${err.message}`);
    }
  };

  const handleRemove = async (grp: HostelGroup, memberUid: string) => {
    setMsg(null);
    try {
      await adminRemoveUserFromGroupAction(grp, memberUid);
      setMsg(`Removed member from ${grp.groupName}.`);
    } catch (err: any) {
      setMsg(`Error: ${err.message}`);
    }
  };

  return (
    <div className="bg-white rounded-2xl border p-6 shadow-sm space-y-4">
      <h2 className="text-lg font-bold flex items-center gap-2">
        <Users className="h-5 w-5 text-indigo-600" /> Admin Group Management (Add / Remove Members)
      </h2>

      {msg && <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-bold">{msg}</div>}

      {groups.length === 0 ? (
        <p className="text-xs text-slate-500">No student groups formed yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.map((grp) => {
            const members = Object.entries(grp.members || {});
            const eligibleStudents = users.filter((u) => !u.groupId && u.gender === grp.gender);
            return (
              <div key={grp.id} className="border rounded-xl p-4 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm">
                      {grp.groupName}{' '}
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-bold">
                        {grp.gender} • {members.length}/{grp.capacity}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      Code: {grp.inviteCode} • Status: {grp.status}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {members.map(([uid, m]) => (
                    <div key={uid} className="flex items-center justify-between bg-white border rounded-lg px-3 py-1.5 text-xs">
                      <span className="font-semibold flex items-center gap-1.5">
                        {m.name} ({m.rollNumber})
                        {m.isLeader && <Crown className="h-3.5 w-3.5 text-amber-500" />}
                      </span>
                      {grp.status !== 'BOOKED' && (
                        <button
                          onClick={() => handleRemove(grp, uid)}
                          className="text-rose-600 hover:text-rose-800"
                          title="Remove from group"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {grp.status !== 'BOOKED' && members.length < grp.capacity && (
                  <div className="flex gap-2 pt-1">
                    <select
                      className="flex-1 border rounded-lg px-2.5 py-1.5 text-xs bg-white"
                      value={selectedStudentByGroup[grp.id] || ''}
                      onChange={(e) => setSelectedStudentByGroup((p) => ({ ...p, [grp.id]: e.target.value }))}
                    >
                      <option value="">Select {grp.gender} student to add...</option>
                      {eligibleStudents.map((s) => (
                        <option key={s.uid} value={s.uid}>
                          {s.name} ({s.rollNumber})
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => handleAdd(grp)}
                      disabled={!selectedStudentByGroup[grp.id]}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                    >
                      <UserPlus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
