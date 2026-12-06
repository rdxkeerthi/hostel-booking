import { get, ref, runTransaction, set, update } from 'firebase/database';
import { db } from './firebase';
import { Floor, Gender, HostelGroup, HostelUser, Room, SoloPoolEntry, SystemPhase } from '@/types/hostel';

export async function updateSystemPhaseAction(
  currentPhase: SystemPhase,
  phaseEndTime: number,
  holdDurationSeconds = 180,
  phase1Open?: boolean,
  phase2Open?: boolean
): Promise<void> {
  const titles: Record<SystemPhase, string> = {
    PHASE_1: 'Phase 1: Group Formation',
    PHASE_2: 'Phase 2: Live Room Booking',
    CLOSED: 'Booking Window Closed',
  };
  const p1 = phase1Open !== undefined ? phase1Open : currentPhase === 'PHASE_1';
  const p2 = phase2Open !== undefined ? phase2Open : currentPhase === 'PHASE_2';
  await set(ref(db, 'systemConfig'), {
    currentPhase,
    phase1Open: p1,
    phase2Open: p2,
    phaseTitle: p1 && p2 ? 'Phase 1 & Phase 2 Open' : titles[currentPhase],
    phaseEndTime,
    holdDurationSeconds,
  });
}

export async function createFloorAction(
  name: string,
  floorNumber: number,
  wing: string,
  hostelGender: Gender
): Promise<string> {
  const floorId = `${hostelGender}_floor_${floorNumber}`;
  await set(ref(db, `floors/${floorId}`), {
    name: name.trim(),
    floorNumber,
    wing: wing.trim(),
    hostelGender,
  });
  return floorId;
}

export async function bulkGenerateRoomsAction(params: {
  floorId: string;
  hostelGender: Gender;
  startDoor: number;
  endDoor: number;
  capacity: 2 | 4 | 8;
}): Promise<number> {
  const updates: Record<string, unknown> = {};
  let count = 0;
  for (let door = params.startDoor; door <= params.endDoor; door++) {
    const doorStr = String(door);
    const roomId = `${params.hostelGender}_room_${doorStr}`;
    updates[`rooms/${roomId}`] = {
      floorId: params.floorId,
      hostelGender: params.hostelGender,
      doorNumber: doorStr,
      capacity: params.capacity,
      status: 'AVAILABLE',
      heldByGroupId: null,
      heldByLeaderUid: null,
      holdExpiresAt: null,
      bookedByGroupId: null,
      bookedByLeaderUid: null,
      bookedAt: null,
    };
    count++;
  }
  await update(ref(db), updates);
  return count;
}

export async function toggleRoomMaintenanceAction(room: Room): Promise<void> {
  if (room.status === 'BOOKED') throw new Error('Cannot change status of an already booked room.');
  const nextStatus = room.status === 'MAINTENANCE' ? 'AVAILABLE' : 'MAINTENANCE';
  await update(ref(db, `rooms/${room.id}`), {
    status: nextStatus,
    heldByGroupId: null,
    heldByLeaderUid: null,
    holdExpiresAt: null,
  });
}

export async function adminAddUserToGroupAction(group: HostelGroup, student: HostelUser): Promise<void> {
  if (group.status === 'BOOKED') throw new Error('Cannot modify a group that already booked a room.');
  if (student.groupId) throw new Error(`${student.name} is already in another group.`);
  if (student.gender !== group.gender) throw new Error(`Gender mismatch: Group is ${group.gender}, student is ${student.gender}.`);

  const currentMembers = { ...(group.members || {}) };
  if (Object.keys(currentMembers).length >= group.capacity) {
    throw new Error('Group is already full.');
  }

  currentMembers[student.uid] = {
    name: student.name,
    rollNumber: student.rollNumber,
    isLeader: false,
  };
  const nextStatus = Object.keys(currentMembers).length >= group.capacity ? 'READY' : 'FORMING';

  await update(ref(db), {
    [`groups/${group.id}/members/${student.uid}`]: currentMembers[student.uid],
    [`groups/${group.id}/status`]: nextStatus,
    [`users/${student.uid}/groupId`]: group.id,
    [`soloPool/${student.uid}`]: null,
  });
}

export async function adminRemoveUserFromGroupAction(group: HostelGroup, memberUid: string): Promise<void> {
  if (group.status === 'BOOKED') throw new Error('Cannot remove members from a booked group.');

  const currentMembers = { ...(group.members || {}) };
  if (!currentMembers[memberUid]) return;

  delete currentMembers[memberUid];
  const remainingUids = Object.keys(currentMembers);

  if (remainingUids.length === 0) {
    await update(ref(db), {
      [`groups/${group.id}`]: null,
      [`inviteCodes/${group.inviteCode}`]: null,
      [`users/${memberUid}/groupId`]: null,
    });
    return;
  }

  const updates: Record<string, unknown> = {
    [`groups/${group.id}/members/${memberUid}`]: null,
    [`groups/${group.id}/status`]: 'FORMING',
    [`users/${memberUid}/groupId`]: null,
  };

  if (group.leaderUid === memberUid) {
    const newLeaderUid = remainingUids[0];
    updates[`groups/${group.id}/leaderUid`] = newLeaderUid;
    updates[`groups/${group.id}/members/${newLeaderUid}/isLeader`] = true;
  }

  await update(ref(db), updates);
}

export async function autoAllocateSoloAndIncompleteAction(): Promise<number> {
  const [roomsSnap, soloSnap, groupsSnap] = await Promise.all([
    get(ref(db, 'rooms')),
    get(ref(db, 'soloPool')),
    get(ref(db, 'groups')),
  ]);

  const rooms: Room[] = Object.entries(roomsSnap.val() || {}).map(([id, d]: [string, any]) => ({ id, ...d }));
  const soloList: SoloPoolEntry[] = Object.values(soloSnap.val() || {});
  const groups: HostelGroup[] = Object.entries(groupsSnap.val() || {}).map(([id, d]: [string, any]) => ({ id, ...d }));

  let assignedCount = 0;
  const remainingSolo = [...soloList];

  // Step 1: Automatically add same-gender "No Group For Me" students into incomplete (FORMING) groups
  for (const grp of groups) {
    if (grp.status !== 'FORMING') continue;
    const currentMembers = { ...(grp.members || {}) };
    let currentSize = Object.keys(currentMembers).length;

    while (currentSize < grp.capacity) {
      let pickIdx = remainingSolo.findIndex(
        (s) => s.gender === grp.gender && s.preferredCapacity === grp.capacity
      );
      if (pickIdx === -1) {
        pickIdx = remainingSolo.findIndex((s) => s.gender === grp.gender);
      }
      if (pickIdx === -1) break;

      const [solo] = remainingSolo.splice(pickIdx, 1);
      currentMembers[solo.uid] = {
        name: solo.name,
        rollNumber: solo.rollNumber,
        isLeader: false,
      };
      currentSize++;

      const updates: Record<string, unknown> = {
        [`groups/${grp.id}/members/${solo.uid}`]: currentMembers[solo.uid],
        [`users/${solo.uid}/groupId`]: grp.id,
        [`soloPool/${solo.uid}`]: null,
      };
      if (currentSize >= grp.capacity) {
        updates[`groups/${grp.id}/status`] = 'READY';
      }
      await update(ref(db), updates);
      assignedCount++;
    }
  }

  // Step 2: Remaining solo students auto-allocated into same-gender available rooms
  for (const gender of ['MALE', 'FEMALE'] as Gender[]) {
    const genderSolo = remainingSolo.filter((s) => s.gender === gender);
    let idx = 0;
    for (const room of rooms) {
      if (room.hostelGender !== gender || room.status !== 'AVAILABLE' || idx >= genderSolo.length) continue;
      const chunk = genderSolo.slice(idx, idx + room.capacity);
      if (chunk.length === 0) break;

      const tx = await runTransaction(ref(db, `rooms/${room.id}`), (r) => {
        if (!r || r.status !== 'AVAILABLE') return;
        r.status = 'BOOKED';
        r.bookedByGroupId = `AUTO_${Date.now()}`;
        r.bookedAt = Date.now();
        return r;
      });

      if (tx.committed) {
        const updates: Record<string, unknown> = {};
        for (const c of chunk) {
          updates[`users/${c.uid}/allocatedRoomId`] = room.id;
          updates[`users/${c.uid}/allocatedDoorNumber`] = room.doorNumber;
          updates[`soloPool/${c.uid}`] = null;
          assignedCount++;
        }
        await update(ref(db), updates);
        idx += chunk.length;
      }
    }
  }

  return assignedCount;
}

export function exportAllotmentCSV(
  rooms: Room[],
  floors: Record<string, Floor>,
  groups: Record<string, HostelGroup>,
  users: Record<string, HostelUser>
): void {
  const rows = [['Hostel', 'Door_Number', 'Floor', 'Capacity', 'Group_Name', 'Leader_Email', 'Student_Name', 'Roll_Number']];

  for (const room of rooms) {
    if (room.status !== 'BOOKED') continue;
    const floorLabel = floors[room.floorId]?.name || room.floorId;
    const grp = room.bookedByGroupId ? groups[room.bookedByGroupId] : null;
    const leaderEmail = grp?.leaderUid ? users[grp.leaderUid]?.email || '' : '';

    if (grp?.members) {
      for (const [, m] of Object.entries(grp.members)) {
        rows.push([
          room.hostelGender === 'MALE' ? 'Boys Hostel' : 'Girls Hostel',
          room.doorNumber,
          floorLabel,
          String(room.capacity),
          grp.groupName,
          leaderEmail,
          m.name,
          m.rollNumber,
        ]);
      }
    } else {
      for (const u of Object.values(users)) {
        if (u.allocatedRoomId === room.id) {
          rows.push([
            room.hostelGender === 'MALE' ? 'Boys Hostel' : 'Girls Hostel',
            room.doorNumber,
            floorLabel,
            String(room.capacity),
            'AUTO_ALLOCATED',
            '',
            u.name,
            u.rollNumber,
          ]);
        }
      }
    }
  }

  const csvContent = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hostel_allotment_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
